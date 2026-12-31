import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import { optionsCookies } from "./cookies";
import type { Database } from "./types";

/** Client qui agit avec la session du membre : la RLS s'applique et le journal connaît l'auteur. */
export async function clientSession() {
  const magasin = await cookies();
  return createServerClient<Database>(env.supabaseUrl(), env.clePublique(), {
    cookieOptions: optionsCookies,
    cookies: {
      getAll: () => magasin.getAll(),
      setAll: (aEcrire) => {
        try {
          for (const { name, value, options } of aEcrire) magasin.set(name, value, options);
        } catch {
          // Un composant serveur ne peut pas écrire de cookie : proxy.ts s'en charge.
        }
      },
    },
  });
}

export type ClientSession = Awaited<ReturnType<typeof clientSession>>;
