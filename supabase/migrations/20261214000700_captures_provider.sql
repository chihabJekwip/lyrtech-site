-- =====================================================================
-- Captures photo : fournisseur d'IA interchangeable (API Anthropic ou API compatible OpenAI : Vercel AI Gateway,
-- OpenRouter, Alibaba Model Studio, Z.ai, Moonshot…) et coût estimé de chaque lecture.
-- Ajoute des colonnes facultatives : aucune donnée existante n'est modifiée, sauf le fournisseur des lectures déjà
-- faites (seul Anthropic existait avant cette migration).
-- =====================================================================

alter table public.captures
  add column provider text
    constraint captures_provider_check check (provider is null or provider in ('anthropic', 'openai')),
  -- Hôte de l'API appelée (ex. api.anthropic.com, ai-gateway.vercel.sh) : où l'image est partie
  add column api_host text
    constraint captures_api_host_check check (api_host is null or api_host ~ '^[a-z0-9.-]{1,253}(:[0-9]{1,5})?$'),
  -- Coût estimé au moment de la lecture, en dollars US, d'après la table de prix indicative du code
  -- (src/lib/admin/capture/pricing.ts) ; null si le modèle n'y figure pas
  add column cost_usd numeric(12, 6)
    constraint captures_cost_usd_check check (cost_usd is null or (cost_usd >= 0 and cost_usd < 1000));

alter table public.captures
  add constraint captures_model_check check (model is null or length(model) <= 120);

comment on column public.captures.provider is 'Format d''API du fournisseur d''IA : anthropic (API Messages) ou openai (API compatible Chat Completions).';
comment on column public.captures.api_host is 'Hôte de l''API d''IA appelée pour cette capture.';
comment on column public.captures.cost_usd is 'Coût estimé de la lecture en USD (prix indicatifs du code au moment de la lecture).';

-- Lectures antérieures : faites par l'API d'Anthropic
update public.captures
set provider = 'anthropic', api_host = 'api.anthropic.com'
where model is not null and provider is null;
