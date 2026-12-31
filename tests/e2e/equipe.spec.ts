import { expect, test, type APIRequestContext, type BrowserContext, type Page } from "@playwright/test";
import sharp from "sharp";
import * as fichiers from "../fichiers";
import { activer2fa, admin, sql } from "./outils";

const suffixe = Date.now();
const motDePasse = "phrase-de-test-locale-42";
const emailAdmin = `admin-${suffixe}@exemple.test`;
const emailContributeur = `contributeur-${suffixe}@exemple.test`;
const titre = `[EXEMPLE] Balafon ${suffixe}`;

test.describe.configure({ mode: "serial" });

let contexteAdmin: BrowserContext;
let contexteContributeur: BrowserContext;
let pageAdmin: Page;
let page: Page;
let lien: string;
let fiche: string;
let slug: string;
const violationsCsp: string[] = [];

test.beforeAll(async ({ browser }) => {
  const { data, error } = await admin().auth.admin.createUser({ email: emailAdmin, password: motDePasse, email_confirm: true });
  if (error) throw error;
  sql(`update public.profils set role = 'admin', nom_complet = 'Admin Test' where id = '${data.user.id}'`);
  contexteAdmin = await browser.newContext();
  contexteContributeur = await browser.newContext();
  pageAdmin = await contexteAdmin.newPage();
  page = await contexteContributeur.newPage();
  for (const p of [pageAdmin, page]) {
    p.on("console", (m) => { if (/content security policy/i.test(m.text())) violationsCsp.push(m.text()); });
    p.on("dialog", (d) => d.accept());
  }
});
test.afterAll(async () => { await contexteAdmin?.close(); await contexteContributeur?.close(); });

test("sans session, l'administration est fermée", async ({ request }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/connexion$/);
  const reponse = await request.post("/api/medias/envoi", { headers: { Origin: "http://localhost:3100" } });
  expect(reponse.status()).toBe(401);
});

test("l'administrateur se connecte et doit activer la 2FA", async () => {
  await pageAdmin.goto("/connexion");
  await pageAdmin.getByLabel("Adresse e-mail").fill(emailAdmin);
  await pageAdmin.getByLabel("Mot de passe").fill("mauvais-mot-de-passe");
  await pageAdmin.getByRole("button", { name: "Se connecter" }).click();
  await expect(pageAdmin.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();

  await pageAdmin.getByLabel("Mot de passe").fill(motDePasse);
  await pageAdmin.getByRole("button", { name: "Se connecter" }).click();
  await expect(pageAdmin).toHaveURL(/verification/);
  await pageAdmin.goto("/admin"); // mot de passe seul : refusé
  await expect(pageAdmin).toHaveURL(/verification/);
  await activer2fa(pageAdmin);
  await expect(pageAdmin.getByRole("heading", { name: "Bonjour Admin Test" })).toBeVisible();
});

test("la session est illisible en JavaScript et la CSP est stricte", async () => {
  expect(await pageAdmin.evaluate(() => document.cookie)).not.toContain("sb-");
  const session = (await contexteAdmin.cookies()).filter((c) => c.name.startsWith("sb-"));
  expect(session.length).toBeGreaterThan(0);
  expect(session.every((c) => c.httpOnly && c.sameSite === "Lax")).toBe(true);
  const reponse = await pageAdmin.goto("/admin");
  const scripts = reponse!.headers()["content-security-policy"]!.split("; ").find((d) => d.startsWith("script-src"))!;
  expect(scripts).toContain("'nonce-");
  expect(scripts).not.toContain("unsafe-inline");
});

test("l'administrateur invite un membre", async () => {
  await pageAdmin.goto("/admin/equipe");
  await pageAdmin.getByLabel("Nom complet").fill("Contributeur Test");
  await pageAdmin.getByLabel("Adresse e-mail").fill(emailContributeur);
  await pageAdmin.getByRole("button", { name: "Créer l’invitation" }).click();
  lien = await pageAdmin.getByLabel("Lien à transmettre").inputValue();
  expect(new URL(lien).search).toBe(""); // le jeton n'est que dans le fragment
  const jeton = new URLSearchParams(new URL(lien).hash.slice(1)).get("jeton")!;
  expect(sql(`select count(*) from public.journal_securite where details::text like '%${jeton}%'`)).toBe("0");
  await pageAdmin.reload();
  await expect(pageAdmin.getByLabel("Lien à transmettre")).toHaveCount(0);
});

test("ouvrir le lien ne le consomme pas, l'utiliser ne marche qu'une fois", async () => {
  const chemin = new URL(lien).pathname + new URL(lien).hash;
  await page.goto(chemin); // ce que ferait l'aperçu d'une messagerie
  await page.goto("about:blank");
  await page.goto(chemin);
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page).toHaveURL(/mot-de-passe/);

  const intrus = await contexteAdmin.browser()!.newContext();
  const autre = await intrus.newPage();
  await autre.goto(chemin);
  await autre.getByRole("button", { name: "Continuer" }).click();
  await expect(autre.getByText(/a expiré ou a déjà servi/)).toBeVisible();
  await intrus.close();
});

