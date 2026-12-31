import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    // `server-only` refuse de se charger hors de Next.js : on le remplace par un module vide.
    alias: { "server-only": fileURLToPath(new URL("./tests/vide.ts", import.meta.url)) },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
