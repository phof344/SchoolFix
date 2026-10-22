-- =============================================================================
-- SchoolFix setup - Part 3 - row level security policies
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Expect: RLS enabled on 6 tables and 21 policies created. Needs parts 1 and 2.
-- =============================================================================

BEGIN;

-- --- guard: this part depends on earlier parts ---------------------------
-- Each entry is a condition that must hold, so the guard can test for things
-- to_regclass/to_regprocedure cannot express, such as "policies exist".
DO $guard$
BEGIN
  IF NOT (to_regclass('public.profiles') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regclass('public.profiles') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.tickets') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regclass('public.tickets') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.ticket_updates') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regclass('public.ticket_updates') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regprocedure('public.is_admin()') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regprocedure('public.is_admin()') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regprocedure('public.is_maintenance_or_admin()') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regprocedure('public.is_maintenance_or_admin()') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regprocedure('public.set_updated_at()') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 03-rls.sql requires parts 1 and 2 (01-tables.sql, 02-functions.sql) to have run first. Missing: %', $q$to_regprocedure('public.set_updated_at()') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
END;
$guard$;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security
-- -----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.allowed_email_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_me_too ENABLE ROW LEVEL SECURITY;

-- profiles ---------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- tickets ----------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own tickets" ON public.tickets;
DROP POLICY IF EXISTS "Users can create tickets" ON public.tickets;
DROP POLICY IF EXISTS "Users can update own tickets" ON public.tickets;
DROP POLICY IF EXISTS "Maintenance and Admin can update all tickets" ON public.tickets;
DROP POLICY IF EXISTS "Admin can delete tickets" ON public.tickets;

CREATE POLICY "Users can view own tickets" ON public.tickets
  FOR SELECT USING (
    reporter_id = auth.uid()
    OR assigned_to = auth.uid()
    OR public.is_maintenance_or_admin()
  );

CREATE POLICY "Users can create tickets" ON public.tickets
  FOR INSERT WITH CHECK (auth.uid() = reporter_id);

-- Row access only; protect_ticket_columns() restricts which columns a reporter
-- is allowed to change.
CREATE POLICY "Users can update own tickets" ON public.tickets
  FOR UPDATE USING (reporter_id = auth.uid()) WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "Maintenance and Admin can update all tickets" ON public.tickets
  FOR UPDATE USING (public.is_maintenance_or_admin())
  WITH CHECK (public.is_maintenance_or_admin());

CREATE POLICY "Admin can delete tickets" ON public.tickets
  FOR DELETE USING (public.is_admin());

-- ticket_updates ---------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view updates for their tickets" ON public.ticket_updates;
DROP POLICY IF EXISTS "Maintenance and Admin can create updates" ON public.ticket_updates;
DROP POLICY IF EXISTS "Participants can add comments" ON public.ticket_updates;
DROP POLICY IF EXISTS "Reporters can log their own cancellation" ON public.ticket_updates;

CREATE POLICY "Users can view updates for their tickets" ON public.ticket_updates
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.tickets
      WHERE tickets.id = ticket_updates.ticket_id
        AND (
          tickets.reporter_id = auth.uid()
          OR tickets.assigned_to = auth.uid()
          OR public.is_maintenance_or_admin()
        )
    )
  );

-- Progress steps go through post_progress_step() only, so direct inserts may not set one.
CREATE POLICY "Maintenance and Admin can create updates" ON public.ticket_updates
  FOR INSERT WITH CHECK (public.is_maintenance_or_admin() AND step IS NULL);

-- A comment is a history row whose status does not change. The reporter or the
-- assignee may add one, as themselves, and only at the ticket's current status.
CREATE POLICY "Participants can add comments" ON public.ticket_updates
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND old_status = new_status
    AND step IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.tickets
      WHERE tickets.id = ticket_updates.ticket_id
        AND tickets.status = ticket_updates.new_status
        AND (tickets.reporter_id = auth.uid() OR tickets.assigned_to = auth.uid())
    )
  );

-- protect_ticket_columns() lets a reporter move pending -> cancelled; this lets the
-- same reporter record that change in the history once the ticket is cancelled.
CREATE POLICY "Reporters can log their own cancellation" ON public.ticket_updates
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND old_status = 'pending'
    AND new_status = 'cancelled'
    AND step IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.tickets
      WHERE tickets.id = ticket_updates.ticket_id
        AND tickets.reporter_id = auth.uid()
        AND tickets.status = 'cancelled'
    )
  );

-- allowed_email_domains --------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view allowed email domains" ON public.allowed_email_domains;
DROP POLICY IF EXISTS "Admins can manage allowed email domains" ON public.allowed_email_domains;

CREATE POLICY "Anyone can view allowed email domains" ON public.allowed_email_domains
  FOR SELECT USING (TRUE);

CREATE POLICY "Admins can manage allowed email domains" ON public.allowed_email_domains
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- notifications ----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;

CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own notifications" ON public.notifications
  FOR DELETE USING (auth.uid() = user_id);

-- ticket_me_too -----------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own board reactions" ON public.ticket_me_too;
DROP POLICY IF EXISTS "Users can add their own board reaction" ON public.ticket_me_too;
DROP POLICY IF EXISTS "Users can remove their own board reaction" ON public.ticket_me_too;

CREATE POLICY "Users can view own board reactions" ON public.ticket_me_too
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own board reaction" ON public.ticket_me_too
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_ticket_on_board(ticket_id));

CREATE POLICY "Users can remove their own board reaction" ON public.ticket_me_too
  FOR DELETE USING (auth.uid() = user_id);

-- -----------------------------------------------------------------------------

COMMIT;

