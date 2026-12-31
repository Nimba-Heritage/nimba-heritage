# Nimba Heritage — Règles de sécurité et d'accès

**Auteur :** Nimba Heritage
**Révision :** 4 — 5 décembre 2026 (remplace la révision 3 du 30 novembre 2026)
**Emplacement :** `docs/securite/regles-acces.md`

Dans ce document, « V1 » et « V2 » désignent les versions de la plateforme, pas les révisions du document. La V1 sort sans paiement ni abonnement : tout ce qui les concerne est regroupé dans l'annexe V2 et ne s'applique pas au lancement.

## Changements depuis la révision 3

- Preuves d'autorisation sorties de `medias` dans la table `medias_autorisations`, réservée à l'équipe. Une contrainte garantit qu'aucune fiche publiée n'a un média sans preuve (sections 4, 5, 7, 12).
- Section 3 : sans nom de domaine, invitations et réinitialisations par `auth.admin.generateLink`. Le rôle n'est attribué qu'après un appel de confirmation, pour qu'un lien intercepté ne donne aucun droit. Les URL de redirection sont exactes, sans joker sur `vercel.app`.
- Section 6 : toute publication, dépublication, correction ou suppression invalide le cache des pages de Next.js.
- Section 13 : sauvegarde par GitHub Actions et absence de vidéo en V1 décidées.

## 1. Principe

Toute règle de ce document est appliquée par PostgreSQL (policies RLS, contraintes, triggers, policies Storage) ou par le serveur, jamais seulement par l'interface. Cacher un bouton ou protéger la route `/admin` dans Next.js améliore le confort, mais n'empêche personne d'appeler directement l'API Supabase.

Par défaut, tout est interdit. Une table sans policy n'est lisible par personne. On n'ouvre que ce qui est écrit ici.

## 2. Les profils en V1

| Profil | Comment on le reconnaît en base |
|---|---|
| Visiteur | Personne non connectée (rôle Postgres anon). Il n'existe pas de compte visiteur en V1. |
| Contributeur | Compte de l'équipe avec `profils.role = 'contributeur'` |
| Administrateur | Compte de l'équipe avec `profils.role = 'admin'` |

Un compte de l'équipe n'a aucun droit tant que sa session n'a pas validé la double authentification (niveau `aal2`, section 3). Un compte sans rôle (`profils.role` vide) n'a aucun droit non plus. L'administrateur a tous les droits du contributeur.

## 3. Comptes de l'équipe

### Création

- L'inscription publique est désactivée dans les réglages Auth de Supabase (« Allow new users to sign up » coupé). La masquer dans l'interface ne suffirait pas : l'API resterait ouverte.
- Un compte est créé uniquement par invitation, depuis une action serveur réservée à l'administrateur. Il naît sans rôle, donc sans aucun droit.
- Le rôle n'est attribué qu'après un appel (voix ou vidéo) où le membre confirme avoir lui-même choisi son mot de passe et activé sa double authentification. Il est écrit dans `profils` par l'administrateur, jamais lu depuis les `user_metadata`, que l'utilisateur peut modifier lui-même.
- Le premier administrateur est créé à la main, en SQL.

### Liens d'invitation et de réinitialisation

Tant que le projet n'a pas de nom de domaine :

- Le lien est créé par `auth.admin.generateLink` (type `invite`, ou `recovery` pour une réinitialisation), qui le génère sans l'envoyer. L'administrateur le transmet au membre par message privé direct, jamais dans un groupe, et supprime le message une fois le lien utilisé.
- Ce lien vaut un mot de passe : quiconque le voit peut prendre le compte. Il est valable une heure au plus (réglage « Email OTP Expiration ») et ne sert qu'une fois.
- Le journal enregistre qui a généré quel type de lien, pour quel compte, et quand. Il n'enregistre jamais le lien ni le code à usage unique, et le serveur ne les écrit dans aucun log.
- Un lien d'invitation intercepté donne un compte sans rôle, donc sans droit, et le vrai membre signale que son lien ne fonctionne plus : c'est un incident.
- Un lien de réinitialisation intercepté ne donne qu'une session sans second facteur (`aal1`), donc aucun droit. Il n'est généré qu'après vérification de l'identité du demandeur par un autre canal.

Après l'achat du domaine :

