import "server-only";

function lire(nom: string, valeur: string | undefined): string {
  if (!valeur) throw new Error(`Variable d'environnement manquante : ${nom} (voir .env.example). En local : npm run env:local`);
  return valeur;
}

// Lues à l'appel et non au chargement : le build doit réussir sans secret.
export const env = {
  supabaseUrl: () => lire("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  clePublique: () =>
    lire("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  cleSecrete: () => lire("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY),
  secretCron: () => lire("CRON_SECRET", process.env.CRON_SECRET),
};
