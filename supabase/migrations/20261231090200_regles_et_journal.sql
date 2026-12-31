-- Règles qui dépendent de l'ancienne et de la nouvelle valeur, invariant de publication, journal.

-- Vrai pour une migration ou une requête du dashboard, faux pour toute requête de l'API.
create function private.est_maintenance()
returns boolean
language sql
stable
set search_path = ''
as $$
  select current_user in ('postgres', 'supabase_admin');
$$;

create function private.est_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal' = 'aal2' and private.role_actuel() = 'admin', false);
$$;

revoke execute on function private.est_maintenance(), private.est_admin() from public, anon;
grant execute on function private.est_maintenance(), private.est_admin() to authenticated;

-- Création du profil --------------------------------------------------------------------------
-- Seul le nom vient des métadonnées. Le rôle reste vide : l'utilisateur peut modifier ses
-- métadonnées, elles ne donnent donc jamais de droit.
create function private.creer_profil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profils (id, nom_complet)
  values (new.id, left(trim(coalesce(new.raw_user_meta_data ->> 'nom_complet', '')), 120));
  return new;
end;
$$;

create trigger creer_profil
  after insert on auth.users
  for each row execute function private.creer_profil();

-- Profils : chacun son nom, et personne ne s'attribue un rôle ---------------------------------
create function private.proteger_profil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if private.est_maintenance() then
    return new;
  end if;
  if new.role is distinct from old.role
    and (not private.est_admin() or old.id = auth.uid()) then
    raise exception 'Seul un administrateur change un rôle, et jamais le sien.' using errcode = '42501';
  end if;
  if new.nom_complet is distinct from old.nom_complet and old.id is distinct from auth.uid() then
    raise exception 'Chacun modifie uniquement son propre nom.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger proteger_profil
  before update on public.profils
  for each row execute function private.proteger_profil();

-- Fiches et contenus : qui publie, qui modifie ------------------------------------------------
create function private.proteger_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if private.est_maintenance() or private.est_admin() then
    return new;
  end if;
  if new.est_publiee and not old.est_publiee then
    raise exception 'Seul un administrateur peut publier.' using errcode = '42501';
  end if;
  if new.est_publiee and old.est_publiee then
    raise exception 'Seul un administrateur modifie un contenu publié.' using errcode = '42501';
  end if;
  return new;
end;
$$;

create function private.dater_publication()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.est_publiee and not old.est_publiee then
    new.publiee_le := now();
  elsif not new.est_publiee then
    new.publiee_le := null;
  end if;
  return new;
end;
$$;

create trigger proteger_publication
  before update on public.oeuvres
  for each row execute function private.proteger_publication();
create trigger proteger_publication
  before update on public.contenus_educatifs
  for each row execute function private.proteger_publication();
create trigger dater_publication
  before update of est_publiee on public.oeuvres
  for each row execute function private.dater_publication();

-- Invariant : tout média d'une fiche publiée a une preuve et un fichier public, et aucun média
-- d'un brouillon n'a de fichier public. Vérifié à la fin de la transaction, pour permettre
-- d'enregistrer la fiche et ses médias en plusieurs requêtes.
create function private.verifier_fiche()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  fiches uuid[];
  fiche record;
begin
  if tg_table_name = 'oeuvres' then
    fiches := array[new.id];
  elsif tg_table_name = 'medias' then
    fiches := array[new.oeuvre_id];
  else
    select array_agg(m.oeuvre_id) into fiches
    from public.medias as m where m.id in (old.media_id, new.media_id);
  end if;

  -- Le verrou évite qu'une publication et la suppression d'une preuve, lancées en même temps,
  -- se valident chacune sans voir l'autre.
  for fiche in
    select o.id, o.est_publiee from public.oeuvres as o
    where o.id = any (fiches) order by o.id for no key update
  loop
    if fiche.est_publiee and exists (
      select 1 from public.medias as m
      left join public.medias_autorisations as a on a.media_id = m.id
      where m.oeuvre_id = fiche.id and a.id is null
    ) then
      raise exception 'Une fiche publiée ne peut pas avoir de média sans preuve d''autorisation.'
        using errcode = '23514', constraint = 'fiche_publiee_complete';
    end if;
    if exists (
      select 1 from public.medias as m
      where m.oeuvre_id = fiche.id and (m.chemin_public is not null) <> fiche.est_publiee
    ) then
      raise exception 'Les fichiers publics ne correspondent pas à l''état de la fiche.'
        using errcode = '23514', constraint = 'fiche_publiee_complete';
    end if;
  end loop;
  return null;
end;
$$;

create constraint trigger fiche_publiee_complete
  after update of est_publiee on public.oeuvres
  deferrable initially deferred
  for each row execute function private.verifier_fiche();
create constraint trigger fiche_publiee_complete
  after insert or update on public.medias
  deferrable initially deferred
  for each row execute function private.verifier_fiche();
create constraint trigger fiche_publiee_complete
  after update or delete on public.medias_autorisations
  deferrable initially deferred
  for each row execute function private.verifier_fiche();

-- Journal -------------------------------------------------------------------------------------
-- Écrit par la base : un oubli dans l'application ne crée pas de trou.
create function private.journaliser()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ligne jsonb := to_jsonb(old);
  action_journal text;
  informations jsonb;
begin
  if tg_op = 'DELETE' then
    action_journal := 'suppression';
    informations := jsonb_strip_nulls(jsonb_build_object(
      'titre', ligne -> 'titre_fr', 'slug', ligne -> 'slug', 'etait_publiee', ligne -> 'est_publiee',
      'oeuvre_id', ligne -> 'oeuvre_id', 'media_id', ligne -> 'media_id',
      'chemin_brouillon', ligne -> 'chemin_brouillon', 'chemin_public', ligne -> 'chemin_public',
      'chemin_fichier', ligne -> 'chemin_fichier'));
  elsif tg_table_name = 'profils' then
    action_journal := 'changement_role';
    informations := jsonb_build_object('avant', old.role, 'apres', new.role);
  else
    action_journal := case when new.est_publiee then 'publication' else 'depublication' end;
    informations := jsonb_build_object('titre', new.titre_fr, 'slug', new.slug);
  end if;

  insert into public.journal_securite (acteur, action, cible_type, cible_id, details)
  values (auth.uid(), action_journal, tg_table_name, old.id, informations);
  return null;
end;
$$;

create trigger journal_publication after update on public.oeuvres
  for each row when (old.est_publiee is distinct from new.est_publiee)
  execute function private.journaliser();
create trigger journal_publication after update on public.contenus_educatifs
  for each row when (old.est_publiee is distinct from new.est_publiee)
  execute function private.journaliser();
create trigger journal_role after update on public.profils
  for each row when (old.role is distinct from new.role)
  execute function private.journaliser();
create trigger journal_suppression after delete on public.oeuvres
  for each row execute function private.journaliser();
create trigger journal_suppression after delete on public.contenus_educatifs
  for each row execute function private.journaliser();
create trigger journal_suppression after delete on public.medias
  for each row execute function private.journaliser();
create trigger journal_suppression after delete on public.medias_autorisations
  for each row execute function private.journaliser();

revoke execute on function private.creer_profil(), private.proteger_profil(),
  private.proteger_publication(), private.dater_publication(), private.verifier_fiche(),
  private.journaliser() from public, anon, authenticated;
