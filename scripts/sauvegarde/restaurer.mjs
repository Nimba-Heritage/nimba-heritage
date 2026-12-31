// Restaure la dernière sauvegarde dans un projet Supabase VIDE, déjà migré.
// Voir docs/exploitation/sauvegardes.md. Refuse un projet qui contient déjà des comptes ou des fiches.
import { mkdirSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";
import { BUCKETS, executer, lancer, stockage, variable } from "./commun.mjs";

const TYPES = { ".webp": "image/webp", ".mp3": "audio/mpeg", ".m4a": "audio/mp4", ".pdf": "application/pdf",
  ".jpg": "image/jpeg", ".png": "image/png" };

await executer(async ({ dossier, rclone, destination }) => {
  const cle = variable("AGE_CLE_PRIVEE"); // chemin du fichier, pas la clé
  const dechiffrer = (fichier) => lancer("déchiffrement", "age", ["--decrypt", "-i", cle, fichier]);
  // L'adresse passe par l'environnement : elle n'apparaît pas dans la liste des programmes.
  const sql = (etape, requete) =>
    lancer(etape, "docker", ["run", "--rm", "-i", "--network", "host", "-e", "ADRESSE", "postgres:17-alpine",
      "sh", "-c", 'psql "$ADRESSE" -qAt -v ON_ERROR_STOP=1 --single-transaction'],
    { input: requete, env: { ...process.env, ADRESSE: variable("SUPABASE_DB_URL") } }).toString().trim();

  if (sql("lecture du projet cible", "select (select count(*) from auth.users) + (select count(*) from public.oeuvres)") !== "0") {
    throw new Error("refus : le projet cible contient déjà des données");
  }

  const archives = rclone("lecture du stockage", "lsf", `${destination}/base`).toString().split("\n").filter(Boolean).sort();
  const derniere = archives.at(-1);
  if (!derniere) throw new Error("échec : aucune sauvegarde trouvée");
  rclone("téléchargement de la base", "copy", `${destination}/base/${derniere}`, dossier);
  lancer("archive", "tar", ["-xzf", "-", "-C", dossier], { input: dechiffrer(join(dossier, derniere)) });

  // Les migrations ont créé les catégories avec d'autres identifiants : celles de l'export les remplacent.
  sql("import de la base", `truncate public.categories cascade;\n${readFileSync(join(dossier, "donnees.sql"), "utf8")}`);

  const inventaire = JSON.parse(readFileSync(join(dossier, "inventaire.json"), "utf8"));
  let total = 0;
  for (const nom of BUCKETS) {
    const local = join(dossier, "fichiers", nom);
    mkdirSync(local, { recursive: true });
    for (const fichier of inventaire[nom]) {
      rclone("téléchargement d'un fichier", "copy", `${destination}/fichiers/${nom}/${fichier}.age`, local);
      const { error } = await stockage().from(nom).upload(fichier, dechiffrer(join(local, `${fichier}.age`)), {
        contentType: TYPES[extname(fichier)], cacheControl: "600",
      });
      if (error) throw new Error("échec : écriture d'un fichier");
      total++;
    }
  }
  console.log(`Restauration de ${derniere} terminée : ${total} fichier(s).`);
});
