import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

export const BUCKETS = ["brouillons", "publics", "autorisations"];

export function variable(nom) {
  const valeur = process.env[nom];
  if (!valeur) throw new Error(`variable manquante : ${nom}`);
  return valeur;
}

/**
 * Lance un programme et renvoie sa sortie. En cas d'échec, seuls l'étape et le code sont affichés :
 * le message d'origine peut contenir une adresse, un mot de passe ou des données.
 */
export function lancer(etape, programme, arguments_, options = {}) {
  const { status, stdout } = spawnSync(programme, arguments_, {
    maxBuffer: 1024 ** 3, stdio: ["pipe", "pipe", "ignore"], ...options,
  });
  if (status !== 0) throw new Error(`échec : ${etape} (code ${status ?? "programme introuvable"})`);
  return stdout;
}

export const stockage = () =>
  createClient(variable("SUPABASE_URL"), variable("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage;

/** Exécute le travail dans un dossier temporaire, toujours effacé à la fin. */
export async function executer(travail) {
  const dossier = mkdtempSync(join(tmpdir(), "nimba-"));
  try {
    const configuration = join(dossier, "rclone.conf");
    writeFileSync(configuration, variable("CONFIGURATION_RCLONE"), { mode: 0o600 });
    const rclone = (etape, ...arguments_) => lancer(etape, "rclone", ["--config", configuration, ...arguments_]);
    await travail({ dossier, rclone, destination: variable("DESTINATION").replace(/\/+$/, "") });
  } catch (erreur) {
    console.error(erreur instanceof Error ? erreur.message : "échec inconnu");
    process.exitCode = 1;
  } finally {
    rmSync(dossier, { recursive: true, force: true });
  }
}
