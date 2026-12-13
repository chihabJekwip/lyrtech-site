-- =====================================================================
-- V2 · 1. Schéma : échéanciers, révisions et avenants, marché (contract_id), factures d'acompte, de situation
-- et de solde, retenue de garantie, pièces jointes, clôture de période, journal d'audit, référentiels TVA et
-- unités (préparation UBL et comptabilité). Les règles de gestion sont dans 20261214000510.
-- Aucune donnée existante n'est supprimée ; les colonnes ajoutées ont une valeur par défaut neutre.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Référentiels : taux de TVA et unités
-- Endroit prévu pour le futur module comptable (comptes de produits et de TVA par taux) et pour la
-- facturation électronique (catégorie de TVA UBL, codes d'unité UN/ECE Rec. 20).
-- ---------------------------------------------------------------------

create table public.tax_rates (
  rate numeric(5, 2) primary key check (rate >= 0 and rate <= 100),
  label text not null,
  -- Catégorie de TVA UBL (UNCL5305) : S = taux normal ou réduit, Z = taux zéro, E = exonéré, O = hors champ.
  -- Laissée vide quand elle dépend du motif (0 % : exonération ou taux zéro, à qualifier avec le comptable).
  ubl_category text check (ubl_category in ('S', 'Z', 'E', 'AE', 'O', 'K', 'G', 'L', 'M')),
  exemption_reason text,
  -- Futur module comptable : comptes du plan comptable marocain, renseignés par le comptable
  sales_account text,
  vat_account text,
  active boolean not null default true
);

comment on table public.tax_rates is 'Taux de TVA : catégorie UBL et, plus tard, comptes de produits et de TVA facturée.';

insert into public.tax_rates (rate, label, ubl_category) values
  (20, 'TVA 20 %', 'S'),
  (14, 'TVA 14 %', 'S'),
  (10, 'TVA 10 %', 'S'),
  (7, 'TVA 7 %', 'S'),
  (0, 'TVA 0 %', null)
on conflict (rate) do nothing;

create table public.units (
  code text primary key,
  label text not null,
  -- Code d'unité UN/ECE Recommandation 20, attendu par UBL (unitCode)
  uncefact_code text not null
);

comment on table public.units is 'Unités proposées dans les lignes et leur code UN/ECE Rec. 20 pour la facturation électronique.';

insert into public.units (code, label, uncefact_code) values
  ('u', 'Unité', 'C62'),
  ('ens', 'Ensemble', 'SET'),
  ('forfait', 'Forfait', 'LS'),
  ('m', 'Mètre', 'MTR'),
  ('m²', 'Mètre carré', 'MTK'),
  ('ml', 'Mètre linéaire', 'MTR'),
  ('h', 'Heure', 'HUR'),
  ('j', 'Jour', 'DAY'),
  ('lot', 'Lot', 'LO')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------
-- Clients : futur compte auxiliaire
-- ---------------------------------------------------------------------

alter table public.clients add column accounting_code text;
comment on column public.clients.accounting_code is 'Futur module comptable : compte auxiliaire du client (vide pour l''instant).';

-- ---------------------------------------------------------------------
-- Chantiers : réception et valeurs par défaut de la retenue de garantie
-- ---------------------------------------------------------------------

alter table public.projects drop constraint if exists projects_status_check;
alter table public.projects add constraint projects_status_check
  check (status in ('prospection', 'en_cours', 'receptionne', 'termine', 'annule'));

alter table public.projects
  add column provisional_acceptance_on date,
  add column final_acceptance_on date,
  add column retention_pct numeric(5, 2) check (retention_pct > 0 and retention_pct <= 100),
  add column retention_cap_pct numeric(5, 2) check (retention_cap_pct > 0 and retention_cap_pct <= 100),
  add column retention_base text check (retention_base in ('ht', 'ttc')),
  add constraint projects_retention_terms check (
    (retention_pct is null and retention_cap_pct is null and retention_base is null)
    or (retention_pct is not null and retention_base is not null)
  );

comment on column public.projects.provisional_acceptance_on is 'Date du PV de réception provisoire (renseignée au dépôt du PV signé).';
comment on column public.projects.final_acceptance_on is 'Date du PV de réception définitive (renseignée au dépôt du PV signé ; permet la libération de la retenue).';
comment on column public.projects.retention_pct is 'Retenue de garantie proposée par défaut aux devis du chantier (vide = pas de retenue).';

-- ---------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------

alter table public.documents
  -- Révisions d'un devis : même numéro suivi d'un indice (DEV-2026-0012-A, -B…). L'original a l'indice 0.
  add column revision integer not null default 0 check (revision between 0 and 26),
  add column revision_root_id uuid references public.documents (id) on delete restrict,
  -- Marché : devis accepté (d'origine, jamais un avenant) auquel se rattachent ses avenants, ses bons de commande,
  -- ses factures et leurs avoirs. Null pour un devis d'origine et pour une facture libre.
  add column contract_id uuid references public.documents (id) on delete restrict,
  add column amendment_index integer check (amendment_index > 0),
  -- Factures : standard (libre ou lignes saisies), acompte (échéancier), situation (avancement), solde (clôture)
  add column invoice_kind text check (invoice_kind in ('standard', 'acompte', 'situation', 'solde')),
  -- Échéancier : modèle choisi (lignes dans payment_schedule_lines)
  add column schedule_model text check (schedule_model in ('integral', 'moitie', 'personnalise')),
  -- Facture d'acompte : ligne d'échéancier du devis qu'elle facture
  add column schedule_line_id uuid,
  -- Facture de situation : rang (1, 2…), mode de saisie, acomptes pris en compte au calcul (HT par taux)
  add column situation_index integer check (situation_index > 0),
  add column progress_mode text check (progress_mode in ('global', 'ligne')),
  add column progress_deposits jsonb,
  -- Retenue de garantie : conditions (sur le devis, recopiées sur les factures concernées) et montant retenu
  add column retention_pct numeric(5, 2) check (retention_pct > 0 and retention_pct <= 100),
  add column retention_cap_pct numeric(5, 2) check (retention_cap_pct > 0 and retention_cap_pct <= 100),
  add column retention_base text check (retention_base in ('ht', 'ttc')),
  add column retention_cents bigint not null default 0 check (retention_cents >= 0),
  -- Bon de commande du client (référence et date) : sur le BC Lyrtech, recopié sur les factures
  add column client_order_number text,
  add column client_order_date date,
  -- Facturation électronique : devise ISO 4217
  add column currency text not null default 'MAD' check (currency = 'MAD');

comment on column public.documents.revision is 'Indice de révision d''un devis : 0 = original, 1 = A, 2 = B…';
comment on column public.documents.contract_id is 'Marché (devis d''origine accepté) auquel le document se rattache.';
comment on column public.documents.retention_cents is 'Retenue de garantie déduite du net à payer (calculée par la base).';
comment on column public.documents.progress_deposits is 'Acomptes HT par taux pris en compte au calcul de la situation : l''émission est refusée s''ils ont changé.';

-- Reprise des données de la V1 : toute facture existante est une facture « standard » ; le marché des BC,
-- factures et avoirs existants est retrouvé par leur chaîne d'origine (devis -> BC -> facture -> avoir).
-- Les déclencheurs de la V1 interdisent toute modification d'une pièce émise : ils sont suspendus le temps
-- de cette reprise, qui ne touche ni aux montants ni aux numéros.
alter table public.documents disable trigger documents_before_update;
alter table public.documents disable trigger documents_updated_at;

update public.documents set invoice_kind = 'standard' where type = 'facture';

update public.documents b set contract_id = d.id
  from public.documents d
 where b.type = 'bon_commande' and b.source_id = d.id and d.type = 'devis' and d.status = 'accepte';

update public.documents f set contract_id = coalesce(src.contract_id, case when src.type = 'devis' and src.status = 'accepte' then src.id end)
  from public.documents src
 where f.type = 'facture' and f.source_id = src.id and src.type in ('devis', 'bon_commande');

update public.documents a set contract_id = f.contract_id
  from public.documents f
 where a.type = 'avoir' and a.source_id = f.id and f.contract_id is not null;

alter table public.documents enable trigger documents_before_update;
alter table public.documents enable trigger documents_updated_at;

-- Statut « remplacé » : version d'un devis remplacée par une révision (consultable, en lecture seule)
alter table public.documents drop constraint if exists documents_status_check;
alter table public.documents add constraint documents_status_check check (
  (type = 'devis' and status in ('brouillon', 'envoye', 'accepte', 'refuse', 'expire', 'remplace'))
  or (type = 'bon_commande' and status in ('brouillon', 'valide', 'annule'))
  or (type in ('facture', 'avoir') and status in ('brouillon', 'emis'))
);

-- Une série (type, année, rang) porte désormais l'original et ses révisions
alter table public.documents drop constraint if exists documents_series_unique;
alter table public.documents add constraint documents_series_unique unique (type, fiscal_year, sequence, revision);

alter table public.documents
  add constraint documents_revision_link check (
    (revision = 0 and revision_root_id is null) or (revision > 0 and revision_root_id is not null and type = 'devis')
  ),
  add constraint documents_invoice_kind_type check ((type = 'facture') = (invoice_kind is not null)),
  add constraint documents_contract_kind_check check (invoice_kind is null or invoice_kind = 'standard' or contract_id is not null),
  add constraint documents_amendment_check check (
    (type = 'devis' and contract_id is not null) = (amendment_index is not null)
  ),
  add constraint documents_deposit_check check (schedule_line_id is null or invoice_kind = 'acompte'),
  add constraint documents_situation_fields check (
    (invoice_kind is distinct from 'situation' and situation_index is null and progress_mode is null)
    or (invoice_kind = 'situation' and situation_index is not null and progress_mode is not null)
  ),
  add constraint documents_retention_terms check (
    (retention_pct is null and retention_cap_pct is null and retention_base is null and retention_cents = 0)
    or (retention_pct is not null and retention_base is not null)
  ),
  add constraint documents_schedule_model_type check (schedule_model is null or type in ('devis', 'bon_commande', 'facture'));

create index documents_contract_idx on public.documents (contract_id);
create index documents_revision_root_idx on public.documents (revision_root_id);
create index documents_schedule_line_idx on public.documents (schedule_line_id);

-- Une seule situation en brouillon à la fois par marché : la suivante se calcule sur des situations émises
create unique index documents_one_draft_situation on public.documents (contract_id)
  where type = 'facture' and invoice_kind = 'situation' and status = 'brouillon';

-- ---------------------------------------------------------------------
-- Lignes : lignes de déduction (montant négatif) et préparation UBL
-- ---------------------------------------------------------------------

alter table public.document_lines drop constraint if exists document_lines_kind_check;
alter table public.document_lines drop constraint if exists document_lines_unit_price_cents_check;
alter table public.document_lines
  add constraint document_lines_kind_check check (kind in ('article', 'section', 'texte', 'deduction')),
  -- Seules les lignes de déduction (acomptes remboursés, factures précédentes déduites) peuvent être négatives
  add constraint document_lines_unit_price_cents_check check (unit_price_cents >= 0 or kind = 'deduction'),
  -- Ligne du devis ou de l'avenant dont provient la ligne (situation, solde)
  add column source_line_id uuid references public.document_lines (id) on delete restrict,
  -- Code d'unité UN/ECE Rec. 20 (rempli d'après la table units)
  add column unit_code text;

create index document_lines_source_line_idx on public.document_lines (source_line_id);

-- ---------------------------------------------------------------------
-- Échéancier de paiement (devis, recopié sur le BC et les factures)
-- ---------------------------------------------------------------------

create table public.payment_schedule_lines (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  position integer not null check (position > 0),
  percent numeric(5, 2) not null check (percent > 0 and percent <= 100),
  -- commande : à la commande ; demarrage : au démarrage des travaux ; avancement : à X % d'avancement ;
  -- livraison ; reception_provisoire ; jours : à N jours ; libre : texte libre
  trigger text not null check (trigger in ('commande', 'demarrage', 'avancement', 'livraison', 'reception_provisoire', 'jours', 'libre')),
  trigger_percent numeric(5, 2) check (trigger_percent > 0 and trigger_percent <= 100),
  trigger_days integer check (trigger_days between 0 and 3650),
  label text,
  constraint payment_schedule_lines_position_unique unique (document_id, position),
  constraint payment_schedule_lines_avancement check ((trigger = 'avancement') = (trigger_percent is not null)),
  constraint payment_schedule_lines_jours check ((trigger = 'jours') = (trigger_days is not null)),
  constraint payment_schedule_lines_libre check (trigger <> 'libre' or length(btrim(coalesce(label, ''))) > 0)
);

create index payment_schedule_lines_document_idx on public.payment_schedule_lines (document_id);

comment on table public.payment_schedule_lines is 'Échéancier de paiement d''un devis (recopié sur le BC et les factures). Total exactement 100 %.';

alter table public.documents
  add constraint documents_schedule_line_fk foreign key (schedule_line_id) references public.payment_schedule_lines (id) on delete restrict;

-- ---------------------------------------------------------------------
-- Situations de travaux : avancement cumulé par ligne du marché
-- ---------------------------------------------------------------------

create table public.situation_lines (
  id uuid primary key default gen_random_uuid(),
  -- Facture de situation
  document_id uuid not null references public.documents (id) on delete cascade,
  position integer not null check (position > 0),
  -- Ligne du devis ou de l'avenant et document qui la porte
  source_line_id uuid not null references public.document_lines (id) on delete restrict,
  source_document_id uuid not null references public.documents (id) on delete restrict,
  designation text not null,
  vat_rate numeric(5, 2) not null,
  -- Montant HT de la ligne au marché
  line_ht_cents bigint not null check (line_ht_cents >= 0),
  progress_pct numeric(5, 2) not null check (progress_pct >= 0 and progress_pct <= 100),
  cumul_ht_cents bigint not null,
  previous_pct numeric(5, 2) not null check (previous_pct >= 0 and previous_pct <= 100),
  previous_ht_cents bigint not null,
  period_ht_cents bigint not null,
  constraint situation_lines_progress_forward check (progress_pct >= previous_pct),
  constraint situation_lines_unique unique (document_id, source_line_id)
);

create index situation_lines_source_idx on public.situation_lines (source_line_id);

comment on table public.situation_lines is 'Avancement cumulé de chaque ligne du marché sur une facture de situation (jamais en recul).';

-- ---------------------------------------------------------------------
-- Pièces jointes (Supabase Storage, compartiment privé « documents »)
-- ---------------------------------------------------------------------

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects (id) on delete restrict,
  document_id uuid references public.documents (id) on delete restrict,
  -- bc_signe : bon de commande signé du client ; pv_reception_provisoire / pv_reception_definitive : PV signés et
  -- cachetés ; devis_signe ; photo ; plan ; courrier ; autre
  category text not null check (category in (
    'bc_signe', 'devis_signe', 'pv_reception_provisoire', 'pv_reception_definitive', 'photo', 'plan', 'courrier', 'autre'
  )),
  storage_path text not null unique,
  file_name text not null check (length(btrim(file_name)) > 0),
  mime_type text,
  size_bytes bigint check (size_bytes >= 0),
  -- Date de la pièce (signature du PV, prise de vue…)
  document_date date,
  note text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint attachments_target check (project_id is not null or document_id is not null)
);

