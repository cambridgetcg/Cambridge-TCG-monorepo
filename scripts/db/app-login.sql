-- Create a database login for one app: rows only, no control over the schema.
--
-- The app can read and write rows in every table. It cannot create, alter or drop tables, make
-- other logins, or write to the migration history. Migrations keep running as
-- the owner.
--
-- Run once per app per database, as the role that owns the tables, over a
-- verified connection:
--
--   psql "$OWNER_URL" -v app=storefront_app -f scripts/db/app-login.sql
--   psql "$OWNER_URL" -c '\password storefront_app'
--
-- `\password` asks for the password and sends only its hash, so it stays out of
-- shell history and server logs. The login cannot be used until that is done.
-- Running this file again is safe: it repairs the grants and changes nothing else.
--
-- It stops, changing nothing, if the database would let the login do more than
-- this, or if no migration has run yet.
--
-- Not covered: REFRESH MATERIALIZED VIEW needs the view's owner, so wholesale's
-- card_current_prices refresh has to move before wholesale uses such a login.
--
-- To remove a login:
--   GRANT storefront_app TO CURRENT_USER WITH INHERIT TRUE;
--   DROP OWNED BY storefront_app;   -- in every database where this file was run
--   DROP ROLE storefront_app;       -- once, at the end

\set ON_ERROR_STOP on
\if :{?app}
\else
  \echo 'Pass the login name: -v app=storefront_app'
  DO $$ BEGIN RAISE EXCEPTION 'no login name given'; END $$;
\endif

BEGIN;

SELECT format('CREATE ROLE %I LOGIN NOCREATEDB NOCREATEROLE NOINHERIT', :'app')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'app') \gexec

SELECT format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), :'app') \gexec
GRANT USAGE ON SCHEMA public TO :"app";
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO :"app";
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO :"app";

-- Tables made by later migrations, when those run as the role running this file.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO :"app";
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO :"app";

-- Fails here if the table is missing: run the migrations first.
REVOKE INSERT, UPDATE, DELETE ON public.schema_migrations FROM :"app";

SELECT set_config('app_login.name', :'app', true) \g /dev/null
DO $$
DECLARE
  login text := current_setting('app_login.name');
BEGIN
  IF login = current_user THEN
    RAISE EXCEPTION 'the app login must not be the owner';
  END IF;
  IF has_schema_privilege(login, 'public', 'CREATE') THEN
    RAISE EXCEPTION '% can create tables in schema public; revoke CREATE from PUBLIC first, after checking who relies on it', login;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = login
             AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) THEN
    RAISE EXCEPTION '% already exists with wider rights', login;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid = m.member WHERE r.rolname = login) THEN
    RAISE EXCEPTION '% belongs to another role and may gain its rights', login;
  END IF;
END $$;

COMMIT;
