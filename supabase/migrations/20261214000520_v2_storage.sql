-- =====================================================================
-- V2 · 3. Stockage des pièces jointes : compartiment PRIVÉ « documents » (Supabase Storage).
-- Lecture, dépôt et suppression réservés aux personnes autorisées (private.is_authorized()).
-- Un fichier enregistré comme pièce jointe ne peut pas être supprimé du stockage tant que la pièce existe ;
-- la pièce elle-même ne peut plus être supprimée une fois liée à une facture ou un avoir émis.
-- Affichage par URL signée de courte durée, générée côté serveur.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'documents', 'documents', false, 26214400,
  array[
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
on conflict (id) do update set public = false;

create policy "documents : lecture" on storage.objects
  for select to authenticated
  using (bucket_id = 'documents' and private.is_authorized());

create policy "documents : dépôt" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'documents' and private.is_authorized());

-- Pas de politique de mise à jour : un fichier déposé ne se remplace pas (dépôt sans écrasement)

create policy "documents : suppression" on storage.objects
  for delete to authenticated
  using (bucket_id = 'documents' and private.is_authorized() and private.storage_object_deletable(name));