- Les e-mails d'authentification passent par Resend, avec SPF, DKIM et DMARC sur le domaine : les invitations arrivent, et personne ne peut envoyer de faux e-mails au nom du projet. Les identifiants SMTP ne sont saisis que dans le dashboard Supabase. `generateLink` n'est plus utilisé.
- Le SMTP par défaut de Supabase n'est pas une option : il n'envoie qu'aux membres de l'organisation Supabase, 2 messages par heure.

Dans les deux cas :

- « Site URL » est l'adresse exacte de production, et la liste des URL de redirection ne contient que cette adresse et `http://localhost:3000/**`. Jamais `https://*.vercel.app/**` : ce motif accepte n'importe quel site hébergé sur Vercel, qui pourrait recevoir les jetons de connexion.

### Double authentification

- Obligatoire pour tous les comptes de l'équipe, par application TOTP (Aegis, Google Authenticator…). Pas de SMS.
- Vérifiée par la base : chaque policy qui donne un droit à l'équipe exige `auth.jwt() ->> 'aal' = 'aal2'`. Sans second facteur validé, un compte de l'équipe a exactement les droits d'un visiteur.
- Côté serveur, la session est vérifiée avec `supabase.auth.getUser()`, jamais avec `getSession()` seul, qui ne vérifie pas le jeton.
- Téléphone perdu : l'administrateur supprime le facteur du membre après avoir vérifié son identité par un autre canal (appel vidéo). L'action est journalisée. Le membre enregistre un nouveau facteur à sa connexion suivante.

### Départ d'un membre

1. Retirer son rôle dans `profils`. L'effet est immédiat, car les policies lisent le rôle en base à chaque requête.
2. Bannir son compte dans Supabase Auth, pour qu'il ne puisse plus renouveler sa session.
3. Le retirer de Supabase, Vercel, GitHub et des outils de l'équipe.
4. S'il avait accès au dashboard Supabase ou aux secrets, changer la clé `service_role` et les autres secrets qu'il pouvait voir.
5. Chaque étape faite dans l'application est journalisée.

## 4. Qui peut lire quoi

Pour le contributeur et l'administrateur, chaque « Oui » suppose une session en double authentification.

| Donnée | Visiteur | Contributeur | Admin |
|---|---|---|---|
| Catégories, musées, sites | Oui | Oui | Oui |
| Fiches et contenus éducatifs publiés | Oui | Oui | Oui |
| Médias des fiches publiées (bucket `publics`) | Oui | Oui | Oui |
| Brouillons : fiches, contenus et leurs médias | Non | Oui | Oui |
| Preuve d'autorisation d'un média (table `medias_autorisations`) | Non | Oui | Oui |
| Crédits d'une fiche publiée (nom et rôle) | Oui | Oui | Oui |
| Son propre profil | — | Oui | Oui |
| Profils des autres membres | Non | Non | Oui |
| Journal de sécurité | Non | Non | Oui |

Les crédits passent par une vue qui n'expose que le nom et le rôle : la table `profils` n'est jamais lisible publiquement.

## 5. Qui peut écrire quoi

Pour le contributeur et l'administrateur, chaque « Oui » suppose une session en double authentification.

| Action | Visiteur | Contributeur | Admin |
|---|---|---|---|
| Créer un compte | Non | Non | Oui, par invitation |
| Modifier son nom | — | Oui | Oui |
| Changer un rôle | Non | Non | Oui, pour les autres |
| Bannir un compte, supprimer la 2FA d'un membre | Non | Non | Oui |
| Créer une fiche ou un contenu éducatif (brouillon) | Non | Oui | Oui |
| Modifier un brouillon, y compris celui d'un autre | Non | Oui | Oui |
| Envoyer un média (dépôt en quarantaine) | Non | Oui | Oui |
| Joindre ou modifier la preuve d'autorisation d'un média | Non | Oui, avant publication | Oui |
| Déclarer sa contribution | Non | Oui, pour lui seul | Oui |
| Publier | Non | Non | Oui |
| Dépublier | Non | Oui | Oui |
| Modifier une fiche publiée | Non | Non, via l'admin | Oui |
| Créer ou modifier catégories, musées, sites | Non | Non | Oui |
| Supprimer une fiche, un média, un contenu | Non | Non | Oui |
| Modifier ou supprimer une entrée du journal | Non | Non | Non |

Le contributeur peut dépublier mais pas publier : retirer une fiche réduit le risque, la mettre en ligne engage le projet. Une correction sur une fiche publiée est transmise à l'administrateur.

