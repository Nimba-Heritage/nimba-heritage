/**
 * En-têtes de sécurité envoyés avec toutes les réponses.
 * Fonction pure, sans dépendance, pour être testée et utilisée par next.config.ts.
 */

type Options = {
  /** Origine du projet Supabase (ex. https://xxx.supabase.co), si elle est connue. */
  origineSupabase?: string;
  /** Vrai pendant `next dev` : React a alors besoin de eval pour ses messages d'erreur. */
  dev: boolean;
  /** Vrai sur Vercel, où tout est servi en HTTPS. */
  https: boolean;
  /** Code unique par requête, pour les pages dynamiques (connexion et administration). */
  nonce?: string;
};

const TUILES_OSM = "https://tile.openstreetmap.org";

export function construireCsp({ origineSupabase, dev, https, nonce }: Options): string {
  const supabase = origineSupabase ? [origineSupabase] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Les pages publiques sont statiques (ISR) : un nonce, unique par requête, est
    // impossible, et Next.js injecte des scripts en ligne. D'où 'unsafe-inline'.
    "script-src": [
      "'self'",
      ...(nonce ? [`'nonce-${nonce}'`, "'strict-dynamic'"] : ["'unsafe-inline'"]),
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:", ...supabase, TUILES_OSM],
    "media-src": ["'self'", "blob:", ...supabase],
    "connect-src": ["'self'", ...supabase],
    "font-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    ...(https ? { "upgrade-insecure-requests": [] } : {}),
  };
  return Object.entries(directives)
    .map(([nom, valeurs]) => [nom, ...valeurs].join(" "))
    .join("; ");
}

/**
 * En-têtes identiques pour toutes les pages. La CSP, elle, dépend de la page.
 * Tant que le site est sur une adresse vercel.app, il est en essai : les moteurs de recherche ne
 * doivent pas l'afficher. Avec un nom de domaine, la restriction disparaît au déploiement suivant.
 */
export function enTetesSecurite(domaine?: string): { key: string; value: string }[] {
  return [
    ...(domaine?.endsWith(".vercel.app") ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];
}
