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
    catalogue: "Catalogue",
    lieux: "Musées et sites",
    education: "Éducation",
    aPropos: "À propos",
  },
  accueil: {
    titre: "Le patrimoine guinéen, hors les murs",
    introduction:
      "Des sites et monuments hors de Conakry aux musées régionaux, de la musique aux contes et aux savoir-faire : Nimba Héritage documente le patrimoine de la Guinée, sources à l’appui.",
    voirCatalogue: "Explorer le catalogue",
    enSavoirPlus: "Découvrir le projet",
    fichesTitre: "À la une",
    toutVoir: "Voir toutes les fiches",
    fichesVide: "Les premières fiches arrivent bientôt.",
    fichesVideDetail: "Chaque fiche est vérifiée et sourcée avant d’être publiée.",
  },
  catalogue: {
    titre: "Catalogue",
    description: "Toutes les fiches du patrimoine guinéen, par catégorie, région, époque et lieu.",
    recherche: "Rechercher",
    categorie: "Catégorie",
    region: "Région",
    epoque: "Époque",
    lieu: "Musée ou site",
    toutes: "Toutes",
    tous: "Tous",
    filtrer: "Afficher les fiches",
    effacer: "Effacer les filtres",
    resultats: (n: number) => (n > 1 ? `${n} fiches` : `${n} fiche`),
    aucun: "Aucune fiche ne correspond à cette recherche.",
    precedent: "Page précédente",
    suivant: "Page suivante",
    pages: "Pages du catalogue",
  },
  fiche: {
    epoque: "Époque",
    origine: "Origine",
    region: "Région",
    lieu: "Lieu",
    contexte: "Contexte historique",
    ecouter: "Écouter",
    sources: "Sources",
    sansSource: "Aucune source indiquée : cette fiche ne peut pas être publiée.",
    credits: "Crédits",
    publieeLe: "Publiée le",
    agrandir: "Agrandir l’image",
    fermer: "Fermer",
    taille: "Taille réelle",
    ajuster: "Ajuster à l’écran",
  },
  lieux: {
    titre: "Musées et sites",
    description: "Annuaire des musées régionaux et des sites du patrimoine guinéen, avec carte.",
    musees: "Musées",
    sites: "Sites",
    vide: "Les premiers lieux arrivent bientôt.",
    afficherCarte: "Afficher la carte",
    chargementCarte: "Chargement de la carte…",
    erreurCarte: "La carte n’a pas pu se charger. Vérifiez votre connexion, puis réessayez.",
    noteCarte: "La carte vient d’OpenStreetMap et utilise un peu plus de données.",
    carte: "Carte des musées et des sites",
    ouvrirCarte: "Voir sur OpenStreetMap",
    fiches: "Fiches liées à ce lieu",
    aucuneFiche: "Aucune fiche publiée pour ce lieu.",
    sources: "Sources",
  },
  education: {
    titre: "Éducation",
    description: "Contenus pédagogiques sur le patrimoine guinéen, du primaire à l’université.",
    niveaux: { primaire: "Primaire", secondaire: "Secondaire", universitaire: "Universitaire" },
    vide: "Les premiers contenus arrivent bientôt.",
    sources: "Sources",
    ficheLiee: "Fiche liée",
  },
  erreur: {
    titre: "Cette page n’a pas pu s’afficher",
    texte: "Vérifiez votre connexion, puis réessayez.",
    reessayer: "Réessayer",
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
