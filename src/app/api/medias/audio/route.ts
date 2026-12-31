import { z } from "zod";
import { routeEquipe } from "@/lib/auth/route";
import { enregistrerAudio } from "@/lib/metier/medias";
import { clientAdmin } from "@/lib/supabase/admin";

const schema = z.object({
  chemin: z.string().max(100),
  oeuvreId: z.uuid(),
  legende: z.string().trim().max(500).default(""),
  accord: z.string().trim().max(2000).default(""),
});

export const POST = routeEquipe(async (membre, requete) => {
  const { chemin, ...details } = schema.parse(await requete.json());
  await enregistrerAudio(membre, clientAdmin(), chemin, details);
  return {};
});
