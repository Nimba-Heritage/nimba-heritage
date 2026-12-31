// Sauvegarde chiffrée de la base et des fichiers (règles d'accès, section 9).
// N'affiche aucun contenu, nom de fichier ni adresse : les journaux GitHub sont publics.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BUCKETS, executer, lancer, stockage, variable } from "./commun.mjs";

// Sessions et jetons temporaires : inutiles à une restauration, sensibles en cas de fuite.
const SANS = ["audit_log_entries", "refresh_tokens", "sessions", "mfa_amr_claims", "mfa_challenges", "flow_state",
  "one_time_tokens", "instances"].map((table) => `auth.${table}`).join(",");

async function listerFichiers(bucket) {
  const noms = [];
  for (let debut = 0; ; debut += 1000) {
    const { data, error } = await bucket.list("", { limit: 1000, offset: debut, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error("échec : liste des fichiers");
    if (data.some((f) => f.id === null)) throw new Error("échec : dossier inattendu dans un bucket");
    noms.push(...data.map((f) => f.name));
    if (data.length < 1000) return noms;
  }
}

await executer(async ({ dossier, rclone, destination }) => {
  const destinataires = join(dossier, "destinataires.txt");
  writeFileSync(destinataires, variable("AGE_RECIPIENTS"));
  const chiffrer = (contenu, sortie) =>
    lancer("chiffrement", "age", ["--encrypt", "-R", destinataires, "-o", sortie], { input: contenu });

  // 1. La base d'abord : tout fichier cité par l'export est ensuite présent dans la liste.
  const exporter = (nom, ...options) =>
    lancer(`export de la base (${nom})`, "npx", ["supabase", "db", "dump", `--remote=${variable("SUPABASE_DB_URL")}`,
      "--file", join(dossier, nom), ...options]);
  exporter("structure.sql");
  exporter("donnees.sql", "--data-only", "--use-copy", "--schema", "public,auth", "--exclude", SANS);
  if (!readFileSync(join(dossier, "donnees.sql"), "utf8").includes('"public"."categories"')) {
    throw new Error("échec : export de la base incomplet");
  }

  // 2. Les fichiers ne changent jamais (nom UUID unique) : seuls les nouveaux sont copiés.
  const envoi = join(dossier, "envoi");
  const inventaire = {};
  let nouveaux = 0;
  rclone("création du dossier distant", "mkdir", `${destination}/fichiers`);
  const dejaCopies = new Set(
    rclone("lecture du stockage", "lsf", "-R", "--files-only", `${destination}/fichiers`).toString().split("\n"));
  for (const nom of BUCKETS) {
    mkdirSync(join(envoi, nom), { recursive: true });
    const bucket = stockage().from(nom);
    inventaire[nom] = await listerFichiers(bucket);
    for (const fichier of inventaire[nom]) {
      if (dejaCopies.has(`${nom}/${fichier}.age`)) continue;
      const { data, error } = await bucket.download(fichier);
      if (error) throw new Error("échec : lecture d'un fichier");
      chiffrer(Buffer.from(await data.arrayBuffer()), join(envoi, nom, `${fichier}.age`));
      nouveaux++;
    }
  }
  rclone("envoi des fichiers", "copy", envoi, `${destination}/fichiers`);

  // 3. L'archive de la base part en dernier : si elle existe, la sauvegarde est complète.
  writeFileSync(join(dossier, "inventaire.json"), JSON.stringify(inventaire));
  const archive = lancer("archive", "tar", ["-czf", "-", "-C", dossier, "structure.sql", "donnees.sql", "inventaire.json"]);
  const nomArchive = `${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.tar.gz.age`;
  chiffrer(archive, join(dossier, nomArchive));
  rclone("envoi de la base", "copy", join(dossier, nomArchive), `${destination}/base`);

  const total = Object.values(inventaire).flat().length;
  console.log(`Sauvegarde terminée : base exportée, ${total} fichier(s) dont ${nouveaux} nouveau(x).`);
});
