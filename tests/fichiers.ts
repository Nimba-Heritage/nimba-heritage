/** Petits fichiers fabriqués pour les tests. */

const boite = (type: string, contenu: Buffer) => {
  const taille = Buffer.alloc(4);
  taille.writeUInt32BE(contenu.length + 8);
  return Buffer.concat([taille, Buffer.from(type, "latin1"), contenu]);
};

const piste = (type: "soun" | "vide") =>
  boite("trak", boite("mdia", boite("hdlr", Buffer.concat([Buffer.alloc(8), Buffer.from(type), Buffer.alloc(13)]))));

const mp4 = (marque: string, ...pistes: Buffer[]) =>
  Buffer.concat([
    boite("ftyp", Buffer.from(`${marque}\0\0\0\0`, "latin1")),
    boite("mdat", Buffer.alloc(64)),
    boite("moov", Buffer.concat(pistes)),
  ]);

export const m4a = mp4("M4A ", piste("soun"));
export const video = mp4("isom", piste("vide"), piste("soun"));
export const heic = boite("ftyp", Buffer.from("heic\0\0\0\0mif1heic", "latin1"));
export const mp3 = Buffer.concat([Buffer.from("ID3\x04\0\0\0\0\0\0", "latin1"), Buffer.alloc(200)]);
export const pdf = Buffer.from("%PDF-1.4\n% exemple fictif\n%%EOF\n");
export const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
