-- =====================================================================
-- V2 · 4. Sécurité des nouvelles tables et fonctions : RLS sur chaque table, aucun droit pour « anon ».
-- Les droits par défaut d'un projet Supabase accordent tout aux rôles anon et authenticated sur les nouveaux
-- objets du schéma public : ils sont retirés ici puis accordés explicitement.
-- =====================================================================

alter table public.tax_rates enable row level security;
alter table public.units enable row level security;
alter table public.payment_schedule_lines enable row level security;
alter table public.situation_lines enable row level security;
alter table public.attachments enable row level security;
alter table public.retention_releases enable row level security;
alter table public.closed_periods enable row level security;
alter table public.audit_log enable row level security;

revoke all on
  public.tax_rates, public.units, public.payment_schedule_lines, public.situation_lines, public.attachments,
  public.retention_releases, public.closed_periods, public.audit_log, public.invoice_balances
  from anon, authenticated;

grant select on public.tax_rates, public.units to authenticated;
grant update (label, ubl_category, exemption_reason, sales_account, vat_account, active) on public.tax_rates to authenticated;
grant select, insert, update, delete on public.payment_schedule_lines, public.situation_lines to authenticated;
grant select, insert, update, delete on public.attachments to authenticated;
grant select, insert, delete on public.retention_releases to authenticated;
grant select, insert on public.closed_periods to authenticated;
grant select on public.audit_log to authenticated;
grant select on public.invoice_balances to authenticated;
-- audit_log : écrit uniquement par private.audit_row (security definer)

create policy "tax_rates : lecture" on public.tax_rates
  for select to authenticated using (private.is_authorized());
create policy "tax_rates : modification" on public.tax_rates
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
create policy "units : lecture" on public.units
  for select to authenticated using (private.is_authorized());
create policy "payment_schedule_lines : accès autorisé" on public.payment_schedule_lines
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "situation_lines : accès autorisé" on public.situation_lines
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "attachments : accès autorisé" on public.attachments
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "retention_releases : accès autorisé" on public.retention_releases
  for all to authenticated using (private.is_authorized()) with check (private.is_authorized());
create policy "closed_periods : lecture" on public.closed_periods
  for select to authenticated using (private.is_authorized());
create policy "closed_periods : clôture" on public.closed_periods
  for insert to authenticated with check (private.is_admin());
create policy "audit_log : lecture" on public.audit_log
  for select to authenticated using (private.is_authorized());

-- Fonctions : rien pour le public ni anon ; les fonctions internes et les appels de l'application pour authenticated
revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;
revoke execute on function private.audit_row() from authenticated;

grant execute on function public.save_document(jsonb, jsonb) to authenticated;
grant execute on function public.create_document_from(uuid, public.document_type) to authenticated;
grant execute on function public.create_closing_invoice(uuid, uuid) to authenticated;
grant execute on function public.create_deposit_invoice(uuid) to authenticated;
grant execute on function public.save_progress_invoice(uuid, uuid, jsonb) to authenticated;
grant execute on function public.create_revision(uuid) to authenticated;
grant execute on function public.duplicate_document(uuid) to authenticated;
grant execute on function public.create_amendment(uuid) to authenticated;
grant execute on function public.release_project_retention(uuid, date, text) to authenticated;
grant execute on function public.contract_status(uuid) to authenticated;
grant execute on function public.search_admin(text, bigint) to authenticated;
grant execute on function public.situation_context(uuid) to authenticated;

-- Le hook d'inscription reste réservé à supabase_auth_admin (droits posés par 20261212000300, inchangés)
