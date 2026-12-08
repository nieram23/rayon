-- ============================================================================
-- Rayon · migration 20261208_01 · copies des évaluations en ligne
-- Additive et idempotente : peut être relancée sans effet ; ne touche à aucune donnée existante.
--
-- Les élèves passent une évaluation sans se connecter (NOM et prénom saisis au début).
-- Leurs copies passent uniquement par la fonction serveur api/eval.ts (clé de service) :
-- aucun accès direct depuis le navigateur, ni pour les visiteurs ni pour les comptes.
-- ============================================================================

create table if not exists public.eval_submissions (
  id           uuid primary key,
  eval_id      text not null,
  last_name    text not null,
  first_name   text not null,
  answers      jsonb not null default '{}'::jsonb,
  meta         jsonb not null default '{}'::jsonb,
  overrides    jsonb not null default '{}'::jsonb,
  status       text not null default 'draft' check (status in ('draft', 'submitted')),
  started_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  submitted_at timestamptz
);

create index if not exists eval_submissions_eval_idx on public.eval_submissions (eval_id);

alter table public.eval_submissions enable row level security;
revoke all on public.eval_submissions from anon, authenticated;

-- Prise en compte immédiate de la nouvelle table par l'API Supabase.
notify pgrst, 'reload schema';
