import { describe, expect, it, vi } from "vitest";
import type { ClientAdmin } from "@/lib/supabase/admin";
import { purgerQuarantaine } from "./purge";

const maintenant = Date.parse("2027-01-10T03:00:00Z");

function faux(fichiers: Record<string, string>) {
  const remove = vi.fn(async (chemins: string[]) => ({ data: chemins, error: null }));
  const list = async (dossier: string) => ({
    error: null,
    data: dossier === "" ? [{ name: "membre", created_at: null }]
      : Object.entries(fichiers).map(([name, created_at]) => ({ name, created_at })),
  });
  return { remove, admin: { storage: { from: () => ({ list, remove }) } } as unknown as ClientAdmin };
}

describe("purge de la quarantaine", () => {
  it("supprime après 24 heures, jamais avant", async () => {
    const { admin, remove } = faux({ vieux: "2027-01-09T02:59:00Z", recent: "2027-01-09T03:01:00Z" });
    expect(await purgerQuarantaine(admin, maintenant)).toBe(1);
    expect(remove).toHaveBeenCalledExactlyOnceWith(["membre/vieux"]);
  });

  it("n'appelle pas la suppression quand il n'y a rien à faire", async () => {
    const { admin, remove } = faux({ recent: "2027-01-10T01:00:00Z" });
    expect(await purgerQuarantaine(admin, maintenant)).toBe(0);
    expect(remove).not.toHaveBeenCalled();
  });
});
