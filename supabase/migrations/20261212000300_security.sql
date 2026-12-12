-- =====================================================================
-- 3. Sécurité : Row Level Security et droits.
-- Seuls les utilisateurs autorisés (Google + domaine @lyrtech.ma / @ekwip.ma + liste blanche active)
-- lisent ou écrivent. Le rôle « anon » (visiteur non connecté) n'a accès à rien.
-- =====================================================================

alter table public.admin_users enable row level security;
alter table public.company_settings enable row level security;
alter table public.clients enable row level security;
alter table public.catalog_items enable row level security;
alter table public.projects enable row level security;
alter table public.documents enable row level security;
alter table public.document_lines enable row level security;
alter table public.payments enable row level security;
alter table public.document_counters enable row level security;

-- Droits de table explicites (indépendants des droits par défaut du projet)
revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on
  public.clients, public.catalog_items, public.projects, public.documents, public.document_lines, public.payments, public.admin_users
  to authenticated;
grant select, update on public.company_settings to authenticated;
grant select on public.invoice_balances to authenticated;
-- document_counters : aucun droit direct, uniquement via les fonctions de numérotation

revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
grant execute on function public.save_document(jsonb, jsonb) to authenticated;
grant execute on function public.create_document_from(uuid, public.document_type) to authenticated;

-- Liste blanche : visible par les personnes autorisées, modifiable par les administrateurs
create policy "admin_users : lecture" on public.admin_users
  for select to authenticated using (private.is_authorized());
create policy "admin_users : ajout" on public.admin_users
  for insert to authenticated with check (private.is_admin());
create policy "admin_users : modification" on public.admin_users
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "admin_users : suppression" on public.admin_users
  for delete to authenticated using (private.is_admin());

create policy "company_settings : lecture" on public.company_settings
  for select to authenticated using (private.is_authorized());
create policy "company_settings : modification" on public.company_settings
  for update to authenticated using (private.is_admin()) with check (private.is_admin());

create policy "clients : accès autorisé" on public.clients
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "catalog_items : accès autorisé" on public.catalog_items
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "projects : accès autorisé" on public.projects
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "documents : accès autorisé" on public.documents
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "document_lines : accès autorisé" on public.document_lines
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "payments : accès autorisé" on public.payments
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());

-- ---------------------------------------------------------------------
-- Hook Supabase Auth « Before User Created » (à activer dans le tableau de bord :
-- Authentication > Hooks > Before User Created > Postgres > public.hook_before_user_created).
-- Refuse la création d'un compte hors domaines autorisés ou hors liste blanche.
-- ---------------------------------------------------------------------

create or replace function public.hook_before_user_created(event jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_email text := lower(event -> 'user' ->> 'email');
begin
  if private.email_domain_allowed(v_email)
     and exists (select 1 from public.admin_users a where a.email = v_email and a.active) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object(
    'error', jsonb_build_object('http_code', 403, 'message', 'Accès réservé aux administrateurs Lyrtech.')
  );
end;
$$;

revoke execute on function public.hook_before_user_created(jsonb) from public, anon, authenticated;
grant execute on function public.hook_before_user_created(jsonb) to supabase_auth_admin;
grant usage on schema private to supabase_auth_admin;
grant execute on function private.email_domain_allowed(text) to supabase_auth_admin;
