import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const admin = () =>
  createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });

/** Requête SQL sur la base locale, comme depuis le dashboard. */
export const sql = (requete: string) =>
  execFileSync("docker", ["exec", "-i", "supabase_db_nimba-heritage", "psql", "-U", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"], {
    input: requete, encoding: "utf8",
  }).trim();

/** Code TOTP (RFC 6238), comme le calcule une application d'authentification. */
export function totp(secret: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.replace(/=+$/, "")].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const cle = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const compteur = Buffer.alloc(8);
  compteur.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", cle).update(compteur).digest();
  const debut = h[19]! & 15;
  return String((h.readUInt32BE(debut) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export async function activer2fa(page: Page) {
  await page.getByRole("button", { name: "Afficher le QR code" }).click();
  await page.getByText("Je ne peux pas scanner").click();
  const secret = await page.locator("code").innerText();
  await expect(page.getByAltText(/QR code/)).toBeVisible();
  await page.getByLabel("Code à 6 chiffres").fill(totp(secret));
  await page.getByRole("button", { name: "Valider" }).click();
}
