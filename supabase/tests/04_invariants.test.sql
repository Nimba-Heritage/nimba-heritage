-- Règles qu'aucun rôle ne contourne (section 7) : testées avec l'administrateur, le plus puissant.
begin;
\ir commun/fixtures.psql
select plan(34);
select tests.connexion('a0000000-0000-0000-0000-000000000001', 'aal2');

-- Règle 1 : pas de publication sans source
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000004', '{}')$q$,
  '23514', null, 'source NULL refusée');
update public.oeuvres set source = E' \n\t ' where slug = 'exemple-sans-source';
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000004', '{}')$q$,
  '23514', null, 'source faite d''espaces refusée');
select throws_ok($q$update public.oeuvres set source = null where slug = 'exemple-publiee'$q$,
  '23514', null, 'source d''une fiche publiée impossible à effacer');
select throws_ok($q$update public.contenus_educatifs set source = '' where slug = 'exemple-cours'$q$,
  '23514', null, 'source d''un contenu publié impossible à effacer');

-- Règle 2 : pas de média publié sans preuve
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000003',
  '{"c0000000-0000-0000-0000-000000000003": "e0000000-0000-0000-0000-000000000003.webp"}')$q$,
  '23514', null, 'fiche avec un média sans preuve refusée');
select is((select est_publiee from public.oeuvres where slug = 'exemple-sans-preuve'), false,
  'après l''échec, la fiche reste en brouillon');

create function pg_temp.verifie(p_sql text) returns void language plpgsql as $$
begin
  execute p_sql;
  set constraints all immediate;
end $$;

select throws_ok($q$select pg_temp.verifie($s$insert into public.medias (oeuvre_id, type, chemin_brouillon, texte_alt)
  values ('b0000000-0000-0000-0000-000000000001', 'image', 'd0000000-0000-0000-0000-000000000044.webp', 'Alt')$s$)$q$,
  '23514', null, 'média sans preuve impossible à ajouter à une fiche publiée');
select throws_ok($q$select pg_temp.verifie($s$delete from public.medias_autorisations
  where media_id = 'c0000000-0000-0000-0000-000000000001'$s$)$q$,
  '23514', null, 'preuve d''un média publié impossible à supprimer');
select throws_ok($q$select pg_temp.verifie($s$update public.oeuvres set est_publiee = true
  where slug = 'exemple-sans-preuve'$s$)$q$, '23514', null, 'même par une requête directe');
select throws_ok($q$select pg_temp.verifie($s$update public.oeuvres set est_publiee = false
  where slug = 'exemple-publiee'$s$)$q$, '23514', null, 'dépublier sans retirer les fichiers publics est refusé');
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000002', '{}')$q$,
  '23514', null, 'publier sans indiquer les fichiers publics est refusé');

-- Images et noms de fichiers
select throws_ok($q$insert into public.medias (oeuvre_id, type, chemin_brouillon)
  values ('b0000000-0000-0000-0000-000000000002', 'image', 'd0000000-0000-0000-0000-000000000055.webp')$q$,
  '23514', null, 'image sans texte alternatif refusée');
select throws_ok($q$insert into public.medias (oeuvre_id, type, chemin_brouillon, texte_alt)
  values ('b0000000-0000-0000-0000-000000000002', 'image', 'd0000000-0000-0000-0000-000000000055.svg', 'Alt')$q$,
  '23514', null, 'SVG refusé');
select throws_ok($q$insert into public.medias (oeuvre_id, type, chemin_brouillon, texte_alt)
  values ('b0000000-0000-0000-0000-000000000002', 'image', '../autorisations/x.webp', 'Alt')$q$,
  '23514', null, 'chemin vers un autre dossier refusé');

-- Règle 7 : le journal ne s'écrit pas, ne se modifie pas et ne s'efface pas par l'API
select throws_ok('update public.journal_securite set acteur = null', '42501', null, 'admin : journal non modifiable');
select throws_ok('delete from public.journal_securite', '42501', null, 'admin : journal non supprimable');
select throws_ok('truncate public.journal_securite', '42501', null, 'admin : journal non vidable');
select throws_ok($q$insert into public.journal_securite (action, cible_type) values ('publication', 'oeuvres')$q$,
  '42501', null, 'admin : aucune fausse entrée');
select throws_ok($q$select public.journaliser_action_serveur(
  'a0000000-0000-0000-0000-000000000001', 'invitation', null)$q$, '42501', null, 'fonction du serveur inaccessible à un membre');

-- Règle 5 : la clé secrète ne touche pas au contenu
reset role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true);
set local role service_role;
select throws_ok($q$update public.oeuvres set est_publiee = true$q$, '42501', null, 'clé secrète : ne publie pas');
select throws_ok($q$update public.profils set role = 'admin'$q$, '42501', null, 'clé secrète : ne change aucun rôle');
select throws_ok('delete from public.journal_securite', '42501', null, 'clé secrète : n''efface pas le journal');
select throws_ok($q$insert into public.journal_securite (action, cible_type) values ('publication', 'oeuvres')$q$,
  '42501', null, 'clé secrète : n''écrit pas librement dans le journal');
select lives_ok($q$select public.journaliser_action_serveur('a0000000-0000-0000-0000-000000000001', 'invitation',
  'a0000000-0000-0000-0000-000000000004')$q$, 'clé secrète : inscrit l''invitation d''un admin');
select throws_ok($q$select public.journaliser_action_serveur('a0000000-0000-0000-0000-000000000002', 'bannissement',
  'a0000000-0000-0000-0000-000000000003')$q$, '42501', null, 'une action de compte attribuée à un contributeur est refusée');
select throws_ok($q$select public.journaliser_action_serveur('a0000000-0000-0000-0000-000000000001', 'publication',
  null)$q$, '22023', null, 'une publication ne s''inscrit pas par cette fonction');

-- Contrôles sur toute la base : ils échoueront si une future table est mal protégée.
reset role;
select is_empty($q$select relname from pg_class where relnamespace = 'public'::regnamespace
  and relkind in ('r', 'p') and not relrowsecurity$q$, 'RLS activée sur toutes les tables');
select is_empty($q$select table_name, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'service_role'$q$, 'aucun droit de table pour service_role');
select is_empty($q$select table_name, privilege_type from information_schema.role_table_grants
  where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT'$q$, 'aucun droit d''écriture pour anon');
select is_empty($q$select p.oid::regprocedure from pg_proc as p
  where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
  and has_function_privilege('anon', p.oid, 'execute')$q$, 'aucune fonction exécutable par anon');
select is_empty($q$select p.oid::regprocedure from pg_proc as p
  where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
  and not coalesce(p.proconfig, '{}') @> array['search_path=""']$q$, 'search_path fixé sur toutes les fonctions');

-- Buckets
select results_eq('select id from storage.buckets where public', array['publics'], 'seul le bucket publics est public');
select is_empty($q$select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects'
  and cmd <> 'SELECT'$q$, 'aucune policy d''écriture sur les fichiers');
select is_empty($q$select id from storage.buckets where 'image/svg+xml' = any (allowed_mime_types)
  or allowed_mime_types is null or file_size_limit is null$q$, 'types et tailles limités sur chaque bucket, sans SVG');

select * from finish();
rollback;
