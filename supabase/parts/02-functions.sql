-- =============================================================================
-- SchoolFix setup - Part 2 - helper functions
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Expect: 13 functions exist, including public.is_admin(). Needs part 1 to have run.
-- =============================================================================

BEGIN;

-- --- guard: this part depends on earlier parts ---------------------------
-- Each entry is a condition that must hold, so the guard can test for things
-- to_regclass/to_regprocedure cannot express, such as "policies exist".
DO $guard$
BEGIN
  IF NOT (to_regclass('public.profiles') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 02-functions.sql requires part 1 (01-tables.sql) to have run first. Missing: %', $q$to_regclass('public.profiles') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.tickets') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 02-functions.sql requires part 1 (01-tables.sql) to have run first. Missing: %', $q$to_regclass('public.tickets') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.ticket_updates') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 02-functions.sql requires part 1 (01-tables.sql) to have run first. Missing: %', $q$to_regclass('public.ticket_updates') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
END;
$guard$;

-- -----------------------------------------------------------------------------
-- 3. Helper functions
-- -----------------------------------------------------------------------------
-- These are SECURITY DEFINER on purpose. A policy on public.profiles that reads
-- public.profiles re-applies RLS to that read and Postgres aborts the query with
-- "infinite recursion detected in policy". A SECURITY DEFINER function runs with
-- the owner's rights, so the inner read bypasses RLS and the recursion stops.
--
-- auth.uid() still returns the caller's JWT subject regardless of the function's
-- security context, so these remain caller-specific and safe to expose.

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_maintenance_or_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('maintenance', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- Creates the profile row when a user signs up.
--
-- The submitted role is forced into the self-service set (student, teacher,
-- staff). Reading the role straight from raw_user_meta_data would let anyone
-- sign up as an admin by posting their own metadata to the auth endpoint.
-- maintenance and admin roles must be granted afterwards by an admin.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  email_domain TEXT;
BEGIN
  requested_role := COALESCE(NEW.raw_user_meta_data ->> 'role', 'student');

  IF requested_role NOT IN ('student', 'teacher', 'staff') THEN
    requested_role := 'student';
  END IF;

  email_domain := lower(split_part(NEW.email, '@', 2));

  IF EXISTS (SELECT 1 FROM public.allowed_email_domains)
     AND NOT EXISTS (SELECT 1 FROM public.allowed_email_domains WHERE lower(domain) = email_domain) THEN
    RAISE EXCEPTION 'Registration is limited to school email addresses'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''), 'User'),
    requested_role
  );

  RETURN NEW;
END;
$$;

-- RLS is row-level only, so the "users can update own profile" policy would
-- otherwise let anyone rewrite their own role column to 'admin'. This trigger
-- blocks any role change that the caller is not already authorised to make.
--
-- Direct SQL (Supabase SQL Editor, psql) carries no JWT, so auth.uid() is NULL
-- and is_admin() is false -- which would otherwise block supabase/seed.sql from
-- granting the demo roles. A DB superuser already has unrestricted table access
-- via GRANT, so allowing them through loses no protection. This is safe against
-- API traffic because PostgREST connects as 'authenticator' and then SET ROLEs
-- to anon/authenticated, so session_user never equals these values for a client.
CREATE OR REPLACE FUNCTION public.protect_profile_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT public.is_admin()
     AND session_user NOT IN ('postgres', 'supabase_admin') THEN
    RAISE EXCEPTION 'Only an administrator can change a user role'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- RLS cannot restrict which COLUMNS a reporter may change, so without this the
-- "users can update own tickets" policy would let a student mark their own
-- ticket completed or reassign it to anyone.
--
-- Reporters are limited to cancelling a ticket while it is still pending, which
-- matches the Cancel button in Phase 22.
CREATE OR REPLACE FUNCTION public.protect_ticket_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Guarantee completed_at whenever a ticket reaches 'completed'. Phase 31's
  -- average resolution time depends on this column being populated.
  IF NEW.status = 'completed'
     AND OLD.status IS DISTINCT FROM 'completed'
     AND NEW.completed_at IS NULL THEN
    NEW.completed_at := NOW();
  END IF;

  IF public.is_maintenance_or_admin() THEN
    RETURN NEW;
  END IF;

  IF NEW.reporter_id IS DISTINCT FROM OLD.reporter_id THEN
    RAISE EXCEPTION 'Reporters cannot change the reporter of a ticket'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to THEN
    RAISE EXCEPTION 'Only maintenance or an administrator can assign tickets'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (OLD.status = 'pending' AND NEW.status = 'cancelled') THEN
    RAISE EXCEPTION 'Reporters may only cancel a ticket while it is pending'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN
    RAISE EXCEPTION 'Only maintenance or an administrator can set completed_at'
      USING ERRCODE = '42501';
  END IF;

  IF NEW.progress_step IS DISTINCT FROM OLD.progress_step
     OR NEW.progress_step_at IS DISTINCT FROM OLD.progress_step_at THEN
    RAISE EXCEPTION 'Only maintenance or an administrator can post progress'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

