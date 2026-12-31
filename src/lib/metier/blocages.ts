type FicheAVerifier = {
  source: string | null;
  description_fr: string | null;
  medias: { type: string; texte_alt: string | null; medias_autorisations: unknown }[];
};

/** Ce qui manque avant la publication. La base revérifie la source et les preuves. */
export function blocages(fiche: FicheAVerifier): string[] {
  const sansPreuve = fiche.medias.filter((m) => !m.medias_autorisations).length;
  const sansAlt = fiche.medias.filter((m) => m.type === "image" && !m.texte_alt?.trim()).length;
  return [
    !fiche.description_fr?.trim() && "la description est vide",
    !fiche.source?.trim() && "aucune source n’est indiquée",
    sansPreuve > 0 && `${sansPreuve} média${sansPreuve > 1 ? "s" : ""} sans preuve d’autorisation`,
    sansAlt > 0 && `${sansAlt} image${sansAlt > 1 ? "s" : ""} sans texte alternatif`,
  ].filter((b): b is string => Boolean(b));
}
