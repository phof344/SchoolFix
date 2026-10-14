-- =============================================================================
-- SchoolFix setup - Part 0 - preflight check
-- =============================================================================
-- Run this FIRST, before any other part.
--
-- It changes nothing. It only verifies you are connected to a Supabase project
-- database, and reports what is already there. Without this check, running the
-- schema against the wrong database produces confusing errors such as
--   ERROR: 42P01: relation "public.profiles" does not exist
-- which looks like a bug in the schema but actually means the Supabase-managed
-- auth schema is missing from the database you are connected to.
-- =============================================================================

DO $preflight$
DECLARE
  v_db   text := current_database();
  v_user text := session_user;
BEGIN
  -- 1. The Supabase auth schema must exist. Its absence is the most common
  --    cause of a confusing failure: it means this is not a Supabase project
  --    database (a local psql, or the wrong Supabase project).
  IF to_regclass('auth.users') IS NULL THEN
    RAISE EXCEPTION
      'PREFLIGHT FAILED: no auth.users table in this database, so this is not a Supabase project database (current_database=%, session_user=%)', v_db, v_user;
  END IF;

  -- 2. auth.uid() must exist; the policies and role guards call it.
  IF to_regprocedure('auth.uid()') IS NULL THEN
    RAISE EXCEPTION
      'PREFLIGHT FAILED: auth.users exists but auth.uid() is missing - partial or non-Supabase database (current_database=%, session_user=%)', v_db, v_user;
  END IF;

  -- 3. These roles must exist before the grants part can succeed.
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    RAISE EXCEPTION
      'PREFLIGHT FAILED: role "anon" does not exist - expected a Supabase project database (current_database=%, session_user=%)', v_db, v_user;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    RAISE EXCEPTION
      'PREFLIGHT FAILED: role "authenticated" does not exist - expected a Supabase project database (current_database=%, session_user=%)', v_db, v_user;
  END IF;

  -- 4. The storage schema is needed by the grants-and-bucket part.
  IF to_regclass('storage.buckets') IS NULL THEN
    RAISE EXCEPTION
      'PREFLIGHT FAILED: no storage.buckets table, so part 5 cannot create the ticket-photos bucket (current_database=%, session_user=%)', v_db, v_user;
  END IF;

  -- 5. Report rather than fail: it is informative either way.
  RAISE NOTICE 'PREFLIGHT PASSED. current_database=%, session_user=%, version=%',
    v_db, v_user, current_setting('server_version');

  IF to_regclass('public.profiles') IS NULL THEN
    RAISE NOTICE 'public.profiles does not exist yet - start at part 1.';
  ELSE
    RAISE NOTICE 'public.profiles ALREADY EXISTS - a previous run got part way through. Parts are re-runnable, so continue from part 1.';
  END IF;
END
$preflight$;

-- Readable version of the same report, as a result set:
SELECT
  current_database()                                   AS database,
  session_user                                         AS connected_as,
  current_setting('server_version')                    AS postgres_version,
  to_regclass('auth.users') IS NOT NULL                AS has_auth_users,
  to_regprocedure('auth.uid()') IS NOT NULL            AS has_auth_uid,
  to_regclass('storage.buckets') IS NOT NULL           AS has_storage,
  to_regclass('public.profiles') IS NOT NULL           AS profiles_exists,
  (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')) AS supabase_roles;