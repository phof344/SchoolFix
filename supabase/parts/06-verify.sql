-- =============================================================================
-- SchoolFix setup - Verification
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Read-only. Expect: tables 3, policies 13, indexes 12, rls_enabled 3.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 8. Verification - expect 3 tables, 13 policies, 12 indexes, 3 rls_enabled
--    (this query counts every index: the 8 created above, plus 3 primary keys,
--    plus the unique constraint on profiles.email)
--
--    This runs inside the single transaction opened at the top of the file, so
--    these numbers describe exactly what is about to be committed. Make sure
--    you can see the COMMIT below when copying the script.
-- -----------------------------------------------------------------------------
SELECT 'tables' AS object, count(*) AS total FROM information_schema.tables
  WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
UNION ALL
SELECT 'policies', count(*) FROM pg_policies WHERE schemaname = 'public'
UNION ALL
SELECT 'indexes', count(*) FROM pg_indexes WHERE schemaname = 'public'
UNION ALL
SELECT 'rls_enabled', count(*) FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relrowsecurity;

