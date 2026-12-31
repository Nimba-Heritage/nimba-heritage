# Nimba Héritage

Plateforme numérique du patrimoine culturel guinéen « hors les murs » :
sites et monuments hors de Conakry, musées régionaux, patrimoine immatériel.

> Version 1 en construction. Ce README est complété à chaque phase.

## Prérequis

- Node.js 24 (`nvm use` lit `.nvmrc`)
- Docker, pour la base de données locale

## Installation

```bash
npm ci
npx supabase start           # base locale, migrations et exemples fictifs
cp .env.example .env.local   # puis remplir avec les valeurs de : npx supabase status
npm run dev                  # http://localhost:3000
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` puis `npm start` | Version de production |
| `npm run lint` | Règles de qualité du code |
| `npm run typecheck` | Vérification des types |
| `npm test` | Tests unitaires |
| `npm run test:db` | Tests de sécurité de la base, profil par profil |
| `npm run db:reset` | Recrée la base locale à partir des migrations |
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
| `docs/securite/` | Documentation de sécurité |
