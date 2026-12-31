// Génère les images dérivées du logo : monogramme, favicon, icône Apple, image Open Graph.
// Usage : npm run logos (le logo d'origine reste hors du dépôt, dans docs/sources/).
import sharp from "sharp";

const SOURCE = "docs/sources/logo-nimba-heritage.png";
const FOND = "#fafbf6"; // couleur de fond mesurée dans le logo
// Zone du monogramme « NH » et de la montagne, en pixels du logo 1280 × 904.
const MONOGRAMME = { left: 368, top: 172, width: 518, height: 348 };

const monogramme = () => sharp(SOURCE).extract(MONOGRAMME);

/** Monogramme centré dans un carré, avec une marge. */
async function carre(taille, marge) {
  const interieur = Math.round(taille * (1 - 2 * marge));
  const image = await monogramme()
    .resize({ width: interieur, height: interieur, fit: "contain", background: FOND })
    .toBuffer();
  return sharp({ create: { width: taille, height: taille, channels: 3, background: FOND } })
    .composite([{ input: image, gravity: "centre" }])
    .png({ palette: true });
}

await Promise.all([
  monogramme().resize({ width: 192 }).webp({ quality: 88 }).toFile("public/monogramme.webp"),
  carre(96, 0.02).then((i) => i.toFile("src/app/icon.png")),
  carre(180, 0.08).then((i) => i.toFile("src/app/apple-icon.png")),
  sharp(SOURCE)
    .extract({ left: 200, top: 140, width: 880, height: 620 })
    .resize({ width: 1200, height: 630, fit: "contain", background: FOND })
    .png({ palette: true })
    .toFile("src/app/opengraph-image.png"),
]);
