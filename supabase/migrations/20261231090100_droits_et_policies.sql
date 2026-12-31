-- Qui peut lire et écrire quoi (règles d'accès, sections 4 et 5).
-- Deux barrières : les GRANT limitent les tables et les colonnes, les policies limitent les lignes.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Le rôle est relu en base à chaque requête : le retirer prend effet immédiatement.
create function private.role_actuel()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profils as p where p.id = (select auth.uid());
$$;

revoke execute on function private.role_actuel() from public, anon;
grant execute on function private.role_actuel() to authenticated;

-- On repart de zéro, quels que soient les droits par défaut du projet.
-- service_role n'a aucun droit sur les tables : la clé secrète ne peut pas modifier le contenu.
revoke all on all tables in schema public from anon, authenticated, service_role;

alter table public.categories enable row level security;
alter table public.musees enable row level security;
alter table public.sites enable row level security;
alter table public.oeuvres enable row level security;
alter table public.medias enable row level security;
alter table public.medias_autorisations enable row level security;
alter table public.contenus_educatifs enable row level security;
alter table public.profils enable row level security;
alter table public.contributions enable row level security;
alter table public.journal_securite enable row level security;

-- Lecture publique ----------------------------------------------------------------------------
-- Les policies visent aussi `authenticated` : sans double authentification, un membre garde
-- les droits d'un visiteur.

grant select on public.categories, public.musees, public.sites, public.oeuvres,
  public.medias, public.contenus_educatifs to anon, authenticated;

create policy lecture_publique on public.categories
  for select to anon, authenticated using (true);
create policy lecture_publique on public.musees
  for select to anon, authenticated using (true);
create policy lecture_publique on public.sites
  for select to anon, authenticated using (true);
create policy lecture_publique on public.oeuvres
  for select to anon, authenticated using (est_publiee);
create policy lecture_publique on public.contenus_educatifs
  for select to anon, authenticated using (est_publiee);
create policy lecture_publique on public.medias
  for select to anon, authenticated
  using (exists (select 1 from public.oeuvres as o where o.id = oeuvre_id and o.est_publiee));

-- Lieux et catégories : écriture par l'administrateur -----------------------------------------

grant insert, update on public.categories, public.musees, public.sites to authenticated;

create policy creation_admin on public.categories for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
create policy modification_admin on public.categories for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
create policy creation_admin on public.musees for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
create policy modification_admin on public.musees for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
create policy creation_admin on public.sites for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
create policy modification_admin on public.sites for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');

-- Fiches --------------------------------------------------------------------------------------
-- Une fiche naît toujours en brouillon. Le trigger de la migration suivante décide qui publie
-- et qui modifie une fiche publiée : une policy ne peut pas comparer l'ancienne et la nouvelle ligne.

grant insert (slug, titre_fr, titre_en, description_fr, description_en, contexte_fr, epoque,
  origine, region, source, a_la_une, categorie_id, musee_id, site_id) on public.oeuvres to authenticated;
grant update (slug, titre_fr, titre_en, description_fr, description_en, contexte_fr, epoque,
  origine, region, source, a_la_une, categorie_id, musee_id, site_id, est_publiee)
  on public.oeuvres to authenticated;
grant delete on public.oeuvres to authenticated;

create policy lecture_equipe on public.oeuvres for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy creation_equipe on public.oeuvres for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin')
    and not est_publiee);
create policy modification_equipe on public.oeuvres for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy suppression_admin on public.oeuvres for delete to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');

-- Contenus éducatifs --------------------------------------------------------------------------

grant insert (slug, titre_fr, titre_en, corps_fr, corps_en, niveau, oeuvre_id, source)
  on public.contenus_educatifs to authenticated;
grant update (slug, titre_fr, titre_en, corps_fr, corps_en, niveau, oeuvre_id, source, est_publiee)
  on public.contenus_educatifs to authenticated;
grant delete on public.contenus_educatifs to authenticated;

create policy lecture_equipe on public.contenus_educatifs for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy creation_equipe on public.contenus_educatifs for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin')
    and not est_publiee);
