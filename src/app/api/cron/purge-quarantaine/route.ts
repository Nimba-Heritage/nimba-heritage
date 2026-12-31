import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { purgerQuarantaine } from "@/lib/metier/purge";
import { clientAdmin } from "@/lib/supabase/admin";

const empreinte = (texte: string) => createHash("sha256").update(texte).digest();

/** Appelée chaque nuit par Vercel, qui envoie CRON_SECRET dans l'en-tête Authorization. */
export async function GET(requete: Request) {
  const recu = requete.headers.get("authorization") ?? "";
  // Comparaison à durée constante : le temps de réponse n'aide pas à deviner le secret.
  if (!timingSafeEqual(empreinte(recu), empreinte(`Bearer ${env.secretCron()}`))) {
    return Response.json({ message: "Accès refusé." }, { status: 401 });
  }
  return Response.json({ supprimes: await purgerQuarantaine(clientAdmin()) });
}
