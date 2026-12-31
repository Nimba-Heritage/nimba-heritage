-- Buckets (règles d'accès, section 6). Aucune policy d'écriture : seul le serveur écrit.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('quarantaine', 'quarantaine', false, 52428800,
    array['audio/mpeg', 'audio/mp4', 'application/pdf', 'image/jpeg', 'image/png']),
  ('brouillons', 'brouillons', false, 52428800, array['image/webp', 'audio/mpeg', 'audio/mp4']),
  ('publics', 'publics', true, 52428800, array['image/webp', 'audio/mpeg', 'audio/mp4']),
  ('autorisations', 'autorisations', false, 52428800,
    array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy nimba_lecture_equipe on storage.objects for select to authenticated
  using (bucket_id in ('brouillons', 'autorisations')
    and ((select auth.jwt()) ->> 'aal') = 'aal2'
    and (select private.role_actuel()) in ('contributeur', 'admin'));
