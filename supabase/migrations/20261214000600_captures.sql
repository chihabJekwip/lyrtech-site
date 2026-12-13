-- =====================================================================
-- Captures photo : photo d'un document (BC client, liste manuscrite, plan annoté, devis fournisseur),
-- extraction des lignes par IA, puis brouillon de devis relu par l'utilisateur.
-- La photo est conservée dans le bucket Supabase Storage PRIVÉ « captures ».
-- Rien n'est émis automatiquement : la capture ne fait que préparer un brouillon (public.save_document).
-- =====================================================================

create table public.captures (
  id uuid primary key default gen_random_uuid(),
  -- Identifiant généré par le téléphone : un envoi répété (file d'attente hors ligne) ne crée pas de doublon
  client_key uuid not null unique,
  kind text not null default 'autre'
    check (kind in ('bc_client', 'liste', 'plan', 'devis_fournisseur', 'autre')),
  -- Note saisie sur le téléphone : conservée ici, jamais transmise au service d'IA
  note text check (note is null or length(note) <= 1000),
  -- Chemin de l'objet dans le bucket « captures »
  storage_path text not null unique check (storage_path ~ '^[0-9]{4}/[0-9a-f-]{36}\.(jpg|png)$'),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  width integer check (width is null or width between 1 and 20000),
  height integer check (height is null or height between 1 and 20000),
  -- recue : photo enregistrée, extraction pas encore faite (ou IA non configurée)
  -- en_cours : extraction lancée ; extraite : résultat à relire ; echec : extraction impossible
  -- convertie : brouillon de devis créé (document_id)
  status text not null default 'recue'
    check (status in ('recue', 'en_cours', 'extraite', 'echec', 'convertie')),
  -- Résultat validé par l'application (src/lib/admin/capture/extraction.ts), montants en centimes
  extraction jsonb check (extraction is null or jsonb_typeof(extraction) = 'object'),
  error text check (error is null or length(error) <= 2000),
  model text,
  input_tokens integer check (input_tokens is null or input_tokens >= 0),
  output_tokens integer check (output_tokens is null or output_tokens >= 0),
  extraction_started_at timestamptz,
  extracted_at timestamptz,
  document_id uuid references public.documents (id) on delete set null,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.captures is 'Photos de documents envoyées depuis le téléphone, extraction IA et brouillon de devis associé.';

create index captures_created_idx on public.captures (created_at desc);
create index captures_document_idx on public.captures (document_id);

create trigger captures_updated_at before update on public.captures
  for each row execute function private.set_updated_at();

alter table public.captures enable row level security;

grant select, insert, update, delete on public.captures to authenticated;

create policy "captures : accès autorisé" on public.captures
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());

-- ---------------------------------------------------------------------
-- Bucket privé « captures » : 10 Mo au plus, JPEG ou PNG.
-- Lecture et écriture réservées aux administrateurs autorisés (mêmes conditions que les tables).
-- Aucune URL publique : l'application sert la photo à travers une route protégée.
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('captures', 'captures', false, 10485760, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "captures (stockage) : lecture" on storage.objects
  for select to authenticated using (bucket_id = 'captures' and private.is_authorized());
create policy "captures (stockage) : ajout" on storage.objects
  for insert to authenticated with check (bucket_id = 'captures' and private.is_authorized());
create policy "captures (stockage) : modification" on storage.objects
  for update to authenticated
  using (bucket_id = 'captures' and private.is_authorized())
  with check (bucket_id = 'captures' and private.is_authorized());
create policy "captures (stockage) : suppression" on storage.objects
  for delete to authenticated using (bucket_id = 'captures' and private.is_authorized());