test("le membre protège son compte, puis attend l'appel", async () => {
  await page.getByLabel("Nouveau mot de passe").fill(motDePasse);
  await page.getByLabel("Le même mot de passe").fill(motDePasse);
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await activer2fa(page);
  await expect(page.getByRole("heading", { name: "Compte en attente" })).toBeVisible();
  await page.goto("/admin/fiches");
  await expect(page).toHaveURL(/attente/);
});

test("l'administrateur attribue le rôle après l'appel", async () => {
  await pageAdmin.goto("/admin/equipe");
  const carte = pageAdmin.getByRole("listitem").filter({ hasText: emailContributeur });
  await carte.getByText("Gérer ce compte").click();
  await carte.getByLabel(/Appel de confirmation/).check();
  await carte.getByRole("button", { name: "Attribuer le rôle" }).click();
  await expect(carte.getByText("Contributeur", { exact: true })).toBeVisible();
});

test("le contributeur crée une fiche, une photo et un enregistrement", async () => {
  await page.goto("/admin/fiches/nouvelle");
  await page.getByLabel("Titre").fill(titre);
  await page.getByLabel("Catégorie").selectOption({ label: "Instruments et musique" });
  await page.getByLabel("Description").fill("Texte fictif.");
  await page.getByRole("button", { name: "Créer le brouillon" }).click();
  await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  fiche = page.url().split("/").pop()!;

  const photo = await sharp({ create: { width: 2600, height: 1300, channels: 3, background: "#8a5a2b" } }).jpeg().toBuffer();
  await page.locator("#photo-fichier").setInputFiles({ name: "ma photo.jpg", mimeType: "image/jpeg", buffer: photo });
  await page.locator("#photo-alt").fill("Exemple de photo");
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByText("Photo ajoutée.")).toBeVisible();

  await page.locator("#audio-fichier").setInputFiles({ name: "son.m4a", mimeType: "audio/mp4", buffer: fichiers.m4a });
  await page.locator("#audio-legende").fill("Exemple de son");
  await page.locator("#audio-accord").fill("Accord fictif");
  await page.getByRole("button", { name: "Envoyer l’enregistrement" }).click();
  await expect(page.getByText("Enregistrement ajouté.")).toBeVisible();

  await expect(page.getByText("1 média sans preuve d’autorisation")).toBeVisible();
  await expect(page.getByText("aucune source n’est indiquée")).toBeVisible();
  await page.getByRole("button", { name: "Déclarer" }).click();
  await expect(page.getByText("Contribution enregistrée.")).toBeVisible();
});

