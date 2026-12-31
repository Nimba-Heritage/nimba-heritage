import { describe, expect, it } from "vitest";
import { adresseCatalogue, lireFiltres } from "./filtres";

const id = "a0000000-0000-4000-8000-000000000001";

describe("filtres du catalogue", () => {
  it("ignore les valeurs invalides", () => {
    expect(lireFiltres({ region: "Paris", lieu: "musee:1 or 1=1", page: "-3", q: ["a", "b"] })).toEqual({
      q: "", categorie: "", region: "", epoque: "", lieu: null, page: 1,
    });
  });

  it("garde les filtres d'une page à l'autre", () => {
    const filtres = lireFiltres({ q: " balafon ", region: "Labé", lieu: `site:${id}`, page: "2" });
    const adresse = new URL(adresseCatalogue(filtres, 3), "http://x");
    expect(lireFiltres(Object.fromEntries(adresse.searchParams))).toEqual({ ...filtres, page: 3 });
  });
});
