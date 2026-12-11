#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
[ "$(id -u)" -eq 0 ] || { echo 'Execute como administrador do VPS.' >&2; exit 1; }
[ "$(git rev-parse --show-toplevel)" = "$(pwd)" ] || { echo 'Diretório incorreto.' >&2; exit 1; }
[ "$(git remote get-url origin)" = 'https://github.com/josegmontezano/sgos.git' ] || { echo 'Repositório não corresponde ao SIGST.' >&2; exit 1; }
for tool in docker git openssl python3 ss free df flock; do command -v "$tool" >/dev/null || { echo "Dependência ausente: $tool" >&2; exit 1; }; done
exec 9>/run/lock/sigst-hostinger-install.lock
flock -n 9 || { echo 'Outra instalação SIGST está em andamento.' >&2; exit 1; }
docker info >/dev/null
docker compose version
echo '=== Inventário de serviços existentes (somente leitura) ==='
docker ps -a --format '{{.Names}} | {{.Image}} | {{.Status}}'
docker compose ls
docker volume ls --format '{{.Name}}'
free -h
df -h /
echo '=== Verificações de isolamento ==='
if [ -n "$(docker ps -aq --filter label=com.docker.compose.project=sigst)" ] || docker volume inspect sigst_sigst_pgdata >/dev/null 2>&1 || [ -n "$(docker network ls -q --filter label=com.docker.compose.project=sigst)" ]; then
 echo 'Já existe ambiente SIGST. Instalação inicial interrompida para preservar os dados. Não exclua o volume.' >&2; exit 1
fi
if ss -H -ltn '( sport = :18080 )' | grep -q .; then echo 'Porta 18080 em uso. Instalação interrompida.' >&2; exit 1; fi
# Conservative preflight thresholds; not a substitute for capacity planning.
available=$(free -m | awk '/^Mem:/{print $7}')
disk=$(df -Pm /var/lib/docker 2>/dev/null | awk 'END{print $4}')
[ -n "$disk" ] || disk=$(df -Pm / | awk 'END{print $4}')
[ "$available" -ge 1536 ] && [ "$disk" -ge 8192 ] || { echo 'Recursos livres abaixo dos limites conservadores (1,5 GiB RAM e 8 GiB disco). Não compilar junto à clínica.' >&2; exit 1; }
[ -t 0 ] || { echo 'Execute no terminal interativo.' >&2; exit 1; }
[ ! -e .env.sigst ] || { echo 'Já existe .env.sigst. Preserve-o e revise antes de prosseguir.' >&2; exit 1; }
read -r -p 'Informe o domínio HTTPS exclusivo do SIGST (ex.: https://sigst.seudominio.com.br): ' origin
python3 - "$origin" <<'PY'
import re,sys
from urllib.parse import urlparse
u=urlparse(sys.argv[1])
assert u.scheme=="https" and u.hostname and not u.port and not u.username and not u.password and not u.path and not u.query and not u.fragment
assert re.fullmatch(r"[a-z0-9][a-z0-9.-]*\.[a-z]{2,}",u.hostname) and u.netloc==u.hostname
assert u.hostname not in ("lombardi.saude","www.lombardi.saude") and not u.hostname.endswith(".invalid")
PY
if [ "${1:-}" = "--prebuilt" ]; then
 [ "$(uname -m)" = x86_64 ] || { echo 'Pacote disponível exige x86_64.' >&2; exit 1; }
 for image in sigst-app-local:2.0.42 sigst-db-local:2.0.42 postgrest/postgrest:v14.18; do
   docker image inspect "$image" >/dev/null || { echo "Imagem não importada: $image" >&2; exit 1; }
 done
 echo 'Imagens prontas verificadas; nenhuma compilação será executada.'
elif [ "$#" -eq 0 ]; then
 sh hostinger/build-images.sh
else
 echo 'Uso: bash hostinger/install-vps.sh [--prebuilt]' >&2; exit 1
fi
sh hostinger/create-env.sh
sed -i "s|^SIGST_PUBLIC_ORIGIN=.*$|SIGST_PUBLIC_ORIGIN=$origin|" .env.sigst
chmod 600 .env.sigst
echo 'A senha de aplicativo Google pode ser cadastrada agora, ou depois.'
read -r -p 'Cadastrar senha do Gmail agora? [s/N] ' answer
if [ "$answer" = s ] || [ "$answer" = S ]; then python3 hostinger/configure-google-mail.py; fi
dc(){ docker compose --env-file .env.sigst -f compose.sigst.images.yaml -p sigst "$@"; }
dc config --quiet
echo 'Imagens construídas e configuração exclusiva criada. Nenhum contêiner existente foi alterado.'
read -r -p 'Criar SOMENTE o banco novo e vazio SIGST? Digite CRIAR-SIGST: ' approval
[ "$approval" = CRIAR-SIGST ] || { echo 'Banco não iniciado. Configuração preservada.'; exit 0; }
dc up -d --no-build --pull never --wait db
dc ps
dc exec -T db psql -X -U sigst_bootstrap -d sigst -At -v ON_ERROR_STOP=1 -c "select current_database(),to_regclass('neon_auth.migration_state') is not null,not exists(select 1 from pg_tables where schemaname='public');"
echo 'Banco inicializado. Ainda NÃO há dados operacionais. Exporte a origem SIGST e restaure conforme HOSTINGER-SIGST.md. Não altere DNS nem inicie produção.'
