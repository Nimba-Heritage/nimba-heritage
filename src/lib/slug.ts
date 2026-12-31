/** « Le balafon (Haute-Guinée) » devient « le-balafon-haute-guinee ». */
export function creerSlug(texte: string): string {
  return (
    texte
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/æ/g, "ae")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 80)
      .replace(/^-+|-+$/g, "") || "element"
  );
}
