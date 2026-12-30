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

  it("envoie tous les en-têtes prévus", () => {
    const noms = enTetesSecurite({ dev: false, https: true }).map((e) => e.key);
    expect(noms).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
