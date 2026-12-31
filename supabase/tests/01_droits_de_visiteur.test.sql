-- Un visiteur, un membre sans double authentification et un compte sans rôle ont exactement
-- les mêmes droits : lire ce qui est publié, et rien d'autre.
begin;
\ir commun/fixtures.psql
select plan(60);

create function tests.droits_de_visiteur(profil text) returns setof text language plpgsql as $$
declare
  t text;
begin
  return next is((select count(*) from public.oeuvres), 1::bigint, profil || ' : lit la seule fiche publiée');
  return next is((select count(*) from public.medias), 1::bigint, profil || ' : lit les médias de la fiche publiée');
  return next is((select count(*) from public.contenus_educatifs), 1::bigint, profil || ' : lit le seul contenu publié');
  return next is((select count(*) from public.categories), 9::bigint, profil || ' : lit les catégories');
  return next results_eq('select nom_complet, role from public.credits',
    $q$values ('Contributeur Test', 'rédaction')$q$, profil || ' : lit les crédits de la seule fiche publiée');

  -- Refus par les GRANT pour anon, par la RLS pour un compte connecté : dans les deux cas, rien.
  foreach t in array array['profils', 'medias_autorisations', 'contributions', 'journal_securite'] loop
    if current_user = 'anon' then
      return next throws_ok(format('select * from public.%I', t), '42501', null, profil || ' : ne lit pas ' || t);
    else
      return next is_empty(format('select * from public.%I', t), profil || ' : ne lit pas ' || t);
    end if;
  end loop;
  return next is_empty('select * from storage.objects', profil || ' : ne lit aucun fichier privé');

  return next throws_ok($q$insert into public.oeuvres (slug, titre_fr, categorie_id)
    select 'intrus', 'Intrus', id from public.categories limit 1$q$, '42501', null, profil || ' : ne crée pas de fiche');
  return next throws_ok($q$insert into public.categories (slug, nom_fr) values ('intrus', 'Intrus')$q$,
    '42501', null, profil || ' : ne crée pas de catégorie');
  return next throws_ok($q$insert into public.contributions (profil_id, oeuvre_id, role)
    values ('a0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000002', 'audio')$q$,
    '42501', null, profil || ' : ne déclare pas de contribution');
  return next throws_ok($q$insert into storage.objects (bucket_id, name) values ('publics', 'intrus.webp')$q$,
    '42501', null, profil || ' : n''envoie aucun fichier');

  if current_user = 'anon' then
    return next throws_ok($q$update public.oeuvres set titre_fr = 'Piraté'$q$, '42501', null,
      profil || ' : ne modifie pas de fiche');
    return next throws_ok($q$delete from public.oeuvres$q$, '42501', null, profil || ' : ne supprime pas de fiche');
    return next throws_ok($q$select public.depublier_fiche('b0000000-0000-0000-0000-000000000001')$q$,
      '42501', null, profil || ' : ne dépublie pas');
  else
    return next is(tests.lignes($q$update public.oeuvres set titre_fr = 'Piraté'$q$), 0::bigint,
      profil || ' : ne modifie pas de fiche');
    return next is(tests.lignes($q$delete from public.oeuvres$q$), 0::bigint,
      profil || ' : ne supprime pas de fiche');
    return next throws_ok($q$select public.depublier_fiche('b0000000-0000-0000-0000-000000000001')$q$,
      'P0002', null, profil || ' : ne dépublie pas');
  end if;
end $$;

select tests.anonyme();
select * from tests.droits_de_visiteur('Anonyme');

select tests.connexion('a0000000-0000-0000-0000-000000000002', 'aal1');
select * from tests.droits_de_visiteur('Contributeur sans 2FA');

select tests.connexion('a0000000-0000-0000-0000-000000000004', 'aal2');
select * from tests.droits_de_visiteur('Compte sans rôle');

-- L'administrateur sans 2FA n'est pas une exception.
select tests.connexion('a0000000-0000-0000-0000-000000000001', 'aal1');
select is((select count(*) from public.oeuvres), 1::bigint, 'Admin sans 2FA : ne voit que les fiches publiées');
select is_empty('select * from public.profils', 'Admin sans 2FA : ne lit aucun profil');
select is(tests.lignes($q$update public.profils set role = 'admin'$q$), 0::bigint, 'Admin sans 2FA : ne change aucun rôle');
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000002', '{}')$q$,
  'P0002', null, 'Admin sans 2FA : ne publie pas');

-- Aucune élévation par les métadonnées, que l'utilisateur contrôle.
reset role;
select is((select role from public.profils where id = 'a0000000-0000-0000-0000-000000000004'), null,
  'Un rôle demandé dans les métadonnées est ignoré');
select tests.connexion('a0000000-0000-0000-0000-000000000004', 'aal2');
select is(tests.lignes($q$update public.profils set role = 'admin'$q$), 0::bigint,
  'Un compte sans rôle ne s''en attribue pas');

-- Fonction de lecture du rôle.
reset role;
select ok(not has_function_privilege('anon', 'private.role_actuel()', 'execute'), 'anon n''exécute pas role_actuel()');
select ok(not has_schema_privilege('anon', 'private', 'usage'), 'anon n''accède pas au schéma private');
select ok(has_function_privilege('authenticated', 'private.role_actuel()', 'execute'), 'authenticated exécute role_actuel()');

select * from finish();
rollback;
