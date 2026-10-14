-- =============================================================================
-- Migration: maintenance progress steps (ROADMAP_PROGRESS_STEPS.md, Stage 1)
-- =============================================================================
-- For an EXISTING database. Adds the progress-step columns, functions, trigger and
-- policy changes without dropping or rebuilding anything. Safe to run more than
-- once. A brand new project should run supabase/schema.sql (or parts/) instead,
-- which already includes all of this.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run.
-- Generated from supabase/schema.sql - keep the two in sync.
-- =============================================================================

BEGIN;

-- 1. Columns ------------------------------------------------------------------
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS progress_step TEXT CHECK (progress_step IN ('inspected', 'parts_ordered', 'on_hold', 'scheduled')),
  ADD COLUMN IF NOT EXISTS progress_step_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.ticket_updates
  ADD COLUMN IF NOT EXISTS step TEXT CHECK (step IN ('inspected', 'parts_ordered', 'on_hold', 'scheduled')),
  ADD COLUMN IF NOT EXISTS step_at TIMESTAMP WITH TIME ZONE;

-- 2. Functions ----------------------------------------------------------------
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

-- 3. Trigger ------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_tickets_step_clear ON public.tickets;
CREATE TRIGGER on_tickets_step_clear
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.clear_progress_step();

-- 4. Policies: progress steps only through post_progress_step() ---------------
DROP POLICY IF EXISTS "Maintenance and Admin can create updates" ON public.ticket_updates;
DROP POLICY IF EXISTS "Participants can add comments" ON public.ticket_updates;
DROP POLICY IF EXISTS "Reporters can log their own cancellation" ON public.ticket_updates;

CREATE POLICY "Maintenance and Admin can create updates" ON public.ticket_updates
  FOR INSERT WITH CHECK (public.is_maintenance_or_admin() AND step IS NULL);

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

-- 5. Grants -------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) TO authenticated;

COMMIT;

-- Check: expect progress_step, progress_step_at, step, step_at listed.
SELECT table_name, column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name IN ('progress_step', 'progress_step_at', 'step', 'step_at')
ORDER BY table_name, column_name;