-- Progress steps only describe work in progress. Once a ticket leaves
-- in_progress (completed, cancelled, reassigned) its current step is cleared.
CREATE OR REPLACE FUNCTION public.clear_progress_step()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM 'in_progress' THEN
    NEW.progress_step := NULL;
    NEW.progress_step_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;

-- The only way to post a progress step. Writing the history row and the ticket's
-- current step in one function keeps them consistent and keeps the permission
-- rules in the database. RLS on ticket_updates rejects step rows from every other
-- path (the "step IS NULL" checks).
CREATE OR REPLACE FUNCTION public.post_progress_step(
  p_ticket_id UUID,
  p_step TEXT,
  p_note TEXT DEFAULT NULL,
  p_step_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  t public.tickets%ROWTYPE;
  v_note TEXT := NULLIF(btrim(p_note), '');
  v_at TIMESTAMP WITH TIME ZONE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'You must be signed in to post progress' USING ERRCODE = '42501';
  END IF;

  IF p_step IS NULL OR p_step NOT IN ('inspected', 'parts_ordered', 'on_hold', 'scheduled') THEN
    RAISE EXCEPTION 'Unknown progress step' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO t FROM public.tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ticket not found' USING ERRCODE = 'P0002';
  END IF;

  IF t.assigned_to IS DISTINCT FROM auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only the assigned worker or an admin can post progress' USING ERRCODE = '42501';
  END IF;

  IF t.status NOT IN ('assigned', 'in_progress') THEN
    RAISE EXCEPTION 'Progress can only be posted while a ticket is assigned or in progress' USING ERRCODE = '22023';
  END IF;

  IF p_step = 'on_hold' AND v_note IS NULL THEN
    RAISE EXCEPTION 'A reason is required when putting a ticket on hold' USING ERRCODE = '22023';
  END IF;

  IF p_step = 'scheduled' AND p_step_at IS NULL THEN
    RAISE EXCEPTION 'Choose a date and time for the scheduled repair' USING ERRCODE = '22023';
  END IF;

  IF char_length(coalesce(v_note, '')) > 500 THEN
    RAISE EXCEPTION 'Notes must be 500 characters or fewer' USING ERRCODE = '22023';
  END IF;

  v_at := CASE WHEN p_step IN ('parts_ordered', 'scheduled') THEN p_step_at END;

  -- Posting a step means work has started. clock_timestamp() (not NOW(), which is
  -- fixed per transaction) keeps "started work" ordered before the step itself.
  IF t.status = 'assigned' THEN
    INSERT INTO public.ticket_updates (ticket_id, user_id, old_status, new_status, note, created_at)
    VALUES (t.id, auth.uid(), 'assigned', 'in_progress', 'Work started', clock_timestamp());
  END IF;

  UPDATE public.tickets
  SET status = 'in_progress', progress_step = p_step, progress_step_at = v_at
  WHERE id = t.id;

  INSERT INTO public.ticket_updates (ticket_id, user_id, old_status, new_status, note, step, step_at, created_at)
  VALUES (t.id, auth.uid(), 'in_progress', 'in_progress', v_note, p_step, v_at, clock_timestamp());
END;
$$;

-- Whether a ticket may appear on the shared status board. Used by the Me-too
-- insert policy so a client cannot react to hidden or closed tickets.
CREATE OR REPLACE FUNCTION public.is_ticket_on_board(p_ticket_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tickets
    WHERE id = p_ticket_id
      AND board_hidden = FALSE
      AND status IN ('pending', 'assigned', 'in_progress')
  );
$$;

-- One row per open, visible ticket. Only category, general area, status, age and
-- the Me-too count are exposed: never the description, photo, room detail or names.
CREATE OR REPLACE FUNCTION public.get_public_board()
RETURNS TABLE (
  ticket_id UUID,
  category TEXT,
  location TEXT,
  status TEXT,
  progress_step TEXT,
  created_at TIMESTAMP WITH TIME ZONE,
  me_too_count INTEGER,
  me_too BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    t.id,
    t.category,
    split_part(t.location, ',', 1),
    t.status,
    t.progress_step,
    t.created_at,
    (SELECT count(*)::INTEGER FROM public.ticket_me_too m WHERE m.ticket_id = t.id),
    EXISTS (
      SELECT 1 FROM public.ticket_me_too m
      WHERE m.ticket_id = t.id AND m.user_id = auth.uid()
    )
  FROM public.tickets t
  WHERE t.board_hidden = FALSE
    AND t.status IN ('pending', 'assigned', 'in_progress')
  ORDER BY t.created_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.notify_ticket_created()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  admin RECORD;
BEGIN
  FOR admin IN
    SELECT id FROM public.profiles
    WHERE role = 'admin' AND id IS DISTINCT FROM v_actor
  LOOP
    INSERT INTO public.notifications (user_id, ticket_id, kind, message)
    VALUES (
      admin.id,
      NEW.id,
      'new_ticket',
      'New ' || NEW.category || ' ticket at ' || NEW.location
    );
  END LOOP;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_ticket_changed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_name TEXT;
BEGIN
  IF NEW.assigned_to IS DISTINCT FROM OLD.assigned_to AND NEW.assigned_to IS NOT NULL THEN
    IF NEW.assigned_to IS DISTINCT FROM v_actor THEN
      INSERT INTO public.notifications (user_id, ticket_id, kind, message)
      VALUES (
        NEW.assigned_to,
        NEW.id,
        'assigned',
        'A ticket was assigned to you: ' || NEW.category || ' at ' || NEW.location
      );
    END IF;

    IF NEW.reporter_id IS DISTINCT FROM v_actor THEN
      SELECT full_name INTO v_name FROM public.profiles WHERE id = NEW.assigned_to;
      INSERT INTO public.notifications (user_id, ticket_id, kind, message)
      VALUES (
        NEW.reporter_id,
        NEW.id,
        'assigned',
        'Your ticket was assigned to ' || COALESCE(v_name, 'a maintenance worker')
      );
    END IF;
  ELSIF NEW.status IS DISTINCT FROM OLD.status AND NEW.reporter_id IS DISTINCT FROM v_actor THEN
    INSERT INTO public.notifications (user_id, ticket_id, kind, message)
    VALUES (
      NEW.reporter_id,
      NEW.id,
      'status',
      'Your ticket status changed to ' || replace(NEW.status, '_', ' ')
    );
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_ticket_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor UUID := auth.uid();
  v_ticket public.tickets%ROWTYPE;
BEGIN
  SELECT * INTO v_ticket FROM public.tickets WHERE id = NEW.ticket_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  IF NEW.step IS NOT NULL THEN
    IF v_ticket.reporter_id IS DISTINCT FROM v_actor THEN
      INSERT INTO public.notifications (user_id, ticket_id, kind, message)
      VALUES (
        v_ticket.reporter_id,
        v_ticket.id,
        'step',
        'New progress update on your ticket: ' || replace(NEW.step, '_', ' ')
      );
    END IF;
  ELSIF NEW.old_status = NEW.new_status
    AND NEW.note IS NOT NULL
    AND NEW.note <> 'Ticket details edited' THEN
    IF v_ticket.reporter_id IS DISTINCT FROM v_actor THEN
      INSERT INTO public.notifications (user_id, ticket_id, kind, message)
      VALUES (v_ticket.reporter_id, v_ticket.id, 'comment', 'New comment on your ticket');
    END IF;

    IF v_ticket.assigned_to IS NOT NULL AND v_ticket.assigned_to IS DISTINCT FROM v_actor THEN
      INSERT INTO public.notifications (user_id, ticket_id, kind, message)
      VALUES (v_ticket.assigned_to, v_ticket.id, 'comment', 'New comment on a ticket assigned to you');
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------

COMMIT;

