import { z } from "zod";
import { routeEquipe } from "@/lib/auth/route";
import { ErreurUtilisateur } from "@/lib/erreurs";
import { enregistrerImage } from "@/lib/metier/medias";
import { clientAdmin } from "@/lib/supabase/admin";

const TAILLE_MAX = 4.5 * 1024 * 1024;

const schema = z.object({
  oeuvreId: z.uuid(),
  texteAlt: z.string().trim().min(1).max(500),
  legende: z.string().trim().max(500).default(""),
  accord: z.string().trim().max(2000).default(""),
  fichier: z.instanceof(File),
});

export const POST = routeEquipe(async (membre, requete) => {
  if (Number(requete.headers.get("content-length")) > TAILLE_MAX) {
    throw new ErreurUtilisateur("Photo trop lourde.", 413);
  }
  const { fichier, ...details } = schema.parse(Object.fromEntries(await requete.formData()));
  await enregistrerImage(membre, clientAdmin(), new Uint8Array(await fichier.arrayBuffer()), details);
  return {};
});
