-- =====================================================================
-- 2. Documents commerciaux : devis, bons de commande, factures, avoirs.
-- Une seule table pour les quatre types : même structure, mêmes lignes, transformation
-- d'un type à l'autre par copie (chaque document reste une pièce autonome et figée).
-- =====================================================================

create type public.document_type as enum ('devis', 'bon_commande', 'facture', 'avoir');

-- ---------------------------------------------------------------------
-- Numérotation annuelle sans trou : DEV-2026-0001, BC-2026-0001, FAC-2026-0001, AV-2026-0001
-- Le compteur est incrémenté dans la transaction qui crée ou émet le document :
-- - deux transactions concurrentes se sérialisent sur la ligne du compteur (verrou de ligne) ;
-- - si la transaction est annulée, l'incrément l'est aussi : aucun numéro perdu.
-- (Une séquence Postgres ne convient pas : ses valeurs consommées ne reviennent jamais.)
-- ---------------------------------------------------------------------

create table public.document_counters (
  doc_type public.document_type not null,
  year integer not null check (year between 2000 and 2999),
  last_value integer not null default 0 check (last_value >= 0),
  primary key (doc_type, year)
);

comment on table public.document_counters is 'Dernier numéro attribué par type et par année. Accessible uniquement par les fonctions de numérotation.';

create or replace function private.document_prefix(p_type public.document_type)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_type
    when 'devis' then 'DEV'
    when 'bon_commande' then 'BC'
    when 'facture' then 'FAC'
    when 'avoir' then 'AV'
  end;
$$;

