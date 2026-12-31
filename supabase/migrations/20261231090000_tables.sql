-- Tables de la V1. Les droits et les policies sont dans les migrations suivantes :
-- tant qu'elles ne sont pas appliquées, personne n'accède à rien par l'API.

create extension if not exists unaccent with schema extensions;

-- Français, sans tenir compte des accents : « Labe » doit trouver « Labé ».
create text search configuration public.francais (copy = pg_catalog.french);
alter text search configuration public.francais
  alter mapping for hword, hword_part, word
  with extensions.unaccent, pg_catalog.french_stem;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom_fr text not null check (nom_fr ~ '\S'),
  nom_en text,
  description_fr text,
  description_en text
);

create table public.musees (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom text not null check (nom ~ '\S'),
  ville text not null,
  region text not null check (region in
    ('Boké', 'Conakry', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré')),
  description_fr text,
  description_en text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  source text,
  check ((latitude is null) = (longitude is null))
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nom text not null check (nom ~ '\S'),
  region text not null check (region in
    ('Boké', 'Conakry', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré')),
  type text not null check (type ~ '\S'),
  description_fr text,
  description_en text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  source text,
  check ((latitude is null) = (longitude is null))
);

-- Fiches patrimoine : objets, lieux et patrimoine immatériel.
create table public.oeuvres (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre_fr text not null check (titre_fr ~ '\S'),
  titre_en text,
  description_fr text,
  description_en text,
  contexte_fr text,
  epoque text,
  origine text,
  region text check (region in
    ('Boké', 'Conakry', 'Faranah', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Nzérékoré')),
  source text,
  est_publiee boolean not null default false,
  a_la_une boolean not null default false,
  publiee_le timestamptz,
  categorie_id uuid not null references public.categories (id) on delete restrict,
  musee_id uuid references public.musees (id) on delete restrict,
  site_id uuid references public.sites (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  recherche tsvector generated always as (
    setweight(to_tsvector('public.francais', titre_fr), 'A')
    || setweight(to_tsvector('public.francais',
         coalesce(origine, '') || ' ' || coalesce(region, '') || ' ' || coalesce(epoque, '')), 'B')
    || setweight(to_tsvector('public.francais',
         coalesce(description_fr, '') || ' ' || coalesce(contexte_fr, '')), 'C')
  ) stored,
  -- coalesce est indispensable : un CHECK dont le résultat est NULL est accepté.
  constraint fiche_publiee_avec_source check (not est_publiee or coalesce(source, '') ~ '\S'),
  constraint date_de_publication_coherente check (est_publiee = (publiee_le is not null))
);

create index oeuvres_recherche_idx on public.oeuvres using gin (recherche);
create index oeuvres_publiees_idx on public.oeuvres (publiee_le desc) where est_publiee;
create index oeuvres_categorie_idx on public.oeuvres (categorie_id);
create index oeuvres_musee_idx on public.oeuvres (musee_id);
create index oeuvres_site_idx on public.oeuvres (site_id);

create table public.medias (
  id uuid primary key default gen_random_uuid(),
  oeuvre_id uuid not null references public.oeuvres (id) on delete cascade,
  type text not null check (type in ('image', 'audio')),
  -- Noms choisis par le serveur : un UUID et une extension connue, jamais le nom d'origine.
  chemin_brouillon text not null unique,
  chemin_public text unique,
  legende_fr text,
  legende_en text,
  texte_alt text,
  ordre integer not null default 0,
  constraint chemins_valides check (
    chemin_brouillon ~ case type
      when 'image' then '^[0-9a-f-]{36}\.webp$' else '^[0-9a-f-]{36}\.(mp3|m4a)$' end
    and (chemin_public is null or chemin_public ~ case type
      when 'image' then '^[0-9a-f-]{36}\.webp$' else '^[0-9a-f-]{36}\.(mp3|m4a)$' end)
  ),
  constraint image_avec_texte_alt check (type <> 'image' or coalesce(texte_alt, '') ~ '\S')
);

create index medias_oeuvre_idx on public.medias (oeuvre_id, ordre);

create table public.contenus_educatifs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  titre_fr text not null check (titre_fr ~ '\S'),
  titre_en text,
  corps_fr text,
  corps_en text,
  niveau text not null check (niveau in ('primaire', 'secondaire', 'universitaire')),
  est_publiee boolean not null default false,
  oeuvre_id uuid references public.oeuvres (id) on delete set null,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint contenu_publie_avec_source check (not est_publiee or coalesce(source, '') ~ '\S')
);

create index contenus_educatifs_oeuvre_idx on public.contenus_educatifs (oeuvre_id);

-- Un compte sans rôle n'a aucun droit.
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom_complet text not null default '' check (length(nom_complet) <= 120),
  role text check (role in ('contributeur', 'admin')),
  created_at timestamptz not null default now()
);

-- Table séparée de medias : la RLS filtre des lignes, pas des colonnes, et les visiteurs
-- lisent les lignes de medias des fiches publiées.
create table public.medias_autorisations (
  id uuid primary key default gen_random_uuid(),
  media_id uuid not null unique references public.medias (id) on delete cascade,
  description text not null check (description ~ '\S'),
  chemin_fichier text unique check (chemin_fichier ~ '^[0-9a-f-]{36}\.(pdf|jpg|png)$'),
  ajoutee_par uuid not null default auth.uid() references public.profils (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index medias_autorisations_ajoutee_par_idx on public.medias_autorisations (ajoutee_par);

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  profil_id uuid not null default auth.uid() references public.profils (id) on delete restrict,
  oeuvre_id uuid not null references public.oeuvres (id) on delete cascade,
  role text not null check (role in ('rédaction', 'photographie', 'audio', 'traduction')),
  created_at timestamptz not null default now(),
  unique (profil_id, oeuvre_id, role)
);

create index contributions_oeuvre_idx on public.contributions (oeuvre_id);

-- Pas de clé étrangère : une entrée doit survivre à la suppression de sa cible ou de son auteur.
create table public.journal_securite (
  id bigint generated always as identity primary key,
  horodatage timestamptz not null default now(),
  acteur uuid,
  action text not null check (action in (
    'publication', 'depublication', 'suppression', 'changement_role',
    'invitation', 'generation_lien', 'bannissement', 'suppression_2fa',
    'echec_suppression_fichier')),
  cible_type text not null,
  cible_id uuid,
  details jsonb not null default '{}'
);

create index journal_securite_horodatage_idx on public.journal_securite (horodatage desc);

comment on column public.journal_securite.acteur is
  'Vide quand la modification vient du dashboard Supabase et non de l''application.';
