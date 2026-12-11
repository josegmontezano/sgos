#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Build only. Never deploy, stop, remove or update another project.
# No secret files, dump, or migration data are needed for the build.
command -v docker >/dev/null || { echo 'Docker não encontrado.' >&2; exit 1; }
docker info >/dev/null
[ -f Dockerfile.hostinger ] && [ -f Dockerfile.sigst-db ] || exit 1
echo 'Construindo imagem SIGST Node.js...'
docker build --pull -f Dockerfile.hostinger -t sigst-app-local:2.0.42 .
echo 'Construindo imagem PostgreSQL exclusiva SIGST...'
docker build --pull -f Dockerfile.sigst-db -t sigst-db-local:2.0.42 .
docker image inspect --format '{{.Id}}' sigst-app-local:2.0.42 sigst-db-local:2.0.42
echo 'Imagens locais prontas. Nenhum contêiner ou volume foi alterado. Não iniciar antes de conferir o VPS e configurar .env.sigst.'
