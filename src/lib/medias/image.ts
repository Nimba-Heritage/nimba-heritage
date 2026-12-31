import sharp from "sharp";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { estImageAcceptee } from "./types-fichiers";

const COTE_MAX = 2000;

/** Convertit une photo en WebP sans métadonnées (position GPS, appareil, date). */
export async function convertirImage(octets: Uint8Array): Promise<Buffer> {
  // Vérifié avant sharp, qui sait aussi décoder SVG et d'autres formats interdits.
  if (!estImageAcceptee(octets)) {
    throw new ErreurUtilisateur("Format refusé. Envoyez une image JPEG, PNG ou WebP.");
  }
  try {
    return await sharp(octets, { limitInputPixels: 50_000_000, failOn: "error" })
      .rotate() // d'abord : l'orientation est une métadonnée, elle disparaît ensuite
      .resize({ width: COTE_MAX, height: COTE_MAX, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    throw new ErreurUtilisateur("Cette image est illisible ou abîmée.");
  }
}
