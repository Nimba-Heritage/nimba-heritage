import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { construireCsp } from "@/lib/securite/en-tetes";
import { optionsCookies } from "@/lib/supabase/cookies";

/**
 * Renouvelle la session, pose la CSP avec nonce et redirige les visiteurs.
 * Confort seulement : chaque page, action et route revérifie les droits, et la base aussi.
 */
export async function proxy(requete: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const nonce = crypto.randomUUID();
  const csp = construireCsp({
    origineSupabase: new URL(url).origin,
    dev: process.env.NODE_ENV === "development",
    https: process.env.VERCEL === "1",
    nonce,
  });

  const continuer = () => {
    const enTetes = new Headers(requete.headers);
    enTetes.set("Content-Security-Policy", csp); // Next.js y lit le nonce
    return NextResponse.next({ request: { headers: enTetes } });
  };
  let reponse = continuer();

  const supabase = createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: optionsCookies,
    cookies: {
      getAll: () => requete.cookies.getAll(),
      setAll: (aEcrire, enTetes) => {
        for (const { name, value } of aEcrire) requete.cookies.set(name, value);
        reponse = continuer();
        for (const { name, value, options } of aEcrire) reponse.cookies.set(name, value, options);
        for (const [cle, valeur] of Object.entries(enTetes)) reponse.headers.set(cle, valeur);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();

  if (requete.nextUrl.pathname.startsWith("/admin") && data?.claims.aal !== "aal2") {
    const destination = data ? "/connexion/verification" : "/connexion";
    const redirection = NextResponse.redirect(new URL(destination, requete.url));
    for (const cookie of reponse.cookies.getAll()) redirection.cookies.set(cookie);
    return redirection;
  }

  reponse.headers.set("Content-Security-Policy", csp);
  return reponse;
}

export const config = {
  matcher: ["/admin/:path*", "/connexion/:path*", "/auth/:path*", "/api/medias/:path*"],
};
