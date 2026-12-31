# Conformité de la V1 aux règles d'accès (révision 4)

« pgTAP » renvoie à `supabase/tests/` (01 visiteur, 02 contributeur, 03 administrateur, 04 invariants),
« parcours » à `tests/e2e/`, « unitaire » aux fichiers `*.test.ts` de `src/`.

## Section 7 : règles qu'aucun rôle ne contourne

| Règle | Où elle est appliquée | Preuve |
|---|---|---|
| 1. Pas de fiche publiée sans source | Contrainte `CHECK` sur `oeuvres` et `contenus_educatifs` | pgTAP 04 : source NULL, vide ou faite d'espaces refusée |
| 2. Pas de média publié sans preuve | Trigger de contrainte différé `fiche_publiee_complete` | pgTAP 04 : les trois cas cités par la règle |
| 3. Personne ne s'attribue un rôle | Trigger et policies sur `profils`, `private.role_actuel()` | pgTAP 01 à 03 : rôle dans les métadonnées ignoré, son propre rôle non modifiable |
| 4. Aucun droit d'équipe sans `aal2` | Chaque policy d'équipe, `exigerRole` côté serveur | pgTAP 01 : contributeur et admin sans 2FA ; parcours : connexion |
| 5. Clé secrète limitée au serveur | `server-only`, aucun droit de table pour `service_role` | pgTAP 04 : la clé ne publie pas et ne change aucun rôle ; unitaire : `acces.test.ts` |
| 6. Vrai type de chaque fichier vérifié | `src/lib/medias/`, types limités sur les buckets | unitaire : `medias.test.ts` ; parcours : fichiers interdits ; pgTAP 04 |
| 7. Journal intouchable par l'API | Droits retirés à tous les rôles de l'API | pgTAP 04 : modification, suppression, vidage et fausse entrée refusés |
| 8. Aucun secret commité | `.gitignore`, secret scanning et push protection | **À activer sur GitHub** (`docs/exploitation/a-faire-arrivee-equipe.md`) |

## Section 10 : tests minimum par profil

| Profil | Preuve |
|---|---|
| Anonyme | pgTAP 01 ; parcours public : brouillon introuvable |
| Contributeur sans 2FA | pgTAP 01, mêmes tests que l'anonyme |
| Contributeur avec 2FA | pgTAP 02 |
| Administrateur avec 2FA | pgTAP 03 |
| Compte sans rôle avec 2FA | pgTAP 01, mêmes tests que l'anonyme |
| Tous | pgTAP 04 |
| 404 dès la requête suivant une dépublication | Parcours : « le contributeur dépublie » |
| Exécution à chaque pull request | `.github/workflows/ci.yml` |
| Fusion bloquée en cas d'échec | **À activer sur GitHub** : protection de `main` |

## Autres sections

| Règle | Où elle est appliquée | Preuve |
|---|---|---|
| Inscription fermée (3) | Réglage Supabase, `config.jsonc` en local | **À vérifier en production** (`checklist-supabase.md`) |
| Lien valable une fois, jamais journalisé (3) | `src/lib/metier/equipe.ts` | Parcours : invitation et lien à usage unique |
| Publication, puis copie ; retour en brouillon si échec (6) | `src/lib/metier/publication.ts` | Parcours : copie en échec |
| Alerte si un fichier retiré reste en ligne (6) | `src/lib/metier/incidents.ts` | Parcours : fichier resté en ligne |
| Cache de 10 minutes au plus (6) | `cacheControl` des fichiers, `next.config.ts` | Parcours : en-tête `max-age=600` |
| Métadonnées GPS retirées (6) | `src/lib/medias/image.ts` | Parcours : publication ; unitaire : `medias.test.ts` |
| Purge après 24 heures (6) | `/api/cron/purge-quarantaine`, `vercel.json` | Unitaire et parcours : purge planifiée |
| Actions sensibles journalisées (8) | Triggers et `journaliser_action_serveur` | pgTAP 03 et 04 ; parcours : journal |
| Sauvegarde chiffrée chaque nuit (9) | `.github/workflows/sauvegarde.yml` | Restauration locale réussie le 31 décembre 2026. **À refaire avec la vraie destination** |
| Conservation du journal, 12 mois (8) | Aucune suppression automatique | Lecture du code |
