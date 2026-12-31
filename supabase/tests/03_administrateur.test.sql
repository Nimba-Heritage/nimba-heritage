begin;
\ir commun/fixtures.psql
select plan(18);
select tests.connexion('a0000000-0000-0000-0000-000000000001', 'aal2');

select lives_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000002',
  '{"c0000000-0000-0000-0000-000000000002": "e0000000-0000-0000-0000-000000000002.webp"}')$q$, 'publie une fiche complète');
select isnt((select publiee_le from public.oeuvres where slug = 'exemple-brouillon'), null, 'la date de publication est remplie');
select is((select acteur from public.journal_securite where action = 'publication'
  and cible_id = 'b0000000-0000-0000-0000-000000000002'),
  'a0000000-0000-0000-0000-000000000001'::uuid, 'le journal enregistre son identité');
select throws_ok($q$select public.publier_fiche('b0000000-0000-0000-0000-000000000002', '{}')$q$,
  'P0002', null, 'ne publie pas deux fois');
select is(tests.lignes($q$update public.oeuvres set titre_fr = '[EXEMPLE] Corrigé' where slug = 'exemple-publiee'$q$),
  1::bigint, 'corrige une fiche publiée');
select is(tests.lignes($q$update public.contenus_educatifs set est_publiee = true
  where slug = 'exemple-cours-brouillon'$q$), 1::bigint, 'publie un contenu éducatif');
select lives_ok($q$insert into public.musees (slug, nom, ville, region) values ('m', '[EXEMPLE] M', 'V', 'Boké')$q$,
  'crée un musée');
select throws_ok($q$insert into public.musees (slug, nom, ville, region) values ('m2', 'M', 'V', 'Paris')$q$,
  '23514', null, 'une région inconnue est refusée');

select is((select count(*) from public.profils), 4::bigint, 'lit tous les profils');
select is(tests.lignes($q$update public.profils set role = null
  where id = 'a0000000-0000-0000-0000-000000000003'$q$), 1::bigint, 'retire le rôle d''un autre compte');
select throws_ok($q$update public.profils set role = 'contributeur'
  where id = 'a0000000-0000-0000-0000-000000000001'$q$, '42501', null, 'ne change pas son propre rôle');
select throws_ok($q$update public.profils set nom_complet = 'Faux'
  where id = 'a0000000-0000-0000-0000-000000000002'$q$, '42501', null, 'ne renomme pas un autre membre');
select isnt_empty($q$select 1 from public.journal_securite where action = 'changement_role'
  and details = '{"avant": "contributeur", "apres": null}'$q$, 'lit le journal, qui contient le changement de rôle');

-- Le retrait du rôle agit sur une session déjà ouverte.
select tests.connexion('a0000000-0000-0000-0000-000000000003', 'aal2');
select is((select count(*) from public.oeuvres where not est_publiee), 0::bigint,
  'un membre dont le rôle est retiré perd l''accès aussitôt');

select tests.connexion('a0000000-0000-0000-0000-000000000001', 'aal2');
select is(tests.lignes($q$delete from public.oeuvres where slug = 'exemple-publiee'$q$), 1::bigint, 'supprime une fiche');
select results_eq($q$select cible_type from public.journal_securite where action = 'suppression' order by 1$q$,
  array['medias', 'medias_autorisations', 'oeuvres'], 'la fiche, son média et sa preuve sont journalisés');
select isnt_empty($q$select 1 from public.journal_securite where cible_type = 'medias'
  and details ->> 'chemin_public' = 'e0000000-0000-0000-0000-000000000001.webp'$q$,
  'le journal garde le chemin du fichier à supprimer');
select lives_ok('set constraints all immediate', 'la suppression respecte l''invariant');

select * from finish();
rollback;
