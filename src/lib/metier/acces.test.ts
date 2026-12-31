import { describe, expect, it, vi } from "vitest";
import type { Membre } from "@/lib/auth/membre";
import type { ClientAdmin } from "@/lib/supabase/admin";
import * as equipe from "./equipe";
import * as incidents from "./incidents";
import * as medias from "./medias";
import * as publication from "./publication";

// Ces fonctions utilisent la clé secrète, donc la RLS ne les protège pas. On vérifie qu'un membre
// sans droit est arrêté avant le moindre appel à Supabase.

const ID = "a0000000-0000-0000-0000-000000000009";
const details = { oeuvreId: ID, legende: "", accord: "" };

const reserveesAdmin: [string, (m: Membre, a: ClientAdmin) => Promise<unknown>][] = [
  ["inviter", (m, a) => equipe.inviter(m, a, "x@exemple.test", "X")],
  ["genererLien", (m, a) => equipe.genererLien(m, a, ID)],
  ["changerRole", (m, a) => equipe.changerRole(m, a, ID, "admin")],
  ["bannir", (m, a) => equipe.bannir(m, a, ID)],
  ["supprimerDoubleAuthentification", (m, a) => equipe.supprimerDoubleAuthentification(m, a, ID)],
  ["listerComptes", (m, a) => equipe.listerComptes(m, a)],
  ["publierFiche", (m, a) => publication.publierFiche(m, a, ID)],
  ["supprimerFiche", (m, a) => publication.supprimerFiche(m, a, ID)],
  ["supprimerMedia", (m, a) => publication.supprimerMedia(m, a, ID)],
  ["fichiersEncoreEnLigne", (m, a) => incidents.fichiersEncoreEnLigne(m, a)],
];
const reserveesEquipe: typeof reserveesAdmin = [
  ["depublierFiche", (m, a) => publication.depublierFiche(m, a, ID)],
  ["retirerFichiersPublics", (m, a) => publication.retirerFichiersPublics(m, a, ID, ["x"])],
  ["preparerEnvoi", (m, a) => medias.preparerEnvoi(m, a)],
  ["enregistrerImage", (m, a) => medias.enregistrerImage(m, a, new Uint8Array(), { ...details, texteAlt: "x" })],
  ["enregistrerAudio", (m, a) => medias.enregistrerAudio(m, a, "x", details)],
  ["enregistrerPreuve", (m, a) => medias.enregistrerPreuve(m, a, { mediaId: ID, description: "x" })],
];

function interdit<T extends object>(): { client: T; appel: ReturnType<typeof vi.fn> } {
  const appel = vi.fn();
  return { client: new Proxy({} as T, { get: (_, cle) => (appel(cle), undefined) }), appel };
}

async function estRefuse(profil: Pick<Membre, "role" | "aal2">, fonction: (typeof reserveesAdmin)[number][1]) {
  const session = interdit<Membre["supabase"]>();
  const admin = interdit<ClientAdmin>();
  const membre = { id: "a0000000-0000-0000-0000-000000000001", nom: "", ...profil, supabase: session.client };
  await expect(fonction(membre, admin.client)).rejects.toThrow("pas le droit");
  expect(session.appel).not.toHaveBeenCalled();
  expect(admin.appel).not.toHaveBeenCalled();
}

describe.each([...reserveesAdmin, ...reserveesEquipe])("%s", (_, fonction) => {
  it("refuse un administrateur sans 2FA", () => estRefuse({ role: "admin", aal2: false }, fonction));
  it("refuse un compte sans rôle", () => estRefuse({ role: null, aal2: true }, fonction));
});

describe.each(reserveesAdmin)("%s", (_, fonction) => {
  it("refuse un contributeur", () => estRefuse({ role: "contributeur", aal2: true }, fonction));
});
