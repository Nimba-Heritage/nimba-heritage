-- Exemples fictifs, chargés uniquement en local. Jamais appliqués en production.
insert into public.musees (slug, nom, ville, region) values
  ('exemple-musee', '[EXEMPLE] Musée régional', '[EXEMPLE] Ville', 'Boké');

insert into public.sites (slug, nom, region, type) values
  ('exemple-site', '[EXEMPLE] Site naturel', 'Nzérékoré', 'site naturel');

insert into public.oeuvres (slug, titre_fr, description_fr, contexte_fr, epoque, origine, region, source,
  est_publiee, publiee_le, a_la_une, categorie_id, musee_id, site_id)
values
  ('exemple-instrument', '[EXEMPLE] Instrument', 'Texte fictif pour les tests.', 'Contexte fictif.',
    '[EXEMPLE] Époque', '[EXEMPLE] Origine', 'Boké', '[EXEMPLE] Source fictive', true, now(), true,
    (select id from public.categories where slug = 'instruments-et-musique'),
    (select id from public.musees where slug = 'exemple-musee'), null),
  ('exemple-lieu', '[EXEMPLE] Lieu', 'Texte fictif pour les tests.', null, null, null, 'Nzérékoré',
    '[EXEMPLE] Source fictive', true, now(), false,
    (select id from public.categories where slug = 'sites-naturels-et-sacres'), null,
    (select id from public.sites where slug = 'exemple-site')),
  ('exemple-brouillon', '[EXEMPLE] Brouillon', 'Ne doit jamais apparaître sur le site public.', null, null,
    null, 'Labé', null, false, null, false,
    (select id from public.categories where slug = 'savoir-faire-et-artisanat'), null, null);

insert into public.contenus_educatifs (slug, titre_fr, corps_fr, niveau, source, est_publiee) values
  ('exemple-lecon', '[EXEMPLE] Leçon', 'Texte fictif pour les tests.', 'primaire',
    '[EXEMPLE] Source fictive', true);
