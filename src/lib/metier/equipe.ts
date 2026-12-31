import "server-only";
import { exigerRole, type Membre, type Role } from "@/lib/auth/membre";
import { ErreurUtilisateur } from "@/lib/erreurs";
import type { ClientAdmin } from "@/lib/supabase/admin";
import { urlSite } from "@/lib/url-site";

type ActionCompte = "invitation" | "generation_lien" | "bannissement" | "suppression_2fa";

async function journaliser(
  membre: Membre, admin: ClientAdmin, action: ActionCompte, cible: string,
  details: Record<string, string> = {},
) {
  const { error } = await admin.rpc("journaliser_action_serveur", {
    p_acteur: membre.id, p_action: action, p_cible_id: cible, p_details: details,
  });
  if (error) throw error;
}

function exigerAutreCompte(membre: Membre, cible: string) {
  if (cible === membre.id) {
    throw new ErreurUtilisateur("Cette action ne s’applique pas à votre propre compte.");
  }
}

/**
 * Le jeton est placé après « # » : cette partie d'une adresse n'est jamais envoyée au serveur.
 * Il n'apparaît donc ni dans les journaux de Vercel, ni dans l'en-tête Referer.
 */
function construireLien(jeton: string, type: "invite" | "recovery"): string {
  const url = new URL("/auth/confirm", urlSite());
  url.hash = new URLSearchParams({ jeton, type }).toString();
  return url.toString();
}

/** Crée un compte sans rôle, donc sans aucun droit. */
export async function inviter(membre: Membre, admin: ClientAdmin, email: string, nom: string) {
  exigerRole(membre, "admin");
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite", email, options: { data: { nom_complet: nom } },
  });
  if (error) {
    if (error.code === "email_exists") throw new ErreurUtilisateur("Un compte existe déjà avec cet e-mail.");
    throw error;
  }
  // Le lien n'est renvoyé que si l'invitation est bien inscrite au journal.
  await journaliser(membre, admin, "invitation", data.user.id);
  return construireLien(data.properties.hashed_token, "invite");
}

/** Nouvelle invitation si la première n'a jamais servi, sinon réinitialisation du mot de passe. */
export async function genererLien(membre: Membre, admin: ClientAdmin, cible: string) {
  exigerRole(membre, "admin");
  const { data: compte, error: lecture } = await admin.auth.admin.getUserById(cible);
  if (lecture || !compte.user.email) throw new ErreurUtilisateur("Compte introuvable.", 404);
  const type = compte.user.email_confirmed_at ? "recovery" : "invite";
  const { data, error } = await admin.auth.admin.generateLink({ type, email: compte.user.email });
  if (error) throw error;
  await journaliser(membre, admin, "generation_lien", cible, { type });
  return construireLien(data.properties.hashed_token, type);
}

/** Avec la session de l'administrateur : la base vérifie ses droits et journalise. */
async function ecrireRole(membre: Membre, cible: string, role: Role | null) {
  const { data, error } = await membre.supabase
    .from("profils").update({ role }).eq("id", cible).select("id");
  if (error) throw error;
  if (!data.length) throw new ErreurUtilisateur("Compte introuvable.", 404);
}

async function facteursVerifies(admin: ClientAdmin, cible: string) {
  const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: cible });
  if (error) throw error;
  return data.factors.filter((f) => f.status === "verified");
}

export async function changerRole(
  membre: Membre, admin: ClientAdmin, cible: string, role: Role | null,
) {
  exigerRole(membre, "admin");
  exigerAutreCompte(membre, cible);
  if (role && (await facteursVerifies(admin, cible)).length === 0) {
    throw new ErreurUtilisateur("Ce membre doit d’abord activer sa double authentification.");
  }
  await ecrireRole(membre, cible, role);
}

export async function bannir(membre: Membre, admin: ClientAdmin, cible: string) {
  exigerRole(membre, "admin");
  exigerAutreCompte(membre, cible);
  await ecrireRole(membre, cible, null); // effet immédiat, même sur une session ouverte
  const { error } = await admin.auth.admin.updateUserById(cible, { ban_duration: "876000h" });
  if (error) throw error;
  await journaliser(membre, admin, "bannissement", cible);
}

/**
 * Le rôle est retiré avant le facteur. Sinon, une personne qui aurait pris le compte pourrait
 * enregistrer son propre téléphone et obtenir les droits du membre.
 */
export async function supprimerDoubleAuthentification(
  membre: Membre, admin: ClientAdmin, cible: string,
) {
  exigerRole(membre, "admin");
  exigerAutreCompte(membre, cible);
  await ecrireRole(membre, cible, null);
  const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: cible });
  if (error) throw error;
  for (const facteur of data.factors) {
    const suppression = await admin.auth.admin.mfa.deleteFactor({ id: facteur.id, userId: cible });
    if (suppression.error) throw suppression.error;
  }
  await journaliser(membre, admin, "suppression_2fa", cible);
}

export type Compte = {
  id: string; email: string; nom: string; role: Role | null;
  banni: boolean; confirme: boolean; doubleAuthentification: boolean;
};

export async function listerComptes(membre: Membre, admin: ClientAdmin): Promise<Compte[]> {
  exigerRole(membre, "admin");
  const [comptes, profils] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    membre.supabase.from("profils").select("id, nom_complet, role").order("nom_complet"),
  ]);
  if (comptes.error) throw comptes.error;
  if (profils.error) throw profils.error;
  return Promise.all(
    profils.data.flatMap((profil) => {
      const compte = comptes.data.users.find((u) => u.id === profil.id);
      if (!compte) return [];
      return facteursVerifies(admin, profil.id).then((facteurs) => ({
        id: profil.id,
        email: compte.email ?? "",
        nom: profil.nom_complet,
        role: profil.role as Role | null,
        banni: Boolean(compte.banned_until && new Date(compte.banned_until) > new Date()),
        confirme: Boolean(compte.email_confirmed_at),
        doubleAuthentification: facteurs.length > 0,
      }));
    }),
  );
}
