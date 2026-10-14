-- =============================================================================
-- SchoolFix setup - Part 1 - tables and indexes
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Expect: profiles, tickets, ticket_updates and their indexes exist when this finishes.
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
DROP TABLE IF EXISTS public.tickets CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.is_admin() CASCADE;
DROP FUNCTION IF EXISTS public.is_maintenance_or_admin() CASCADE;
DROP FUNCTION IF EXISTS public.set_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.protect_profile_role() CASCADE;
DROP FUNCTION IF EXISTS public.protect_ticket_columns() CASCADE;
DROP FUNCTION IF EXISTS public.clear_progress_step() CASCADE;
DROP FUNCTION IF EXISTS public.post_progress_step(UUID, TEXT, TEXT, TIMESTAMP WITH TIME ZONE) CASCADE;

-- -----------------------------------------------------------------------------
-- -----------------------------------------------------------------------------
-- 1. Tables
-- -----------------------------------------------------------------------------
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
  progress_step_at TIMESTAMP WITH TIME ZONE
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

-- -----------------------------------------------------------------------------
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

-- -----------------------------------------------------------------------------

COMMIT;