test("photo de téléphone : HEIC expliqué, photo verticale bien orientée", async () => {
  await page.locator("#photo-fichier").setInputFiles({ name: "IMG_1.heic", mimeType: "image/heic", buffer: fichiers.heic });
  await page.locator("#photo-alt").fill("Photo verticale");
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByText(/Format refusé.*JPEG/)).toBeVisible();

  // Un téléphone enregistre l'image couchée, avec une consigne de rotation (orientation 6).
  const couchee = await sharp({ create: { width: 80, height: 40, channels: 3, background: "blue" } })
    .jpeg().withMetadata({ orientation: 6 }).toBuffer();
  await page.locator("#photo-fichier").setInputFiles({ name: "verticale.jpg", mimeType: "image/jpeg", buffer: couchee });
  await page.getByRole("button", { name: "Envoyer la photo" }).click();
  await expect(page.getByText("Photo ajoutée.")).toBeVisible();
  const [id, chemin] = sql(`select id, chemin_brouillon from public.medias where oeuvre_id = '${fiche}' and texte_alt = 'Photo verticale'`).split("|");
  const { data } = await admin().storage.from("brouillons").download(chemin!);
  const { width, height } = await sharp(Buffer.from(await data!.arrayBuffer())).metadata();
  expect([width, height]).toEqual([40, 80]);
  await admin().storage.from("brouillons").remove([chemin!]);
  sql(`delete from public.medias where id = '${id}'`);
  await page.reload();
});

test("les fichiers interdits sont refusés et la quarantaine est vidée", async () => {
  await page.locator("#audio-fichier").setInputFiles({ name: "video.m4a", mimeType: "audio/mp4", buffer: fichiers.video });
  await page.locator("#audio-legende").fill("Vidéo déguisée");
  await page.getByRole("button", { name: "Envoyer l’enregistrement" }).click();
  await expect(page.getByText(/sans vidéo/)).toBeVisible();

  // Appels directs, sans passer par l'interface
  const envoyer = (buffer: Buffer, origine = "http://localhost:3100") =>
    contexteContributeur.request.post("/api/medias/image", {
      headers: { Origin: origine },
      multipart: { oeuvreId: fiche, texteAlt: "x", fichier: { name: "x.jpg", mimeType: "image/jpeg", buffer } },
    });
  expect((await envoyer(fichiers.svg)).status()).toBe(400);
  const png = await sharp({ create: { width: 9, height: 9, channels: 3, background: "red" } }).png().toBuffer();
  expect((await envoyer(png, "https://site-pirate.example")).status()).toBe(403);
  const vol = await contexteContributeur.request.post("/api/medias/audio", {
    headers: { Origin: "http://localhost:3100" },
    data: { chemin: "a0000000-0000-0000-0000-000000000001/a0000000-0000-0000-0000-000000000002", oeuvreId: fiche },
  });
  expect(vol.status()).toBe(404);
  expect(sql("select count(*) from storage.objects where bucket_id = 'quarantaine'")).toBe("0");
});

test("la purge planifiée n'efface que les envois abandonnés depuis 24 heures", async ({ request }) => {
  const quarantaine = admin().storage.from("quarantaine");
  const dossier = "a0000000-0000-4000-8000-000000000009";
  for (const nom of ["ancien", "recent"]) {
    const { error } = await quarantaine.upload(`${dossier}/${nom}`, fichiers.m4a, { contentType: "audio/mp4" });
    if (error) throw error;
  }
  sql(`update storage.objects set created_at = now() - interval '25 hours' where name = '${dossier}/ancien'`);
  const adresse = "/api/cron/purge-quarantaine";
  expect((await request.get(adresse)).status()).toBe(401);
  const reponse = await request.get(adresse, { headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
  expect(await reponse.json()).toEqual({ supprimes: 1 });
  expect((await quarantaine.list(dossier)).data?.map((f) => f.name)).toEqual(["recent"]);
  await quarantaine.remove([`${dossier}/recent`]);
});

test("le contributeur complète la fiche mais ne peut pas la publier", async () => {
  await page.goto(`/admin/fiches/${fiche}`);
  await page.getByLabel("Sources").fill("[EXEMPLE] Source fictive");
  await page.getByRole("group", { name: "Contenu de la fiche" }).getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByText("Fiche enregistrée.")).toBeVisible();

  await page.getByText("Ajouter l’autorisation").click();
  const preuve = page.locator("details[open]");
  await preuve.locator("input[type=file]").setInputFiles({ name: "accord.pdf", mimeType: "application/pdf", buffer: fichiers.pdf });
  await preuve.getByLabel("Description de l’accord").fill("Accord signé fictif");
  await preuve.getByRole("button", { name: "Enregistrer l’autorisation" }).click();
  await expect(page.getByText("La fiche est complète. Un administrateur peut la publier.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Publier" })).toHaveCount(0);

  const menu = page.getByRole("navigation", { name: "Administration" });
  await expect(menu.getByRole("link", { name: "Fiches" })).toBeVisible();
  for (const nom of ["Équipe", "Journal"]) await expect(menu.getByRole("link", { name: nom })).toHaveCount(0);

  for (const adresse of ["/admin/equipe", "/admin/journal", "/admin/lieux/musees"]) {
    await page.goto(adresse);
    await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  }
});

