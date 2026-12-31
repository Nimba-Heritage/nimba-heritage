import { execFileSync } from "node:child_process";
import { defineConfig, devices } from "@playwright/test";

// Les clés viennent de la base locale en cours d'exécution : aucun secret n'est écrit.
const statut = execFileSync("npx", ["supabase", "status", "-o", "env"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const cle = (nom: string) => statut.match(new RegExp(`^${nom}="?([^"\\n]+)`, "m"))?.[1] ?? "";

const PORT = 3100;
export const environnement = {
  NEXT_PUBLIC_SUPABASE_URL: cle("API_URL"),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: cle("PUBLISHABLE_KEY"),
  SUPABASE_SECRET_KEY: cle("SECRET_KEY"),
  CRON_SECRET: "secret-de-test-local",
};
if (!environnement.NEXT_PUBLIC_SUPABASE_URL.startsWith("http://127.0.0.1")) {
  throw new Error("Ces tests ne s'exécutent que sur la base locale : lancez `npx supabase start`.");
}
Object.assign(process.env, environnement);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 20_000,
  retries: 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, actionTimeout: 7_000, trace: "retain-on-failure", ...devices["Pixel 7"], channel: "chrome" },
  webServer: {
    command: `npm run build && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 120_000,
    env: environnement,
  },
});
