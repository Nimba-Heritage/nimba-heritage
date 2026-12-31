/**
 * Le navigateur n'utilise jamais Supabase directement : la session reste dans des cookies
 * httpOnly, illisibles pour un script injecté dans la page.
 */
export const optionsCookies = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.VERCEL === "1",
  path: "/",
} as const;
