/** Erreur dont le message est écrit pour la personne qui utilise le site. */
export class ErreurUtilisateur extends Error {
  constructor(
    message: string,
    readonly statut = 400,
  ) {
    super(message);
  }
}

const MESSAGES: Record<string, string> = {
  "42501": "Vous n’avez pas le droit de faire cette action.",
  "23503": "Cet élément est utilisé ailleurs, ou un élément lié n’existe plus.",
  "23505": "Cet élément existe déjà.",
  P0002: "Élément introuvable, ou déjà dans cet état. Rechargez la page.",
};

const CONTRAINTES: [string, string][] = [
  ["avec_source", "Indiquez au moins une source avant de publier."],
  ["texte_alt", "Le texte alternatif est obligatoire pour une image."],
  ["sans preuve", "Chaque média doit avoir une preuve d’autorisation avant la publication."],
];

/** Traduit une erreur en message clair, sans exposer de détail technique. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof ErreurUtilisateur) return erreur.message;
  if (typeof erreur === "object" && erreur !== null) {
    const { code, message } = erreur as { code?: unknown; message?: unknown };
    const contrainte = CONTRAINTES.find(([cle]) => String(message).includes(cle));
    if (contrainte) return contrainte[1];
    if (typeof code === "string" && MESSAGES[code]) return MESSAGES[code];
    // Le code suffit au diagnostic. Le message complet pourrait contenir des données.
    console.error("Erreur inattendue", { code, nom: (erreur as Error).name });
  }
  return "Une erreur est survenue. Réessayez, puis prévenez l’administrateur si elle persiste.";
}
