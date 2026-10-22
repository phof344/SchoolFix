-- =============================================================================
-- SchoolFix - database schema
--
-- schema version: 2026-10-06 (v2)
-- Search for "schema version" to confirm you are running this file rather than
-- an older copy left over in the SQL editor.
--
-- v2 fixes an ordering bug that made this script impossible to run on a fresh
-- project. Tables and indexes are now created BEFORE the helper functions,
-- because PostgreSQL validates a LANGUAGE sql function body when the function
-- is created and is_admin() reads public.profiles. The previous order died with:
--     ERROR: 42P01: relation "public.profiles" does not exist
-- =============================================================================
-- Run this ONCE in Supabase Dashboard > SQL Editor > New query > Run.
--
-- WARNING: This script drops and recreates the tables below, which deletes any
-- existing tickets and profiles. That is intentional so the script can be
-- re-run while iterating. Do not run it against data you want to keep.
--
-- The whole script runs in a single transaction. If any statement fails the
-- transaction aborts and nothing is committed, so a failed run can never leave
-- a half-built schema behind. Re-run the whole file once you have fixed the
-- cause of the error.
--
-- Hardened relative to the version inlined in roadmap.md. The changes and the
-- reason for each are listed in supabase/README.md.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 0. Drop previous objects (safe re-run)
-- -----------------------------------------------------------------------------
-- Only the tables are dropped here, and their triggers go with them via CASCADE.
--
-- A DROP TRIGGER must not appear before its table exists. IF EXISTS covers the
-- trigger name, not the table, so `DROP TRIGGER ... ON public.profiles` raises
-- "relation public.profiles does not exist" and aborts the whole transaction
-- with 42P01 on a brand new project. PostgreSQL 18 only emits a notice here, so
-- this can pass locally and fail on a Supabase project. The triggers are
-- therefore dropped by name in section 5, once the tables are known to exist.
DROP TABLE IF EXISTS public.ticket_updates CASCADE;
DROP TABLE IF EXISTS public.ticket_me_too CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.tickets CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.allowed_email_domains CASCADE;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_maintenance_or_admin() CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.protect_profile_role() CASCADE;
DROP FUNCTION IF EXISTS public.protect_ticket_columns() CASCADE;
DROP FUNCTION IF EXISTS public.clear_progress_step() CASCADE;
DROP FUNCTION IF EXISTS public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) CASCADE;
DROP FUNCTION IF EXISTS public.notify_ticket_created() CASCADE;
DROP FUNCTION IF EXISTS public.notify_ticket_changed() CASCADE;
DROP FUNCTION IF EXISTS public.notify_ticket_update() CASCADE;
DROP FUNCTION IF EXISTS public.is_ticket_on_board(UUID) CASCADE;
DROP FUNCTION IF EXISTS public.get_public_board() CASCADE;

-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------
-- Empty = every email may register. Add rows to limit self-registration.
CREATE TABLE public.allowed_email_domains (
  domain TEXT PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'staff', 'maintenance', 'admin')) DEFAULT 'student',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  reporter_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('electrical', 'plumbing', 'furniture', 'ac', 'it_equipment', 'other')),
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')) DEFAULT 'pending',
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  -- Current progress step while in_progress (cleared by clear_progress_step()).
  -- progress_step_at is the expected parts arrival or the scheduled repair time.
  progress_step TEXT CHECK (progress_step IN ('inspected', 'parts_ordered', 'on_hold', 'scheduled')),
  progress_step_at TIMESTAMP WITH TIME ZONE,
  -- Admins can hide a ticket from the shared status board without deleting it.
  board_hidden BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE public.ticket_updates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  old_status TEXT NOT NULL CHECK (old_status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  new_status TEXT NOT NULL CHECK (new_status IN ('pending', 'assigned', 'in_progress', 'completed', 'cancelled')),
  note TEXT,
  -- Set on progress-step rows written by post_progress_step(); NULL for status
  -- changes and comments.
  step TEXT CHECK (step IN ('inspected', 'parts_ordered', 'on_hold', 'scheduled')),
  step_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('new_ticket', 'assigned', 'status', 'step', 'comment')),
  message TEXT NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE public.ticket_me_too (
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (ticket_id, user_id)
);

-- -----------------------------------------------------------------------------
-- 2. Indexes
-- -----------------------------------------------------------------------------
CREATE INDEX idx_tickets_reporter_id ON public.tickets(reporter_id);
CREATE INDEX idx_tickets_assigned_to ON public.tickets(assigned_to);
CREATE INDEX idx_tickets_status ON public.tickets(status);
CREATE INDEX idx_tickets_created_at ON public.tickets(created_at DESC);
CREATE INDEX idx_tickets_completed_at ON public.tickets(completed_at);
-- ticket_updates.ticket_id is read by every timeline query and by the RLS policy.
CREATE INDEX idx_ticket_updates_ticket_id ON public.ticket_updates(ticket_id);
CREATE INDEX idx_ticket_updates_created_at ON public.ticket_updates(created_at DESC);
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id) WHERE read_at IS NULL;
CREATE INDEX idx_ticket_me_too_ticket ON public.ticket_me_too(ticket_id);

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
-- 6. Grants
-- -----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tickets TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ticket_updates TO authenticated;
GRANT SELECT ON public.allowed_email_domains TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_maintenance_or_admin() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_ticket_on_board(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_ticket_on_board(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_public_board() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_board() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;

-- Supabase's default privileges grant TRUNCATE/REFERENCES/TRIGGER (and MAINTAIN on
-- PG17+) to anon and authenticated even when row-level access is denied. The app
-- never needs these, so revoke them explicitly rather than relying on defaults.
REVOKE ALL ON TABLE public.profiles, public.tickets, public.ticket_updates, public.notifications, public.ticket_me_too FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles, public.tickets, public.ticket_updates TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.allowed_email_domains TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ticket_me_too TO authenticated;

-- -----------------------------------------------------------------------------
-- 7. Storage bucket
-- -----------------------------------------------------------------------------
-- Matches the roadmap: a public bucket so ticket photos can be rendered with a
-- plain URL. See supabase/README.md for the private-bucket alternative.
INSERT INTO storage.buckets (id, name, public)
VALUES ('ticket-photos', 'ticket-photos', true)
ON CONFLICT (id) DO NOTHING;

-- 5 MB and image types only, matching PhotoUpload's client-side checks.
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'ticket-photos';

-- A public bucket only makes files readable by URL. Uploads still go through RLS on
-- storage.objects, so without this every photo upload fails with "new row violates
-- row-level security policy". Users may only write inside their own {user_id}/ folder,
-- which is the path PhotoUpload uses.
DROP POLICY IF EXISTS "Users can upload ticket photos to their folder" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own ticket photos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete ticket photos" ON storage.objects;

CREATE POLICY "Users can upload ticket photos to their folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ticket-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete their own ticket photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ticket-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Admins can remove any ticket photo, even one uploaded by a different user.
CREATE POLICY "Admins can delete ticket photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ticket-photos' AND public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. Verification - expect 6 tables, 21 policies, 18 indexes, 6 rls_enabled
--    (this query counts every index: the 11 created above, the primary keys and
--    the unique constraint on profiles.email)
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

COMMIT;
