/**
 * Adresse publique du site. Vercel fournit VERCEL_PROJECT_PRODUCTION_URL ;
 * en local, on utilise le serveur de développement.
 */
export function urlSite(): URL {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(production ? `https://${production}` : "http://localhost:3000");
}
