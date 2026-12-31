import "server-only";
import { createClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import type { Database } from "./types";

/**
 * Client sans session, donc avec les seuls droits d'un visiteur. Permet les pages statiques.
 * Next.js conserve les réponses de la base d'un build à l'autre. L'en-tête fait partie de la clé
 * de ce cache : sans lui, une fiche dépubliée pourrait réapparaître après un déploiement.
 */
export const clientPublic = () =>
  createClient<Database>(env.supabaseUrl(), env.clePublique(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-version-build": process.env.VERSION_BUILD ?? "" } },
  });

export const urlMedia = (chemin: string) => `${env.supabaseUrl()}/storage/v1/object/public/publics/${chemin}`;
