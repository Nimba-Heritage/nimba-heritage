/**
 * Tous les textes de l'interface, en un seul endroit.
 * L'anglais (V2) sera un second fichier de même forme.
 */
export const textes = {
  site: {
    nom: "Nimba Héritage",
    devise: "Préserver notre histoire. Inspirer les générations.",
    description:
      "Plateforme numérique du patrimoine culturel guinéen hors les murs : sites et monuments, musées régionaux, musique, oralité et savoir-faire.",
    contact: "nimbaheritage@gmail.com",
  },
  navigation: {
    principale: "Navigation principale",
    allerAuContenu: "Aller au contenu",
    accueil: "Accueil",
    aPropos: "À propos",
  },
  accueil: {
    titre: "Le patrimoine guinéen, hors les murs",
    introduction:
      "Des sites et monuments hors de Conakry aux musées régionaux, de la musique aux contes et aux savoir-faire : Nimba Héritage documente le patrimoine de la Guinée, sources à l’appui.",
    enSavoirPlus: "Découvrir le projet",
    fichesTitre: "À la une",
    fichesVide: "Les premières fiches arrivent bientôt.",
    fichesVideDetail: "Chaque fiche est vérifiée et sourcée avant d’être publiée.",
  },
  aPropos: {
    titre: "À propos",
    description: "Le projet Nimba Héritage, sa méthode et sa règle des sources.",
    sections: [
      {
        titre: "Le projet",
        paragraphes: [
          "Nimba Héritage est une plateforme numérique dédiée au patrimoine culturel guinéen « hors les murs » : les sites et monuments hors de Conakry, les musées régionaux, et le patrimoine immatériel comme la musique, l’oralité et les savoir-faire.",
          "Elle s’adresse aux Guinéens de Guinée comme à ceux de la diaspora, aux élèves, aux enseignants et aux chercheurs.",
        ],
      },
      {
        titre: "La règle des sources",
        paragraphes: [
          "Aucune fiche n’est publiée sans source identifiée : une publication, un musée, un chercheur ou un praticien interrogé. En cas de doute sur une information, nous ne la publions pas.",
          "Les sources sont affichées sur chaque fiche.",
        ],
      },
      {
        titre: "Images et enregistrements",
        paragraphes: [
          "Une photo ou un enregistrement n’est mis en ligne qu’avec l’accord de la personne qui en détient les droits. Si cet accord est retiré, le média est retiré du site.",
        ],
      },
    ],
    contactTitre: "Nous écrire",
    contactTexte: "Une erreur à signaler, une source à partager, un partenariat à proposer :",
  },
  introuvable: {
    titre: "Page introuvable",
    texte: "Cette page n’existe pas, ou la fiche a été retirée.",
    retour: "Retour à l’accueil",
  },
} as const;
