// Crée .env.local avec les clés de la base Supabase locale (jamais celles de la production).
// Usage : npm run env:local, après `npx supabase start`. N'affiche aucune clé et n'écrase rien.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const racine = fileURLToPath(new URL("..", import.meta.url));

function arreter(message) {
  console.error(message);
  process.exit(1);
}

let statut = "";
try {
  statut = execFileSync("npx", ["supabase", "status", "-o", "env"], {
    cwd: racine, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
  });
} catch {
  arreter("La base locale ne répond pas. Ouvrez Docker, puis lancez : npx supabase start");
}

const lire = (nom) =>
  statut.match(new RegExp(`^${nom}="?([^"\\n]+)`, "m"))?.[1] ?? arreter(`Valeur introuvable : ${nom}`);

const contenu = `NEXT_PUBLIC_SUPABASE_URL=${lire("API_URL")}
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${lire("PUBLISHABLE_KEY")}
SUPABASE_SECRET_KEY=${lire("SECRET_KEY")}
CRON_SECRET=${randomBytes(32).toString("hex")}
`;

try {
  writeFileSync(".env.local", contenu, { flag: "wx", mode: 0o600 });
  console.log(".env.local créé pour la base locale. Relancez : npm run dev");
} catch (erreur) {
  arreter(erreur.code === "EEXIST" ? ".env.local existe déjà : il n'a pas été modifié." : erreur.message);
}
