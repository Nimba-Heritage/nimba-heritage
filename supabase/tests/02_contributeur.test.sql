begin;
\ir commun/fixtures.psql
select plan(30);
select tests.connexion('a0000000-0000-0000-0000-000000000002', 'aal2');

-- Ce qu'il peut faire
select is((select count(*) from public.oeuvres), 4::bigint, 'lit les brouillons');
select is((select count(*) from public.medias_autorisations), 2::bigint, 'lit les preuves d''autorisation');
select lives_ok($q$insert into public.oeuvres (slug, titre_fr, categorie_id)
  select 'nouvelle', '[EXEMPLE] Nouvelle', id from public.categories limit 1$q$, 'crée un brouillon');
select is(tests.lignes($q$update public.oeuvres set description_fr = 'Texte' where slug = 'exemple-brouillon'$q$),
  1::bigint, 'modifie un brouillon');
select lives_ok($q$insert into public.medias (oeuvre_id, type, chemin_brouillon, texte_alt)
  values ('b0000000-0000-0000-0000-000000000002', 'image', 'd0000000-0000-0000-0000-000000000022.webp', 'Alt')$q$,
  'ajoute un média à un brouillon');
select lives_ok($q$insert into public.medias_autorisations (media_id, description)
  values ('c0000000-0000-0000-0000-000000000003', 'Accord fictif')$q$, 'joint une preuve à un brouillon');
select is((select ajoutee_par from public.medias_autorisations where media_id = 'c0000000-0000-0000-0000-000000000003'),
  'a0000000-0000-0000-0000-000000000002'::uuid, 'la preuve porte son identité');
select lives_ok($q$insert into public.contributions (oeuvre_id, role)
  values ('b0000000-0000-0000-0000-000000000002', 'photographie')$q$, 'déclare sa contribution');
select is(tests.lignes($q$update public.profils set nom_complet = 'Nouveau Nom'
  where id = 'a0000000-0000-0000-0000-000000000002'$q$), 1::bigint, 'modifie son nom');
select results_eq($q$select bucket_id from storage.objects where name like 'd0000000-%' order by 1$q$, array['autorisations', 'brouillons'],
  'lit les fichiers de brouillons et autorisations, pas la quarantaine');

-- Ce qu'il ne peut pas faire
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000002', '{}')$q$,
  '42501', null, 'ne publie pas avec la fonction');
select throws_ok($q$update public.oeuvres set est_publiee = true where slug = 'exemple-brouillon'$q$,
  '42501', null, 'ne publie pas par une requête directe');
select throws_ok($q$insert into public.oeuvres (slug, titre_fr, source, est_publiee, publiee_le, categorie_id)
  select 'directe', 'Directe', 'S', true, now(), id from public.categories limit 1$q$,
  '42501', null, 'ne crée pas une fiche déjà publiée');
select throws_ok($q$update public.contenus_educatifs set est_publiee = true where slug = 'exemple-cours-brouillon'$q$,
  '42501', null, 'ne publie pas un contenu éducatif');
select throws_ok($q$update public.oeuvres set titre_fr = 'Modifié' where slug = 'exemple-publiee'$q$,
  '42501', null, 'ne modifie pas une fiche publiée');
select throws_ok($q$update public.contenus_educatifs set corps_fr = 'Modifié' where slug = 'exemple-cours'$q$,
  '42501', null, 'ne modifie pas un contenu publié');
select throws_ok($q$insert into public.medias (oeuvre_id, type, chemin_brouillon, texte_alt)
  values ('b0000000-0000-0000-0000-000000000001', 'image', 'd0000000-0000-0000-0000-000000000033.webp', 'Alt')$q$,
  '42501', null, 'n''ajoute pas de média à une fiche publiée');
select is(tests.lignes($q$update public.medias set legende_fr = 'Modifiée'
  where id = 'c0000000-0000-0000-0000-000000000001'$q$), 0::bigint, 'ne modifie pas le média d''une fiche publiée');
select is(tests.lignes($q$update public.medias_autorisations set description = 'Modifiée'
  where media_id = 'c0000000-0000-0000-0000-000000000001'$q$), 0::bigint, 'ne modifie pas la preuve d''un média publié');
select is(tests.lignes('delete from public.medias') + tests.lignes('delete from public.oeuvres')
  + tests.lignes('delete from public.contenus_educatifs') + tests.lignes('delete from public.medias_autorisations'),
  0::bigint, 'ne supprime rien');
select throws_ok($q$insert into public.contributions (profil_id, oeuvre_id, role)
  values ('a0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000002', 'audio')$q$,
  '42501', null, 'ne déclare pas la contribution d''un autre');
select throws_ok($q$insert into public.musees (slug, nom, ville, region) values ('m', 'M', 'V', 'Boké')$q$,
  '42501', null, 'ne crée pas de musée');
select throws_ok($q$update public.profils set role = 'admin'
  where id = 'a0000000-0000-0000-0000-000000000002'$q$, '42501', null, 'ne se donne pas le rôle admin');
select is(tests.lignes($q$update public.profils set role = null
  where id = 'a0000000-0000-0000-0000-000000000003'$q$), 0::bigint, 'ne change pas le rôle d''un autre');
select is((select count(*) from public.profils), 1::bigint, 'ne lit que son propre profil');
select is_empty('select * from public.journal_securite', 'ne lit pas le journal');
select throws_ok($q$insert into storage.objects (bucket_id, name) values ('brouillons', 'intrus.webp')$q$,
  '42501', null, 'n''écrit pas directement dans un bucket');

-- Dépublication
select is(public.depublier_fiche('b0000000-0000-0000-0000-000000000001'),
  array['e0000000-0000-0000-0000-000000000001.webp'], 'dépublie, et reçoit les fichiers à supprimer');
select is((select count(*) from public.medias where chemin_public is not null), 0::bigint,
  'la dépublication vide les chemins publics');
select tests.anonyme();
select is_empty('select * from public.oeuvres', 'la fiche dépubliée n''est plus visible');

select * from finish();
rollback;