create policy modification_equipe on public.contenus_educatifs for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy suppression_admin on public.contenus_educatifs for delete to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');

-- Médias : le contributeur n'agit que sur les brouillons --------------------------------------

grant insert (id, oeuvre_id, type, chemin_brouillon, legende_fr, legende_en, texte_alt, ordre)
  on public.medias to authenticated;
grant update (legende_fr, legende_en, texte_alt, ordre, chemin_public) on public.medias to authenticated;
grant delete on public.medias to authenticated;

create policy lecture_equipe on public.medias for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy creation_equipe on public.medias for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur'
        and exists (select 1 from public.oeuvres as o where o.id = oeuvre_id and not o.est_publiee))));
create policy modification_equipe on public.medias for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur'
        and exists (select 1 from public.oeuvres as o where o.id = oeuvre_id and not o.est_publiee))));
create policy suppression_admin on public.medias for delete to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');

-- Preuves d'autorisation ----------------------------------------------------------------------
-- `ajoutee_par` n'est pas modifiable par l'API : la base y inscrit l'auteur réel.

grant select, delete on public.medias_autorisations to authenticated;
grant insert (media_id, description, chemin_fichier) on public.medias_autorisations to authenticated;
grant update (description, chemin_fichier) on public.medias_autorisations to authenticated;

create policy lecture_equipe on public.medias_autorisations for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy creation_equipe on public.medias_autorisations for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur'
        and exists (select 1 from public.medias as m join public.oeuvres as o on o.id = m.oeuvre_id
          where m.id = media_id and not o.est_publiee))));
create policy modification_equipe on public.medias_autorisations for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur'
        and exists (select 1 from public.medias as m join public.oeuvres as o on o.id = m.oeuvre_id
          where m.id = media_id and not o.est_publiee))));
create policy suppression_admin on public.medias_autorisations for delete to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');

-- Profils -------------------------------------------------------------------------------------

grant select on public.profils to authenticated;
grant update (nom_complet, role) on public.profils to authenticated;

create policy lecture_equipe on public.profils for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur' and id = (select auth.uid()))));
create policy modification_equipe on public.profils for update to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur' and id = (select auth.uid()))));

-- Contributions -------------------------------------------------------------------------------
-- Le contributeur déclare la sienne avant publication : après, cela modifierait une fiche en ligne.

grant select on public.contributions to authenticated;
grant insert (profil_id, oeuvre_id, role) on public.contributions to authenticated;

create policy lecture_equipe on public.contributions for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
create policy creation_equipe on public.contributions for insert to authenticated
  with check (((select auth.jwt()) ->> 'aal') = 'aal2'
    and ((select private.role_actuel()) = 'admin'
      or ((select private.role_actuel()) = 'contributeur'
        and profil_id = (select auth.uid())
        and exists (select 1 from public.oeuvres as o where o.id = oeuvre_id and not o.est_publiee))));

-- La vue s'exécute avec les droits de son propriétaire et contourne donc la RLS : c'est voulu,
-- car profils n'est jamais lisible publiquement. Elle n'expose que le nom et le rôle, et
-- seulement pour les fiches publiées. L'avertissement 0010 (security_definer_view) du
-- conseiller Supabase est attendu ici.
create view public.credits with (security_barrier = true) as
  select c.oeuvre_id, p.nom_complet, c.role
  from public.contributions as c
  join public.profils as p on p.id = c.profil_id
  join public.oeuvres as o on o.id = c.oeuvre_id
  where o.est_publiee and p.nom_complet <> '';

revoke all on public.credits from anon, authenticated, service_role;
grant select on public.credits to anon, authenticated;

-- Journal : lecture seule, pour l'administrateur ----------------------------------------------

grant select on public.journal_securite to authenticated;

create policy lecture_admin on public.journal_securite for select to authenticated
  using (((select auth.jwt()) ->> 'aal') = 'aal2' and (select private.role_actuel()) = 'admin');
