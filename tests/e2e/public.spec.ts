import { expect, test } from "@playwright/test";
import { sql } from "./outils";

// Données fictives propres à ce fichier. Le catalogue lit la base à chaque visite.
const cle = `zoumana${Date.now()}`;
test.beforeAll(() => {
  sql(`insert into public.oeuvres (slug, titre_fr, description_fr, region, epoque, source, est_publiee, publiee_le, categorie_id)
    select '${cle}-' || n, '[EXEMPLE] Éléphant ' || n, '${cle}', case when n = 1 then 'Labé' else 'Kindia' end, '[EXEMPLE] ${cle}',
      '[EXEMPLE] Source', true, now(), (select id from public.categories where slug = 'instruments-et-musique')
    from generate_series(1, 26) n;
    insert into public.oeuvres (slug, titre_fr, description_fr, categorie_id)
    values ('${cle}-secret', '[EXEMPLE] Secret', '${cle}', (select id from public.categories where slug = 'instruments-et-musique'))`);
});
test.afterAll(() => { sql(`delete from public.oeuvres where slug like '${cle}-%'`); });

test("la recherche ignore les accents et se combine aux filtres", async ({ page }) => {
  await page.goto("/catalogue");
  await page.getByLabel("Rechercher").fill(`elephant ${cle}`);
  await page.getByRole("button", { name: "Afficher les fiches" }).click();
  await expect(page.getByText("26 fiches")).toBeVisible();
  await page.getByLabel("Région").selectOption("Labé");
  await page.getByLabel("Catégorie").selectOption({ label: "Instruments et musique" });
  await page.getByRole("button", { name: "Afficher les fiches" }).click();
  await expect(page.getByText("1 fiche", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Rechercher")).toHaveValue(`elephant ${cle}`);
  await page.getByRole("link", { name: "Effacer les filtres" }).click();
  await expect(page).toHaveURL(/\/catalogue$/);
});

test("la pagination garde la recherche", async ({ page }) => {
  await page.goto(`/catalogue?q=${cle}`);
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(24);
  await page.getByRole("link", { name: "Page suivante" }).click();
  await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveCount(2);
  await page.goto(`/catalogue?q=${cle}&page=999`);
  await expect(page.getByText("Aucune fiche ne correspond")).toBeVisible();
});

test("un brouillon est introuvable, même avec son adresse", async ({ page, request }) => {
  expect((await request.get(`/patrimoine/${cle}-secret`)).status()).toBe(404);
  await page.goto(`/patrimoine/${cle}-secret`);
  await expect(page.getByRole("heading", { name: "Page introuvable" })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.locator("body")).not.toContainText("Secret");
});

test("une adresse trafiquée n'affiche jamais d'erreur", async ({ request }) => {
  for (const suite of ["q=%27%22)(%26|!:*", "lieu=musee:1%20or%201=1", "page=-1&region=Paris", "q=a&q=b", "categorie=%00", "epoque=%25,id.eq.1", "q=%00"]) {
    expect((await request.get(`/catalogue?${suite}`)).status(), suite).toBe(200);
  }
  for (const chemin of ["/patrimoine/%00", "/patrimoine/a,b.eq.1", "/musees/inconnu", "/sites/inconnu", "/education/inconnu"]) {
    expect((await request.get(chemin)).status(), chemin).toBe(404);
  }
});

test("chaque page publique : un titre, une langue, aucune erreur ni violation de la CSP", async ({ page }) => {
  const erreurs: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") erreurs.push(m.text()); });
  page.on("pageerror", (e) => erreurs.push(e.message));
  for (const adresse of ["/", "/catalogue", "/lieux", "/education", "/a-propos", `/patrimoine/${cle}-1`]) {
    await page.goto(adresse, { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    // Rien ne dépasse de l'écran d'un téléphone
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), adresse).toBe(true);
  }
  expect(erreurs).toEqual([]);
});

test("sans JavaScript, le catalogue et la fiche restent utilisables", async ({ browser, baseURL }) => {
  const contexte = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await contexte.newPage();
  await page.goto("/catalogue");
  await page.getByLabel("Rechercher").fill(cle);
  await page.getByRole("button", { name: "Afficher les fiches" }).click();
  await expect(page.getByText("26 fiches")).toBeVisible();
  await page.getByRole("link", { name: /Éléphant/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: /Éléphant/ })).toBeVisible();
  await contexte.close();
});
