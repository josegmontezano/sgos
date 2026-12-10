#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
if [ -e .env.sigst ]; then echo '.env.sigst já existe; nada foi alterado.' >&2; exit 1; fi
printf 'SIGST_PUBLIC_ORIGIN=%s\nSIGST_LOCAL_PORT=18080\n' 'https://sigst.example.invalid' > .env.sigst
for key in SIGST_DB_BOOTSTRAP_PASSWORD SIGST_AUTH_DB_PASSWORD SIGST_REST_DB_PASSWORD SIGST_MAIL_DB_PASSWORD SIGST_JWT_SECRET BETTER_AUTH_SECRET CRON_SECRET; do printf '%s=%s\n' "$key" "$(openssl rand -hex 32)" >> .env.sigst; done
printf 'RESEND_API_KEY=\nCTIS_EMAIL_FROM=\n' >> .env.sigst
echo 'Arquivo exclusivo .env.sigst criado com permissão 600. Configure o domínio e o provedor de e-mail antes de iniciar.'
