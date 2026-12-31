import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Database } from "./types";

/**
 * Client de la clé secrète. Trois usages seulement : comptes, fichiers vérifiés, copie de fichiers.
 * La base lui refuse les tables. La RLS ne protège pas le reste : l'appelant doit avoir vérifié
 * le rôle et la double authentification (voir `exigerRole`).
 */
export function clientAdmin() {
  return createClient<Database>(env.supabaseUrl(), env.cleSecrete(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export type ClientAdmin = ReturnType<typeof clientAdmin>;
