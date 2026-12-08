-- ============================================================================
-- Rayon · installation de la base de PRÉPRODUCTION (fichier généré, ne pas modifier à la main)
-- À coller UNIQUEMENT dans le SQL Editor du projet Supabase de préproduction (« rayon-staging »).
-- Vérifie le nom du projet en haut de l'écran Supabase avant de cliquer sur Run.
-- Jamais dans le projet des élèves : la dernière instruction y poserait un marqueur « staging ».
-- ============================================================================

-- ============================================================================
-- Rayon · schéma de la base Supabase
-- Installé automatiquement par la page #/installation (fonction api/admin.ts),
-- ou à coller dans Supabase > SQL Editor > New query > Run.
-- Le script peut être relancé sans danger (il ne supprime aucune donnée).
-- ============================================================================

-- 1. Profils : un par compte (élève ou administrateur).
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null unique,
  display_name text not null,
  class_label  text not null default '',
  role         text not null default 'student' check (role in ('admin', 'student')),
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz
);

-- 2. Données de travail : une ligne par clé (réponses d'un dossier, autoévaluation…).
create table if not exists public.user_data (
  user_id    uuid not null references auth.users (id) on delete cascade,
  key        text not null,
  value      jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create index if not exists user_data_user_idx on public.user_data (user_id);

-- 3. Fonction utilitaire : l'utilisateur connecté est-il administrateur ?
--    « security definer » évite une boucle avec les règles de la table profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- 4. Mise à jour de la dernière connexion, appelée par l'application.
create or replace function public.touch_last_seen()
returns void
language sql
security definer
set search_path = public
as $$
  update public.profiles set last_seen_at = now() where id = auth.uid();
$$;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.touch_last_seen() to authenticated;

-- 5. Règles d'accès (Row Level Security).
alter table public.profiles  enable row level security;
alter table public.user_data enable row level security;

-- Profils : chacun lit le sien, l'administrateur lit tout.
-- Création, modification et suppression : uniquement par le serveur (clé de service).
drop policy if exists "profil lisible par soi ou admin" on public.profiles;
create policy "profil lisible par soi ou admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

-- Données : chaque élève lit et écrit uniquement les siennes.
drop policy if exists "donnees lecture" on public.user_data;
create policy "donnees lecture" on public.user_data
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Seuls les comptes créés par l'administrateur (qui ont un profil) peuvent enregistrer des données.
drop policy if exists "donnees ajout" on public.user_data;
create policy "donnees ajout" on public.user_data
  for insert to authenticated
  with check ((user_id = auth.uid() and exists (select 1 from public.profiles where id = auth.uid())) or public.is_admin());

drop policy if exists "donnees modification" on public.user_data;
create policy "donnees modification" on public.user_data
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "donnees suppression" on public.user_data;
create policy "donnees suppression" on public.user_data
  for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Aucun accès pour les visiteurs non connectés.
revoke all on public.profiles  from anon;
revoke all on public.user_data from anon;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.user_data to authenticated;

-- ---- migration 20261201_01_environment_marker.sql ----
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

-- ---- migration 20261208_01_eval_submissions.sql ----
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

-- ---- marqueur de préproduction ----
insert into public.rayon_environment (label) values ('staging')
on conflict (singleton) do nothing;

select public.rayon_environment_label() as environnement; -- doit afficher : staging
