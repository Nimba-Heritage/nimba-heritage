/** Envois depuis le navigateur. Le serveur revérifie tout : ces contrôles servent au confort. */

const COTE_MAX = 2000;
const TAILLE_MAX = 50 * 1024 * 1024;

async function appeler(url: string, corps: BodyInit): Promise<Record<string, string>> {
  const reponse = await fetch(url, {
    method: "POST",
    body: corps,
    headers: typeof corps === "string" ? { "Content-Type": "application/json" } : undefined,
  });
  const resultat = await reponse.json().catch(() => ({}));
  if (!reponse.ok) throw new Error(resultat.message ?? "L’envoi a échoué. Réessayez.");
  return resultat;
}

/** Réduit la photo avant l'envoi : plus rapide en 3G, et Vercel limite une requête à 4,5 Mo. */
async function reduire(fichier: File): Promise<Blob> {
  const image = await createImageBitmap(fichier, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("Format refusé. Exportez la photo en JPEG, PNG ou WebP.");
  });
  const echelle = Math.min(1, COTE_MAX / Math.max(image.width, image.height));
  const toile = document.createElement("canvas");
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  const contexte = toile.getContext("2d")!;
  contexte.fillStyle = "#ffffff"; // le JPEG n'a pas de transparence
  contexte.fillRect(0, 0, toile.width, toile.height);
  contexte.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  return new Promise((resoudre, rejeter) =>
    toile.toBlob((b) => (b ? resoudre(b) : rejeter(new Error("Image illisible."))), "image/jpeg", 0.88),
  );
}

export async function envoyerImage(fichier: File, champs: Record<string, string>) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type)) {
    throw new Error("Format refusé. Envoyez une photo JPEG, PNG ou WebP.");
  }
  const donnees = new FormData();
  for (const [cle, valeur] of Object.entries(champs)) donnees.set(cle, valeur);
  donnees.set("fichier", await reduire(fichier), "photo.jpg");
  await appeler("/api/medias/image", donnees);
}

/** Dépose un fichier en quarantaine et renvoie son chemin. */
async function deposer(fichier: File, type: string): Promise<string> {
  if (fichier.size > TAILLE_MAX) throw new Error("Fichier trop lourd : 50 Mo au maximum.");
  const { url, chemin } = await appeler("/api/medias/envoi", "{}");
  const depot = await fetch(url!, { method: "PUT", body: fichier, headers: { "Content-Type": type } });
  if (!depot.ok) throw new Error("L’envoi a échoué. Vérifiez votre connexion.");
  return chemin!;
}

export async function envoyerAudio(fichier: File, champs: Record<string, string>) {
  const type = fichier.name.toLowerCase().endsWith(".mp3") ? "audio/mpeg" : "audio/mp4";
  const chemin = await deposer(fichier, type);
  await appeler("/api/medias/audio", JSON.stringify({ ...champs, chemin }));
}

export async function envoyerPreuve(fichier: File | null, champs: Record<string, string>) {
  const chemin = fichier ? await deposer(fichier, fichier.type) : undefined;
  await appeler("/api/medias/preuve", JSON.stringify({ ...champs, chemin }));
}
