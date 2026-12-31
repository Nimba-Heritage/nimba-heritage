-- Fonctions appelées par le serveur Next.js.

-- Publier et dépublier s'exécutent avec les droits de l'appelant : la RLS s'applique et le
-- journal connaît l'auteur.

-- p_chemins associe chaque média à son futur nom dans le bucket publics : {"<media_id>": "<uuid>.webp"}
create function public.publier_fiche(p_oeuvre_id uuid, p_chemins jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.oeuvres set est_publiee = true where id = p_oeuvre_id and not est_publiee;
  if not found then
    raise exception 'Fiche introuvable ou déjà publiée.' using errcode = 'P0002';
  end if;
  update public.medias set chemin_public = p_chemins ->> id::text where oeuvre_id = p_oeuvre_id;
  -- Vérifie l'invariant maintenant, pour que l'erreur revienne à l'appelant.
  set constraints public.fiche_publiee_complete immediate;
  set constraints public.fiche_publiee_complete deferred;
end;
$$;

-- Renvoie les fichiers que le serveur doit supprimer du bucket publics.
create function public.depublier_fiche(p_oeuvre_id uuid)
returns text[]
language plpgsql
security invoker
set search_path = ''
as $$
declare
  chemins text[];
begin
  select coalesce(array_agg(m.chemin_public), '{}') into chemins
  from public.medias as m where m.oeuvre_id = p_oeuvre_id and m.chemin_public is not null;

  update public.oeuvres set est_publiee = false where id = p_oeuvre_id and est_publiee;
  if not found then
    raise exception 'Fiche introuvable ou déjà en brouillon.' using errcode = 'P0002';
  end if;
  update public.medias set chemin_public = null where oeuvre_id = p_oeuvre_id;
  set constraints public.fiche_publiee_complete immediate;
  set constraints public.fiche_publiee_complete deferred;
  return chemins;
end;
$$;

revoke execute on function public.publier_fiche(uuid, jsonb), public.depublier_fiche(uuid)
  from public, anon, service_role;
grant execute on function public.publier_fiche(uuid, jsonb), public.depublier_fiche(uuid)
  to authenticated;

-- Les actions sur les comptes passent par Supabase Auth, hors de nos tables : aucun trigger ne
-- les voit. Le serveur les inscrit ici, après avoir vérifié la session de l'auteur.
-- service_role n'a aucun autre accès au journal.
create function public.journaliser_action_serveur(
  p_acteur uuid, p_action text, p_cible_id uuid, p_details jsonb default '{}')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  role_acteur text := (select p.role from public.profils as p where p.id = p_acteur);
begin
  if p_action in ('invitation', 'generation_lien', 'bannissement', 'suppression_2fa') then
    if role_acteur is distinct from 'admin' then
      raise exception 'Action réservée à un administrateur.' using errcode = '42501';
    end if;
  elsif p_action = 'echec_suppression_fichier' then
    if role_acteur is null then
      raise exception 'Action réservée à l''équipe.' using errcode = '42501';
    end if;
  else
    raise exception 'Action non autorisée : %', p_action using errcode = '22023';
  end if;

  insert into public.journal_securite (acteur, action, cible_type, cible_id, details)
  values (p_acteur, p_action,
    case p_action when 'echec_suppression_fichier' then 'oeuvres' else 'profils' end,
    p_cible_id, coalesce(p_details, '{}'));
end;
$$;

revoke execute on function public.journaliser_action_serveur(uuid, text, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.journaliser_action_serveur(uuid, text, uuid, jsonb) to service_role;
