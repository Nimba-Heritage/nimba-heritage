import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

vi.mock("@/lib/supabase/admin", () => ({ clientAdmin: () => ({}) }));
vi.mock("@/lib/metier/purge", () => ({ purgerQuarantaine: async () => 3 }));
afterEach(() => vi.unstubAllEnvs());

const appeler = (authorization?: string) =>
  GET(new Request("http://localhost/api/cron/purge-quarantaine", { headers: authorization ? { authorization } : {} }));

it("refuse sans le bon secret", async () => {
  vi.stubEnv("CRON_SECRET", "secret-de-test");
  for (const essai of [undefined, "", "Bearer ", "Bearer mauvais", "secret-de-test"]) {
    expect((await appeler(essai)).status).toBe(401);
  }
  const accepte = await appeler("Bearer secret-de-test");
  expect([accepte.status, await accepte.json()]).toEqual([200, { supprimes: 3 }]);
});

it("reste fermée si le secret n'est pas configuré", async () => {
  vi.stubEnv("CRON_SECRET", "");
  await expect(appeler("Bearer ")).rejects.toThrow("CRON_SECRET");
  await expect(appeler("Bearer undefined")).rejects.toThrow("CRON_SECRET");
});
