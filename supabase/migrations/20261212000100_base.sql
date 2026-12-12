-- =====================================================================
-- Lyrtech : panneau d'administration
-- 1. Socle : fonctions utilitaires, administrateurs, paramètres de l'entreprise,
--    clients, catalogue, chantiers.
-- Montants en centimes de dirham (bigint), quantités et taux en numeric.
-- =====================================================================

-- Fonctions internes : schéma non exposé par l'API (PostgREST n'expose que « public »).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Domaines autorisés pour l'administration. À modifier ici (et dans src/lib/admin/auth-domains.ts).
create or replace function private.email_domain_allowed(p_email text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_email, '') ~ '^[^@[:space:]]+@[^@[:space:]]+$'
     and split_part(lower(p_email), '@', 2) in ('lyrtech.ma', 'ekwip.ma');
$$;

-- E-mail de l'utilisateur connecté, lu dans le jeton Supabase Auth
create or replace function private.jwt_email()
returns text
language sql
stable
set search_path = ''
as $$
  select lower(nullif(auth.jwt() ->> 'email', ''));
$$;

-- ---------------------------------------------------------------------
-- Administrateurs (liste blanche)
-- ---------------------------------------------------------------------

create table public.admin_users (
  email text primary key,
  full_name text,
  -- Rôles : « admin » pour l'instant. Pour en ajouter, élargir la contrainte admin_users_role_check.
  role text not null default 'admin',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint admin_users_email_check check (email = lower(email) and private.email_domain_allowed(email)),
  constraint admin_users_role_check check (role in ('admin'))
);

comment on table public.admin_users is 'Liste blanche des personnes autorisées à se connecter à /lyrtechadmin (compte Google @lyrtech.ma ou @ekwip.ma).';

create trigger admin_users_updated_at before update on public.admin_users
  for each row execute function private.set_updated_at();

-- Rôle de l'utilisateur connecté, ou null s'il n'est pas autorisé.
-- Trois conditions : connexion Google, domaine autorisé, présence active dans la liste blanche.
create or replace function private.current_admin_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select a.role
  from public.admin_users a
  where a.email = private.jwt_email()
    and a.active
    and private.email_domain_allowed(private.jwt_email())
    and coalesce(auth.jwt() -> 'app_metadata' ->> 'provider', '') = 'google';
$$;

create or replace function private.is_authorized()
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.current_admin_role() is not null;
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select private.current_admin_role() = 'admin';
$$;

-- Il doit toujours rester au moins un administrateur actif
create or replace function private.admin_users_keep_one()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.admin_users where active and role = 'admin') then
    raise exception 'Il doit rester au moins un administrateur actif.' using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create constraint trigger admin_users_keep_one
  after update or delete on public.admin_users
  deferrable initially deferred
  for each row execute function private.admin_users_keep_one();

-- ---------------------------------------------------------------------
-- Paramètres de l'entreprise (une seule ligne)
-- Les champs inconnus restent vides : une mention n'est imprimée que si elle est renseignée.
-- ---------------------------------------------------------------------

create table public.company_settings (
  id boolean primary key default true,
  legal_name text not null,
  legal_form text,
  share_capital_cents bigint check (share_capital_cents is null or share_capital_cents >= 0),
  address_line1 text,
  address_line2 text,
  city text,
  postal_code text,
  country text default 'Maroc',
  ice text,
  rc_number text,
  rc_court text,
  if_number text,
  patente text,
  cnss text,
  bank_name text,
  rib text,
  email text,
  phone text,
  website text,
  quote_validity_days integer not null default 30 check (quote_validity_days between 1 and 365),
  invoice_due_days integer not null default 30 check (invoice_due_days between 0 and 120),
  default_quote_conditions text,
  default_payment_terms text,
  document_footer text,
  updated_at timestamptz not null default now(),
  constraint company_settings_singleton check (id)
);

comment on table public.company_settings is 'Informations légales et réglages imprimés sur les devis, bons de commande et factures.';

create trigger company_settings_updated_at before update on public.company_settings
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Clients
-- ---------------------------------------------------------------------

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'societe' check (kind in ('particulier', 'societe')),
  -- Raison sociale (société) ou nom complet (particulier)
  name text not null check (length(btrim(name)) > 0),
  contact_name text,
  ice text check (ice is null or ice ~ '^[0-9]{15}$'),
  rc text,
  if_number text,
  address text,
  city text,
  email text,
  phone text,
  notes text,
  archived boolean not null default false,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index clients_name_idx on public.clients (lower(name));

create trigger clients_updated_at before update on public.clients
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Catalogue d'articles et de prestations
-- ---------------------------------------------------------------------

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  designation text not null check (length(btrim(designation)) > 0),
  description text,
  unit text not null default 'u',
  unit_price_cents bigint not null default 0 check (unit_price_cents >= 0),
  vat_rate numeric(5, 2) not null default 20 check (vat_rate >= 0 and vat_rate <= 100),
  trade text check (trade in ('courant_fort', 'courant_faible', 'audiovisuel', 'solaire', 'domotique', 'autre')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index catalog_items_designation_idx on public.catalog_items (lower(designation));

create trigger catalog_items_updated_at before update on public.catalog_items
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------
-- Chantiers (projets) : rattachés à un client, référencés par les documents
-- ---------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete restrict,
  name text not null check (length(btrim(name)) > 0),
  site_address text,
  status text not null default 'en_cours' check (status in ('prospection', 'en_cours', 'termine', 'annule')),
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_client_idx on public.projects (client_id);

create trigger projects_updated_at before update on public.projects
  for each row execute function private.set_updated_at();
