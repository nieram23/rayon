#!/usr/bin/env bash
# ============================================================================
# Rayon · sauvegarde complète de la base de PRODUCTION (lecture seule)
# À lancer sur ton Mac, dans le Terminal, depuis le dossier du projet :
#     bash scripts/sauvegarde/sauvegarder-production.sh
#
# Prérequis (une fois) : brew install postgresql@17
# L'adresse de la base est demandée au clavier (masquée) : elle n'est écrite nulle part,
# ni dans le code, ni dans l'historique du Terminal. Récupère-la dans Vercel :
# Settings > Environment Variables > POSTGRES_URL_NON_POOLING (environnement Production) > afficher.
#
# Ce script ne fait QUE lire : pg_dump et des SELECT. Aucune écriture sur la base.
# ============================================================================
set -euo pipefail

PG_BIN="${PG_BIN:-$(brew --prefix postgresql@17 2>/dev/null)/bin}"
[ -x "$PG_BIN/pg_dump" ] || PG_BIN="$(dirname "$(command -v pg_dump)")"
echo "pg_dump utilisé : $("$PG_BIN/pg_dump" --version)"

read -r -s -p "Colle l'adresse POSTGRES_URL_NON_POOLING de PRODUCTION puis Entrée : " DB_URL; echo
# Supabase impose SSL ; on retire un éventuel sslmode de l'adresse pour le fixer nous-mêmes.
DB_URL="$(printf '%s' "$DB_URL" | sed -E 's/([?&])sslmode=[^&]*&?/\1/; s/[?&]$//')"
export PGSSLMODE="${PGSSLMODE:-require}"

STAMP="$(date +%Y-%m-%d_%Hh%M)"
OUT="sauvegardes/prod-$STAMP"
mkdir -p "$OUT"

echo "1/3 · Comptages de référence (lecture seule)…"
"$PG_BIN/psql" "$DB_URL" -X -A -F ';' -v ON_ERROR_STOP=1 -c "set default_transaction_read_only = on;" -c "
select 'auth.users', count(*) from auth.users
union all select 'public.profiles', count(*) from public.profiles
union all select 'public.user_data', count(*) from public.user_data
union all select 'user_data.max_updated_at', extract(epoch from max(updated_at))::bigint from public.user_data;" \
  | grep ';' > "$OUT/comptages.csv"
cat "$OUT/comptages.csv"

echo "2/3 · Sauvegarde complète (schémas public et auth : comptes, mots de passe chiffrés, travaux)…"
"$PG_BIN/pg_dump" "$DB_URL" --format=custom --no-owner --no-privileges \
  --schema=public --schema=auth --file="$OUT/rayon-prod.dump"

echo "3/3 · Vérification de la sauvegarde…"
"$PG_BIN/pg_restore" --list "$OUT/rayon-prod.dump" > "$OUT/contenu.txt"
for t in "public user_data" "public profiles" "auth users"; do
  grep -q "TABLE DATA $t " "$OUT/contenu.txt" || { echo "ÉCHEC : la table $t manque dans la sauvegarde."; exit 1; }
done
count_rows() { "$PG_BIN/pg_restore" --data-only --schema="$1" --table="$2" -f - "$OUT/rayon-prod.dump" \
  | awk '/^COPY /{on=1;next} /^\\\.$/{on=0} on{n++} END{print n+0}'; }
ok=1
for pair in "public profiles public.profiles" "public user_data public.user_data" "auth users auth.users"; do
  set -- $pair
  inDump="$(count_rows "$1" "$2")"
  inBase="$(grep "^$3;" "$OUT/comptages.csv" | cut -d';' -f2)"
  echo "  $3 : base=$inBase sauvegarde=$inDump"
  [ "$inDump" -ge "$inBase" ] || ok=0
done
shasum -a 256 "$OUT/rayon-prod.dump" > "$OUT/rayon-prod.dump.sha256"
[ "$ok" = 1 ] && echo "Sauvegarde vérifiée : $OUT" || { echo "ÉCHEC : nombres de lignes différents."; exit 1; }
echo "Copie le dossier $OUT sur un disque externe ou un cloud personnel. Il contient des données d'élèves : ne le mets jamais dans GitHub."
