# Modèle de données : ajouts par rapport aux règles d'accès (révision 4)

À relire par le responsable sécurité avant l'ouverture publique.

## Colonnes ajoutées

| Table | Ajout | Raison |
|---|---|---|
| `oeuvres` | `contexte_fr`, `region`, `a_la_une` | Contenu de la fiche, filtres, accueil |
| `oeuvres` | `publiee_le`, `updated_at` | Date affichée et suivi. `publiee_le` est remplie par la base |
| `oeuvres` | `recherche` | Recherche en français, sans tenir compte des accents |
| `medias` | `texte_alt` | Accessibilité, obligatoire pour une image |
| `musees`, `sites`, `contenus_educatifs` | `source` | Même exigence que pour les fiches |

## Protections ajoutées

| Protection | Raison |
|---|---|
| `service_role` n'a aucun droit sur les tables | La règle 5 est garantie par la base, pas seulement par le code |
| La clé secrète n'écrit au journal que par `journaliser_action_serveur` | Actions limitées, auteur vérifié |
| Contrainte `source` écrite avec `coalesce` | Un `CHECK` dont le résultat est `NULL` est accepté : une source vide passerait |
| Une fiche naît toujours en brouillon | Toute publication passe par la même vérification et par le journal |
| `chemin_public` rempli si et seulement si la fiche est publiée | Oblige à passer par `publier_fiche` et `depublier_fiche` |
| Verrou pendant la vérification de publication | Publier et supprimer une preuve en même temps ne contourne pas la règle 2 |
| Noms de fichiers limités à un UUID et une extension connue | Ni SVG, ni chemin vers un autre dossier |
| Types et tailles limités sur les quatre buckets | Second contrôle après celui du serveur |

## Interprétations à confirmer

- Suppression d'une catégorie, d'un musée, d'un site ou d'une contribution : non prévue par les
  règles, donc interdite par l'API.
- Un contributeur déclare sa contribution avant publication seulement : après, elle modifierait une
  fiche en ligne.
- Un administrateur ne renomme pas un autre membre.
- Ajouter un média à une fiche publiée demande de la dépublier d'abord. Le texte, lui, se corrige
  directement.

## Comportements de l'application

| Comportement | Raison |
|---|---|
| Supprimer la double authentification d'un membre retire aussi son rôle | Une personne qui prendrait le compte ne peut pas enregistrer son téléphone et obtenir ses droits |
| Un rôle n'est attribuable qu'à un compte dont la double authentification est active | Application de la section 3 |
| Le jeton des liens est placé après `#`, et un bouton le valide | Ni log, ni aperçu de messagerie ne l'utilise |
| Session dans des cookies `httpOnly` | Un script injecté ne peut pas la lire |
| Un MP4 qui contient une piste vidéo est refusé comme audio | Application de la décision 2 |
