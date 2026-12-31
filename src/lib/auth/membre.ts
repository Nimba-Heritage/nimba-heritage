import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { clientSession, type ClientSession } from "@/lib/supabase/serveur";

export type Role = "contributeur" | "admin";

export type Membre = {
  id: string;
  nom: string;
  role: Role | null;
  aal2: boolean;
  supabase: ClientSession;
};

/** Lit le membre connecté. getUser() interroge Supabase : un jeton falsifié est refusé. */
export const lireMembre = cache(async (): Promise<Membre | null> => {
  const supabase = await clientSession();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;

  const { data: jeton } = await supabase.auth.getClaims();
  const aal2 = jeton?.claims.sub === data.user.id && jeton.claims.aal === "aal2";
  // Sans double authentification, la RLS ne renverrait de toute façon aucun profil.
  const { data: profil } = aal2
    ? await supabase.from("profils").select("nom_complet, role").eq("id", data.user.id).maybeSingle()
    : { data: null };

  return {
    id: data.user.id,
    nom: profil?.nom_complet ?? "",
    role: (profil?.role as Role | null | undefined) ?? null,
    aal2,
    supabase,
  };
});

/** À appeler au début de toute fonction qui utilise la clé secrète : la RLS n'y protège plus. */
export function exigerRole(membre: Membre | null, role: "equipe" | "admin"): asserts membre is Membre {
  if (!membre) throw new ErreurUtilisateur("Votre session a expiré. Reconnectez-vous.", 401);
  const autorise = membre.aal2 && (role === "admin" ? membre.role === "admin" : membre.role !== null);
  if (!autorise) throw new ErreurUtilisateur("Vous n’avez pas le droit de faire cette action.", 403);
}

/** Pour les pages du back-office : redirige au lieu de lever une erreur. */
export async function membrePourPage(role: "equipe" | "admin" = "equipe"): Promise<Membre> {
  const membre = await lireMembre();
  if (!membre) redirect("/connexion");
  if (!membre.aal2) redirect("/connexion/verification");
  if (!membre.role) redirect("/connexion/attente");
  if (role === "admin" && membre.role !== "admin") notFound();
  return membre;
}