create index attachments_project_idx on public.attachments (project_id);
create index attachments_document_idx on public.attachments (document_id);

comment on table public.attachments is 'Pièces jointes (PV, BC signés, photos…) stockées dans le compartiment privé « documents ».';

-- ---------------------------------------------------------------------
-- Libération de la retenue de garantie
-- ---------------------------------------------------------------------

create table public.retention_releases (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.documents (id) on delete restrict,
  released_on date not null default current_date,
  amount_cents bigint not null check (amount_cents > 0),
  -- PV de réception définitive qui justifie la libération
  attachment_id uuid not null references public.attachments (id) on delete restrict,
  note text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index retention_releases_invoice_idx on public.retention_releases (invoice_id);

comment on table public.retention_releases is 'Libération de la retenue de garantie d''une facture (après réception définitive) : le montant libéré redevient exigible.';

-- ---------------------------------------------------------------------
-- Clôture de période : un mois clôturé n'accepte plus aucune émission ni aucun paiement daté de ce mois
-- ---------------------------------------------------------------------

create table public.closed_periods (
  month date primary key check (extract(day from month) = 1),
  closed_at timestamptz not null default now(),
  closed_by text default lower(nullif(auth.jwt() ->> 'email', '')),
  note text
);

comment on table public.closed_periods is 'Mois clôturés (premier jour du mois). Une clôture ne se rouvre pas depuis l''application.';

-- ---------------------------------------------------------------------
-- Journal d'audit : qui, quoi, quand (alimenté uniquement par des déclencheurs)
-- ---------------------------------------------------------------------

create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_email text,
  actor_id uuid,
  table_name text not null,
  row_id text,
  action text not null check (action in ('insert', 'update', 'delete')),
  -- Document concerné (pour l'historique d'un devis, d'une facture…)
  document_id uuid,
  changes jsonb
);

create index audit_log_document_idx on public.audit_log (document_id, at desc);
create index audit_log_at_idx on public.audit_log (at desc);

comment on table public.audit_log is 'Journal des modifications des documents, lignes, échéanciers, paiements, pièces jointes, retenues et clôtures.';
