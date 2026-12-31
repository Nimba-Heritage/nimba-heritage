/**
 * Reconnaît un fichier à son contenu. Le nom et le type annoncés par le navigateur sont choisis
 * par l'expéditeur : ils ne prouvent rien.
 */

const ascii = (octets: Uint8Array, debut: number, fin: number) =>
  String.fromCharCode(...octets.subarray(debut, fin));

const commencePar = (octets: Uint8Array, signature: number[]) =>
  signature.every((valeur, i) => octets[i] === valeur);

const estJpeg = (o: Uint8Array) => commencePar(o, [0xff, 0xd8, 0xff]);
const estPng = (o: Uint8Array) => commencePar(o, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const estWebp = (o: Uint8Array) => ascii(o, 0, 4) === "RIFF" && ascii(o, 8, 12) === "WEBP";
const estPdf = (o: Uint8Array) => ascii(o, 0, 5) === "%PDF-";

function estMp3(o: Uint8Array): boolean {
  if (ascii(o, 0, 3) === "ID3") return true;
  if (o.length < 4 || o[0] !== 0xff || (o[1]! & 0xe0) !== 0xe0) return false;
  const version = (o[1]! >> 3) & 3;
  const couche = (o[1]! >> 1) & 3;
  const debit = o[2]! >> 4;
  const frequence = (o[2]! >> 2) & 3;
  // Couche 1 = « Layer III ». Les autres valeurs exclues sont réservées par la norme.
  return version !== 1 && couche === 1 && debit !== 0 && debit !== 15 && frequence !== 3;
}

/**
 * Un MP4 vidéo et un HEIC commencent aussi par une boîte ftyp. On exige donc une boîte moov avec
 * une piste son et aucune piste vidéo : une vidéo peut contenir la position GPS.
 */
function estM4a(o: Uint8Array): boolean {
  if (ascii(o, 4, 8) !== "ftyp") return false;
  const vue = new DataView(o.buffer, o.byteOffset, o.byteLength);
  let position = 0;
  while (position + 8 <= o.length) {
    let taille = vue.getUint32(position);
    if (taille === 1 && position + 16 <= o.length) taille = Number(vue.getBigUint64(position + 8));
    if (taille === 0) taille = o.length - position;
    if (taille < 8) return false;
    if (ascii(o, position + 4, position + 8) === "moov") {
      const pistes = typesDePistes(o.subarray(position, position + taille));
      return pistes.includes("soun") && !pistes.includes("vide");
    }
    position += taille;
  }
  return false;
}

function typesDePistes(moov: Uint8Array): string[] {
  const texte = Buffer.from(moov.buffer, moov.byteOffset, moov.byteLength);
  const types: string[] = [];
  for (let i = texte.indexOf("hdlr"); i !== -1; i = texte.indexOf("hdlr", i + 4)) {
    // hdlr (4), version et drapeaux (4), champ réservé (4), puis le type de piste
    types.push(ascii(moov, i + 12, i + 16));
  }
  return types;
}

export type TypeReconnu = { extension: string; mime: string };

export const estImageAcceptee = (o: Uint8Array) => estJpeg(o) || estPng(o) || estWebp(o);

export function reconnaitreAudio(o: Uint8Array): TypeReconnu | null {
  if (estMp3(o)) return { extension: "mp3", mime: "audio/mpeg" };
  if (estM4a(o)) return { extension: "m4a", mime: "audio/mp4" };
  return null;
}

export function reconnaitrePreuve(o: Uint8Array): TypeReconnu | null {
  if (estPdf(o)) return { extension: "pdf", mime: "application/pdf" };
  if (estJpeg(o)) return { extension: "jpg", mime: "image/jpeg" };
  if (estPng(o)) return { extension: "png", mime: "image/png" };
  return null;
}
