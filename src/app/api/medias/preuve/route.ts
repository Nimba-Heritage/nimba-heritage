import { z } from "zod";
import { routeEquipe } from "@/lib/auth/route";
import { enregistrerPreuve } from "@/lib/metier/medias";
import { clientAdmin } from "@/lib/supabase/admin";

const schema = z.object({
  mediaId: z.uuid(),
  description: z.string().trim().min(1).max(2000),
  chemin: z.string().max(100).optional(),
});

export const POST = routeEquipe(async (membre, requete) => {
  await enregistrerPreuve(membre, clientAdmin(), schema.parse(await requete.json()));
  return {};
});
