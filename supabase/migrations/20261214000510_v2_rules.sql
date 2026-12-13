-- =====================================================================
-- V2 · 2. Règles de gestion appliquées par la base, quel que soit le chemin d'accès.
-- Remplace (create or replace) les fonctions de la V1 qui évoluent ; les règles de la V1 sont conservées :
-- numérotation sans trou, pièces émises figées, paiements plafonnés, avoir plafonné.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Utilitaires
-- ---------------------------------------------------------------------

-- Date du jour à Casablanca (la base est en UTC)
create or replace function private.today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Africa/Casablanca')::date;
$$;

-- 123456 -> « 1234,56 » (messages d'erreur)
create or replace function private.fmt_cents(p_cents bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  select replace(to_char(p_cents / 100.0, 'FM999999999999990.00'), '.', ',');
$$;

-- 33.50 -> « 33,5 »
create or replace function private.fmt_pct(p numeric)
returns text
language sql
immutable
set search_path = ''
as $$
  select replace(trim_scale(p)::text, '.', ',');
$$;

-- HT d'une ligne : même règle que private.refresh_document_totals et src/lib/admin/totals.ts
create or replace function private.line_ht(p_quantity numeric, p_unit_price_cents bigint, p_discount_pct numeric)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select round(p_quantity * p_unit_price_cents * (100 - p_discount_pct) / 100)::bigint;
$$;

-- Totaux : les lignes de déduction (montants négatifs) entrent dans le HT de leur taux
create or replace function private.refresh_document_totals(p_document_id uuid)
returns void
language sql
set search_path = ''
as $$
  with line_ht as (
    select l.vat_rate, private.line_ht(l.quantity, l.unit_price_cents, l.discount_pct) as ht
    from public.document_lines l
    where l.document_id = p_document_id and l.kind in ('article', 'deduction')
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

-- HT par taux d'un document
create or replace function private.document_ht_by_rate(p_document_id uuid)
returns table (vat_rate numeric, ht bigint)
language sql
stable
set search_path = ''
as $$
  select l.vat_rate, sum(private.line_ht(l.quantity, l.unit_price_cents, l.discount_pct))::bigint
  from public.document_lines l
  where l.document_id = p_document_id and l.kind in ('article', 'deduction')
  group by l.vat_rate;
$$;

-- Période clôturée ?
create or replace function private.period_closed(p_date date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_date is not null and exists (
    select 1 from public.closed_periods c where c.month = date_trunc('month', p_date)::date
  );
$$;

-- Libellé du déclencheur d'une échéance (même texte que src/lib/admin/schedule.ts)
create or replace function private.schedule_trigger_label(p_trigger text, p_percent numeric, p_days integer, p_label text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_trigger
    when 'commande' then 'à la commande'
    when 'demarrage' then 'au démarrage des travaux'
    when 'avancement' then 'à ' || private.fmt_pct(p_percent) || ' % d''avancement'
    when 'livraison' then 'à la livraison'
    when 'reception_provisoire' then 'à la réception provisoire'
    when 'jours' then 'à ' || p_days || ' jours'
    else coalesce(nullif(btrim(p_label), ''), '')
  end
  || case when p_trigger <> 'libre' and nullif(btrim(coalesce(p_label, '')), '') is not null then ' (' || btrim(p_label) || ')' else '' end;
$$;

-- Copie l'échéancier d'un document vers un autre (BC, factures)
create or replace function private.copy_schedule(p_from uuid, p_to uuid)
returns void
language sql
set search_path = ''
as $$
  insert into public.payment_schedule_lines (document_id, position, percent, trigger, trigger_percent, trigger_days, label)
  select p_to, s.position, s.percent, s.trigger, s.trigger_percent, s.trigger_days, s.label
  from public.payment_schedule_lines s
  where s.document_id = p_from
  order by s.position;
$$;

-- ---------------------------------------------------------------------
-- Marché : devis d'origine accepté + avenants acceptés
-- ---------------------------------------------------------------------

create or replace function private.contract_documents(p_contract_id uuid)
returns table (document_id uuid, ord integer)
language sql
stable
set search_path = ''
as $$
  select p_contract_id, 0
  union all
  select d.id, d.amendment_index
  from public.documents d
  where d.type = 'devis' and d.contract_id = p_contract_id and d.status = 'accepte';
$$;

-- Montant du marché (somme des totaux des devis et avenants acceptés, chacun avec sa propre TVA)
create or replace function private.contract_amounts(p_contract_id uuid, out ht bigint, out ttc bigint)
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(d.total_ht_cents), 0)::bigint, coalesce(sum(d.total_ttc_cents), 0)::bigint
  from private.contract_documents(p_contract_id) c
  join public.documents d on d.id = c.document_id;
$$;

-- Lignes chiffrées du marché, dans l'ordre : devis d'origine puis avenants
create or replace function private.contract_lines(p_contract_id uuid)
returns table (line_id uuid, document_id uuid, ord integer, line_position integer, designation text, vat_rate numeric, line_ht bigint)
language sql
stable
set search_path = ''
as $$
  select l.id, l.document_id, c.ord, l.position, l.designation, l.vat_rate, private.line_ht(l.quantity, l.unit_price_cents, l.discount_pct)
  from private.contract_documents(p_contract_id) c
  join public.document_lines l on l.document_id = c.document_id and l.kind = 'article'
  order by c.ord, l.position;
$$;

-- Facturé net sur le marché (factures émises moins avoirs émis), HT et TTC
create or replace function private.contract_invoiced(p_contract_id uuid, out ht bigint, out ttc bigint)
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(case d.type when 'avoir' then -d.total_ht_cents else d.total_ht_cents end), 0)::bigint,
         coalesce(sum(case d.type when 'avoir' then -d.total_ttc_cents else d.total_ttc_cents end), 0)::bigint
  from public.documents d
  where d.contract_id = p_contract_id and d.type in ('facture', 'avoir') and d.status = 'emis';
$$;

-- Acomptes émis sur le marché, HT par taux, avoirs sur acomptes déduits
create or replace function private.deposits_by_rate(p_contract_id uuid)
returns table (vat_rate numeric, ht bigint)
language sql
stable
set search_path = ''
as $$
  select r.vat_rate, sum(r.ht)::bigint
  from (
    select x.vat_rate, x.ht
    from public.documents f
    cross join lateral private.document_ht_by_rate(f.id) x
    where f.contract_id = p_contract_id and f.type = 'facture' and f.invoice_kind = 'acompte' and f.status = 'emis'
    union all
    select x.vat_rate, -x.ht
    from public.documents a
    join public.documents f on f.id = a.source_id
    cross join lateral private.document_ht_by_rate(a.id) x
    where a.type = 'avoir' and a.status = 'emis' and f.invoice_kind = 'acompte' and f.contract_id = p_contract_id
  ) r
  group by r.vat_rate
  having sum(r.ht) <> 0;
$$;

create or replace function private.deposits_json(p_contract_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(trim_scale(x.vat_rate)::text, x.ht), '{}'::jsonb) from private.deposits_by_rate(p_contract_id) x;
$$;

-- Bon de commande du client : celui du dernier BC validé du marché
create or replace function private.contract_client_order(p_contract_id uuid, out number text, out on_date date)
language sql
stable
set search_path = ''
as $$
  select b.client_order_number, b.client_order_date
  from public.documents b
  where b.type = 'bon_commande' and b.contract_id = p_contract_id and b.status = 'valide' and b.client_order_number is not null
  order by b.issue_date desc, b.created_at desc
  limit 1;
$$;

-- Retenue de garantie d'une facture :
-- taux × base (HT ou TTC de la facture), plafonnée le cas échéant à « plafond % × marché » (même base),
-- déduction faite des retenues des autres factures émises du marché.
create or replace function private.compute_retention(p_doc public.documents)
returns bigint
language plpgsql
stable
set search_path = ''
as $$
declare
  v_base bigint;
  v_ret bigint;
  v_contract record;
  v_cap bigint;
  v_other bigint;
begin
  if p_doc.type <> 'facture' or p_doc.retention_pct is null then
    return 0;
  end if;
  v_base := case p_doc.retention_base when 'ht' then p_doc.total_ht_cents else p_doc.total_ttc_cents end;
  if v_base <= 0 then
    return 0;
  end if;
  v_ret := round(v_base * p_doc.retention_pct / 100)::bigint;
  if p_doc.retention_cap_pct is not null and p_doc.contract_id is not null then
    select * into v_contract from private.contract_amounts(p_doc.contract_id);
    v_cap := round((case p_doc.retention_base when 'ht' then v_contract.ht else v_contract.ttc end) * p_doc.retention_cap_pct / 100)::bigint;
    select coalesce(sum(d.retention_cents), 0) into v_other
    from public.documents d
    where d.contract_id = p_doc.contract_id and d.type = 'facture' and d.status = 'emis' and d.id <> p_doc.id;
    v_ret := least(v_ret, greatest(v_cap - v_other, 0));
  end if;
  return v_ret;
end;
$$;

-- Code de type de facture UBL (UNCL1001), pour la future facturation électronique
create or replace function private.ubl_invoice_type_code(p_type public.document_type, p_kind text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_type = 'avoir' then '381'           -- avoir (credit note)
    when p_kind = 'acompte' then '386'         -- facture d'acompte (prepayment invoice)
    when p_kind = 'situation' then '875'       -- situation de travaux (partial construction invoice)
    when p_kind = 'solde' then '877'           -- facture de solde de travaux (final construction invoice)
    when p_type = 'facture' then '380'         -- facture commerciale
  end;
$$;

-- ---------------------------------------------------------------------
-- Documents : création
-- ---------------------------------------------------------------------

create or replace function private.documents_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v record;
  v_root public.documents;
  v_latest public.documents;
  v_contract public.documents;
  v_line record;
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
  new.retention_cents := 0;
  new.revision := 0;
  new.amendment_index := null;

  if new.type = 'facture' then
    new.invoice_kind := coalesce(new.invoice_kind, 'standard');
  else
    new.invoice_kind := null;
    new.schedule_line_id := null;
    new.situation_index := null;
    new.progress_mode := null;
    new.progress_deposits := null;
  end if;
  if new.invoice_kind is distinct from 'situation' then
    new.situation_index := null;
    new.progress_mode := null;
    new.progress_deposits := null;
  end if;

  -- Révision d'un devis : même numéro, indice suivant
  if new.revision_root_id is not null then
    if new.type <> 'devis' then
      raise exception 'Seul un devis se révise.' using errcode = 'P0001';
    end if;
    select * into v_root from public.documents d where d.id = new.revision_root_id;
    if not found or v_root.type <> 'devis' or v_root.revision <> 0 then
      raise exception 'Devis d''origine introuvable.' using errcode = 'P0001';
    end if;
    perform pg_advisory_xact_lock(hashtext('revision:' || v_root.id::text));
    select * into v_latest from public.documents d
    where d.id = v_root.id or d.revision_root_id = v_root.id
    order by d.revision desc
    limit 1;
    if v_latest.status = 'accepte' then
      raise exception 'Un devis accepté est figé : établissez un avenant pour les travaux supplémentaires.' using errcode = 'P0001';
    end if;
    if v_latest.revision >= 26 then
      raise exception 'Nombre maximal de révisions atteint.' using errcode = 'P0001';
    end if;
    if new.client_id <> v_root.client_id then
      raise exception 'Une révision concerne le même client que le devis d''origine.' using errcode = 'P0001';
    end if;
    new.revision := v_latest.revision + 1;
    new.fiscal_year := v_root.fiscal_year;
    new.sequence := v_root.sequence;
    new.number := v_root.number || '-' || chr(64 + new.revision);
    new.contract_id := v_root.contract_id;
    new.amendment_index := v_root.amendment_index;
  elsif new.type in ('devis', 'bon_commande') then
    v := private.next_document_number(new.type, extract(year from new.issue_date)::integer);
    new.fiscal_year := extract(year from new.issue_date)::integer;
    new.sequence := v.seq;
    new.number := v.number;
  end if;

  -- Rattachement à un marché : devis d'origine accepté, même client
  if new.contract_id is not null then
    select * into v_contract from public.documents d where d.id = new.contract_id;
    if not found or v_contract.type <> 'devis' or v_contract.status <> 'accepte' or v_contract.contract_id is not null then
      raise exception 'Le document doit se rattacher à un devis d''origine accepté.' using errcode = 'P0001';
    end if;
    if new.client_id <> v_contract.client_id then
      raise exception 'Le client doit être celui du devis d''origine.' using errcode = 'P0001';
    end if;
    if new.type = 'devis' or new.invoice_kind in ('acompte', 'situation', 'solde') then
      new.project_id := v_contract.project_id;
    end if;
  end if;

  if new.type = 'devis' then
    if new.contract_id is not null then
      -- Avenant : numéro dans la série des devis, rang d'avenant, conditions de retenue du marché
      if new.revision = 0 then
        perform pg_advisory_xact_lock(hashtext('amendment:' || new.contract_id::text));
        select coalesce(max(d.amendment_index), 0) + 1 into new.amendment_index
        from public.documents d
        where d.type = 'devis' and d.contract_id = new.contract_id and d.revision = 0;
      end if;
      new.retention_pct := null;
      new.retention_cap_pct := null;
      new.retention_base := null;
    end if;
  elsif new.type = 'facture' then
    if new.invoice_kind <> 'standard' and new.contract_id is null then
      raise exception 'Une facture d''acompte, de situation ou de solde se rattache à un devis accepté.' using errcode = 'P0001';
    end if;
    -- Retenue : uniquement celle du marché, telle qu'elle est fixée sur le devis d'origine
    if new.retention_pct is not null then
      if v_contract.id is null or v_contract.retention_pct is null then
        raise exception 'Aucune retenue de garantie n''est prévue au marché.' using errcode = 'P0001';
      end if;
      new.retention_pct := v_contract.retention_pct;
      new.retention_cap_pct := v_contract.retention_cap_pct;
      new.retention_base := v_contract.retention_base;
    else
      new.retention_cap_pct := null;
      new.retention_base := null;
    end if;
    if new.schedule_line_id is not null then
      select s.document_id, d.status, d.contract_id into v_line
      from public.payment_schedule_lines s
      join public.documents d on d.id = s.document_id
      where s.id = new.schedule_line_id;
      if not found or v_line.status <> 'accepte' or coalesce(v_line.contract_id, v_line.document_id) <> new.contract_id then
        raise exception 'L''échéance facturée doit appartenir à un devis accepté du marché.' using errcode = 'P0001';
      end if;
    end if;
  else
    new.retention_pct := null;
    new.retention_cap_pct := null;
    new.retention_base := null;
  end if;

  if new.type = 'avoir' then
    select * into v_contract from public.documents f where f.id = new.source_id and f.type = 'facture' and f.status = 'emis';
    if not found then
      raise exception 'Un avoir se rattache à une facture émise.' using errcode = 'P0001';
    end if;
    new.contract_id := v_contract.contract_id;
  end if;

  return new;
end;
$$;

-- Une révision remplace aussitôt les versions précédentes (consultables, en lecture seule)
create or replace function private.documents_after_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.revision > 0 then
    update public.documents d
       set status = 'remplace'
     where (d.id = new.revision_root_id or d.revision_root_id = new.revision_root_id)
       and d.id <> new.id
       and d.status <> 'remplace';
  end if;
  return null;
end;
$$;

drop trigger if exists documents_after_insert on public.documents;
create trigger documents_after_insert after insert on public.documents
  for each row execute function private.documents_after_insert();

-- ---------------------------------------------------------------------
-- Documents : modification (transitions, émission, pièces figées)
-- ---------------------------------------------------------------------

create or replace function private.documents_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v record;
  v_last date;
  v_allowed text[];
  v_ignore text[] := array['internal_note', 'updated_at'];
  v_contract public.documents;
  v_amounts record;
  v_invoiced record;
  v_count integer;
  v_sum numeric;
begin
  if new.type <> old.type then
    raise exception 'Le type d''un document ne peut pas changer.' using errcode = 'P0001';
  end if;

  -- Liens définitifs : révision, marché, origine, nature de la facture
  if (new.revision, new.revision_root_id, new.contract_id, new.amendment_index, new.invoice_kind, new.schedule_line_id, new.situation_index, new.source_id)
     is distinct from (old.revision, old.revision_root_id, old.contract_id, old.amendment_index, old.invoice_kind, old.schedule_line_id, old.situation_index, old.source_id) then
    raise exception 'Les liens d''un document (révision, marché, origine, nature de la facture) ne changent pas.' using errcode = 'P0001';
  end if;

  -- Facture ou avoir émis : seule la note interne peut encore changer
  if old.type in ('facture', 'avoir') and old.status = 'emis' then
    if (to_jsonb(new) - v_ignore) is distinct from (to_jsonb(old) - v_ignore) then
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

  -- Révision, avenant, factures du marché : même client (et même chantier pour les avenants et factures calculées)
  if (new.client_id, new.project_id) is distinct from (old.client_id, old.project_id) then
    if new.revision_root_id is not null and new.client_id <> old.client_id then
      raise exception 'Une révision concerne le même client que le devis d''origine.' using errcode = 'P0001';
    end if;
    if new.contract_id is not null then
      select * into v_contract from public.documents d where d.id = new.contract_id;
      if new.client_id <> v_contract.client_id then
        raise exception 'Le client doit être celui du devis d''origine.' using errcode = 'P0001';
      end if;
      if (new.type = 'devis' or new.invoice_kind in ('acompte', 'situation', 'solde')) and new.project_id is distinct from v_contract.project_id then
        raise exception 'Le chantier doit être celui du devis d''origine.' using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Hors brouillon, l'en-tête ne change plus (seuls le statut et la note interne évoluent ;
  -- sur un BC validé, la référence et la date du bon de commande du client restent modifiables)
  if old.status <> 'brouillon' and new.status = old.status then
    if old.type = 'bon_commande' and old.status = 'valide' then
      v_ignore := v_ignore || array['client_order_number', 'client_order_date'];
    end if;
    if (to_jsonb(new) - v_ignore) is distinct from (to_jsonb(old) - v_ignore) then
      if old.status = 'accepte' then
        raise exception 'Un devis accepté est figé : établissez un avenant pour les travaux supplémentaires.' using errcode = 'P0001';
      elsif old.status = 'remplace' then
        raise exception 'Cette version est remplacée par une révision : elle reste consultable en lecture seule.' using errcode = 'P0001';
      end if;
      raise exception 'Repassez le document en brouillon pour le modifier.' using errcode = 'P0001';
    end if;
  end if;

  if new.status is distinct from old.status then
    v_allowed := case old.type
      when 'devis' then case old.status
        when 'brouillon' then array['envoye', 'accepte', 'refuse', 'remplace']
        when 'envoye' then array['brouillon', 'accepte', 'refuse', 'expire', 'remplace']
        when 'refuse' then array['brouillon', 'remplace']
        when 'expire' then array['brouillon', 'envoye', 'remplace']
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
      if old.status = 'remplace' then
        raise exception 'Cette version est remplacée par une révision : elle reste consultable en lecture seule.' using errcode = 'P0001';
      end if;
      raise exception 'Changement de statut impossible : % vers %.', old.status, new.status using errcode = 'P0001';
    end if;

    if new.type = 'devis' and new.status in ('remplace', 'accepte') then
      select count(*) into v_count
      from public.documents r
      where r.type = 'devis'
        and coalesce(r.revision_root_id, r.id) = coalesce(new.revision_root_id, new.id)
        and r.revision > new.revision;
      if new.status = 'remplace' and v_count = 0 then
        raise exception 'Seule une révision plus récente remplace un devis.' using errcode = 'P0001';
      end if;
      if new.status = 'accepte' and v_count > 0 then
        raise exception 'Seule la dernière révision d''un devis peut être acceptée.' using errcode = 'P0001';
      end if;
    end if;

    if old.status = 'brouillon' and new.status <> 'remplace' then
      if not exists (select 1 from public.document_lines l where l.document_id = new.id and l.kind = 'article') then
        raise exception 'Le document ne contient aucune ligne chiffrée.' using errcode = 'P0001';
      end if;
      select count(*), coalesce(sum(s.percent), 0) into v_count, v_sum from public.payment_schedule_lines s where s.document_id = new.id;
      if v_count > 0 and v_sum <> 100 then
        raise exception 'L''échéancier doit totaliser exactement 100 %% (actuellement % %%).', private.fmt_pct(v_sum) using errcode = 'P0001';
      end if;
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
      if private.period_closed(new.issue_date) then
        raise exception 'La période %/% est clôturée : aucune pièce ne peut y être émise.', to_char(new.issue_date, 'MM'), to_char(new.issue_date, 'YYYY') using errcode = 'P0001';
      end if;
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

      -- Les numéros suivent l'ordre des dates : pas d'émission antérieure à la dernière pièce émise.
      -- Le verrou sérialise aussi les contrôles du marché ci-dessous.
      perform pg_advisory_xact_lock(hashtext('documents:' || new.type::text));
      select max(d.issue_date) into v_last
      from public.documents d
      where d.type = new.type and d.status = 'emis';
      if v_last is not null and new.issue_date < v_last then
        raise exception 'La date d''émission (%) est antérieure à celle de la dernière pièce émise (%).', new.issue_date, v_last using errcode = 'P0001';
      end if;

      if new.type = 'facture' then
        new.retention_cents := private.compute_retention(new);

        if new.contract_id is not null then
          if new.invoice_kind = 'situation' then
            if exists (
              select 1 from public.documents s
              where s.contract_id = new.contract_id and s.invoice_kind = 'situation' and s.status = 'emis' and s.situation_index >= new.situation_index
            ) then
              raise exception 'Une situation plus récente est déjà émise sur ce marché.' using errcode = 'P0001';
            end if;
            if private.deposits_json(new.contract_id) is distinct from coalesce(new.progress_deposits, '{}'::jsonb) then
              raise exception 'Des acomptes ont été émis ou annulés depuis le calcul de cette situation : recalculez-la avant de l''émettre.' using errcode = 'P0001';
            end if;
          end if;

          -- Plafond : total facturé HT (avoirs déduits) <= devis + avenants acceptés (HT)
          select * into v_amounts from private.contract_amounts(new.contract_id);
          select * into v_invoiced from private.contract_invoiced(new.contract_id);
          if v_invoiced.ht + new.total_ht_cents > v_amounts.ht then
            raise exception 'Le total facturé dépasserait le montant du marché (devis et avenants acceptés : % MAD HT ; déjà facturé : % MAD HT ; reste à facturer : % MAD HT).',
              private.fmt_cents(v_amounts.ht), private.fmt_cents(v_invoiced.ht), private.fmt_cents(greatest(v_amounts.ht - v_invoiced.ht, 0))
              using errcode = 'P0001';
          end if;

          if new.invoice_kind = 'acompte' and new.schedule_line_id is not null and exists (
            select 1 from public.documents f
            where f.schedule_line_id = new.schedule_line_id and f.id <> new.id and f.status = 'emis'
              and f.total_ttc_cents > coalesce((
                select sum(a.total_ttc_cents) from public.documents a where a.source_id = f.id and a.type = 'avoir' and a.status = 'emis'
              ), 0)
          ) then
            raise exception 'Cette échéance est déjà facturée.' using errcode = 'P0001';
          end if;

        end if;
      end if;

      v := private.next_document_number(new.type, extract(year from new.issue_date)::integer);
      new.fiscal_year := extract(year from new.issue_date)::integer;
      new.sequence := v.seq;
      new.number := v.number;
      new.issued_at := now();
      return new;
    end if;
  end if;

  -- Facture en brouillon : retenue estimée (définitive à l'émission)
  if new.type = 'facture' and new.status = 'brouillon' then
    new.retention_cents := private.compute_retention(new);
  end if;

  return new;
end;
$$;

-- Suppression : brouillons uniquement (V1), jamais une révision
create or replace function private.documents_before_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'brouillon' then
    raise exception 'Seul un brouillon peut être supprimé.' using errcode = 'P0001';
  end if;
  if old.revision > 0 then
    raise exception 'Une révision ne se supprime pas : marquez-la comme refusée ou établissez une nouvelle révision.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.documents d where d.source_id = old.id or d.contract_id = old.id) then
    raise exception 'D''autres documents ont été établis à partir de celui-ci.' using errcode = 'P0001';
  end if;
  if old.number is not null and not private.release_last_number(old.type, old.fiscal_year, old.sequence) then
    raise exception 'Seul le dernier % numéroté peut être supprimé. Marquez plutôt celui-ci comme refusé ou annulé.', old.type using errcode = 'P0001';
  end if;
  return old;
end;
$$;

-- ---------------------------------------------------------------------
-- Lignes : code d'unité UN/ECE
-- ---------------------------------------------------------------------

create or replace function private.document_lines_unit_code()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.unit_code := (select u.uncefact_code from public.units u where u.code = new.unit);
  return new;
end;
$$;

create trigger document_lines_unit_code before insert or update of unit on public.document_lines
  for each row execute function private.document_lines_unit_code();

-- ---------------------------------------------------------------------
-- Échéancier : modifiable avec son document en brouillon, total exactement 100 %
-- ---------------------------------------------------------------------

create trigger payment_schedule_lines_guard before insert or update or delete on public.payment_schedule_lines
  for each row execute function private.document_lines_guard();

create or replace function private.payment_schedule_total()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
  v_sum numeric;
begin
  select count(*), coalesce(sum(s.percent), 0) into v_count, v_sum
  from public.payment_schedule_lines s
  where s.document_id = coalesce(new.document_id, old.document_id);
  if v_count > 0 and v_sum <> 100 then
    raise exception 'L''échéancier doit totaliser exactement 100 %% (actuellement % %%).', private.fmt_pct(v_sum) using errcode = 'P0001';
  end if;
  return null;
end;
$$;

-- Vérifié en fin de transaction : l'échéancier peut être réécrit ligne par ligne
create constraint trigger payment_schedule_total
  after insert or update or delete on public.payment_schedule_lines
  deferrable initially deferred
  for each row execute function private.payment_schedule_total();

-- ---------------------------------------------------------------------
-- Situations : montants calculés par la base, avancement jamais en recul
-- ---------------------------------------------------------------------

create trigger situation_lines_guard before insert or update or delete on public.situation_lines
  for each row execute function private.document_lines_guard();

create or replace function private.situation_lines_compute()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_invoice public.documents;
  v_line record;
  v_prev record;
begin
  select * into v_invoice from public.documents d where d.id = new.document_id;
  if v_invoice.type <> 'facture' or v_invoice.invoice_kind <> 'situation' then
    raise exception 'L''avancement se saisit sur une facture de situation.' using errcode = 'P0001';
  end if;
  select c.* into v_line from private.contract_lines(v_invoice.contract_id) c where c.line_id = new.source_line_id;
  if not found then
    raise exception 'Cette ligne n''appartient pas au marché (devis ou avenant accepté).' using errcode = 'P0001';
  end if;
  -- Dernière situation émise du marché qui porte cette ligne
  select s.progress_pct, s.cumul_ht_cents into v_prev
  from public.situation_lines s
  join public.documents d on d.id = s.document_id
  where s.source_line_id = new.source_line_id and d.status = 'emis' and d.invoice_kind = 'situation'
    and d.contract_id = v_invoice.contract_id and d.id <> new.document_id
  order by d.situation_index desc
  limit 1;

  new.source_document_id := v_line.document_id;
  new.designation := v_line.designation;
  new.vat_rate := v_line.vat_rate;
  new.line_ht_cents := v_line.line_ht;
  new.previous_pct := coalesce(v_prev.progress_pct, 0);
  new.previous_ht_cents := coalesce(v_prev.cumul_ht_cents, 0);
  if new.progress_pct < new.previous_pct then
    raise exception 'L''avancement de « % » ne peut pas reculer : % %% déjà facturé, % %% demandé.',
      new.designation, private.fmt_pct(new.previous_pct), private.fmt_pct(new.progress_pct) using errcode = 'P0001';
  end if;
  new.cumul_ht_cents := round(new.line_ht_cents * new.progress_pct / 100)::bigint;
  new.period_ht_cents := new.cumul_ht_cents - new.previous_ht_cents;
  return new;
end;
$$;

create trigger situation_lines_compute before insert or update on public.situation_lines
  for each row execute function private.situation_lines_compute();

-- ---------------------------------------------------------------------
-- Paiements : période ouverte, restant dû hors retenue de garantie non libérée
-- ---------------------------------------------------------------------

create or replace function private.payments_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_doc public.documents;
  v_due bigint;
begin
  if tg_op in ('UPDATE', 'DELETE') and private.period_closed(old.paid_on) then
    raise exception 'Ce paiement est daté d''une période clôturée : il ne peut plus être modifié ni supprimé.' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  if private.period_closed(new.paid_on) then
    raise exception 'La période %/% est clôturée : aucun paiement ne peut y être daté.', to_char(new.paid_on, 'MM'), to_char(new.paid_on, 'YYYY') using errcode = 'P0001';
  end if;
  select * into v_doc from public.documents d where d.id = new.document_id for update;
  if v_doc.type <> 'facture' or v_doc.status <> 'emis' then
    raise exception 'Un paiement s''enregistre sur une facture émise.' using errcode = 'P0001';
  end if;
  v_due := v_doc.total_ttc_cents
    - coalesce((select sum(a.total_ttc_cents) from public.documents a where a.source_id = v_doc.id and a.type = 'avoir' and a.status = 'emis'), 0)
    - coalesce((select sum(p.amount_cents) from public.payments p where p.document_id = v_doc.id and p.id <> new.id), 0)
    - v_doc.retention_cents
    + coalesce((select sum(r.amount_cents) from public.retention_releases r where r.invoice_id = v_doc.id), 0);
  if new.amount_cents > v_due then
    raise exception 'Le paiement dépasse le restant dû (% MAD, retenue de garantie non libérée déduite).', private.fmt_cents(greatest(v_due, 0)) using errcode = 'P0001';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Retenue de garantie : libération après réception définitive
-- ---------------------------------------------------------------------

create or replace function private.retention_releases_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_doc public.documents;
  v_released bigint;
  v_paid bigint;
  v_credited bigint;
  v_pv record;
begin
  if tg_op = 'UPDATE' then
    raise exception 'Une libération de retenue ne se modifie pas : supprimez-la puis enregistrez-la à nouveau.' using errcode = 'P0001';
  end if;
  if tg_op = 'DELETE' then
    if private.period_closed(old.released_on) then
      raise exception 'Cette libération est datée d''une période clôturée.' using errcode = 'P0001';
    end if;
    select * into v_doc from public.documents d where d.id = old.invoice_id for update;
    select coalesce(sum(p.amount_cents), 0) into v_paid from public.payments p where p.document_id = v_doc.id;
    select coalesce(sum(a.total_ttc_cents), 0) into v_credited from public.documents a where a.source_id = v_doc.id and a.type = 'avoir' and a.status = 'emis';
    select coalesce(sum(r.amount_cents), 0) into v_released from public.retention_releases r where r.invoice_id = v_doc.id and r.id <> old.id;
    if v_paid + v_credited > v_doc.total_ttc_cents - v_doc.retention_cents + v_released then
      raise exception 'Des paiements portent déjà sur la retenue libérée : supprimez-les d''abord.' using errcode = 'P0001';
    end if;
    return old;
  end if;

  if private.period_closed(new.released_on) then
    raise exception 'La période %/% est clôturée.', to_char(new.released_on, 'MM'), to_char(new.released_on, 'YYYY') using errcode = 'P0001';
  end if;
  select * into v_doc from public.documents d where d.id = new.invoice_id for update;
  if not found or v_doc.type <> 'facture' or v_doc.status <> 'emis' or v_doc.retention_cents <= 0 then
    raise exception 'Seule la retenue d''une facture émise peut être libérée.' using errcode = 'P0001';
  end if;
  select a.category, a.project_id into v_pv from public.attachments a where a.id = new.attachment_id;
  if not found or v_pv.category <> 'pv_reception_definitive' or v_pv.project_id is distinct from v_doc.project_id then
    raise exception 'La libération de la retenue exige le PV de réception définitive signé du chantier.' using errcode = 'P0001';
  end if;
  select coalesce(sum(r.amount_cents), 0) into v_released from public.retention_releases r where r.invoice_id = v_doc.id;
  if v_released + new.amount_cents > v_doc.retention_cents then
    raise exception 'Le montant libéré dépasse la retenue restante (% MAD).', private.fmt_cents(v_doc.retention_cents - v_released) using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger retention_releases_guard before insert or update or delete on public.retention_releases
  for each row execute function private.retention_releases_guard();

-- ---------------------------------------------------------------------
-- Pièces jointes
-- ---------------------------------------------------------------------

-- Réception du chantier d'après les PV déposés
create or replace function private.refresh_project_acceptance(p_project_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_provisional date;
  v_final date;
begin
  if p_project_id is null then
    return;
  end if;
  select min(coalesce(a.document_date, a.created_at::date)) filter (where a.category = 'pv_reception_provisoire'),
         min(coalesce(a.document_date, a.created_at::date)) filter (where a.category = 'pv_reception_definitive')
    into v_provisional, v_final
  from public.attachments a
  where a.project_id = p_project_id;

  update public.projects p
     set provisional_acceptance_on = v_provisional,
         final_acceptance_on = v_final,
         status = case
           when v_provisional is not null and p.status in ('prospection', 'en_cours') then 'receptionne'
           when v_provisional is null and p.status = 'receptionne' then 'en_cours'
           else p.status
         end
   where p.id = p_project_id
     and (p.provisional_acceptance_on, p.final_acceptance_on, p.status) is distinct from (
       v_provisional, v_final,
       case
         when v_provisional is not null and p.status in ('prospection', 'en_cours') then 'receptionne'
         when v_provisional is null and p.status = 'receptionne' then 'en_cours'
         else p.status
       end
     );
end;
$$;

create or replace function private.attachments_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_doc public.documents;
  v_locked boolean := false;
begin
  if tg_op in ('UPDATE', 'DELETE') and old.document_id is not null then
    select * into v_doc from public.documents d where d.id = old.document_id;
    v_locked := v_doc.type in ('facture', 'avoir') and v_doc.status = 'emis';
  end if;

  if tg_op = 'DELETE' then
    if v_locked then
      raise exception 'Cette pièce est liée à une facture ou un avoir émis : elle ne peut plus être supprimée.' using errcode = 'P0001';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if (new.project_id, new.document_id, new.category, new.storage_path, new.mime_type, new.size_bytes, new.created_by, new.created_at)
       is distinct from (old.project_id, old.document_id, old.category, old.storage_path, old.mime_type, old.size_bytes, old.created_by, old.created_at) then
      raise exception 'Seuls le nom, la date et la note d''une pièce se modifient.' using errcode = 'P0001';
    end if;
    if v_locked and (new.file_name, new.document_date) is distinct from (old.file_name, old.document_date) then
      raise exception 'Cette pièce est liée à une pièce comptable émise : seule la note se modifie.' using errcode = 'P0001';
    end if;
    return new;
  end if;

  -- Ajout
  if new.document_id is not null then
    select * into v_doc from public.documents d where d.id = new.document_id;
    if not found then
      raise exception 'Document introuvable.' using errcode = 'P0002';
    end if;
    if v_doc.project_id is not null then
      if new.project_id is null then
        new.project_id := v_doc.project_id;
      elsif new.project_id <> v_doc.project_id then
        raise exception 'La pièce et le document doivent concerner le même chantier.' using errcode = 'P0001';
      end if;
    end if;
    if new.category = 'bc_signe' and v_doc.type not in ('bon_commande', 'devis') then
      raise exception 'Un bon de commande signé se joint au bon de commande ou au devis.' using errcode = 'P0001';
    end if;
    if new.category = 'devis_signe' and v_doc.type <> 'devis' then
      raise exception 'Un devis signé se joint au devis.' using errcode = 'P0001';
    end if;
  elsif new.category in ('bc_signe', 'devis_signe') then
    raise exception 'Cette pièce se joint à un document.' using errcode = 'P0001';
  end if;
  if new.category in ('pv_reception_provisoire', 'pv_reception_definitive') and new.project_id is null then
    raise exception 'Un PV de réception se dépose sur un chantier.' using errcode = 'P0001';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'documents' and o.name = new.storage_path) then
    raise exception 'Fichier introuvable dans le stockage : déposez-le avant de l''enregistrer.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger attachments_guard before insert or update or delete on public.attachments
  for each row execute function private.attachments_guard();

create or replace function private.attachments_after()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if coalesce(new.category, old.category) in ('pv_reception_provisoire', 'pv_reception_definitive') then
    perform private.refresh_project_acceptance(coalesce(new.project_id, old.project_id));
  end if;
  return null;
end;
$$;

create trigger attachments_after after insert or update or delete on public.attachments
  for each row execute function private.attachments_after();

-- Objet de stockage supprimable : aucune pièce jointe enregistrée ne le référence
create or replace function private.storage_object_deletable(p_name text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (select 1 from public.attachments a where a.storage_path = p_name);
$$;

-- ---------------------------------------------------------------------
-- Clôture de période
-- ---------------------------------------------------------------------

create or replace function private.closed_periods_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'Une période clôturée ne se rouvre pas depuis l''application.' using errcode = 'P0001';
  end if;
  new.month := date_trunc('month', new.month)::date;
  if new.month >= date_trunc('month', private.today())::date then
    raise exception 'Seul un mois échu peut être clôturé.' using errcode = 'P0001';
  end if;
  new.closed_at := now();
  new.closed_by := private.jwt_email();
  return new;
end;
$$;

create trigger closed_periods_guard before insert or update or delete on public.closed_periods
  for each row execute function private.closed_periods_guard();

-- ---------------------------------------------------------------------
-- Journal d'audit
-- ---------------------------------------------------------------------

create or replace function private.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_changes jsonb;
  v_doc uuid;
begin
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_row := coalesce(v_new, v_old);
  if tg_op = 'UPDATE' then
    -- Seules les valeurs modifiées ; les totaux recalculés par la base suivent les lignes, déjà journalisées
    select jsonb_object_agg(k, jsonb_build_object('avant', v_old -> k, 'apres', v_new -> k))
      into v_changes
    from jsonb_object_keys(v_new) k
    where (v_new -> k) is distinct from (v_old -> k)
      and k not in ('updated_at', 'total_ht_cents', 'total_vat_cents', 'total_ttc_cents', 'retention_cents');
    if v_changes is null then
      return null;
    end if;
  else
    v_changes := v_row;
  end if;
  v_doc := case tg_table_name
    when 'documents' then (v_row ->> 'id')::uuid
    when 'retention_releases' then (v_row ->> 'invoice_id')::uuid
    else nullif(v_row ->> 'document_id', '')::uuid
  end;
  insert into public.audit_log (actor_email, actor_id, table_name, row_id, action, document_id, changes)
  values (private.jwt_email(), auth.uid(), tg_table_name, coalesce(v_row ->> 'id', v_row ->> 'month'), lower(tg_op), v_doc, v_changes);
  return null;
end;
$$;

create trigger audit_documents after insert or update or delete on public.documents
  for each row execute function private.audit_row();
create trigger audit_document_lines after insert or update or delete on public.document_lines
  for each row execute function private.audit_row();
create trigger audit_payments after insert or update or delete on public.payments
  for each row execute function private.audit_row();
create trigger audit_payment_schedule_lines after insert or update or delete on public.payment_schedule_lines
  for each row execute function private.audit_row();
create trigger audit_situation_lines after insert or update or delete on public.situation_lines
  for each row execute function private.audit_row();
create trigger audit_attachments after insert or update or delete on public.attachments
  for each row execute function private.audit_row();
create trigger audit_retention_releases after insert or update or delete on public.retention_releases
  for each row execute function private.audit_row();
create trigger audit_closed_periods after insert or update or delete on public.closed_periods
  for each row execute function private.audit_row();
create trigger audit_projects after insert or update or delete on public.projects
  for each row execute function private.audit_row();

-- ---------------------------------------------------------------------
-- Situation des factures émises : la retenue non libérée n'est pas exigible
-- (colonnes de la V1 inchangées, colonnes ajoutées à la fin)
-- ---------------------------------------------------------------------

create or replace view public.invoice_balances
with (security_invoker = true)
as
select
  d.id as document_id,
  d.total_ttc_cents,
  coalesce(p.paid, 0)::bigint as paid_cents,
  coalesce(c.credited, 0)::bigint as credited_cents,
  greatest(d.total_ttc_cents - coalesce(c.credited, 0) - coalesce(p.paid, 0) - (d.retention_cents - coalesce(r.released, 0)), 0)::bigint as balance_cents,
  case
    when coalesce(p.paid, 0) + coalesce(c.credited, 0) + (d.retention_cents - coalesce(r.released, 0)) >= d.total_ttc_cents then 'payee'
    when coalesce(p.paid, 0) > 0 then 'partielle'
    else 'non_payee'
  end as payment_status,
  p.last_paid_on,
  d.retention_cents,
  coalesce(r.released, 0)::bigint as retention_released_cents,
  (d.retention_cents - coalesce(r.released, 0))::bigint as retention_held_cents
from public.documents d
left join lateral (
  select sum(x.amount_cents) as paid, max(x.paid_on) as last_paid_on from public.payments x where x.document_id = d.id
) p on true
left join lateral (
  select sum(a.total_ttc_cents) as credited
  from public.documents a
  where a.source_id = d.id and a.type = 'avoir' and a.status = 'emis'
) c on true
left join lateral (
  select sum(x.amount_cents) as released from public.retention_releases x where x.invoice_id = d.id
) r on true
where d.type = 'facture' and d.status = 'emis';

-- ---------------------------------------------------------------------
-- Fonctions appelées par l'application (droits de l'appelant : la RLS s'applique)
-- ---------------------------------------------------------------------

-- Remplace l'échéancier d'un brouillon (tableau JSON de lignes)
create or replace function private.replace_schedule(p_document_id uuid, p_schedule jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if p_schedule is null or jsonb_typeof(p_schedule) = 'null' then
    return;
  end if;
  if jsonb_typeof(p_schedule) <> 'array' then
    raise exception 'Échéancier invalide.' using errcode = '22023';
  end if;
  delete from public.payment_schedule_lines where document_id = p_document_id;
  insert into public.payment_schedule_lines (document_id, position, percent, trigger, trigger_percent, trigger_days, label)
  select
    p_document_id,
    s.ord::integer,
    (s.value ->> 'percent')::numeric,
    s.value ->> 'trigger',
    nullif(s.value ->> 'trigger_percent', '')::numeric,
    nullif(s.value ->> 'trigger_days', '')::integer,
    nullif(btrim(s.value ->> 'label'), '')
  from jsonb_array_elements(p_schedule) with ordinality as s(value, ord);
end;
$$;

-- Enregistre l'en-tête, les lignes et l'échéancier d'un brouillon en une seule transaction.
-- Les factures d'acompte, de situation et de solde sont calculées par la base : leurs lignes ne sont pas
-- remplacées (p_lines ignoré).
create or replace function public.save_document(p_document jsonb, p_lines jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid := nullif(p_document ->> 'id', '')::uuid;
  v_doc public.documents;
  v_type public.document_type;
  v_contract public.documents;
  v_computed boolean := false;
  v_ret_pct numeric;
  v_ret_cap numeric;
  v_ret_base text;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  if p_lines is not null and jsonb_typeof(p_lines) <> 'array' then
    raise exception 'Lignes invalides.' using errcode = '22023';
  end if;

  if v_id is null then
    v_type := (p_document ->> 'type')::public.document_type;
  else
    select * into v_doc from public.documents d where d.id = v_id for update;
    if not found then
      raise exception 'Document introuvable.' using errcode = 'P0002';
    end if;
    if v_doc.status <> 'brouillon' then
      raise exception 'Seul un brouillon peut être modifié.' using errcode = 'P0001';
    end if;
    v_type := v_doc.type;
    v_computed := coalesce(v_doc.invoice_kind in ('acompte', 'situation', 'solde'), false);
    if v_doc.contract_id is not null then
      select * into v_contract from public.documents d where d.id = v_doc.contract_id;
    end if;
  end if;

  -- Retenue de garantie : fixée sur le devis d'origine ; appliquée ou non sur chaque facture du marché
  if v_type = 'devis' and v_doc.contract_id is null then
    v_ret_pct := nullif(p_document ->> 'retention_pct', '')::numeric;
    if v_ret_pct is not null then
      v_ret_cap := nullif(p_document ->> 'retention_cap_pct', '')::numeric;
      v_ret_base := coalesce(nullif(p_document ->> 'retention_base', ''), 'ttc');
    end if;
  elsif v_type = 'facture' and v_contract.id is not null and v_contract.retention_pct is not null
        and coalesce((p_document ->> 'retention_enabled')::boolean, v_doc.retention_pct is not null) then
    v_ret_pct := v_contract.retention_pct;
  end if;

  if v_id is null then
    insert into public.documents (
      type, client_id, project_id, title, issue_date, valid_until, due_date, service_date, payment_method,
      client_reference, intro, conditions, payment_terms, notes, internal_note,
      schedule_model, retention_pct, retention_cap_pct, retention_base, client_order_number, client_order_date
    ) values (
      v_type,
      (p_document ->> 'client_id')::uuid,
      nullif(p_document ->> 'project_id', '')::uuid,
      nullif(p_document ->> 'title', ''),
      coalesce(nullif(p_document ->> 'issue_date', '')::date, private.today()),
      nullif(p_document ->> 'valid_until', '')::date,
      nullif(p_document ->> 'due_date', '')::date,
      nullif(p_document ->> 'service_date', '')::date,
      nullif(p_document ->> 'payment_method', ''),
      nullif(p_document ->> 'client_reference', ''),
      nullif(p_document ->> 'intro', ''),
      nullif(p_document ->> 'conditions', ''),
      nullif(p_document ->> 'payment_terms', ''),
      nullif(p_document ->> 'notes', ''),
      nullif(p_document ->> 'internal_note', ''),
      nullif(p_document ->> 'schedule_model', ''),
      v_ret_pct, v_ret_cap, v_ret_base,
      nullif(p_document ->> 'client_order_number', ''),
      nullif(p_document ->> 'client_order_date', '')::date
    )
    returning id into v_id;
  else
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
      internal_note = nullif(p_document ->> 'internal_note', ''),
      schedule_model = case when p_document ? 'schedule' then nullif(p_document ->> 'schedule_model', '') else schedule_model end,
      retention_pct = v_ret_pct,
      retention_cap_pct = case when v_type = 'devis' then v_ret_cap else case when v_ret_pct is null then null else v_contract.retention_cap_pct end end,
      retention_base = case when v_type = 'devis' then v_ret_base else case when v_ret_pct is null then null else v_contract.retention_base end end,
      client_order_number = nullif(p_document ->> 'client_order_number', ''),
      client_order_date = nullif(p_document ->> 'client_order_date', '')::date
    where id = v_id;
    if not v_computed and p_lines is not null then
      delete from public.document_lines where document_id = v_id;
    end if;
  end if;

  if not v_computed and p_lines is not null then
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
  end if;

  if p_document ? 'schedule' and v_type <> 'avoir' then
    perform private.replace_schedule(v_id, p_document -> 'schedule');
  end if;

  return v_id;
end;
$$;

-- Copie les lignes d'un document vers un autre
create or replace function private.copy_lines(p_from uuid, p_to uuid, p_offset integer default 0, p_link boolean default false)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.document_lines (
    document_id, position, kind, designation, description, quantity, unit, unit_price_cents, discount_pct, vat_rate, catalog_item_id, source_line_id
  )
  select p_to, p_offset + row_number() over (order by l.position), l.kind, l.designation, l.description, l.quantity, l.unit,
         l.unit_price_cents, l.discount_pct, l.vat_rate, l.catalog_item_id, case when p_link and l.kind = 'article' then l.id end
  from public.document_lines l
  where l.document_id = p_from
  order by l.position;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- Facture de solde (clôture) : marché complet (devis + avenants acceptés) moins tout ce qui a déjà été facturé
create or replace function public.create_closing_invoice(p_contract_id uuid, p_source_id uuid default null)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contract public.documents;
  v_amounts record;
  v_invoiced record;
  v_order record;
  v_id uuid;
  v_pos integer := 0;
  v_has_amendments boolean;
  v_doc record;
  v_inv record;
  v_rate record;
  v_first boolean := true;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v_contract from public.documents d where d.id = p_contract_id;
  if not found or v_contract.type <> 'devis' or v_contract.status <> 'accepte' or v_contract.contract_id is not null then
    raise exception 'La facture de solde se rattache à un devis d''origine accepté.' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.documents d where d.contract_id = p_contract_id and d.type = 'facture' and d.status = 'brouillon') then
    raise exception 'Émettez ou supprimez d''abord les factures en brouillon de ce marché.' using errcode = 'P0001';
  end if;
  select * into v_amounts from private.contract_amounts(p_contract_id);
  select * into v_invoiced from private.contract_invoiced(p_contract_id);
  if v_invoiced.ht >= v_amounts.ht then
    raise exception 'Le marché est entièrement facturé.' using errcode = 'P0001';
  end if;
  select * into v_order from private.contract_client_order(p_contract_id);

  insert into public.documents (
    type, invoice_kind, contract_id, source_id, client_id, project_id, title, issue_date, due_date, client_reference,
    client_order_number, client_order_date, payment_terms, notes, schedule_model, retention_pct
  ) values (
    'facture', 'solde', p_contract_id, coalesce(p_source_id, p_contract_id), v_contract.client_id, v_contract.project_id, v_contract.title,
    private.today(), private.today() + coalesce((select s.invoice_due_days from public.company_settings s where s.id), 30),
    v_contract.client_reference, v_order.number, v_order.on_date, v_contract.payment_terms, v_contract.notes, v_contract.schedule_model,
    v_contract.retention_pct
  )
  returning id into v_id;

  select exists (select 1 from private.contract_documents(p_contract_id) c where c.ord > 0) into v_has_amendments;
  for v_doc in
    select d.id, d.number, d.amendment_index, c.ord
    from private.contract_documents(p_contract_id) c
    join public.documents d on d.id = c.document_id
    order by c.ord
  loop
    if v_has_amendments then
      v_pos := v_pos + 1;
      insert into public.document_lines (document_id, position, kind, designation, quantity, unit_price_cents)
      values (v_id, v_pos, 'section',
        case when v_doc.ord = 0 then 'Devis ' || v_doc.number else 'Avenant n° ' || v_doc.amendment_index || ' – devis ' || v_doc.number end, 0, 0);
    end if;
    v_pos := v_pos + private.copy_lines(v_doc.id, v_id, v_pos, true);
  end loop;

  -- Déductions : chaque facture émise du marché, nette de ses avoirs, par taux de TVA
  for v_inv in
    select f.id, f.number, f.invoice_kind, f.situation_index
    from public.documents f
    where f.contract_id = p_contract_id and f.type = 'facture' and f.status = 'emis'
    order by f.issue_date, f.sequence
  loop
    for v_rate in
      select r.vat_rate, sum(r.ht)::bigint as ht
      from (
        select x.vat_rate, x.ht from private.document_ht_by_rate(v_inv.id) x
        union all
        select x.vat_rate, -x.ht
        from public.documents a cross join lateral private.document_ht_by_rate(a.id) x
        where a.source_id = v_inv.id and a.type = 'avoir' and a.status = 'emis'
      ) r
      group by r.vat_rate
      having sum(r.ht) <> 0
      order by r.vat_rate desc
    loop
      if v_first then
        v_pos := v_pos + 1;
        insert into public.document_lines (document_id, position, kind, designation, quantity, unit_price_cents)
        values (v_id, v_pos, 'section', 'À déduire : factures précédentes', 0, 0);
        v_first := false;
      end if;
      v_pos := v_pos + 1;
      insert into public.document_lines (document_id, position, kind, designation, quantity, unit_price_cents, vat_rate)
      values (v_id, v_pos, 'deduction',
        'Facture ' || v_inv.number || ' (' || case v_inv.invoice_kind
          when 'acompte' then 'acompte'
          when 'situation' then 'situation n° ' || v_inv.situation_index
          else 'facture' end || ')',
        1, -v_rate.ht, v_rate.vat_rate);
    end loop;
  end loop;

  perform private.copy_schedule(p_contract_id, v_id);
  return v_id;
end;
$$;

-- Facture d'acompte : une ligne de l'échéancier d'un devis accepté (d'origine ou avenant), au prorata de chaque taux
create or replace function public.create_deposit_invoice(p_schedule_line_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_line public.payment_schedule_lines;
  v_devis public.documents;
  v_contract uuid;
  v_order record;
  v_id uuid;
  v_pos integer := 0;
  v_rates integer;
  v_rate record;
  v_label text;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v_line from public.payment_schedule_lines s where s.id = p_schedule_line_id;
  if not found then
    raise exception 'Échéance introuvable.' using errcode = 'P0002';
  end if;
  select * into v_devis from public.documents d where d.id = v_line.document_id;
  if v_devis.type <> 'devis' or v_devis.status <> 'accepte' then
    raise exception 'Les factures d''acompte s''établissent depuis l''échéancier d''un devis accepté.' using errcode = 'P0001';
  end if;
  v_contract := coalesce(v_devis.contract_id, v_devis.id);
  perform pg_advisory_xact_lock(hashtext('schedule:' || p_schedule_line_id::text));
  if exists (
    select 1 from public.documents f
    where f.schedule_line_id = p_schedule_line_id
      and (f.status = 'brouillon' or f.total_ttc_cents > coalesce((
        select sum(a.total_ttc_cents) from public.documents a where a.source_id = f.id and a.type = 'avoir' and a.status = 'emis'
      ), 0))
  ) then
    raise exception 'Cette échéance est déjà facturée (ou en brouillon).' using errcode = 'P0001';
  end if;
  select * into v_order from private.contract_client_order(v_contract);
  v_label := private.schedule_trigger_label(v_line.trigger, v_line.trigger_percent, v_line.trigger_days, v_line.label);

  insert into public.documents (
    type, invoice_kind, contract_id, source_id, schedule_line_id, client_id, project_id, title, issue_date, due_date,
    client_reference, client_order_number, client_order_date, intro, payment_terms, schedule_model
  ) values (
    'facture', 'acompte', v_contract, v_devis.id, v_line.id, v_devis.client_id, v_devis.project_id, v_devis.title, private.today(),
    private.today() + case when v_line.trigger = 'jours' then v_line.trigger_days
      else coalesce((select s.invoice_due_days from public.company_settings s where s.id), 30) end,
    v_devis.client_reference, v_order.number, v_order.on_date,
    'Acompte de ' || private.fmt_pct(v_line.percent) || ' % ' || v_label || ' selon le devis ' || v_devis.number || '.',
    v_devis.payment_terms, v_devis.schedule_model
  )
  returning id into v_id;

  select count(*) into v_rates from private.document_ht_by_rate(v_devis.id);
  for v_rate in select x.vat_rate, x.ht from private.document_ht_by_rate(v_devis.id) x order by x.vat_rate desc loop
    v_pos := v_pos + 1;
    insert into public.document_lines (document_id, position, kind, designation, quantity, unit, unit_price_cents, vat_rate)
    values (v_id, v_pos, 'article',
      'Acompte de ' || private.fmt_pct(v_line.percent) || ' % sur le devis ' || v_devis.number
        || case when v_rates > 1 then ' (travaux au taux de TVA de ' || private.fmt_pct(v_rate.vat_rate) || ' %)' else '' end,
      1, 'forfait', round(v_rate.ht * v_line.percent / 100)::bigint, v_rate.vat_rate);
  end loop;

  perform private.copy_schedule(v_devis.id, v_id);
  return v_id;
end;
$$;

-- Facture de situation : avancement cumulé (global ou ligne par ligne) ; montant de la période = cumul moins
-- situations précédentes ; remboursement des acomptes au prorata de l'avancement, par taux de TVA.
-- p_progress : {"mode": "global", "pct": "40"} ou {"mode": "ligne", "lines": [{"line_id": "…", "pct": "40"}]}
create or replace function public.save_progress_invoice(p_contract_id uuid, p_invoice_id uuid, p_progress jsonb)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contract public.documents;
  v_inv public.documents;
  v_id uuid := p_invoice_id;
  v_mode text := coalesce(p_progress ->> 'mode', 'ligne');
  v_global numeric;
  v_pct numeric;
  v_pos integer := 0;
  v_line record;
  v_ded record;
  v_order record;
  v_index integer;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v_contract from public.documents d where d.id = p_contract_id;
  if not found or v_contract.type <> 'devis' or v_contract.status <> 'accepte' or v_contract.contract_id is not null then
    raise exception 'Une situation se rattache à un devis d''origine accepté.' using errcode = 'P0001';
  end if;
  if v_mode not in ('global', 'ligne') then
    raise exception 'Mode d''avancement invalide.' using errcode = '22023';
  end if;
  if v_mode = 'global' then
    v_global := nullif(p_progress ->> 'pct', '')::numeric;
    if v_global is null or v_global < 0 or v_global > 100 then
      raise exception 'L''avancement global est compris entre 0 et 100 %%.' using errcode = 'P0001';
    end if;
  elsif jsonb_typeof(p_progress -> 'lines') is distinct from 'array' then
    raise exception 'Avancement par ligne invalide.' using errcode = '22023';
  end if;

  if v_id is null then
    perform pg_advisory_xact_lock(hashtext('situation:' || p_contract_id::text));
    if exists (select 1 from public.documents d where d.contract_id = p_contract_id and d.invoice_kind = 'situation' and d.status = 'brouillon') then
      raise exception 'Une situation est déjà en brouillon pour ce marché : modifiez-la ou émettez-la.' using errcode = 'P0001';
    end if;
    if exists (select 1 from public.documents d where d.contract_id = p_contract_id and d.invoice_kind = 'solde' and d.status = 'emis') then
      raise exception 'La facture de solde de ce marché est déjà émise.' using errcode = 'P0001';
    end if;
    select coalesce(max(d.situation_index), 0) + 1 into v_index
    from public.documents d where d.contract_id = p_contract_id and d.invoice_kind = 'situation';
    select * into v_order from private.contract_client_order(p_contract_id);
    insert into public.documents (
      type, invoice_kind, contract_id, source_id, client_id, project_id, title, issue_date, due_date, client_reference,
      client_order_number, client_order_date, intro, payment_terms, situation_index, progress_mode, schedule_model, retention_pct
    ) values (
      'facture', 'situation', p_contract_id, p_contract_id, v_contract.client_id, v_contract.project_id, v_contract.title, private.today(),
      private.today() + coalesce((select s.invoice_due_days from public.company_settings s where s.id), 30),
      v_contract.client_reference, v_order.number, v_order.on_date,
      'Situation de travaux n° ' || v_index || ' selon le devis ' || v_contract.number || '.',
      v_contract.payment_terms, v_index, v_mode, v_contract.schedule_model, v_contract.retention_pct
    )
    returning id into v_id;
    perform private.copy_schedule(p_contract_id, v_id);
  else
    select * into v_inv from public.documents d where d.id = v_id for update;
    if not found or v_inv.type <> 'facture' or v_inv.invoice_kind <> 'situation' or v_inv.contract_id <> p_contract_id then
      raise exception 'Situation introuvable.' using errcode = 'P0002';
    end if;
    if v_inv.status <> 'brouillon' then
      raise exception 'Seul un brouillon peut être modifié.' using errcode = 'P0001';
    end if;
    update public.documents set progress_mode = v_mode where id = v_id and progress_mode <> v_mode;
    delete from public.situation_lines where document_id = v_id;
    delete from public.document_lines where document_id = v_id;
  end if;

  -- Avancement de chaque ligne du marché (une ligne absente garde son avancement précédent)
  for v_line in select * from private.contract_lines(p_contract_id) loop
    v_pos := v_pos + 1;
    if v_mode = 'global' then
      v_pct := v_global;
    else
      select nullif(e ->> 'pct', '')::numeric into v_pct
      from jsonb_array_elements(p_progress -> 'lines') e
      where e ->> 'line_id' = v_line.line_id::text
      limit 1;
      if v_pct is null then
        select s.progress_pct into v_pct
        from public.situation_lines s join public.documents d on d.id = s.document_id
        where s.source_line_id = v_line.line_id and d.status = 'emis' and d.invoice_kind = 'situation'
        order by d.situation_index desc limit 1;
      end if;
    end if;
    insert into public.situation_lines (document_id, position, source_line_id, source_document_id, designation, vat_rate,
      line_ht_cents, progress_pct, cumul_ht_cents, previous_pct, previous_ht_cents, period_ht_cents)
    values (v_id, v_pos, v_line.line_id, v_line.document_id, v_line.designation, v_line.vat_rate, 0, coalesce(v_pct, 0), 0, 0, 0, 0);
  end loop;

  -- Lignes de la facture : travaux de la période
  v_pos := 0;
  for v_line in select * from public.situation_lines s where s.document_id = v_id and s.period_ht_cents <> 0 order by s.position loop
    v_pos := v_pos + 1;
    insert into public.document_lines (document_id, position, kind, designation, description, quantity, unit, unit_price_cents, vat_rate, source_line_id)
    values (v_id, v_pos, 'article', v_line.designation,
      'Avancement cumulé ' || private.fmt_pct(v_line.progress_pct) || ' % (précédent ' || private.fmt_pct(v_line.previous_pct) || ' %)',
      1, null, v_line.period_ht_cents, v_line.vat_rate, v_line.source_line_id);
  end loop;

  -- Remboursement des acomptes au prorata de l'avancement : cumul dû = acomptes × travaux cumulés / marché
  for v_ded in
    with c as (
      select s.vat_rate, sum(s.line_ht_cents) as marche, sum(s.cumul_ht_cents) as cumul
      from public.situation_lines s where s.document_id = v_id group by s.vat_rate
    ),
    a as (select x.vat_rate, x.ht from private.deposits_by_rate(p_contract_id) x),
    p as (
      select l.vat_rate, -sum(private.line_ht(l.quantity, l.unit_price_cents, l.discount_pct)) as deja
      from public.document_lines l join public.documents d on d.id = l.document_id
      where d.contract_id = p_contract_id and d.invoice_kind = 'situation' and d.status = 'emis' and l.kind = 'deduction'
      group by l.vat_rate
    ),
    rates as (select vat_rate from c union select vat_rate from a union select vat_rate from p)
    select r.vat_rate,
      case when coalesce(c.marche, 0) = 0 then 0
           else least(coalesce(a.ht, 0), round(coalesce(a.ht, 0)::numeric * c.cumul / c.marche)::bigint) end
        - coalesce(p.deja, 0) as periode
    from rates r
    left join c on c.vat_rate = r.vat_rate
    left join a on a.vat_rate = r.vat_rate
    left join p on p.vat_rate = r.vat_rate
    order by r.vat_rate desc
  loop
    if v_ded.periode <> 0 then
      v_pos := v_pos + 1;
      insert into public.document_lines (document_id, position, kind, designation, quantity, unit_price_cents, vat_rate)
      values (v_id, v_pos, 'deduction', 'Remboursement des acomptes au prorata de l''avancement', 1, -v_ded.periode, v_ded.vat_rate);
    end if;
  end loop;

  update public.documents set progress_deposits = private.deposits_json(p_contract_id) where id = v_id;
  return v_id;
end;
$$;

-- Révision d'un devis : même numéro avec l'indice suivant ; les versions précédentes deviennent « remplacées »
create or replace function public.create_revision(p_document_id uuid)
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
  select * into v_src from public.documents d where d.id = p_document_id;
  if not found or v_src.type <> 'devis' then
    raise exception 'Seul un devis se révise.' using errcode = 'P0001';
  end if;
  if v_src.status in ('accepte', 'remplace') then
    raise exception 'Seule la dernière version d''un devis non accepté se révise.' using errcode = 'P0001';
  end if;
  insert into public.documents (
    type, revision_root_id, source_id, contract_id, client_id, project_id, title, issue_date, valid_until, client_reference,
    intro, conditions, payment_terms, notes, internal_note, schedule_model, retention_pct, retention_cap_pct, retention_base
  ) values (
    'devis', coalesce(v_src.revision_root_id, v_src.id), v_src.id, v_src.contract_id, v_src.client_id, v_src.project_id, v_src.title,
    private.today(), private.today() + coalesce((select s.quote_validity_days from public.company_settings s where s.id), 30),
    v_src.client_reference, v_src.intro, v_src.conditions, v_src.payment_terms, v_src.notes, v_src.internal_note,
    v_src.schedule_model, v_src.retention_pct, v_src.retention_cap_pct, v_src.retention_base
  )
  returning id into v_id;
  perform private.copy_lines(v_src.id, v_id);
  perform private.copy_schedule(v_src.id, v_id);
  return v_id;
end;
$$;

-- Duplication d'un devis : nouveau numéro, nouveau dossier (sans chantier ni lien avec l'original)
create or replace function public.duplicate_document(p_document_id uuid)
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
  select * into v_src from public.documents d where d.id = p_document_id;
  if not found or v_src.type <> 'devis' then
    raise exception 'Seul un devis se duplique.' using errcode = 'P0001';
  end if;
  insert into public.documents (
    type, client_id, title, issue_date, valid_until, intro, conditions, payment_terms, notes,
    schedule_model, retention_pct, retention_cap_pct, retention_base
  ) values (
    'devis', v_src.client_id, v_src.title, private.today(),
    private.today() + coalesce((select s.quote_validity_days from public.company_settings s where s.id), 30),
    v_src.intro, v_src.conditions, v_src.payment_terms, v_src.notes,
    v_src.schedule_model, v_src.retention_pct, v_src.retention_cap_pct, v_src.retention_base
  )
  returning id into v_id;
  perform private.copy_lines(v_src.id, v_id);
  perform private.copy_schedule(v_src.id, v_id);
  return v_id;
end;
$$;

-- Avenant : devis rattaché au devis d'origine accepté et à son chantier (lignes à saisir)
create or replace function public.create_amendment(p_contract_id uuid)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_contract public.documents;
  v_id uuid;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select * into v_contract from public.documents d where d.id = p_contract_id;
  if not found or v_contract.type <> 'devis' or v_contract.status <> 'accepte' or v_contract.contract_id is not null then
    raise exception 'Un avenant se rattache à un devis d''origine accepté.' using errcode = 'P0001';
  end if;
  insert into public.documents (
    type, contract_id, client_id, project_id, title, issue_date, valid_until, client_reference, conditions, payment_terms
  ) values (
    'devis', p_contract_id, v_contract.client_id, v_contract.project_id, v_contract.title, private.today(),
    private.today() + coalesce((select s.quote_validity_days from public.company_settings s where s.id), 30),
    v_contract.client_reference, v_contract.conditions, v_contract.payment_terms
  )
  returning id into v_id;
  return v_id;
end;
$$;

-- Transformation (V1, étendue) : devis accepté -> BC ou facture de solde ; BC validé -> facture de solde ;
-- facture émise -> avoir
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

  -- Facture d'un marché : facture de solde (marché moins factures précédentes)
  if p_type = 'facture' and (v_src.type = 'devis' or v_src.contract_id is not null) then
    return public.create_closing_invoice(coalesce(v_src.contract_id, v_src.id), v_src.id);
  end if;

  insert into public.documents (
    type, contract_id, client_id, project_id, source_id, title, issue_date, due_date, client_reference, intro, conditions,
    payment_terms, notes, schedule_model
  ) values (
    p_type,
    case when p_type = 'bon_commande' then coalesce(v_src.contract_id, v_src.id) end,
    v_src.client_id, v_src.project_id, v_src.id, v_src.title, private.today(),
    case when p_type = 'facture' then private.today() + coalesce((select s.invoice_due_days from public.company_settings s where s.id), 30) end,
    v_src.client_reference,
    case when p_type = 'avoir' then 'Avoir sur la facture ' || v_src.number else v_src.intro end,
    case when p_type = 'bon_commande' then v_src.conditions else null end,
    v_src.payment_terms, v_src.notes,
    case when p_type = 'avoir' then null else v_src.schedule_model end
  )
  returning id into v_id;

  perform private.copy_lines(v_src.id, v_id);
  if p_type <> 'avoir' then
    perform private.copy_schedule(v_src.id, v_id);
  end if;
  return v_id;
end;
$$;

-- Libère la retenue de garantie de toutes les factures émises d'un chantier (après réception définitive)
create or replace function public.release_project_retention(p_project_id uuid, p_released_on date, p_note text default null)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_pv uuid;
  v_count integer := 0;
  v_inv record;
begin
  if not private.is_authorized() then
    raise exception 'Accès refusé.' using errcode = '42501';
  end if;
  select a.id into v_pv from public.attachments a
  where a.project_id = p_project_id and a.category = 'pv_reception_definitive'
  order by a.document_date nulls last, a.created_at
  limit 1;
  if v_pv is null then
    raise exception 'Déposez d''abord le PV de réception définitive signé du chantier.' using errcode = 'P0001';
  end if;
  for v_inv in
    select b.document_id, b.retention_held_cents
    from public.invoice_balances b join public.documents d on d.id = b.document_id
    where d.project_id = p_project_id and b.retention_held_cents > 0
  loop
    insert into public.retention_releases (invoice_id, released_on, amount_cents, attachment_id, note)
    values (v_inv.document_id, coalesce(p_released_on, private.today()), v_inv.retention_held_cents, v_pv, p_note);
    v_count := v_count + 1;
  end loop;
  if v_count = 0 then
    raise exception 'Aucune retenue à libérer sur ce chantier.' using errcode = 'P0001';
  end if;
  return v_count;
end;
$$;

-- Situation d'un marché : montants, facturé, reste à facturer, retenue
create or replace function public.contract_status(p_contract_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'contract_ht', a.ht,
    'contract_ttc', a.ttc,
    'invoiced_ht', i.ht,
    'invoiced_ttc', i.ttc,
    'remaining_ht', a.ht - i.ht,
    'remaining_ttc', a.ttc - i.ttc,
    'deposits_ht', (select coalesce(sum(x.ht), 0) from private.deposits_by_rate(p_contract_id) x),
    'amendments_ht', a.ht - (select d.total_ht_cents from public.documents d where d.id = p_contract_id),
    'retention_cents', (select coalesce(sum(b.retention_cents), 0) from public.invoice_balances b join public.documents d on d.id = b.document_id where d.contract_id = p_contract_id),
    'retention_released_cents', (select coalesce(sum(b.retention_released_cents), 0) from public.invoice_balances b join public.documents d on d.id = b.document_id where d.contract_id = p_contract_id),
    'paid_cents', (select coalesce(sum(b.paid_cents), 0) from public.invoice_balances b join public.documents d on d.id = b.document_id where d.contract_id = p_contract_id),
    'balance_cents', (select coalesce(sum(b.balance_cents), 0) from public.invoice_balances b join public.documents d on d.id = b.document_id where d.contract_id = p_contract_id),
    'progress_pct', (
      select case when sum(s.line_ht_cents) > 0 then round(100.0 * sum(s.cumul_ht_cents) / sum(s.line_ht_cents), 2) end
      from public.situation_lines s
      where s.document_id = (
        select d.id from public.documents d
        where d.contract_id = p_contract_id and d.invoice_kind = 'situation' and d.status = 'emis'
        order by d.situation_index desc limit 1
      )
    ),
    'draft_invoices', (select count(*) from public.documents d where d.contract_id = p_contract_id and d.type = 'facture' and d.status = 'brouillon')
  )
  from private.contract_amounts(p_contract_id) a, private.contract_invoiced(p_contract_id) i
  where private.is_authorized();
$$;

-- Recherche globale : clients, chantiers, documents (numéro, objet, client, référence et BC client, montant),
-- paiements (référence, montant), pièces jointes
create or replace function public.search_admin(p_q text, p_amount_cents bigint default null)
returns table (kind text, id uuid, label text, detail text, amount_cents bigint, on_date date, target_id uuid)
language sql
stable
set search_path = ''
as $$
  with q as (
    select '%' || replace(replace(replace(btrim(coalesce(p_q, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%' as pat,
           length(btrim(coalesce(p_q, ''))) >= 2 as ok
  )
  (
    select 'client', c.id, c.name, concat_ws(' · ', c.ice, c.city, c.contact_name), null::bigint, null::date, c.id
    from public.clients c, q
    where q.ok and (c.name ilike q.pat or c.ice ilike q.pat or c.contact_name ilike q.pat or c.email ilike q.pat or c.phone ilike q.pat)
    order by c.name
    limit 30
  )
  union all
  (
    select 'chantier', p.id, p.name, concat_ws(' · ', cl.name, p.site_address), null::bigint, p.start_date, p.id
    from public.projects p join public.clients cl on cl.id = p.client_id, q
    where q.ok and (p.name ilike q.pat or p.site_address ilike q.pat)
    order by p.created_at desc
    limit 30
  )
  union all
  (
    select 'document', d.id, coalesce(d.number, 'Brouillon'), concat_ws(' · ', cl.name, d.title, d.client_order_number, d.client_reference),
           d.total_ttc_cents, d.issue_date, d.id
    from public.documents d join public.clients cl on cl.id = d.client_id, q
    where (q.ok and (d.number ilike q.pat or d.title ilike q.pat or d.client_reference ilike q.pat or d.client_order_number ilike q.pat or cl.name ilike q.pat or cl.ice ilike q.pat))
       or (p_amount_cents is not null and p_amount_cents in (d.total_ttc_cents, d.total_ht_cents, d.total_ttc_cents - d.retention_cents))
    order by d.issue_date desc, d.created_at desc
    limit 60
  )
  union all
  (
    select 'paiement', p.id, coalesce(d.number, ''), concat_ws(' · ', cl.name, p.reference), p.amount_cents, p.paid_on, d.id
    from public.payments p join public.documents d on d.id = p.document_id join public.clients cl on cl.id = d.client_id, q
    where (q.ok and p.reference ilike q.pat) or (p_amount_cents is not null and p.amount_cents = p_amount_cents)
    order by p.paid_on desc
    limit 30
  )
  union all
  (
    select 'piece', a.id, a.file_name, concat_ws(' · ', a.category, a.note), null::bigint, a.document_date, coalesce(a.document_id, a.project_id)
    from public.attachments a, q
    where q.ok and (a.file_name ilike q.pat or a.note ilike q.pat)
    order by a.created_at desc
    limit 30
  );
$$;

-- Données de saisie d'une situation : lignes du marché (avec leur lot), avancement et cumul de la dernière
-- situation émise, acomptes et remboursements déjà déduits, par taux. Sert à l'aperçu de l'écran de saisie.
create or replace function public.situation_context(p_contract_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'lines', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.line_id,
        'document_id', c.document_id,
        'ord', c.ord,
        'section', sec.designation,
        'designation', c.designation,
        'vat_rate', c.vat_rate,
        'line_ht', c.line_ht,
        'previous_pct', coalesce(prev.progress_pct, 0),
        'previous_ht', coalesce(prev.cumul_ht_cents, 0)
      ) order by c.ord, c.line_position)
      from private.contract_lines(p_contract_id) c
      left join lateral (
        select s.designation from public.document_lines s
        where s.document_id = c.document_id and s.kind = 'section' and s.position < c.line_position
        order by s.position desc limit 1
      ) sec on true
      left join lateral (
        select s.progress_pct, s.cumul_ht_cents
        from public.situation_lines s join public.documents d on d.id = s.document_id
        where s.source_line_id = c.line_id and d.status = 'emis' and d.invoice_kind = 'situation'
        order by d.situation_index desc limit 1
      ) prev on true
    ), '[]'::jsonb),
    'deposits', private.deposits_json(p_contract_id),
    'previous_deductions', coalesce((
      select jsonb_object_agg(trim_scale(x.vat_rate)::text, x.deja)
      from (
        select l.vat_rate, -sum(private.line_ht(l.quantity, l.unit_price_cents, l.discount_pct)) as deja
        from public.document_lines l join public.documents d on d.id = l.document_id
        where d.contract_id = p_contract_id and d.invoice_kind = 'situation' and d.status = 'emis' and l.kind = 'deduction'
        group by l.vat_rate
      ) x
    ), '{}'::jsonb)
  )
  where private.is_authorized();
$$;
