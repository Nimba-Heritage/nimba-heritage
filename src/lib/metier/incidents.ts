import "server-only";
import { z } from "zod";
import { exigerRole, type Membre } from "@/lib/auth/membre";
import type { ClientAdmin } from "@/lib/supabase/admin";

const details = z.object({ chemins: z.array(z.string()) });

export type Reste = { oeuvreId: string; chemin: string };

/**
 * Fichiers dont la suppression a échoué et qui sont toujours en ligne. Le journal ne se modifie
 * pas : l'alerte disparaît quand le fichier n'existe plus.
 */
export async function fichiersEncoreEnLigne(membre: Membre, admin: ClientAdmin): Promise<Reste[]> {
  exigerRole(membre, "admin");
  const { data, error } = await membre.supabase
    .from("journal_securite")
    .select("cible_id, details")
    .eq("action", "echec_suppression_fichier")
    .order("horodatage", { ascending: false })
    .limit(50);
  if (error) throw error;
  const candidats = data.flatMap((entree) => {
    const lu = details.safeParse(entree.details);
    return lu.success && entree.cible_id
      ? lu.data.chemins.map((chemin) => ({ oeuvreId: entree.cible_id!, chemin }))
      : [];
  });
  const presents = await Promise.all(
    candidats.map(async (c) => (await admin.storage.from("publics").exists(c.chemin)).data),
  );
  return candidats.filter((_, i) => presents[i]);
}