## 6. Médias et téléversements

### Quatre buckets

| Bucket | Accès | Contenu |
|---|---|---|
| `quarantaine` | Privé | Fichiers audio tout juste envoyés, pas encore vérifiés |
| `brouillons` | Privé | Médias vérifiés des fiches et contenus non publiés |
| `publics` | Public | Médias des fiches publiées, et seulement eux |
| `autorisations` | Privé | Preuves d'autorisation sous forme de fichier (accords signés), lisibles par l'équipe en double authentification ; jamais copiées vers `publics` |

- Personne n'écrit dans un bucket directement par l'API. Le serveur écrit lui-même les images vérifiées, et délivre pour l'audio une URL d'envoi signée valable pour un seul chemin : `quarantaine/<uid>/<uuid>`.
- Lecture de `brouillons` : contributeur et administrateur (double authentification).
- Publication, dans cet ordre : (1) l'action serveur passe la fiche en publiée avec la session de l'administrateur, ce qui fait vérifier ses droits par la RLS et inscrit son identité dans le journal ; (2) elle copie ensuite les médias de `brouillons` vers `publics` avec `service_role`. Si la copie échoue, la fiche est remise en brouillon. L'ordre inverse exposerait des fichiers publics pour une fiche que la RLS aurait refusé de publier.
- Dépublication, dans le même ordre : la fiche est dépubliée avec la session de l'utilisateur, puis les fichiers sont supprimés de `publics`. Si la suppression échoue, elle est réessayée et l'administrateur est alerté, car les fichiers restent en ligne tant qu'elle n'a pas abouti.
- Après toute publication, dépublication, correction ou suppression, l'action serveur appelle `revalidatePath('/', 'layout')`. Cet appel invalide tout le cache de pages de Next.js : la page de la fiche, le catalogue, les pages de catégorie, de musée et de site, l'accueil. Lister les pages une à une finirait par en oublier une, et le site est assez petit pour que l'invalidation complète ne coûte rien. L'appel se fait dans la Server Action elle-même : depuis une Route Handler, `revalidatePath` sert encore l'ancienne page une fois avant de la régénérer.
- Les fichiers sont supprimés uniquement par l'API Storage, jamais par une requête SQL sur `storage.objects` : Supabase précise qu'une suppression SQL laisse le fichier orphelin dans le bucket.
- Une photo retirée parce que son propriétaire a retiré son accord ne reste pas en ligne plus de 10 minutes. La page disparaît tout de suite grâce à `revalidatePath` ; pour le fichier lui-même, deux caches sont réglés : les fichiers de `publics` sont servis avec `cache-control: max-age=600`, et `next.config` fixe `images.minimumCacheTTL: 600`, car `next/image` garde les images optimisées 4 heures par défaut depuis Next.js 16. À chaque republication, le fichier reçoit un nouveau nom.
- Le serveur renomme chaque fichier avec un UUID. Le nom d'origine n'apparaît jamais dans le chemin.

### Images

- Elles passent par le serveur (route Next.js), qui les convertit en WebP avec `sharp` avant de les écrire dans `brouillons`. La conversion appelle `.rotate()` en premier : sans cela, les photos de téléphone perdent leur orientation quand les métadonnées sont retirées.
- Cette conversion prouve que le fichier est une vraie image (`sharp` refuse le reste), supprime toutes les métadonnées, dont la position GPS, et réduit le risque des fichiers piégés sans l'annuler : décoder une image hostile est en soi une surface d'attaque, et `sharp` a déjà embarqué une faille critique (CVE-2023-4863, dans libwebp). `sharp` est donc maintenu à jour par Dependabot.
- Formats acceptés à l'envoi : JPEG, PNG, WebP. SVG refusé : il peut contenir du JavaScript. HEIC (iPhone) refusé : le contributeur exporte la photo en JPEG.
- Le navigateur réduit l'image à 2 000 pixels de côté avant l'envoi, car Vercel limite une requête à 4,5 Mo.

### Audio

