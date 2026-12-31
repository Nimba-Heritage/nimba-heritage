import { expect, it } from "vitest";
import { creerSlug } from "./slug";

it.each([
  ["Le balafon (Haute-Guinée)", "le-balafon-haute-guinee"],
  ["Œuvre N’zérékoré", "oeuvre-n-zerekore"],
  ["../../admin", "admin"],
  ["???", "element"],
])("%s", (titre, slug) => expect(creerSlug(titre)).toBe(slug));
