#!/bin/sh
set -eu
umask 077
[ "$#" -eq 1 ] || { echo 'Uso: sh hostinger/restore-sigst.sh /caminho/exportacao' >&2; exit 1; }
export_dir=$(cd "$1" && pwd)
cd "$(dirname "$0")/.."
[ -f .env.sigst ] || { echo 'Configure .env.sigst.' >&2; exit 1; }
[ "${SIGST_RESTORE_CONFIRMED:-}" = YES ] || { echo 'Confirme que o volume SIGST é novo e exclusivo.' >&2; exit 1; }
dc(){ docker compose --env-file .env.sigst -f "${SIGST_COMPOSE_FILE:-compose.sigst.images.yaml}" -p sigst "$@"; }
db(){ dc exec -T db psql -X -U sigst_bootstrap -d sigst "$@"; }
(cd "$export_dir" && sha256sum -c SHA256SUMS)
# No DROP, CLEAN, truncate or cross-project operation.
empty=$(db -Atq -v ON_ERROR_STOP=1 -c "select current_database()='sigst' and not exists(select 1 from pg_tables where schemaname in ('public','private')) and not exists(select 1 from neon_auth.\"user\") and not exists(select 1 from neon_auth.account) and exists(select 1 from neon_auth.migration_state where id=1 and not ready)")
[ "$empty" = t ] || { echo 'Destino SIGST não está vazio. Restauração cancelada.' >&2; exit 1; }
# Refuse if local app or REST is running, to avoid partial visibility.
[ -z "$(dc ps -q --status running app rest)" ] || { echo 'Pare apenas app e rest do SIGST antes de restaurar.' >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT HUP INT TERM
pg_restore --list "$export_dir/sigst.dump" > "$work/toc.txt"
# PostgreSQL creates public in template; do not recreate it.
sed -E '/^[0-9]+; [0-9]+ [0-9]+ SCHEMA - public([[:space:]]|$)/s/^/;/' "$work/toc.txt" > "$work/restore-list.txt"
pg_restore --no-owner --use-list="$work/restore-list.txt" --file="$work/restore.sql" "$export_dir/sigst.dump"
# Import business schema and credentials in a single transaction. Error log stays local.
if ! {
 printf 'SET ROLE sgos_owner;\n'
 printf 'COPY neon_auth."user"(id,name,email,"emailVerified",image,"createdAt","updatedAt",role,banned,"banReason","banExpires") FROM STDIN WITH (FORMAT csv, HEADER true);\n'
 cat "$export_dir/users.csv"; printf '\\.\n'
 printf 'COPY neon_auth.account(id,"accountId","providerId","userId",password,"createdAt","updatedAt") FROM STDIN WITH (FORMAT csv, HEADER true);\n'
 cat "$export_dir/accounts.csv"; printf '\\.\n'
 cat "$work/restore.sql"
 } | db -q -v ON_ERROR_STOP=1 --single-transaction -f - > "$export_dir/restore.log" 2>&1; then
 echo 'Falha na restauração. Transação revertida; consulte restore.log localmente (pode conter dados sensíveis).' >&2; exit 1
fi
db -Atq -F '|' -v ON_ERROR_STOP=1 -f - < hostinger/manifest.sql > "$work/destination-counts.txt"
if ! cmp -s "$export_dir/counts.txt" "$work/destination-counts.txt"; then
 echo 'Contagens divergentes. Não habilite o tráfego; preserve a origem.' >&2; exit 1
fi
# Basic security/identity checks before staging can serve.
safe=$(db -Atq -v ON_ERROR_STOP=1 -c "select not exists(select 1 from pg_tables where schemaname='private' and has_table_privilege('authenticated',quote_ident(schemaname)||'.'||quote_ident(tablename),'SELECT')) and not has_schema_privilege('authenticated','neon_auth','USAGE') and not has_schema_privilege('anonymous','neon_auth','USAGE') and exists(select 1 from public.profiles p join neon_auth.\"user\" u on p.id=u.id::text where p.role='admin' and p.active and not coalesce(u.banned,false))")
[ "$safe" = t ] || { echo 'Validação de segurança ou identidade falhou. Acesso bloqueado.' >&2; exit 1; }
db -q -v ON_ERROR_STOP=1 -c "update neon_auth.migration_state set ready=true,verified_at=now() where id=1 and not ready"
echo 'Contagens conciliadas. Banco liberado para HOMOLOGAÇÃO; não altere DNS até testar os perfis e funções.'
