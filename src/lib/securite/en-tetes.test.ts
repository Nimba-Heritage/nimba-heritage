import { describe, expect, it } from "vitest";
import { construireCsp, enTetesSecurite } from "./en-tetes";

const supabase = "https://exemple.supabase.co";

describe("en-têtes de sécurité", () => {
  it("n'autorise jamais eval en production", () => {
    const csp = construireCsp({ origineSupabase: supabase, dev: false, https: true });
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("interdit l'affichage du site dans une iframe", () => {
    expect(construireCsp({ dev: false, https: true })).toContain("frame-ancestors 'none'");
  });

  it("limite les connexions au site et à Supabase", () => {
    const csp = construireCsp({ origineSupabase: supabase, dev: false, https: true });
    expect(csp).toContain(`connect-src 'self' ${supabase};`);
  });

  it("remplace 'unsafe-inline' par un nonce dans l'administration", () => {
    const scripts = construireCsp({ dev: false, https: true, nonce: "abc" })
      .split("; ")
      .find((d) => d.startsWith("script-src"));
    expect(scripts).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
  });

  it("cache le site aux moteurs de recherche pendant les essais seulement", () => {
    const indexation = (domaine?: string) => enTetesSecurite(domaine).find((e) => e.key === "X-Robots-Tag")?.value;
    expect(indexation("nimba-heritage.vercel.app")).toBe("noindex, nofollow");
    expect(indexation("exemple.org")).toBeUndefined();
  });

  it("envoie tous les en-têtes prévus", () => {
    const noms = enTetesSecurite().map((e) => e.key);
    expect(noms).toEqual(
      expect.arrayContaining([
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
