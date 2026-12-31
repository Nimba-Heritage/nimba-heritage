import "server-only";
import { randomUUID } from "node:crypto";
import { exigerRole, type Membre } from "@/lib/auth/membre";
import { ErreurUtilisateur } from "@/lib/erreurs";
import type { ClientAdmin } from "@/lib/supabase/admin";

const ESSAIS = 3;

/**
 * Retire des fichiers du site. En cas d'échec répété, l'incident est inscrit au journal : tant
 * qu'il n'est pas réglé, les fichiers restent en ligne et le tableau de bord le signale.
 */
export async function retirerFichiersPublics(
  membre: Membre,
  admin: ClientAdmin,
  oeuvreId: string,
  chemins: string[],
): Promise<boolean> {
  exigerRole(membre, "equipe");
  if (chemins.length === 0) return true;
  for (let essai = 1; essai <= ESSAIS; essai++) {
    // API Storage uniquement : une suppression SQL laisserait le fichier en ligne.
    const { error } = await admin.storage.from("publics").remove(chemins);
    if (!error) return true;
  }
  const { error } = await admin.rpc("journaliser_action_serveur", {
    p_acteur: membre.id,
    p_action: "echec_suppression_fichier",
    p_cible_id: oeuvreId,
    p_details: { chemins },
  });
  if (error) console.error("Échec de suppression non journalisé", { code: error.code });
  return false;
}

/**
 * La fiche est publiée d'abord, avec la session de l'administrateur, puis les fichiers sont
 * copiés. L'ordre inverse exposerait les fichiers d'une fiche que la base aurait refusée.
 */
export async function publierFiche(membre: Membre, admin: ClientAdmin, oeuvreId: string) {
  exigerRole(membre, "admin");
  const { data: medias, error: lecture } = await membre.supabase
    .from("medias").select("id, chemin_brouillon").eq("oeuvre_id", oeuvreId);
  if (lecture) throw lecture;

  // Un nouveau nom à chaque publication : aucun cache ne peut resservir une ancienne version.
  const copies = medias.map(({ id, chemin_brouillon }) => ({
    id,
    source: chemin_brouillon,
    cible: `${randomUUID()}.${chemin_brouillon.split(".").pop()}`,
  }));

  const { error } = await membre.supabase.rpc("publier_fiche", {
    p_oeuvre_id: oeuvreId,
    p_chemins: Object.fromEntries(copies.map((c) => [c.id, c.cible])),
  });
  if (error) throw error;

  const resultats = await Promise.all(
    copies.map((c) =>
      admin.storage.from("brouillons").copy(c.source, c.cible, { destinationBucket: "publics" }),
    ),
  );
  if (resultats.some((r) => r.error)) {
    await depublierFiche(membre, admin, oeuvreId);
    throw new ErreurUtilisateur(
      "La copie des médias a échoué. La fiche est revenue en brouillon : réessayez.", 502);
  }
}

/** Renvoie faux si des fichiers n'ont pas pu être retirés. */
export async function depublierFiche(
  membre: Membre,
  admin: ClientAdmin,
  oeuvreId: string,
): Promise<boolean> {
  exigerRole(membre, "equipe");
  const { data: chemins, error } = await membre.supabase
    .rpc("depublier_fiche", { p_oeuvre_id: oeuvreId });
  if (error) throw error;
  return retirerFichiersPublics(membre, admin, oeuvreId, chemins);
}

type Fichiers = {
  chemin_brouillon: string;
  chemin_public: string | null;
  medias_autorisations: { chemin_fichier: string | null } | null;
};

async function supprimerFichiers(
  membre: Membre,
  admin: ClientAdmin,
  oeuvreId: string,
  medias: Fichiers[],
): Promise<boolean> {
  const presents = (chemins: (string | null | undefined)[]) =>
    chemins.filter((c): c is string => Boolean(c));
  const publics = await retirerFichiersPublics(
    membre, admin, oeuvreId, presents(medias.map((m) => m.chemin_public)));
  const brouillons = medias.map((m) => m.chemin_brouillon);
  const preuves = presents(medias.map((m) => m.medias_autorisations?.chemin_fichier));
  if (brouillons.length) await admin.storage.from("brouillons").remove(brouillons);
  if (preuves.length) await admin.storage.from("autorisations").remove(preuves);
  return publics;
}

const FICHIERS = "chemin_brouillon, chemin_public, medias_autorisations (chemin_fichier)" as const;

export async function supprimerFiche(membre: Membre, admin: ClientAdmin, oeuvreId: string) {
  exigerRole(membre, "admin");
  const { data: medias, error: lecture } = await membre.supabase
    .from("medias").select(FICHIERS).eq("oeuvre_id", oeuvreId);
  if (lecture) throw lecture;
  const { data, error } = await membre.supabase
    .from("oeuvres").delete().eq("id", oeuvreId).select("id");
  if (error) throw error;
  if (!data.length) throw new ErreurUtilisateur("Fiche introuvable.", 404);
  return supprimerFichiers(membre, admin, oeuvreId, medias);
}

export async function supprimerMedia(membre: Membre, admin: ClientAdmin, mediaId: string) {
  exigerRole(membre, "admin");
  const { data: media, error: lecture } = await membre.supabase
    .from("medias").select(`oeuvre_id, ${FICHIERS}`).eq("id", mediaId).maybeSingle();
  if (lecture) throw lecture;
  if (!media) throw new ErreurUtilisateur("Média introuvable.", 404);
  const { error } = await membre.supabase.from("medias").delete().eq("id", mediaId);
  if (error) throw error;
  return supprimerFichiers(membre, admin, media.oeuvre_id, [media]);
}
