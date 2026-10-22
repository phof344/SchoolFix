-- =============================================================================
-- SchoolFix setup - Part 4 - triggers
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Expect: 9 triggers created, including on_auth_user_created on auth.users. Needs part 3.
-- =============================================================================

BEGIN;

-- --- guard: this part depends on earlier parts ---------------------------
-- Each entry is a condition that must hold, so the guard can test for things
-- to_regclass/to_regprocedure cannot express, such as "policies exist".
DO $guard$
BEGIN
  IF NOT (to_regclass('public.profiles') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 04-triggers.sql requires part 3 (03-rls.sql) to have run first. Missing: %', $q$to_regclass('public.profiles') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.tickets') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 04-triggers.sql requires part 3 (03-rls.sql) to have run first. Missing: %', $q$to_regclass('public.tickets') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.ticket_updates') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 04-triggers.sql requires part 3 (03-rls.sql) to have run first. Missing: %', $q$to_regclass('public.ticket_updates') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public')) THEN
    RAISE EXCEPTION 'PART ORDER: 04-triggers.sql requires part 3 (03-rls.sql) to have run first. Missing: %', $q$EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public')$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relrowsecurity)) THEN
    RAISE EXCEPTION 'PART ORDER: 04-triggers.sql requires part 3 (03-rls.sql) to have run first. Missing: %', $q$EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relrowsecurity)$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
END;
$guard$;

-- -----------------------------------------------------------------------------
-- 5. Triggers
-- -----------------------------------------------------------------------------
-- Safe to place here and nowhere earlier: by this point every table these name is
-- guaranteed to exist, so IF EXISTS behaves the way it reads.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_profiles_updated_at ON public.profiles;
DROP TRIGGER IF EXISTS on_tickets_updated_at ON public.tickets;
DROP TRIGGER IF EXISTS on_profiles_role_guard ON public.profiles;
DROP TRIGGER IF EXISTS on_tickets_column_guard ON public.tickets;
DROP TRIGGER IF EXISTS on_tickets_step_clear ON public.tickets;
DROP TRIGGER IF EXISTS on_tickets_notify_created ON public.tickets;
DROP TRIGGER IF EXISTS on_tickets_notify_changed ON public.tickets;
DROP TRIGGER IF EXISTS on_ticket_updates_notify ON public.ticket_updates;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TRIGGER on_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER on_tickets_updated_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER on_profiles_role_guard
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_profile_role();

CREATE TRIGGER on_tickets_column_guard
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.protect_ticket_columns();

-- Fires after on_tickets_column_guard (BEFORE triggers run in name order), so the
-- guard only sees step changes made by the caller, never this cleanup.
CREATE TRIGGER on_tickets_step_clear
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.clear_progress_step();

CREATE TRIGGER on_tickets_notify_created
  AFTER INSERT ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_created();

CREATE TRIGGER on_tickets_notify_changed
  AFTER UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_changed();

CREATE TRIGGER on_ticket_updates_notify
  AFTER INSERT ON public.ticket_updates
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_update();

-- -----------------------------------------------------------------------------

COMMIT;

