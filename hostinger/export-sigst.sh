#!/bin/sh
set -eu
umask 077
# Use PGHOST, PGUSER and a protected PGPASSFILE; no password as argument.
# Use the SIGST-only Neon source, preferably a frozen snapshot/clone.
: "${PGHOST:?Configure host PostgreSQL de origem SIGST}"
: "${PGUSER:?Configure usuário de exportação SIGST}"
[ "${PGDATABASE:-}" = sgos ] || { echo 'Origem deve ser a base sgos do SIGST.' >&2; exit 1; }
case "$PGHOST" in *.neon.tech) ;; *) echo 'Origem não é Neon.' >&2; exit 1;; esac
export PGSSLMODE=verify-full
export PGSSLROOTCERT="${PGSSLROOTCERT:-system}"
[ "${SIGST_SOURCE_CONFIRMED:-}" = YES ] || { echo 'Confirme a origem SIGST e use clone ou janela sem gravações.' >&2; exit 1; }
dir=$(mktemp -d "$PWD/sigst-export.XXXXXXXX")
check=$(psql -XAtq -v ON_ERROR_STOP=1 -c "select current_database()='sgos' and to_regclass('public.stock_items') is not null and to_regclass('public.profiles') is not null and to_regclass('private.stock_movements') is not null and to_regclass('neon_auth.user') is not null")
[ "$check" = t ] || { echo 'A origem não corresponde ao SIGST.' >&2; exit 1; }
pg_dump --format=custom --schema=public --schema=private --no-owner --file="$dir/sigst.dump"
psql -Xq -v ON_ERROR_STOP=1 -c 'COPY (SELECT id,name,email,"emailVerified",image,"createdAt","updatedAt",role,banned,"banReason","banExpires" FROM neon_auth."user" ORDER BY id) TO STDOUT WITH (FORMAT csv, HEADER true)' > "$dir/users.csv"
psql -Xq -v ON_ERROR_STOP=1 -c "COPY (SELECT id,\"accountId\",\"providerId\",\"userId\",password,\"createdAt\",\"updatedAt\" FROM neon_auth.account WHERE \"providerId\"='credential' ORDER BY id) TO STDOUT WITH (FORMAT csv, HEADER true)" > "$dir/accounts.csv"
psql -XAtq -F '|' -v ON_ERROR_STOP=1 -f "$(dirname "$0")/manifest.sql" > "$dir/counts.txt"
(cd "$dir"; sha256sum sigst.dump users.csv accounts.csv counts.txt > SHA256SUMS)
echo "Exportação SIGST criada em $dir. Contém dados e hashes: mantenha protegida, não envie ao chat/Git."
