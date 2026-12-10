SELECT format('SELECT %L,count(*) FROM %I.%I;',schemaname||'.'||tablename,schemaname,tablename)
FROM pg_tables WHERE schemaname IN ('public','private') ORDER BY schemaname,tablename
\gexec
SELECT 'neon_auth.user',count(*) FROM neon_auth."user";
SELECT 'neon_auth.credential_accounts',count(*) FROM neon_auth.account WHERE "providerId"='credential';
