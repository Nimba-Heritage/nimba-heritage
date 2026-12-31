"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { Etat } from "@/lib/auth/action";
import { ErreurUtilisateur, messageErreur } from "@/lib/erreurs";
import { clientSession } from "@/lib/supabase/serveur";
import { lireFormulaire, schemaMotDePasse } from "@/lib/validation";

async function tenter(tache: () => Promise<Etat>): Promise<Etat> {
  try {
    return await tache();
  } catch (erreur) {
    unstable_rethrow(erreur);
    return { ok: false, message: messageErreur(erreur) };
  }
}

const schemaConnexion = z.object({
  email: z.string().trim().max(254),
  motDePasse: z.string().max(200),
});

export async function seConnecter(_: Etat, donnees: FormData): Promise<Etat> {
  return tenter(async () => {
    const { email, motDePasse } = lireFormulaire(schemaConnexion, donnees);
    const supabase = await clientSession();
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) {
      // Même message dans tous les cas : ne pas révéler quels comptes existent ou sont bannis.
      throw new ErreurUtilisateur(
        error.status === 429
          ? "Trop d’essais. Attendez quelques minutes."
          : "E-mail ou mot de passe incorrect.",
      );
    }
    redirect("/connexion/verification");
  });
}

export async function seDeconnecter() {
  const supabase = await clientSession();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion");
}

export type Enrolement = { facteurId: string; qr: string; secret: string } | { erreur: string } | null;

export async function commencerEnrolement(): Promise<Enrolement> {
  const supabase = await clientSession();
  const { data: facteurs, error } = await supabase.auth.mfa.listFactors();
  if (error) return { erreur: "Votre session a expiré. Reconnectez-vous." };
  // Restes d'un enrôlement abandonné. Un facteur vérifié, lui, n'est jamais touché ici.
  for (const facteur of facteurs.all.filter((f) => f.status === "unverified")) {
    await supabase.auth.mfa.unenroll({ factorId: facteur.id });
  }
  const { data, error: refus } = await supabase.auth.mfa.enroll({
    factorType: "totp", friendlyName: "Application", issuer: "Nimba Héritage",
  });
  if (refus) return { erreur: "La double authentification est déjà active, ou la session a expiré." };
  return { facteurId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

const schemaCode = z.object({
  code: z.string().transform((v) => v.replace(/\s/g, "")).pipe(z.string().regex(/^\d{6}$/, "Le code contient 6 chiffres.")),
  facteurId: z.uuid(),
  suite: z.string().optional(),
});

export async function verifierCode(_: Etat, donnees: FormData): Promise<Etat> {
  return tenter(async () => {
    const { code, facteurId, suite } = lireFormulaire(schemaCode, donnees);
    const supabase = await clientSession();
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: facteurId, code });
    if (error) {
      throw new ErreurUtilisateur(
        error.status === 429
          ? "Trop d’essais. Attendez quelques minutes."
          : "Code incorrect ou expiré. Vérifiez l’heure de votre téléphone.",
      );
    }
    redirect(suite === "mot-de-passe" ? "/auth/mot-de-passe" : "/admin");
  });
}

const schemaLien = z.object({
  jeton: z.string().min(10, "Ce lien est incomplet.").max(200),
  type: z.enum(["invite", "recovery"], "Ce lien est incomplet."),
});

export async function utiliserLien(_: Etat, donnees: FormData): Promise<Etat> {
  return tenter(async () => {
    const { jeton, type } = lireFormulaire(schemaLien, donnees);
    const supabase = await clientSession();
    const { error } = await supabase.auth.verifyOtp({ token_hash: jeton, type });
    if (error) {
      throw new ErreurUtilisateur(
        "Ce lien a expiré ou a déjà servi. Si ce n’est pas vous qui l’avez utilisé, prévenez tout de suite l’administrateur.",
      );
    }
    redirect("/auth/mot-de-passe");
  });
}

export async function choisirMotDePasse(_: Etat, donnees: FormData): Promise<Etat> {
  return tenter(async () => {
    const { motDePasse } = lireFormulaire(schemaMotDePasse, donnees);
    const supabase = await clientSession();
    const { error } = await supabase.auth.updateUser({ password: motDePasse });
    if (error) {
      if (error.code === "same_password") throw new ErreurUtilisateur("Choisissez un mot de passe différent de l’ancien.");
      if (error.code === "weak_password") throw new ErreurUtilisateur("Ce mot de passe est trop faible.");
      if (error.code === "insufficient_aal") redirect("/connexion/verification?suite=mot-de-passe");
      throw new ErreurUtilisateur("Votre session a expiré. Demandez un nouveau lien.");
    }
    await supabase.auth.signOut({ scope: "others" });
    redirect("/connexion/verification");
  });
}
