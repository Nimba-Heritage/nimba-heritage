/** Début d'un texte pour les moteurs de recherche, coupé entre deux mots. */
export function resumerTexte(texte: string | null, max = 155): string | undefined {
  const propre = texte?.replace(/\s+/g, " ").trim();
  if (!propre) return undefined;
  if (propre.length <= max) return propre;
  return `${propre.slice(0, max).replace(/\s+\S*$/, "")}…`;
}
