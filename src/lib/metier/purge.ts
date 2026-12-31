import "server-only";
import type { ClientAdmin } from "@/lib/supabase/admin";

const DELAI = 24 * 60 * 60 * 1000;

/** Supprime les fichiers restés plus de 24 heures en quarantaine (envois abandonnés). */
export async function purgerQuarantaine(admin: ClientAdmin, maintenant = Date.now()): Promise<number> {
  const quarantaine = admin.storage.from("quarantaine");
  const lister = async (dossier: string) => {
    const { data, error } = await quarantaine.list(dossier, { limit: 1000 });
    if (error) throw error;
    return data;
  };
  let total = 0;
  // Un dossier par membre. Au-delà de 1000 fichiers, la suite part la nuit suivante.
  for (const dossier of await lister("")) {
    const anciens = (await lister(dossier.name))
      .filter((f) => f.created_at && maintenant - Date.parse(f.created_at) > DELAI)
      .map((f) => `${dossier.name}/${f.name}`);
    if (anciens.length === 0) continue;
    const { data, error } = await quarantaine.remove(anciens);
    if (error) throw error;
    total += data.length;
  }
  return total;
}
