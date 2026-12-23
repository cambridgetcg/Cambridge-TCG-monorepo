-- Create a database login that can look after a database without reading its
-- customers' records: settings, sizes, connections, table statistics, and the
-- few price and job tables listed below.
--
-- Run once per database, as the role that owns the tables, over a verified
-- connection. On RDS that is the master user (a member of rds_superuser):
--
--   psql "$OWNER_URL" -v monitor=ctcg_monitor -f scripts/db/monitor-login.sql
--   psql "$OWNER_URL" -c '\password ctcg_monitor'
--
-- The login cannot be used until it has a password. Running this file again is
-- safe: it repairs the login and its grants.
--
-- Before it commits, it checks what the login can reach, by its own grants or
-- by grants to PUBLIC. If that is more than the list below, it stops and
-- changes nothing. A later grant to PUBLIC could still widen the login, and a
-- login can enter every database of the server that lets PUBLIC connect. The
-- check alone changes nothing, and the login can run it itself:
--
--   psql "$URL" -v monitor=ctcg_monitor -v check_only=1 -f scripts/db/monitor-login.sql
--
-- Why there is no pg_monitor or pg_read_all_stats: they show the text of other
-- sessions' queries, which can hold customer values. db_monitor.sessions()
-- gives the rest, without query text or client addresses.
-- Why there is no pg_read_all_settings: it shows settings that can hold
-- passwords (primary_conninfo). The useful ones are visible to every login.
--
-- What it does not stop: the time limits and read-only setting are defaults
-- that the login can change for itself (it has no table to write to). Like every
-- login it can create large objects, which take disk, and read the schema (names, view and function source), make
-- temporary tables if PUBLIC may, and take advisory locks.
--
-- To remove a login:
--   GRANT ctcg_monitor TO CURRENT_USER WITH INHERIT TRUE;
--   DROP SCHEMA db_monitor CASCADE;   -- in every database where this file was run
--   DROP OWNED BY ctcg_monitor;       -- in the same databases
--   DROP ROLE ctcg_monitor;           -- once, at the end

\set ON_ERROR_STOP on
\if :{?monitor}
\else
  \echo 'Pass the login name: -v monitor=ctcg_monitor'
  DO $$ BEGIN RAISE EXCEPTION 'no login name given'; END $$;
\endif
\if :{?check_only}
\else
  \set check_only 0
\endif

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

-- The only tables it may read, where they exist. null means every column.
-- Left out: quarantine (raw source rows) and cleared_by (a person's name).
SELECT $json$ {
  "member_price_source_releases": null,
  "member_price_batches": ["id", "ingest_key", "source", "inserted_at", "writer_transaction", "source_rows", "missing_prices"],
  "member_price_observations": null,
  "member_price_latest": null,
  "market_derivation_runs": null,
  "market_indices": null,
  "price_collector_hosts": ["source", "host", "consecutive_refusals", "last_success_at", "last_refusal_at", "last_refusal_reason", "not_before", "suspended_at", "suspended_reason", "cleared_at", "updated_at"],
  "ops_job_outcomes": null
} $json$ AS allowed \gset

SELECT set_config('db_monitor.login', :'monitor', true),
       set_config('db_monitor.allowed', :'allowed', true),
       set_config('db_monitor.check_only', :'check_only', true) \g /dev/null

\if :check_only
\else

DO $$
DECLARE
  login text := current_setting('db_monitor.login');
BEGIN
  IF login = current_user THEN
    RAISE EXCEPTION 'the monitor login must not be the owner';
  END IF;
  -- Without this, sessions() would answer with empty columns.
  IF NOT pg_has_role(current_user, 'pg_read_all_stats', 'USAGE') THEN
    RAISE EXCEPTION '% cannot see other sessions; run this as the master user', current_user;
  END IF;
  -- An app's login would be cut to 2 connections by the ALTER ROLE below.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = login
             AND shobj_description(oid, 'pg_authid') IS DISTINCT FROM 'made by monitor-login.sql') THEN
    RAISE EXCEPTION '% already exists and was not made by this file; choose another name', login;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'db_monitor'
             AND pg_get_userbyid(nspowner) <> current_user) THEN
    RAISE EXCEPTION 'schema db_monitor belongs to another role';
  END IF;
END $$;

SELECT format('CREATE ROLE %I LOGIN NOCREATEDB NOCREATEROLE NOINHERIT', :'monitor')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'monitor') \gexec
COMMENT ON ROLE :"monitor" IS 'made by monitor-login.sql';

ALTER ROLE :"monitor" LOGIN NOINHERIT CONNECTION LIMIT 2;
ALTER ROLE :"monitor" SET default_transaction_read_only = on;
ALTER ROLE :"monitor" SET statement_timeout = '15s';
ALTER ROLE :"monitor" SET lock_timeout = '1s';
ALTER ROLE :"monitor" SET idle_in_transaction_session_timeout = '10s';
ALTER ROLE :"monitor" SET idle_session_timeout = '60s';
-- One process per query, so a report cannot crowd out the shop.
ALTER ROLE :"monitor" SET max_parallel_workers_per_gather = 0;

