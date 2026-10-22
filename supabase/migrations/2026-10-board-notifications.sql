-- =============================================================================
-- Migration: signup domains, in-app notifications, status board, photo limits
-- =============================================================================
-- For an EXISTING database. Additive and re-runnable. A brand new project should
-- run supabase/schema.sql (or parts/) instead, which already includes all of this.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run.
-- Generated from supabase/schema.sql - keep the two in sync.
-- =============================================================================

BEGIN;

-- 1. Signup email-domain allowlist -------------------------------------------
-- Empty table = every email may register (current behaviour). Add rows to limit
-- self-registration to school domains, e.g.:
--   INSERT INTO public.allowed_email_domains (domain) VALUES ('school.edu.ph');
CREATE TABLE IF NOT EXISTS public.allowed_email_domains (
  domain TEXT PRIMARY KEY,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Status board and notifications -------------------------------------------
ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS board_hidden BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('new_ticket', 'assigned', 'status', 'step', 'comment')),
  message TEXT NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ticket_me_too (
  ticket_id UUID REFERENCES public.tickets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (ticket_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ticket_me_too_ticket ON public.ticket_me_too(ticket_id);

-- 3. Functions ----------------------------------------------------------------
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

-- 4. Row Level Security -------------------------------------------------------
ALTER TABLE public.allowed_email_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_me_too ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view allowed email domains" ON public.allowed_email_domains;
CREATE POLICY "Anyone can view allowed email domains" ON public.allowed_email_domains
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Admins can manage allowed email domains" ON public.allowed_email_domains;
CREATE POLICY "Admins can manage allowed email domains" ON public.allowed_email_domains
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications" ON public.notifications
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own board reactions" ON public.ticket_me_too;
CREATE POLICY "Users can view own board reactions" ON public.ticket_me_too
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can add their own board reaction" ON public.ticket_me_too;
CREATE POLICY "Users can add their own board reaction" ON public.ticket_me_too
  FOR INSERT WITH CHECK (auth.uid() = user_id AND public.is_ticket_on_board(ticket_id));

DROP POLICY IF EXISTS "Users can remove their own board reaction" ON public.ticket_me_too;
CREATE POLICY "Users can remove their own board reaction" ON public.ticket_me_too
  FOR DELETE USING (auth.uid() = user_id);

-- 5. Triggers -----------------------------------------------------------------
DROP TRIGGER IF EXISTS on_tickets_notify_created ON public.tickets;
CREATE TRIGGER on_tickets_notify_created
  AFTER INSERT ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_created();

DROP TRIGGER IF EXISTS on_tickets_notify_changed ON public.tickets;
CREATE TRIGGER on_tickets_notify_changed
  AFTER UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_changed();

DROP TRIGGER IF EXISTS on_ticket_updates_notify ON public.ticket_updates;
CREATE TRIGGER on_ticket_updates_notify
  AFTER INSERT ON public.ticket_updates
  FOR EACH ROW EXECUTE FUNCTION public.notify_ticket_update();

-- 6. Grants -------------------------------------------------------------------
GRANT SELECT ON public.allowed_email_domains TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ticket_me_too TO authenticated;
REVOKE EXECUTE ON FUNCTION public.is_ticket_on_board(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_ticket_on_board(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.get_public_board() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_public_board() TO authenticated;

REVOKE ALL ON TABLE public.notifications, public.ticket_me_too FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.ticket_me_too TO authenticated;

-- 7. Storage limits and admin cleanup ----------------------------------------
-- 5 MB and image types only, matching PhotoUpload's client-side checks.
UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp']
WHERE id = 'ticket-photos';

-- Admins can remove any ticket photo, even one uploaded by a different user.
DROP POLICY IF EXISTS "Admins can delete ticket photos" ON storage.objects;
CREATE POLICY "Admins can delete ticket photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ticket-photos' AND public.is_admin());

COMMIT;

NOTIFY pgrst, 'reload schema';
