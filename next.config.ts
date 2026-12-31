import type { NextConfig } from "next";
import { construireCsp, enTetesSecurite } from "./src/lib/securite/en-tetes";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : undefined;
const supabaseLocal = supabase !== undefined && ["127.0.0.1", "localhost"].includes(supabase.hostname);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Change à chaque build : voir src/lib/supabase/public.ts.
  env: { VERSION_BUILD: String(Date.now()) },
  // Pas de `cacheComponents` : les pages publiques utilisent l'ISR classique,
  // invalidée par revalidatePath('/', 'layout') (règles d'accès, section 6).
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: {
    // 10 minutes : une photo retirée ne doit pas rester en ligne plus longtemps.
    minimumCacheTTL: 600,
    // Les photos font 2000 pixels au plus. Peu de tailles = peu de conversions, limitées par
    // l'offre gratuite de Vercel.
    deviceSizes: [420, 640, 828, 1200, 2000],
    imageSizes: [160, 320],
    // Seuls les fichiers du bucket `publics` de notre projet Supabase sont acceptés.
    remotePatterns: supabase
      ? [new URL("/storage/v1/object/public/publics/**", supabase)]
      : [],
    // Uniquement avec Supabase en local, dont l'adresse est 127.0.0.1.
    dangerouslyAllowLocalIP: supabaseLocal,
  },
  async headers() {
    return [
      { source: "/(.*)", headers: enTetesSecurite(process.env.VERCEL_PROJECT_PRODUCTION_URL) },
      {
        // Connexion et administration reçoivent une CSP plus stricte dans src/proxy.ts.
        source: "/((?!admin|connexion|auth).*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: construireCsp({
              origineSupabase: supabase?.origin,
              dev: process.env.NODE_ENV === "development",
              https: process.env.VERCEL === "1",
            }),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
