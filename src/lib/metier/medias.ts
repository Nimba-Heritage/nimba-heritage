import "server-only";
import { randomUUID } from "node:crypto";
import { exigerRole, type Membre } from "@/lib/auth/membre";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { convertirImage } from "@/lib/medias/image";
import { reconnaitreAudio, reconnaitrePreuve, type TypeReconnu } from "@/lib/medias/types-fichiers";
import type { ClientAdmin } from "@/lib/supabase/admin";

// Copié avec le fichier lors de la publication : 10 minutes de cache au plus.
const CACHE = "600";

type Details = { oeuvreId: string; legende: string; accord: string };

async function exigerBrouillon(membre: Membre, oeuvreId: string) {
  const { data } = await membre.supabase
    .from("oeuvres").select("est_publiee").eq("id", oeuvreId).maybeSingle();
  if (!data) throw new ErreurUtilisateur("Fiche introuvable.", 404);
  if (data.est_publiee) {
    throw new ErreurUtilisateur("Dépubliez la fiche avant d’ajouter un média.", 409);
  }
}

/** Inscrit le média avec la session du membre. Si la base refuse, le fichier est retiré. */
async function inscrire(
  membre: Membre,
  admin: ClientAdmin,
  chemin: string,
  media: Details & { type: "image" | "audio"; texteAlt?: string },
) {
  const { data, error } = await membre.supabase
    .from("medias")
    .insert({
      oeuvre_id: media.oeuvreId,
      type: media.type,
      chemin_brouillon: chemin,
      legende_fr: media.legende || null,
      texte_alt: media.texteAlt ?? null,
    })
    .select("id")
    .single();
  if (error) {
    await admin.storage.from("brouillons").remove([chemin]);
    throw error;
  }
  if (media.accord) {
    const { error: erreurPreuve } = await membre.supabase
      .from("medias_autorisations").insert({ media_id: data.id, description: media.accord });
    if (erreurPreuve) throw erreurPreuve;
  }
}

export async function enregistrerImage(
  membre: Membre,
  admin: ClientAdmin,
  octets: Uint8Array,
  details: Details & { texteAlt: string },
) {
  exigerRole(membre, "equipe");
  await exigerBrouillon(membre, details.oeuvreId);
  const image = await convertirImage(octets);
  const chemin = `${randomUUID()}.webp`;
  const { error } = await admin.storage
    .from("brouillons").upload(chemin, image, { contentType: "image/webp", cacheControl: CACHE });
  if (error) throw error;
  await inscrire(membre, admin, chemin, { ...details, type: "image" });
}

/** URL valable pour un seul fichier, dans le dossier de quarantaine du membre. */
export async function preparerEnvoi(membre: Membre, admin: ClientAdmin) {
  exigerRole(membre, "equipe");
  const chemin = `${membre.id}/${randomUUID()}`;
  const { data, error } = await admin.storage.from("quarantaine").createSignedUploadUrl(chemin);
  if (error) throw error;
  return { chemin, url: data.signedUrl };
}

/** Lit un fichier en quarantaine, vérifie son vrai type, puis l'efface dans tous les cas. */
async function sortirDeQuarantaine(
  membre: Membre,
  admin: ClientAdmin,
  chemin: string,
  destination: "brouillons" | "autorisations",
  reconnaitre: (octets: Uint8Array) => TypeReconnu | null,
  refus: string,
): Promise<string> {
  // Un membre ne traite que ses propres envois.
  if (!new RegExp(`^${membre.id}/[0-9a-f-]{36}$`).test(chemin)) {
    throw new ErreurUtilisateur("Fichier introuvable.", 404);
  }
  const quarantaine = admin.storage.from("quarantaine");
  try {
    const { data, error } = await quarantaine.download(chemin);
    if (error) throw new ErreurUtilisateur("Fichier introuvable. Renvoyez-le.", 404);
    const octets = new Uint8Array(await data.arrayBuffer());
    const type = reconnaitre(octets);
    if (!type) throw new ErreurUtilisateur(refus);
    // On écrit les octets vérifiés, avec le type reconnu et non celui annoncé à l'envoi.
    const final = `${randomUUID()}.${type.extension}`;
    const envoi = await admin.storage
      .from(destination).upload(final, octets, { contentType: type.mime, cacheControl: CACHE });
    if (envoi.error) throw envoi.error;
    return final;
  } finally {
    await quarantaine.remove([chemin]);
  }
}

export async function enregistrerAudio(
  membre: Membre,
  admin: ClientAdmin,
  chemin: string,
  details: Details,
) {
  exigerRole(membre, "equipe");
  await exigerBrouillon(membre, details.oeuvreId);
  const final = await sortirDeQuarantaine(membre, admin, chemin, "brouillons", reconnaitreAudio,
    "Format refusé. Envoyez un enregistrement MP3 ou M4A, sans vidéo.");
  await inscrire(membre, admin, final, { ...details, type: "audio" });
}

export async function enregistrerPreuve(
  membre: Membre,
  admin: ClientAdmin,
  preuve: { mediaId: string; description: string; chemin?: string },
) {
  exigerRole(membre, "equipe");
  const { data: ancienne } = await membre.supabase
    .from("medias_autorisations").select("id, chemin_fichier").eq("media_id", preuve.mediaId).maybeSingle();

  const fichier = preuve.chemin
    ? await sortirDeQuarantaine(membre, admin, preuve.chemin, "autorisations", reconnaitrePreuve,
        "Format refusé. Envoyez un PDF, un JPEG ou un PNG.")
    : undefined;

  const valeurs = { description: preuve.description, ...(fichier && { chemin_fichier: fichier }) };
  const table = membre.supabase.from("medias_autorisations");
  const { data, error } = ancienne
    ? await table.update(valeurs).eq("id", ancienne.id).select("id")
    : await table.insert({ ...valeurs, media_id: preuve.mediaId }).select("id");

  // Zéro ligne : la RLS a filtré la mise à jour (fiche publiée, contributeur).
  if (error || !data?.length) {
    if (fichier) await admin.storage.from("autorisations").remove([fichier]);
    throw error ?? new ErreurUtilisateur("Vous n’avez pas le droit de modifier cette preuve.", 403);
  }
  if (fichier && ancienne?.chemin_fichier) {
    await admin.storage.from("autorisations").remove([ancienne.chemin_fichier]);
  }
}
