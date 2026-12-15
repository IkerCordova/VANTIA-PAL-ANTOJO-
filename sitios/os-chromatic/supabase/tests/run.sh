#!/usr/bin/env bash
# Corre las pruebas SQL contra la base local de Supabase (npx supabase start).
set -euo pipefail
DB_URL="${DB_URL:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}"
for f in "$(dirname "$0")"/*.sql; do
  psql "$DB_URL" -q -v ON_ERROR_STOP=1 -f "$f"
done