create or replace function private.format_document_number(p_type public.document_type, p_year integer, p_seq integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select private.document_prefix(p_type) || '-' || p_year::text || '-'
      || case when p_seq < 10000 then lpad(p_seq::text, 4, '0') else p_seq::text end;
$$;

create or replace function private.next_document_number(p_type public.document_type, p_year integer, out seq integer, out number text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.document_counters as c (doc_type, year, last_value)
  values (p_type, p_year, 1)
  on conflict (doc_type, year) do update set last_value = c.last_value + 1
  returning c.last_value into seq;
  number := private.format_document_number(p_type, p_year, seq);
end;
$$;

-- Libère le dernier numéro d'une série (suppression d'un brouillon de devis ou de BC le plus récent).
-- Renvoie false si un numéro plus récent existe déjà : la suppression est alors refusée.
create or replace function private.release_last_number(p_type public.document_type, p_year integer, p_seq integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.document_counters
     set last_value = last_value - 1
   where doc_type = p_type and year = p_year and last_value = p_seq;
  return found;
end;
$$;

-- ---------------------------------------------------------------------
-- Documents
-- ---------------------------------------------------------------------

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  type public.document_type not null,
  -- devis : brouillon, envoye, accepte, refuse, expire
  -- bon_commande : brouillon, valide, annule
  -- facture, avoir : brouillon, emis (définitif)
  status text not null default 'brouillon',
  number text unique,
  fiscal_year integer,
  sequence integer,
  client_id uuid not null references public.clients (id) on delete restrict,
  project_id uuid references public.projects (id) on delete set null,
  -- Document d'origine : devis -> BC -> facture -> avoir
  source_id uuid references public.documents (id) on delete restrict,
  title text,
  issue_date date not null default current_date,
  valid_until date,
  due_date date,
  service_date date,
  payment_method text check (payment_method is null or payment_method in ('virement', 'cheque', 'especes', 'effet', 'carte', 'autre')),
  client_reference text,
  intro text,
  conditions text,
  payment_terms text,
  notes text,
  internal_note text,
  total_ht_cents bigint not null default 0,
  total_vat_cents bigint not null default 0,
  total_ttc_cents bigint not null default 0,
  -- Copie des coordonnées du client et de l'entreprise au moment où le document quitte le brouillon :
  -- une pièce émise ne change pas si la fiche client ou les paramètres changent ensuite.
  client_snapshot jsonb,
  company_snapshot jsonb,
  issued_at timestamptz,
  sent_at timestamptz,
  decided_at timestamptz,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint documents_status_check check (
    (type = 'devis' and status in ('brouillon', 'envoye', 'accepte', 'refuse', 'expire'))
    or (type = 'bon_commande' and status in ('brouillon', 'valide', 'annule'))
    or (type in ('facture', 'avoir') and status in ('brouillon', 'emis'))
  ),
  constraint documents_number_parts check (
    (number is null and fiscal_year is null and sequence is null)
    or (number is not null and fiscal_year is not null and sequence is not null)
  ),
  constraint documents_numbered check (number is not null or (type in ('facture', 'avoir') and status = 'brouillon')),
  constraint documents_avoir_source check (type <> 'avoir' or source_id is not null),
  constraint documents_series_unique unique (type, fiscal_year, sequence)
);

create index documents_client_idx on public.documents (client_id);
create index documents_project_idx on public.documents (project_id);
create index documents_source_idx on public.documents (source_id);
create index documents_type_status_idx on public.documents (type, status);
create index documents_issue_date_idx on public.documents (issue_date);

comment on column public.documents.total_ttc_cents is 'Totaux recalculés par la base à chaque modification des lignes (private.refresh_document_totals).';

-- ---------------------------------------------------------------------
-- Lignes
-- ---------------------------------------------------------------------

create table public.document_lines (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  position integer not null check (position > 0),
  -- article : ligne chiffrée ; section : titre de lot (sous-total sur le PDF) ; texte : commentaire
  kind text not null default 'article' check (kind in ('article', 'section', 'texte')),
  designation text not null default '',
  description text,
  quantity numeric(14, 3) not null default 1 check (quantity >= 0),
  unit text,
  unit_price_cents bigint not null default 0 check (unit_price_cents >= 0),
  discount_pct numeric(5, 2) not null default 0 check (discount_pct >= 0 and discount_pct <= 100),
  vat_rate numeric(5, 2) not null default 20 check (vat_rate >= 0 and vat_rate <= 100),
  catalog_item_id uuid references public.catalog_items (id) on delete set null,
  constraint document_lines_position_unique unique (document_id, position)
);

-- ---------------------------------------------------------------------
-- Paiements (factures émises)
-- ---------------------------------------------------------------------

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete restrict,
  paid_on date not null default current_date,
  amount_cents bigint not null check (amount_cents > 0),
  method text not null check (method in ('virement', 'cheque', 'especes', 'effet', 'carte', 'autre')),
  reference text,
  note text,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index payments_document_idx on public.payments (document_id);

-- ---------------------------------------------------------------------
-- Calcul des totaux (même règle que src/lib/admin/totals.ts)
-- HT de ligne = arrondi(quantité × PU HT × (1 − remise %)) au centime
-- TVA = pour chaque taux, arrondi(somme des HT du taux × taux %) au centime
-- TTC = HT + TVA
-- ---------------------------------------------------------------------

create or replace function private.refresh_document_totals(p_document_id uuid)
returns void
language sql
set search_path = ''
as $$
  with line_ht as (
    select l.vat_rate, round(l.quantity * l.unit_price_cents * (100 - l.discount_pct) / 100) as ht
    from public.document_lines l
    where l.document_id = p_document_id and l.kind = 'article'
  ),
  by_rate as (
    select vat_rate, sum(ht) as ht from line_ht group by vat_rate
  ),
  total as (
    select coalesce(sum(ht), 0)::bigint as ht, coalesce(sum(round(ht * vat_rate / 100)), 0)::bigint as vat from by_rate
  )
  update public.documents d
     set total_ht_cents = total.ht,
         total_vat_cents = total.vat,
         total_ttc_cents = total.ht + total.vat
    from total
   where d.id = p_document_id
     and (d.total_ht_cents, d.total_vat_cents, d.total_ttc_cents) is distinct from (total.ht, total.vat, total.ht + total.vat);
$$;

-- ---------------------------------------------------------------------
-- Copie des coordonnées
-- ---------------------------------------------------------------------

create or replace function private.client_snapshot(p_client_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'kind', c.kind, 'name', c.name, 'contact_name', c.contact_name, 'ice', c.ice, 'rc', c.rc,
    'if_number', c.if_number, 'address', c.address, 'city', c.city, 'email', c.email, 'phone', c.phone
  )
  from public.clients c
  where c.id = p_client_id;
$$;

create or replace function private.company_snapshot()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select to_jsonb(s) - 'id' - 'updated_at' from public.company_settings s where s.id;
$$;

-- ---------------------------------------------------------------------
-- Règles de gestion appliquées par la base, quel que soit le chemin d'accès
-- ---------------------------------------------------------------------

-- Création : numéro attribué d'office aux devis et BC ; les factures et avoirs naissent en brouillon, sans numéro.
create or replace function private.documents_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v record;
begin
  new.status := 'brouillon';
  new.number := null;
  new.fiscal_year := null;
  new.sequence := null;
  new.client_snapshot := null;
  new.company_snapshot := null;
  new.issued_at := null;
  new.sent_at := null;
  new.decided_at := null;
  new.total_ht_cents := 0;
  new.total_vat_cents := 0;
  new.total_ttc_cents := 0;

  if new.type in ('devis', 'bon_commande') then
    v := private.next_document_number(new.type, extract(year from new.issue_date)::integer);
    new.fiscal_year := extract(year from new.issue_date)::integer;
    new.sequence := v.seq;
    new.number := v.number;
  end if;

  if new.type = 'avoir' and not exists (
    select 1 from public.documents f where f.id = new.source_id and f.type = 'facture' and f.status = 'emis'
  ) then
    raise exception 'Un avoir se rattache à une facture émise.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger documents_before_insert before insert on public.documents
  for each row execute function private.documents_before_insert();

-- Modification : transitions de statut, numérotation à l'émission, pièces émises figées.
create or replace function private.documents_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v record;
  v_last date;
  v_allowed text[];
begin
  if new.type <> old.type then
    raise exception 'Le type d''un document ne peut pas changer.' using errcode = 'P0001';
  end if;

  -- Facture ou avoir émis : seule la note interne peut encore changer
  if old.type in ('facture', 'avoir') and old.status = 'emis' then
    if (to_jsonb(new) - 'internal_note' - 'updated_at') is distinct from (to_jsonb(old) - 'internal_note' - 'updated_at') then
      raise exception 'Une pièce émise ne peut plus être modifiée. Pour corriger une facture, établissez un avoir.' using errcode = 'P0001';
    end if;
    return new;
  end if;

  -- Le numéro attribué est définitif
  if old.number is not null and (new.number, new.fiscal_year, new.sequence) is distinct from (old.number, old.fiscal_year, old.sequence) then
    raise exception 'Le numéro d''un document est définitif.' using errcode = 'P0001';
  end if;
  if old.number is null and new.number is not null and not (old.status = 'brouillon' and new.status = 'emis') then
    raise exception 'Le numéro est attribué par la base.' using errcode = 'P0001';
  end if;

  -- Hors brouillon, l'en-tête ne change plus (seuls le statut et la note interne évoluent)
  if old.status <> 'brouillon' and new.status = old.status then
    if (to_jsonb(new) - 'internal_note' - 'updated_at') is distinct from (to_jsonb(old) - 'internal_note' - 'updated_at') then
      raise exception 'Repassez le document en brouillon pour le modifier.' using errcode = 'P0001';
    end if;
  end if;

  if new.status is distinct from old.status then
    v_allowed := case old.type
      when 'devis' then case old.status
        when 'brouillon' then array['envoye', 'accepte', 'refuse']
        when 'envoye' then array['brouillon', 'accepte', 'refuse', 'expire']
        when 'refuse' then array['brouillon']
        when 'expire' then array['brouillon', 'envoye']
        else array[]::text[] end
      when 'bon_commande' then case old.status
        when 'brouillon' then array['valide', 'annule']
        when 'valide' then array['annule']
        else array[]::text[] end
      else case old.status
        when 'brouillon' then array['emis']
        else array[]::text[] end
    end;

    if not (new.status = any (v_allowed)) then
      raise exception 'Changement de statut impossible : % vers %.', old.status, new.status using errcode = 'P0001';
    end if;

    if old.status = 'brouillon' and not exists (
      select 1 from public.document_lines l where l.document_id = new.id and l.kind = 'article'
    ) then
      raise exception 'Le document ne contient aucune ligne chiffrée.' using errcode = 'P0001';
    end if;

    -- En quittant le brouillon, la pièce garde une copie des coordonnées
    if old.status = 'brouillon' then
      new.client_snapshot := private.client_snapshot(new.client_id);
      new.company_snapshot := private.company_snapshot();
    elsif new.status = 'brouillon' then
      new.client_snapshot := null;
      new.company_snapshot := null;
    end if;

    if new.status = 'envoye' then new.sent_at := coalesce(old.sent_at, now()); end if;
    if new.status in ('accepte', 'refuse', 'expire') then new.decided_at := now(); end if;
    if new.status = 'brouillon' then new.decided_at := null; end if;

    -- Émission d'une facture ou d'un avoir : numéro chronologique sans trou
    if new.status = 'emis' then
      if new.total_ttc_cents <= 0 then
        raise exception 'Le montant TTC doit être positif.' using errcode = 'P0001';
      end if;
      if new.type = 'avoir' and new.total_ttc_cents > (
        select f.total_ttc_cents - coalesce((
          select sum(a.total_ttc_cents) from public.documents a
          where a.source_id = f.id and a.type = 'avoir' and a.status = 'emis'
        ), 0)
        from public.documents f where f.id = new.source_id
      ) then
        raise exception 'Le montant de l''avoir dépasse le montant restant de la facture.' using errcode = 'P0001';
      end if;

      -- Les numéros suivent l'ordre des dates : pas d'émission antérieure à la dernière pièce émise
      perform pg_advisory_xact_lock(hashtext('documents:' || new.type::text));
      select max(d.issue_date) into v_last
      from public.documents d
      where d.type = new.type and d.status = 'emis';
      if v_last is not null and new.issue_date < v_last then
        raise exception 'La date d''émission (%) est antérieure à celle de la dernière pièce émise (%).', new.issue_date, v_last using errcode = 'P0001';
      end if;

      v := private.next_document_number(new.type, extract(year from new.issue_date)::integer);
      new.fiscal_year := extract(year from new.issue_date)::integer;
      new.sequence := v.seq;
      new.number := v.number;
      new.issued_at := now();
    end if;
  end if;

  return new;
end;
$$;

create trigger documents_before_update before update on public.documents
  for each row execute function private.documents_before_update();

create trigger documents_updated_at before update on public.documents
  for each row execute function private.set_updated_at();

-- Suppression : brouillons uniquement. Un devis ou un BC numéroté ne peut être supprimé que s'il porte
-- le dernier numéro de sa série (le numéro est alors libéré, la série reste continue).
create or replace function private.documents_before_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'brouillon' then
    raise exception 'Seul un brouillon peut être supprimé.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.documents d where d.source_id = old.id) then
    raise exception 'D''autres documents ont été établis à partir de celui-ci.' using errcode = 'P0001';
  end if;
  if old.number is not null and not private.release_last_number(old.type, old.fiscal_year, old.sequence) then
    raise exception 'Seul le dernier % numéroté peut être supprimé. Marquez plutôt celui-ci comme refusé ou annulé.', old.type using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger documents_before_delete before delete on public.documents
  for each row execute function private.documents_before_delete();

-- Lignes modifiables uniquement quand le document est en brouillon
create or replace function private.document_lines_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_status text;
begin
  if tg_op = 'UPDATE' and new.document_id <> old.document_id then
    raise exception 'Une ligne ne change pas de document.' using errcode = 'P0001';
  end if;
  select d.status into v_status from public.documents d where d.id = coalesce(new.document_id, old.document_id);
  -- v_status est nul quand la ligne est supprimée en cascade avec son document
  if v_status is not null and v_status <> 'brouillon' then
    raise exception 'Ce document n''est plus modifiable (statut : %).', v_status using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger document_lines_guard before insert or update or delete on public.document_lines
  for each row execute function private.document_lines_guard();

create or replace function private.document_lines_totals()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform private.refresh_document_totals(coalesce(new.document_id, old.document_id));
  return null;
end;
$$;

create trigger document_lines_totals after insert or update or delete on public.document_lines
  for each row execute function private.document_lines_totals();

-- Paiements : sur facture émise, sans dépasser le restant dû
create or replace function private.payments_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_doc public.documents;
  v_due bigint;
begin
  if tg_op = 'DELETE' then
    return old;
  end if;
  select * into v_doc from public.documents d where d.id = new.document_id for update;
  if v_doc.type <> 'facture' or v_doc.status <> 'emis' then
    raise exception 'Un paiement s''enregistre sur une facture émise.' using errcode = 'P0001';
  end if;
  v_due := v_doc.total_ttc_cents
    - coalesce((select sum(a.total_ttc_cents) from public.documents a where a.source_id = v_doc.id and a.type = 'avoir' and a.status = 'emis'), 0)
    - coalesce((select sum(p.amount_cents) from public.payments p where p.document_id = v_doc.id and p.id <> new.id), 0);
  if new.amount_cents > v_due then
    raise exception 'Le paiement dépasse le restant dû.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger payments_guard before insert or update or delete on public.payments
  for each row execute function private.payments_guard();

-- ---------------------------------------------------------------------
-- Situation des factures émises : payé, crédité par avoir, restant dû, statut de paiement
-- ---------------------------------------------------------------------

create view public.invoice_balances
with (security_invoker = true)
as
select
  d.id as document_id,
  d.total_ttc_cents,
  coalesce(p.paid, 0)::bigint as paid_cents,
  coalesce(c.credited, 0)::bigint as credited_cents,
  greatest(d.total_ttc_cents - coalesce(c.credited, 0) - coalesce(p.paid, 0), 0)::bigint as balance_cents,
  case
    when coalesce(p.paid, 0) + coalesce(c.credited, 0) >= d.total_ttc_cents then 'payee'
    when coalesce(p.paid, 0) > 0 then 'partielle'
    else 'non_payee'
  end as payment_status,
  p.last_paid_on
from public.documents d
left join lateral (
  select sum(x.amount_cents) as paid, max(x.paid_on) as last_paid_on from public.payments x where x.document_id = d.id
) p on true
left join lateral (
  select sum(a.total_ttc_cents) as credited
  from public.documents a
  where a.source_id = d.id and a.type = 'avoir' and a.status = 'emis'
) c on true
where d.type = 'facture' and d.status = 'emis';

-- ---------------------------------------------------------------------
-- Fonctions appelées par l'application (droits de l'appelant : la RLS s'applique)
-- ---------------------------------------------------------------------

-- Enregistre l'en-tête et les lignes d'un brouillon en une seule transaction
create or replace function public.save_document(p_document jsonb, p_lines jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p_document ->> 'id', '')::uuid;
  v_status text;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if jsonb_typeof(p_lines) <> 'array' then
    raise exception 'Lignes invalides.' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.documents (
      type, client_id, project_id, title, issue_date, valid_until, due_date, service_date, payment_method,
      client_reference, intro, conditions, payment_terms, notes, internal_note
    ) values (
      (p_document ->> 'type')::public.document_type,
      (p_document ->> 'client_id')::uuid,
      nullif(p_document ->> 'project_id', '')::uuid,
      nullif(p_document ->> 'title', ''),
      coalesce(nullif(p_document ->> 'issue_date', '')::date, current_date),
      nullif(p_document ->> 'valid_until', '')::date,
      nullif(p_document ->> 'due_date', '')::date,
      nullif(p_document ->> 'service_date', '')::date,
      nullif(p_document ->> 'payment_method', ''),
      nullif(p_document ->> 'client_reference', ''),
      nullif(p_document ->> 'intro', ''),
      nullif(p_document ->> 'conditions', ''),
      nullif(p_document ->> 'payment_terms', ''),
      nullif(p_document ->> 'notes', ''),
      nullif(p_document ->> 'internal_note', '')
    )
    returning id into v_id;
  else
    select d.status into v_status from public.documents d where d.id = v_id for update;
    if not found then
      raise exception 'Document introuvable.' using errcode = 'P0002';
    end if;
    if v_status <> 'brouillon' then
      raise exception 'Seul un brouillon peut être modifié.' using errcode = 'P0001';
    end if;
    update public.documents set
      client_id = (p_document ->> 'client_id')::uuid,
      project_id = nullif(p_document ->> 'project_id', '')::uuid,
      title = nullif(p_document ->> 'title', ''),
      issue_date = coalesce(nullif(p_document ->> 'issue_date', '')::date, issue_date),
      valid_until = nullif(p_document ->> 'valid_until', '')::date,
      due_date = nullif(p_document ->> 'due_date', '')::date,
      service_date = nullif(p_document ->> 'service_date', '')::date,
      payment_method = nullif(p_document ->> 'payment_method', ''),
      client_reference = nullif(p_document ->> 'client_reference', ''),
      intro = nullif(p_document ->> 'intro', ''),
      conditions = nullif(p_document ->> 'conditions', ''),
      payment_terms = nullif(p_document ->> 'payment_terms', ''),
      notes = nullif(p_document ->> 'notes', ''),
      internal_note = nullif(p_document ->> 'internal_note', '')
    where id = v_id;
    delete from public.document_lines where document_id = v_id;
  end if;

  insert into public.document_lines (
    document_id, position, kind, designation, description, quantity, unit, unit_price_cents, discount_pct, vat_rate, catalog_item_id
  )
  select
    v_id,
    l.ord::integer,
    coalesce(nullif(l.value ->> 'kind', ''), 'article'),
    coalesce(l.value ->> 'designation', ''),
    nullif(l.value ->> 'description', ''),
    coalesce(nullif(l.value ->> 'quantity', '')::numeric, 0),
    nullif(l.value ->> 'unit', ''),
    coalesce(nullif(l.value ->> 'unit_price_cents', '')::bigint, 0),
    coalesce(nullif(l.value ->> 'discount_pct', '')::numeric, 0),
    coalesce(nullif(l.value ->> 'vat_rate', '')::numeric, 20),
    nullif(l.value ->> 'catalog_item_id', '')::uuid
  from jsonb_array_elements(p_lines) with ordinality as l(value, ord);

  return v_id;
end;
$$;

-- Établit un document à partir d'un autre (devis accepté -> BC ou facture ; BC validé -> facture ; facture émise -> avoir)
create or replace function public.create_document_from(p_source_id uuid, p_type public.document_type)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_src public.documents;
  v_id uuid;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v_src from public.documents d where d.id = p_source_id;
  if not found then
    raise exception 'Document introuvable.' using errcode = 'P0002';
  end if;

  if not (
    (v_src.type = 'devis' and v_src.status = 'accepte' and p_type in ('bon_commande', 'facture'))
    or (v_src.type = 'bon_commande' and v_src.status = 'valide' and p_type = 'facture')
    or (v_src.type = 'facture' and v_src.status = 'emis' and p_type = 'avoir')
  ) then
    raise exception 'Transformation impossible depuis ce document (% %).', v_src.type, v_src.status using errcode = 'P0001';
  end if;

  insert into public.documents (
    type, client_id, project_id, source_id, title, issue_date, due_date, client_reference, intro, conditions, payment_terms, notes
  ) values (
    p_type, v_src.client_id, v_src.project_id, v_src.id, v_src.title, current_date,
    case when p_type = 'facture' then current_date + coalesce((select s.invoice_due_days from public.company_settings s where s.id), 30) end,
    v_src.client_reference,
    case when p_type = 'avoir' then 'Avoir sur la facture ' || v_src.number else v_src.intro end,
    case when p_type = 'bon_commande' then v_src.conditions else null end,
    v_src.payment_terms, v_src.notes
  )
  returning id into v_id;

  insert into public.document_lines (
    document_id, position, kind, designation, description, quantity, unit, unit_price_cents, discount_pct, vat_rate, catalog_item_id
  )
  select v_id, l.position, l.kind, l.designation, l.description, l.quantity, l.unit, l.unit_price_cents, l.discount_pct, l.vat_rate, l.catalog_item_id
  from public.document_lines l
  where l.document_id = v_src.id
  order by l.position;

  return v_id;
end;
$$;
