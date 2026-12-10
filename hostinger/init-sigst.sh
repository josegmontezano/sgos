#!/bin/sh
set -eu
# Only executed by the official PostgreSQL image on a brand-new SIGST volume.
[ "$POSTGRES_DB" = sigst ] && [ "$POSTGRES_USER" = sigst_bootstrap ] || exit 1
psql -X -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
 -v auth_pw="$SIGST_AUTH_DB_PASSWORD" -v rest_pw="$SIGST_REST_DB_PASSWORD" -v mail_pw="$SIGST_MAIL_DB_PASSWORD" <<'SQL'
CREATE ROLE sgos_owner NOLOGIN;
CREATE ROLE anonymous NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE authenticator LOGIN NOINHERIT PASSWORD :'rest_pw';
GRANT anonymous,authenticated TO authenticator;
CREATE ROLE sigst_auth_service LOGIN NOINHERIT PASSWORD :'auth_pw';
CREATE ROLE ctis_mail_worker LOGIN NOINHERIT PASSWORD :'mail_pw';
ALTER DATABASE sigst OWNER TO sgos_owner;
REVOKE ALL ON DATABASE sigst FROM PUBLIC;
GRANT CONNECT ON DATABASE sigst TO authenticator,sigst_auth_service,ctis_mail_worker;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA neon_auth AUTHORIZATION sgos_owner;
SET ROLE sgos_owner;
CREATE TABLE neon_auth."user" (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL,email text NOT NULL UNIQUE,
 "emailVerified" boolean NOT NULL DEFAULT false,image text,"createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now(),
 role text,banned boolean DEFAULT false,"banReason" text,"banExpires" timestamptz
);
CREATE UNIQUE INDEX auth_user_email_lower ON neon_auth."user"(lower(email));
CREATE TABLE neon_auth.account(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"accountId" text NOT NULL,"providerId" text NOT NULL,"userId" uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
 "accessToken" text,"refreshToken" text,"idToken" text,"accessTokenExpiresAt" timestamptz,"refreshTokenExpiresAt" timestamptz,scope text,password text,
 "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now(),UNIQUE("providerId","accountId")
);
CREATE INDEX auth_account_user ON neon_auth.account("userId");
CREATE TABLE neon_auth.session(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),"expiresAt" timestamptz NOT NULL,token text NOT NULL UNIQUE,
 "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now(),"ipAddress" text,"userAgent" text,
 "userId" uuid NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,"impersonatedBy" text
);
CREATE INDEX auth_session_user ON neon_auth.session("userId");
CREATE TABLE neon_auth.verification(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),identifier text NOT NULL,value text NOT NULL,"expiresAt" timestamptz NOT NULL,
 "createdAt" timestamptz NOT NULL DEFAULT now(),"updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_verification_identifier ON neon_auth.verification(identifier);
CREATE TABLE neon_auth."rateLimit"(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),key text UNIQUE NOT NULL,count integer NOT NULL,"lastRequest" bigint NOT NULL);
CREATE TABLE neon_auth.migration_state(id integer PRIMARY KEY CHECK(id=1),ready boolean NOT NULL DEFAULT false,verified_at timestamptz);
INSERT INTO neon_auth.migration_state(id,ready) VALUES(1,false);
REVOKE ALL ON SCHEMA neon_auth FROM PUBLIC,anonymous,authenticated,authenticator,ctis_mail_worker;
GRANT USAGE ON SCHEMA neon_auth TO sigst_auth_service;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA neon_auth TO sigst_auth_service;
REVOKE INSERT,UPDATE,DELETE ON neon_auth.migration_state FROM sigst_auth_service;
-- Read-only readiness probe through catalogs does not grant access to the business tables.
RESET ROLE;
SQL
