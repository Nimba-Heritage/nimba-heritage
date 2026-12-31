# Tests manuels avant le lancement

Notez la date, le téléphone utilisé et le résultat. Un test qui échoue bloque l'ouverture.

## Sécurité

- [ ] Publier une fiche avec une photo, ouvrir la page dans un autre navigateur, la dépublier, recharger :
      **404 dès la première fois**
- [ ] Dix minutes plus tard, l'adresse directe de la photo ne répond plus
- [ ] `/admin` sans connexion renvoie vers `/connexion`
- [ ] Inviter une personne : son compte est « en attente » jusqu'à l'attribution du rôle
- [ ] Utiliser le lien d'invitation une seconde fois : refusé
- [ ] Contributeur : aucun bouton « Publier », pas d'onglets Équipe ni Journal
- [ ] Le journal contient la publication, avec le bon nom

## Sauvegarde

- [ ] Lancer la sauvegarde à la main
- [ ] La restaurer sur un projet séparé (`docs/exploitation/sauvegardes.md`)

## Téléphones et connexion lente

Au moins un Android d'entrée de gamme et un iPhone, en 3G réelle ou simulée.

- [ ] L'accueil est lisible en quelques secondes
- [ ] Recherche, filtres, zoom d'une photo, écoute d'un son, carte
- [ ] Créer une fiche entière depuis un téléphone, avec une photo prise sur place
- [ ] Photo verticale : bonne orientation
- [ ] Photo HEIC d'iPhone : message d'erreur clair

## Qualité

- [ ] Lighthouse mobile au-dessus de 85 en performance et en accessibilité : accueil, catalogue, une fiche
- [ ] Parcours complet au clavier, avec un focus toujours visible
- [ ] Une personne non technique crée une fiche seule, avec `docs/contenu/guide-redaction.md`
- [ ] Aucun contenu « [EXEMPLE] » en production
