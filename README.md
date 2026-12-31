# Nimba Héritage

Plateforme numérique du patrimoine culturel guinéen « hors les murs » :
sites et monuments hors de Conakry, musées régionaux, patrimoine immatériel.

## Prérequis

- Node.js 24 (`nvm use` lit `.nvmrc`)
- Docker, pour la base de données locale

## Installation

```bash
npm ci
npx supabase start           # base locale, migrations et exemples fictifs
npm run env:local            # crée .env.local pour la base locale
npm run dev                  # http://localhost:3000
```

`.env.example` décrit chaque variable. `.env.local` n'est jamais commité.

### Premier compte en local

1. Dans Studio (http://127.0.0.1:54323), **Authentication > Users > Add user**, avec un mot de passe
   d'au moins 12 caractères et « Auto Confirm User ».
2. Dans **SQL Editor** :

   ```sql
   update public.profils set role = 'admin', nom_complet = 'Votre nom'
   where id = (select id from auth.users where email = 'votre@adresse');
   ```

3. Connectez-vous sur http://localhost:3000/connexion et activez la double authentification.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run env:local` | Crée `.env.local` avec les clés de la base locale |
| `npm run dev` | Serveur de développement |
| `npm run build` puis `npm start` | Version de production |
| `npm run lint` | Règles de qualité du code |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests unitaires |
| `npm run test:e2e` | Parcours complet dans Chrome, sur la base locale uniquement |
| `npm run test:db` | Tests de sécurité de la base, profil par profil |
| `npm run db:reset` | Recrée la base locale à partir des migrations |
| `npm run sauvegarde`, `npm run restauration` | Voir [sauvegardes](docs/exploitation/sauvegardes.md) |
| `npm run logos` | Régénère les images du logo (demande le logo d'origine dans `docs/sources/`) |

## Structure

| Dossier | Contenu |
|---|---|
| `src/app/` | Pages |
| `src/composants/` | Composants partagés |
| `src/lib/` | Logique serveur et sécurité |
| `src/textes/` | Textes de l'interface |
| `supabase/migrations/` | Structure, droits et règles de la base |
| `supabase/tests/` | Tests de sécurité de la base |
| `tests/e2e/` | Parcours joués dans un navigateur |
| `scripts/` | Configuration locale, logos, sauvegarde |
| `docs/` | Sécurité, exploitation, contenu |

## Contribuer

1. Créez une branche, jamais de travail direct sur `main`.
2. Avant chaque commit : `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
3. Ouvrez une pull request. La CI relance ces contrôles, les tests de la base et les parcours dans Chrome.
4. Toute nouvelle table ou policy arrive avec ses tests dans la même pull request.

## Documentation

| Sujet | Document |
|---|---|
| Règles de sécurité, qui font foi | [regles-acces.md](docs/securite/regles-acces.md) |
| Où chaque règle est appliquée et testée | [conformite-v1.md](docs/securite/conformite-v1.md) |
| Mise en ligne | [deploiement-vercel.md](docs/exploitation/deploiement-vercel.md), [checklist-supabase.md](docs/exploitation/checklist-supabase.md), [premier-admin.md](docs/exploitation/premier-admin.md) |
| Sauvegarder et restaurer | [sauvegardes.md](docs/exploitation/sauvegardes.md) |
| Réagir à un incident | [incidents.md](docs/exploitation/incidents.md) |
| Tests avant le lancement | [tests-manuels.md](docs/tests-manuels.md) |
| Écrire une fiche | [guide-redaction.md](docs/contenu/guide-redaction.md) |
