"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { executer, type Etat } from "@/lib/auth/action";
import { exigerRole, lireMembre, type Membre } from "@/lib/auth/membre";
import { ErreurUtilisateur, messageErreur } from "@/lib/erreurs";
import * as equipe from "@/lib/metier/equipe";
import { clientAdmin } from "@/lib/supabase/admin";
import { lireFormulaire, schemaInvitation, uuid } from "@/lib/validation";

/** Le lien n'existe que dans cette réponse : il n'est ni stocké, ni écrit dans un log. */
export type EtatLien = { lien: string } | { erreur: string } | null;

async function produireLien(tache: (membre: Membre) => Promise<string>): Promise<EtatLien> {
  try {
    const membre = await lireMembre();
    exigerRole(membre, "admin");
    const lien = await tache(membre);
    revalidatePath("/admin/equipe");
    return { lien };
  } catch (erreur) {
    return { erreur: messageErreur(erreur) };
  }
}

function exigerCase(donnees: FormData, message: string) {
  if (donnees.get("confirme") !== "on") throw new ErreurUtilisateur(message);
}

export async function inviter(_: EtatLien, donnees: FormData): Promise<EtatLien> {
  return produireLien((membre) => {
    const { email, nom } = lireFormulaire(schemaInvitation, donnees);
    return equipe.inviter(membre, clientAdmin(), email, nom);
  });
}

export async function nouveauLien(id: string, _: EtatLien, donnees: FormData): Promise<EtatLien> {
  return produireLien((membre) => {
    exigerCase(donnees, "Vérifiez d’abord l’identité de la personne par un autre canal.");
    return equipe.genererLien(membre, clientAdmin(), uuid.parse(id));
  });
}

export async function attribuerRole(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("admin", async (membre) => {
    exigerCase(donnees, "Faites d’abord l’appel de confirmation.");
    const { role } = lireFormulaire(z.object({ role: z.enum(["contributeur", "admin"]) }), donnees);
    await equipe.changerRole(membre, clientAdmin(), uuid.parse(id), role);
    revalidatePath("/admin/equipe");
    return "Rôle attribué.";
  });
}

export async function retirerRole(id: string): Promise<Etat> {
  return executer("admin", async (membre) => {
    await equipe.changerRole(membre, clientAdmin(), uuid.parse(id), null);
    revalidatePath("/admin/equipe");
    return "Rôle retiré.";
  });
}

export async function bannir(id: string): Promise<Etat> {
  return executer("admin", async (membre) => {
    await equipe.bannir(membre, clientAdmin(), uuid.parse(id));
    revalidatePath("/admin/equipe");
    return "Compte banni. Retirez aussi la personne de Supabase, Vercel et GitHub.";
  });
}

export async function supprimer2fa(id: string, _: Etat, donnees: FormData): Promise<Etat> {
  return executer("admin", async (membre) => {
    exigerCase(donnees, "Vérifiez d’abord l’identité de la personne en appel vidéo.");
    await equipe.supprimerDoubleAuthentification(membre, clientAdmin(), uuid.parse(id));
    revalidatePath("/admin/equipe");
    return "Double authentification supprimée et rôle retiré. Rendez le rôle après l’appel de confirmation.";
  });
}