- Le navigateur l'envoie directement dans `quarantaine` avec l'URL signée, sans passer par Vercel.
- Le serveur lit ensuite les premiers octets. S'il s'agit bien d'un MP3 (en-tête `ID3` ou trame MPEG) ou d'un M4A (boîte `ftyp`), il le déplace dans `brouillons`. Sinon, il le supprime.
- Taille maximale : 50 Mo par fichier (limite du plan gratuit Supabase), réglée sur le bucket.
- Les preuves d'autorisation en fichier suivent le même chemin : quarantaine, puis vérification du type (PDF, JPEG ou PNG) avant le déplacement vers `autorisations`. Elles sont toujours servies en téléchargement (`Content-Disposition: attachment`), jamais affichées dans le navigateur.
- Une tâche planifiée supprime, par l'API Storage, les fichiers restés plus de 24 heures dans `quarantaine`.
- Les métadonnées des fichiers audio (titre, auteur) ne sont pas nettoyées en V1. Les enregistrements de téléphone ne contiennent en général pas de position, mais le contributeur vérifie le titre avant l'envoi.

### Vidéo

Pas de vidéo en V1 (décision 2, prise). Les vidéos de téléphone contiennent la position GPS, et la retirer demande `ffmpeg`, que l'offre gratuite de Vercel ne fait pas tourner.

## 7. Règles qu'aucun rôle ne contourne

1. Pas de fiche publiée sans source : une contrainte refuse `est_publiee = true` si `oeuvres.source` est vide.
2. Pas de média publié sans preuve d'accord. Les preuves sont dans `medias_autorisations`, lisible seulement par l'équipe en double authentification. Elles ne sont pas une colonne de `medias` : les visiteurs lisent les lignes de `medias` des fiches publiées, et la RLS filtre des lignes, pas des colonnes. Une contrainte vérifiée à la fin de chaque transaction (trigger de contrainte différé) garantit qu'aucune fiche publiée n'a un média sans preuve. Elle bloque trois cas : publier une fiche incomplète, ajouter un média sans preuve à une fiche publiée, supprimer la preuve d'un média publié.
3. Personne ne s'attribue un rôle. `profils.role` n'est modifiable que par un administrateur, pour un autre compte. Les policies lisent le rôle dans `profils` via la fonction `role_actuel()`, jamais dans les métadonnées du jeton. Cette fonction est `SECURITY DEFINER`, avec `set search_path = ''` et des noms de tables complets (`public.profils`), et elle vit dans un schéma non exposé par l'API (`private`), comme le recommande Supabase. Seul le rôle `authenticated` peut l'exécuter.
4. Aucun droit d'équipe sans double authentification (`aal2`).
5. La clé `service_role` ne quitte jamais le serveur : jamais dans le navigateur, jamais dans une variable `NEXT_PUBLIC_`. En V1, elle sert à trois choses : les invitations, les liens générés et la gestion des comptes, l'écriture des médias vérifiés dans les buckets, la copie de sauvegarde du Storage (secret GitHub Actions). Elle ne sert jamais à modifier les tables de contenu (fiches, contenus, médias, rôles) : ces modifications passent par la session de l'utilisateur, pour que la RLS s'applique et que le journal connaisse l'auteur. Toute action serveur qui l'utilise revérifie elle-même le rôle et la double authentification de l'appelant, car la RLS ne la protège plus.
6. Aucun fichier n'entre dans `brouillons`, `publics` ou `autorisations` sans vérification de son vrai type par le serveur. SVG interdit.
7. Le journal de sécurité ne se modifie ni ne se supprime par l'API, pour personne.
8. Aucun secret n'est commité. Le secret scanning et la push protection sont activés sur le dépôt.

## 8. Journal des actions sensibles

Table `journal_securite` : horodatage, acteur, action, type et identifiant de la cible, détails (`jsonb`).

