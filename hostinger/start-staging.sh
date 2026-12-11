#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env.sigst ] && [ ! -L .env.sigst ] || { echo 'Configuração exclusiva ausente.'; exit 1; }
dc(){ docker compose --env-file .env.sigst -f compose.sigst.images.yaml -p sigst "$@"; }
# Never touch other compose projects.
ready=$(dc exec -T db psql -X -U sigst_bootstrap -d sigst -Atq -v ON_ERROR_STOP=1 -c "select current_database()='sigst' and exists(select 1 from neon_auth.migration_state where id=1 and ready)")
[ "$ready" = t ] || { echo 'Restauração SIGST não validada. Aplicação não iniciada.'; exit 1; }
grep -qx 'SIGST_MAIL_WORKER_ENABLED=false' .env.sigst || { echo 'Desative o worker antes da homologação.'; exit 1; }
dc up -d --no-build --pull never --wait
port=$(sed -n 's/^SIGST_LOCAL_PORT=//p' .env.sigst)
port="${port:-18080}"
curl --fail --silent --show-error "http://127.0.0.1:$port/healthz"
echo
curl --fail --silent --show-error "http://127.0.0.1:$port/readyz"
echo
dc ps
echo 'Aplicação em homologação local. Ainda é necessário validar o proxy HTTPS e o login; nenhuma mudança de DNS foi efetuada.'
