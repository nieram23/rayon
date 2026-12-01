-- ============================================================================
-- Rayon · migration 20261201_01 · marqueur d'environnement
-- Additive et idempotente : peut être relancée sans effet ; ne touche à aucune donnée existante.
--
-- Rôle : permettre à une préproduction de vérifier, AVANT toute connexion, qu'elle est
-- bien reliée à une base de test (marqueur « staging »). Sinon elle se bloque.
-- La table reste vide tant qu'on n'y insère pas explicitement une étiquette :
--   - base de préproduction : supabase/staging/marquer-staging.sql
--   - base de production    : 'production', le jour du déploiement validé (procédure de déploiement)
-- ============================================================================

create table if not exists public.rayon_environment (
  singleton  boolean primary key default true check (singleton),
  label      text not null check (label in ('production', 'staging')),
  created_at timestamptz not null default now()
);

alter table public.rayon_environment enable row level security;
revoke all on public.rayon_environment from anon, authenticated;

-- Lecture de l'étiquette, autorisée sans connexion (elle ne révèle rien d'autre).
create or replace function public.rayon_environment_label()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select label from public.rayon_environment where singleton;
$$;

grant execute on function public.rayon_environment_label() to anon, authenticated;