Actions journalisées : publication, dépublication, suppression (fiche, média, contenu, preuve d'autorisation), changement de rôle, invitation, génération d'un lien, bannissement, suppression d'un facteur 2FA.

- Publication, dépublication, suppressions et changement de rôle sont journalisés par des triggers en base (`SECURITY DEFINER`). Un oubli dans le code de l'application ne crée donc pas de trou.
- Le trigger lit l'auteur avec `auth.uid()`, qui est vide quand la requête vient de `service_role`. Ces modifications se font donc toujours avec la session de l'utilisateur (section 6) ; `service_role` ne sert qu'à déplacer les fichiers.
- Invitation, génération d'un lien, bannissement et suppression de 2FA passent par Supabase Auth, hors des tables : l'action serveur écrit elle-même l'entrée, avec l'identité de l'administrateur.
- Lecture : administrateur, avec double authentification. Insertion, modification et suppression : interdites par l'API (droits retirés à `anon` et `authenticated`).
- Limite : une personne qui a accès au dashboard Supabase peut toujours modifier la table. Le journal est donc exporté chaque nuit avec les sauvegardes, hors de Supabase.
- Conservation : 12 mois minimum.

## 9. Sauvegardes

- Base de données : export quotidien par GitHub Actions (décision 1, prise), puisque le plan gratuit de Supabase ne fournit pas de sauvegarde. Le stockage de destination est privé, hors de Supabase et hors de GitHub, et son accès exige la double authentification.
- Fichiers : les sauvegardes Supabase ne contiennent pas les fichiers du Storage. Les buckets `brouillons`, `publics` et `autorisations` sont copiés chaque nuit hors de Supabase par une GitHub Action. `quarantaine` n'est pas sauvegardé.
- Chiffrement : les sauvegardes contiennent les adresses e-mail de l'équipe. Elles sont chiffrées avec `age` avant de quitter la machine qui les produit. La clé de déchiffrement est détenue par deux personnes.
- Dépôt public : une sauvegarde n'est jamais publiée comme artefact GitHub, même chiffrée, car les artefacts d'un dépôt public sont téléchargeables par tous. Le job l'envoie directement vers le stockage externe. Les journaux d'exécution sont publics eux aussi : rien n'y est affiché (pas de `set -x`, aucun contenu de sauvegarde).
- Le workflow de sauvegarde ne se déclenche que par planification ou à la main sur la branche principale, jamais sur une pull request. Ses secrets sont rangés dans un environnement GitHub protégé.
- Restauration : testée une fois avant le lancement, puis tous les trois mois, sur un projet Supabase séparé. Une sauvegarde jamais restaurée n'est pas une sauvegarde.

## 10. Tests par rôle

- Tests SQL avec pgTAP (`supabase test db`), versionnés dans le dépôt.
- Chaque test simule un profil : anonyme, contributeur sans 2FA (`aal1`), contributeur avec 2FA (`aal2`), administrateur avec 2FA.
- Ils tournent dans GitHub Actions à chaque pull request. La fusion vers la branche principale est bloquée s'ils échouent.
- Toute nouvelle table ou policy arrive avec ses tests dans la même pull request.
- Les actions serveur qui utilisent `service_role` ont leurs propres tests d'intégration, puisque la RLS ne s'y applique pas. L'un d'eux vérifie qu'après une dépublication la page de la fiche renvoie 404 dès la requête suivante.

Tests minimum :

| Profil | Le test vérifie qu'il… |
|---|---|
| Anonyme | lit une fiche publiée et ses médias ; ne lit aucun brouillon, aucun profil, aucune ligne de `medias_autorisations`, aucun fichier de `brouillons` ni d'`autorisations` ; n'écrit nulle part |
| Contributeur sans 2FA | n'a que les droits d'un anonyme |
| Contributeur avec 2FA | crée et modifie un brouillon ; dépublie ; ne publie pas ; ne modifie pas une fiche publiée ; ne change aucun rôle ; ne lit pas le journal |
| Administrateur avec 2FA | publie, et le journal enregistre son identité ; change le rôle d'un autre compte mais pas le sien ; lit le journal |
| Compte sans rôle avec 2FA | n'a que les droits d'un anonyme |
| Tous | ne publient pas une fiche sans source ni une fiche dont un média n'a pas de preuve ; ne suppriment pas la preuve d'un média publié ; ne modifient ni ne suppriment une ligne du journal |

## 11. Accès aux consoles

Le dashboard Supabase, Vercel, l'organisation GitHub et le registrar du nom de domaine donnent un accès qui contourne toutes les règles de ce document.

- La liste des personnes et de leur niveau d'accès est tenue hors du dépôt, qui est public, dans un document privé de l'équipe : publiée, elle désignerait les comptes à cibler en priorité. Elle est revue tous les trois mois.
- Supabase : deux propriétaires maximum.
- Double authentification obligatoire sur les quatre. Sur GitHub, elle est exigée au niveau de l'organisation.
- Branche principale protégée et relecture obligatoire, comme prévu dans le document de projet. Un fichier `CODEOWNERS` couvre `supabase/migrations/` et `docs/securite/` : toute modification de policy ou de ce document exige la relecture du responsable sécurité.

## 12. Modèle de données : changements pour la V1

| Point | Changement |
|---|---|
| Brouillons éducatifs | Ajouter `contenus_educatifs.est_publiee` |
| Journal | Ajouter la table `journal_securite` (section 8) |
| Médias | `medias.chemin_brouillon` obligatoire ; `medias.chemin_public` rempli à la publication, vidé à la dépublication |
| Preuves d'autorisation | Retirer `medias.autorisation` ; créer `medias_autorisations` (`media_id` unique, description de l'accord, chemin du fichier dans `autorisations` s'il y en a un, ajoutée par, date) |
| Invariant de publication | Trigger de contrainte différé sur `oeuvres`, `medias` et `medias_autorisations` (règle 2) |
| Rôles | `profils.role` : `contributeur`, `admin` ou vide (compte sans droit), vide par défaut |
| Lecture du rôle | Fonction `private.role_actuel()` en `SECURITY DEFINER`, `search_path = ''`, utilisée par les policies |

## 13. Décisions

Toutes les décisions ouvertes sont prises.

| N° | Question | Décision |
|---|---|---|
| 1 | Sauvegarde quotidienne de la base | Export chiffré chaque nuit par GitHub Actions vers un stockage externe. À réévaluer au lancement de la V2. |
| 2 | Vidéo en V1 | Non : impossible de retirer la position GPS sur l'offre gratuite, et le site vise la 3G. |
| 3 | Noms des contributeurs affichés publiquement | Oui, via une vue limitée au nom et au rôle. |

## Annexe — Plateforme V2 : paiements et abonnements

Rien de cette annexe n'est construit en V1. Elle conserve les règles déjà décidées pour qu'elles ne soient pas à refaire.

### Profil Abonné

« Abonné » n'est pas un rôle stocké : c'est un compte qui a une ligne `abonnements` avec `statut = actif` ET la date du jour entre `debut` et `fin`. Avoir des abonnés suppose de rouvrir l'inscription publique, avec une protection anti-robots : à décider au moment de la V2.

### Lecture

| Donnée | Visiteur | Abonné |
|---|---|---|
| Partie publique d'une fiche premium (titre, aperçu, résumé, époque, origine) | Oui | Oui |
| Contenu réservé (dossier approfondi, audio complet, images HD) | Non | Oui |
| Contenus éducatifs premium et ressources téléchargeables | Non | Oui |
| Ses abonnements, ses contenus sauvegardés | — | Oui |

Contributeurs et administrateurs lisent le contenu premium sans abonnement, pour pouvoir le rédiger et le relire.

### Règles

- Personne n'écrit directement dans la table `abonnements`, pas même l'administrateur.
- Abonnement payé : écrit par le serveur après vérification (signature du webhook Stripe ; re-vérification de la transaction auprès de l'API CinetPay ou PayDunya). Un webhook reçu deux fois ne crée qu'un abonnement.
- Accès gratuit (partenaire, licence éducative, paiement non reçu) : action serveur réservée à l'administrateur, qui enregistre `fournisseur = manuel`, un motif obligatoire et le nom de l'administrateur. L'action est journalisée.
- Annulation : par Stripe ou le prestataire mobile money, jamais par la base seule. Sinon la base affiche « annulé » pendant que la carte continue d'être prélevée.
- « Abonné » se vérifie sur les dates, pas seulement sur le statut.
- Fichiers premium dans un bucket privé. L'URL signée est générée par le serveur après vérification de l'abonnement. Durée de 60 minutes, à réduire à 10–15 minutes pour l'audio si des fuites apparaissent.
- Hébergement : l'offre gratuite de Vercel (Hobby) est réservée à un usage non commercial. Il faut passer sur un plan payant avant d'encaisser le premier paiement.

### Modèle de données

| Point | Changement |
|---|---|
| Contenu premium | Table `oeuvres_premium` (une ligne par fiche) avec sa propre policy : la RLS filtre des lignes, pas des colonnes |
| Médias premium | Ajouter `medias.est_premium` |
| Contenus sauvegardés | Table `favoris` (`profil_id`, `oeuvre_id`), lisible et modifiable par son seul propriétaire |
| Accès manuels | `abonnements.fournisseur` accepte `manuel` ; colonnes `motif` et `accorde_par` |
| Doublons de paiement | Contrainte `UNIQUE` sur `abonnements.reference_externe` |