-- Only to hush "does not exist, skipping"; the check below may have notices.
SET LOCAL client_min_messages = warning;
SELECT format('GRANT CONNECT ON DATABASE %I TO %I', current_database(), :'monitor') \gexec

CREATE SCHEMA IF NOT EXISTS db_monitor;
REVOKE ALL ON SCHEMA db_monitor FROM PUBLIC;
GRANT USAGE ON SCHEMA db_monitor TO :"monitor";

-- Both run as the owner. The fixed search_path keeps a caller from swapping in
-- its own tables.
DROP FUNCTION IF EXISTS db_monitor.sessions();
CREATE FUNCTION db_monitor.sessions()
RETURNS TABLE (database name, role name, application_name text, backend_type text, state text,
               backend_start timestamptz, xact_start timestamptz, state_change timestamptz,
               wait_event_type text, wait_event text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT a.datname, a.usename, a.application_name, a.backend_type, a.state,
         a.backend_start, a.xact_start, a.state_change, a.wait_event_type, a.wait_event
  FROM pg_catalog.pg_stat_activity a
$$;

-- How far each sequence has run. pg_sequences hides this from other logins.
DROP FUNCTION IF EXISTS db_monitor.sequences();
CREATE FUNCTION db_monitor.sequences()
RETURNS TABLE (schema_name name, sequence_name name, last_value bigint, max_value bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT s.schemaname, s.sequencename, s.last_value, s.max_value FROM pg_catalog.pg_sequences s
$$;

REVOKE ALL ON FUNCTION db_monitor.sessions(), db_monitor.sequences() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION db_monitor.sessions(), db_monitor.sequences() TO :"monitor";

DO $$
DECLARE
  login text := current_setting('db_monitor.login');
  item record;
BEGIN
  FOR item IN
    SELECT c.relname, (SELECT string_agg(quote_ident(x), ', ') FROM jsonb_array_elements_text(nullif(a.value, 'null')) x) AS columns
    FROM jsonb_each(current_setting('db_monitor.allowed')::jsonb) a
    JOIN pg_class c ON c.relname = a.key AND c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM %I', item.relname, login);
    EXECUTE format('GRANT SELECT %s ON public.%I TO %I', '(' || item.columns || ')', item.relname, login);
    IF NOT has_any_column_privilege(login, format('public.%I', item.relname), 'SELECT') THEN
      RAISE EXCEPTION '% cannot grant access to %; run this as the owner of the tables', current_user, item.relname;
    END IF;
  END LOOP;
  IF has_schema_privilege(current_user, 'public', 'USAGE WITH GRANT OPTION') THEN
    EXECUTE format('GRANT USAGE ON SCHEMA public TO %I', login);
  END IF;
END $$;

SET LOCAL client_min_messages = notice;
\endif

-- The check. A table counts when the login can both enter its schema and use
-- the table, because PostgreSQL asks for both.
DO $$
DECLARE
  login text := current_setting('db_monitor.login');
  allowed jsonb := current_setting('db_monitor.allowed')::jsonb;
  -- Elsewhere on the server these are worth a word, not a stop.
  main boolean := NOT current_setting('db_monitor.check_only')::boolean;
  found text[];
  problems text[] := '{}';
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = login) THEN
    RAISE EXCEPTION 'there is no login called %', login;
  END IF;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = login
             AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)) THEN
    problems := problems || 'it has wider role rights'::text;
  END IF;
  SELECT array_agg('it belongs to role ' || m.roleid::regrole) INTO found
  FROM pg_auth_members m WHERE m.member = login::regrole;
  problems := problems || found;
  IF EXISTS (SELECT 1 FROM pg_shdepend WHERE refclassid = 'pg_authid'::regclass
             AND refobjid = login::regrole AND deptype = 'o') THEN
    problems := problems || 'it owns something (large objects? see pg_largeobject_metadata, lomowner)'::text;
  END IF;

  -- Tables, views, materialised views, foreign tables and sequences.
  -- pg_stat_statements is open to PUBLIC but hides other roles' query text.
  WITH relation AS (
    SELECT c.oid, c.relname, c.relkind, n.nspname = 'public' AND c.relkind IN ('r', 'p') AND allowed ? c.relname AS listed
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
      AND n.nspname NOT IN ('pg_catalog', 'information_schema') AND n.nspname !~ '^pg_(toast|temp)'
      AND has_schema_privilege(login, n.oid, 'USAGE')
      AND NOT EXISTS (SELECT 1 FROM pg_depend d JOIN pg_extension e ON e.oid = d.refobjid
                      WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e'
                        AND d.refclassid = 'pg_extension'::regclass AND e.extname = 'pg_stat_statements')
  )
  SELECT array_agg('it can use ' || r.oid::regclass ORDER BY r.oid::regclass::text) INTO found
  FROM relation r
  WHERE CASE
    WHEN r.relkind = 'S' THEN has_sequence_privilege(login, r.oid, 'USAGE, SELECT, UPDATE')
    WHEN has_table_privilege(login, r.oid, 'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER')
      OR has_any_column_privilege(login, r.oid, 'INSERT, UPDATE, REFERENCES') THEN true
    WHEN NOT r.listed THEN has_any_column_privilege(login, r.oid, 'SELECT')
    WHEN allowed -> r.relname = 'null' THEN false
    ELSE EXISTS (SELECT 1 FROM pg_attribute a
                 WHERE a.attrelid = r.oid AND a.attnum > 0 AND NOT a.attisdropped
                   AND NOT allowed -> r.relname ? a.attname
                   AND has_column_privilege(login, r.oid, a.attnum, 'SELECT'))
  END;
  problems := problems || found;

  -- System tables that hold password hashes or samples of stored values.
  SELECT array_agg('it can read ' || c.oid::regclass) INTO found
  FROM pg_class c
  WHERE c.relnamespace = 'pg_catalog'::regnamespace
    AND c.relname IN ('pg_authid', 'pg_statistic', 'pg_statistic_ext_data', 'pg_largeobject', 'pg_user_mapping')
    AND has_any_column_privilege(login, c.oid, 'SELECT');
  problems := problems || found;

  -- Functions that run with their owner's rights could hand out any row.
  -- Trigger functions count: a login can attach one to its own temporary table.
  -- Event triggers need a superuser.
  SELECT array_agg('it can run ' || p.oid::regprocedure || ' with its owner''s rights' ORDER BY p.oid) INTO found
  FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE p.prosecdef AND n.nspname NOT IN ('pg_catalog', 'information_schema')
    AND p.prorettype <> 'event_trigger'::regtype
    AND has_schema_privilege(login, n.oid, 'USAGE') AND has_function_privilege(login, p.oid, 'EXECUTE')
    AND (to_regprocedure('db_monitor.sessions()') IS NULL OR p.oid <> to_regprocedure('db_monitor.sessions()'))
    AND (to_regprocedure('db_monitor.sequences()') IS NULL OR p.oid <> to_regprocedure('db_monitor.sequences()'));
  problems := problems || found;

  -- A foreign server open to PUBLIC can carry a stored password elsewhere.
  SELECT array_agg('it can use foreign server ' || quote_ident(s.srvname)) INTO found
  FROM pg_foreign_server s WHERE has_server_privilege(login, s.oid, 'USAGE');
  problems := problems || found;

  IF current_setting('lo_compat_privileges')::boolean AND EXISTS (SELECT 1 FROM pg_largeobject_metadata)
     OR EXISTS (SELECT 1 FROM pg_largeobject_metadata l, aclexplode(l.lomacl) a
                WHERE a.grantee IN (0, login::regrole)) THEN
    problems := problems || 'it can read large objects'::text;
  END IF;

  -- Tables made later would open to it without anyone deciding so.
  IF EXISTS (SELECT 1 FROM pg_default_acl d, aclexplode(d.defaclacl) a
             WHERE d.defaclobjtype IN ('r', 'S', 'n') AND a.grantee IN (0, login::regrole)) THEN
    problems := problems || 'new tables will be open to it (ALTER DEFAULT PRIVILEGES)'::text;
  END IF;

  SELECT array_agg('it can create objects in schema ' || n.oid::regnamespace) INTO found
  FROM pg_namespace n WHERE has_schema_privilege(login, n.oid, 'CREATE');
  IF has_database_privilege(login, current_database(), 'CREATE') THEN
    found := found || 'it can create schemas'::text;
  END IF;
  IF main THEN
    problems := problems || found;
  ELSIF found IS NOT NULL THEN
    RAISE NOTICE 'in database %: %', current_database(), array_to_string(found, '; ');
  END IF;

  -- The hosting company's own functions: nobody here can change them.
  SELECT array_agg(p.oid::regprocedure::text) INTO found
  FROM pg_proc p WHERE p.prosecdef AND p.pronamespace = 'pg_catalog'::regnamespace
    AND has_function_privilege(login, p.oid, 'EXECUTE');
  IF found IS NOT NULL THEN
    RAISE NOTICE 'built-in functions that run with their owner''s rights, not judged here: %', array_to_string(found, ', ');
  END IF;

  IF cardinality(problems) > 0 THEN
    RAISE EXCEPTION '% can do more than it should in database %: %', login, current_database(),
      array_to_string(problems[1:20], '; ') || CASE WHEN cardinality(problems) > 20 THEN format('; and %s more', cardinality(problems) - 20) ELSE '' END
      USING HINT = 'Usually a grant to PUBLIC. Check who relies on it before revoking it.';
  END IF;
END $$;

COMMIT;