const cheminsPublics = () =>
  sql(`select chemin_public from public.medias where oeuvre_id = '${fiche}' and chemin_public is not null`).split("\n").filter(Boolean);
const urlPublique = (chemin: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/publics/${chemin}`;
let enLigne: string[];

test("l'administrateur publie : fichiers en ligne, sans GPS, cache de 10 minutes", async ({ request }) => {
  await pageAdmin.goto(`/admin/fiches/${fiche}/apercu`);
  await expect(pageAdmin.getByAltText("Exemple de photo")).toBeVisible();
  const telechargement = pageAdmin.waitForEvent("download");
  await pageAdmin.goto(`/admin/fiches/${fiche}`);
  await pageAdmin.getByRole("link", { name: "Télécharger le document" }).click();
  expect((await telechargement).suggestedFilename()).toContain(".pdf");

  await pageAdmin.getByRole("button", { name: "Publier" }).click();
  await expect(pageAdmin.getByRole("button", { name: "Dépublier" })).toBeVisible();
  enLigne = cheminsPublics();
  expect(enLigne).toHaveLength(2);
  for (const chemin of enLigne) {
    const reponse = await request.get(urlPublique(chemin));
    expect(reponse.status()).toBe(200);
    expect(reponse.headers()["cache-control"]).toContain("max-age=600");
    if (chemin.endsWith(".webp")) {
      const infos = await sharp(await reponse.body()).metadata();
      expect([infos.width, infos.exif]).toEqual([2000, undefined]);
    }
  }
  expect(sql(`select p.nom_complet from public.journal_securite j join public.profils p on p.id = j.acteur
    where j.action = 'publication' and j.cible_id = '${fiche}'`)).toBe("Admin Test");
});

/** Pages où une fiche publiée doit apparaître, et dont elle doit disparaître. */
async function pagesAvecLaFiche(request: APIRequestContext) {
  const presentes: string[] = [];
  for (const adresse of ["/", `/catalogue?q=${suffixe}`, "/sitemap.xml"]) {
    const html = await (await request.get(adresse)).text();
    if (html.includes(`/patrimoine/${slug}`)) presentes.push(adresse.split("?")[0]!);
  }
  return presentes;
}

test("la fiche publiée est visible partout, sans session", async ({ request, page: visiteur }) => {
  slug = sql(`select slug from public.oeuvres where id = '${fiche}'`);
  expect(await pagesAvecLaFiche(request)).toEqual(["/", "/catalogue", "/sitemap.xml"]);

  await visiteur.goto(`/patrimoine/${slug}`);
  await expect(visiteur.getByRole("heading", { level: 1, name: titre })).toBeVisible();
  await expect(visiteur.getByText("[EXEMPLE] Source fictive")).toBeVisible();
  await expect(visiteur.getByText("Contributeur Test")).toBeVisible();
  const photo = visiteur.getByRole("img", { name: "Exemple de photo" });
  await expect.poll(() => photo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);

  await visiteur.getByRole("link", { name: /Agrandir l’image/ }).click();
  const zoom = visiteur.getByRole("dialog");
  await expect(zoom.getByRole("img")).toBeVisible();
  await zoom.getByRole("button", { name: "Taille réelle" }).click();
  await expect.poll(() => zoom.getByRole("img").evaluate((i: HTMLImageElement) => i.clientWidth)).toBe(2000);
  await visiteur.keyboard.press("Escape");
  await expect(zoom).toBeHidden();
});

test("le contributeur dépublie : les fichiers disparaissent", async ({ request }) => {
  await page.goto(`/admin/fiches/${fiche}`);
  await page.getByRole("button", { name: "Dépublier" }).click();
  await expect(page.getByText("La fiche est complète.")).toBeVisible();
  expect(cheminsPublics()).toHaveLength(0);
  for (const chemin of enLigne) expect((await request.get(urlPublique(chemin))).status()).toBeGreaterThanOrEqual(400);
  // Dès la première requête : le cache ne doit pas servir une dernière fois l'ancienne page.
  expect((await request.get(`/patrimoine/${slug}`)).status()).toBe(404);
  expect(await pagesAvecLaFiche(request)).toEqual([]);
});

test("un fichier resté en ligne alerte l'administrateur, qui le supprime", async () => {
  await admin().storage.from("publics").upload(`a0000000-0000-0000-0000-${suffixe.toString().slice(-12)}.webp`,
    await sharp({ create: { width: 9, height: 9, channels: 3, background: "red" } }).webp().toBuffer(), { contentType: "image/webp" });
  sql(`insert into public.journal_securite (action, cible_type, cible_id, details) values
    ('echec_suppression_fichier', 'oeuvres', '${fiche}', '{"chemins":["a0000000-0000-0000-0000-${suffixe.toString().slice(-12)}.webp"]}')`);
  await pageAdmin.goto("/admin");
  await expect(pageAdmin.getByText("Des fichiers retirés sont encore en ligne")).toBeVisible();
  await pageAdmin.getByRole("button", { name: "Supprimer ces fichiers" }).click();
  await expect(pageAdmin.getByText("Des fichiers retirés sont encore en ligne")).toHaveCount(0);
});

test("si la copie d'un média échoue, la fiche revient en brouillon", async () => {
  const image = sql(`select chemin_brouillon from public.medias where oeuvre_id = '${fiche}' and type = 'image'`);
  await admin().storage.from("brouillons").remove([image]);
  await pageAdmin.goto(`/admin/fiches/${fiche}`);
  await pageAdmin.getByRole("button", { name: "Publier" }).click();
  await expect(pageAdmin.getByText(/La copie des médias a échoué/)).toBeVisible();
  expect(sql(`select est_publiee from public.oeuvres where id = '${fiche}'`)).toBe("f");
  expect(cheminsPublics()).toHaveLength(0);
});

test("l'administrateur crée un musée et publie un contenu éducatif", async () => {
  await pageAdmin.goto("/admin/lieux/musees");
  await pageAdmin.getByLabel("Nom", { exact: false }).first().fill(`[EXEMPLE] Musée ${suffixe}`);
  await pageAdmin.getByLabel("Ville").fill("[EXEMPLE] Ville");
  await pageAdmin.getByLabel("Région").selectOption("Labé");
  await pageAdmin.getByLabel("Latitude").fill("11,3");
  await pageAdmin.getByRole("button", { name: "Enregistrer" }).click();
  await expect(pageAdmin.getByText("latitude et la longitude")).toBeVisible();
  await pageAdmin.getByLabel("Longitude").fill("-12.3");
  await pageAdmin.getByRole("button", { name: "Enregistrer" }).click();
  await expect(pageAdmin.getByRole("heading", { name: "Modifier" })).toBeVisible();

  await pageAdmin.goto("/admin/contenus/nouveau");
  await pageAdmin.getByLabel("Titre").fill(`[EXEMPLE] Leçon ${suffixe}`);
  await pageAdmin.getByLabel("Niveau").selectOption("primaire");
  await pageAdmin.getByRole("button", { name: "Créer le brouillon" }).click();
  await expect(pageAdmin.getByText("indiquez au moins une source")).toBeVisible();
  await pageAdmin.getByLabel("Sources").fill("[EXEMPLE] Source fictive");
  await pageAdmin.getByRole("button", { name: "Enregistrer" }).click();
  await pageAdmin.getByRole("button", { name: "Publier" }).click();
  await expect(pageAdmin.getByRole("button", { name: "Dépublier" })).toBeVisible();
});

test("la carte ne se charge qu'à la demande et mène au musée", async ({ page: visiteur }) => {
  const tuiles: string[] = [];
  await visiteur.route("https://tile.openstreetmap.org/**", (route) => {
    tuiles.push(route.request().url());
    return route.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("") });
  });
  visiteur.on("console", (m) => { if (/content security policy/i.test(m.text())) violationsCsp.push(m.text()); });
  await visiteur.goto("/lieux");
  await expect(visiteur.getByRole("link", { name: `[EXEMPLE] Musée ${suffixe}` })).toBeVisible();
  expect(tuiles).toEqual([]);
  await visiteur.getByRole("button", { name: "Afficher la carte" }).click();
  await expect(visiteur.getByRole("region", { name: "Carte des musées et des sites" })).toBeVisible();
  await expect.poll(() => tuiles.length).toBeGreaterThan(0);
  await visiteur.getByRole("button", { name: `[EXEMPLE] Musée ${suffixe}` }).press("Enter");
  await visiteur.locator(".leaflet-popup").getByRole("link", { name: `[EXEMPLE] Musée ${suffixe}` }).click();
  await expect(visiteur.getByRole("heading", { level: 1, name: `[EXEMPLE] Musée ${suffixe}` })).toBeVisible();

  await visiteur.goto("/education");
  await visiteur.getByRole("link", { name: `[EXEMPLE] Leçon ${suffixe}` }).click();
  await expect(visiteur.getByRole("heading", { level: 1, name: `[EXEMPLE] Leçon ${suffixe}` })).toBeVisible();
});

test("supprimer la 2FA retire aussi le rôle, avec effet immédiat", async () => {
  await pageAdmin.goto("/admin/equipe");
  const carte = pageAdmin.getByRole("listitem").filter({ hasText: emailContributeur });
  await carte.getByText("Gérer ce compte").click();
  await carte.getByLabel(/Téléphone perdu/).check();
  await carte.getByRole("button", { name: "Supprimer la double authentification" }).click();
  await expect(carte.getByText("Double authentification à activer")).toBeVisible();
  expect(sql(`select coalesce(p.role, 'aucun') from public.profils p join auth.users u on u.id = p.id where u.email = '${emailContributeur}'`)).toBe("aucun");
  await page.goto("/admin");
  await expect(page).not.toHaveURL(/\/admin/);
});

test("un compte banni ne se connecte plus", async () => {
  const carte = pageAdmin.getByRole("listitem").filter({ hasText: emailContributeur });
  await pageAdmin.goto("/admin/equipe");
  await carte.getByText("Gérer ce compte").click();
  await carte.getByRole("button", { name: "Bannir le compte" }).click();
  await expect(carte.getByText("Banni", { exact: true })).toBeVisible();
  await contexteContributeur.clearCookies();
  await page.goto("/connexion");
  await page.getByLabel("Adresse e-mail").fill(emailContributeur);
  await page.getByLabel("Mot de passe").fill(motDePasse);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("E-mail ou mot de passe incorrect.")).toBeVisible();

  await pageAdmin.goto("/admin/journal");
  await expect(pageAdmin.getByRole("listitem").filter({ hasText: "Bannissement" }).first()).toContainText("Admin Test");
  await pageAdmin.goto("/admin/journal?action=publication");
  await expect(pageAdmin.getByRole("listitem").filter({ hasText: "Publication" }).first()).toContainText("Admin Test");
});

test("aucune violation de la CSP pendant tout le parcours", () => expect(violationsCsp).toEqual([]));
