-- =============================================================================
-- SchoolFix setup - Part 5 - grants and storage bucket
-- =============================================================================
-- Generated from supabase/schema.sql - run supabase/checks/verify-sql.mjs after
-- editing the schema, and re-run the generator rather than editing this file.
--
-- Run in Supabase Dashboard > SQL Editor > New query > Run, in order.
--
-- Expect: privileges applied and the ticket-photos bucket present. Needs part 4.
-- =============================================================================

BEGIN;

-- --- guard: this part depends on earlier parts ---------------------------
-- Each entry is a condition that must hold, so the guard can test for things
-- to_regclass/to_regprocedure cannot express, such as "policies exist".
DO $guard$
BEGIN
  IF NOT (to_regclass('public.profiles') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 05-grants-bucket.sql requires part 4 (04-triggers.sql) to have run first. Missing: %', $q$to_regclass('public.profiles') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.tickets') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 05-grants-bucket.sql requires part 4 (04-triggers.sql) to have run first. Missing: %', $q$to_regclass('public.tickets') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (to_regclass('public.ticket_updates') IS NOT NULL) THEN
    RAISE EXCEPTION 'PART ORDER: 05-grants-bucket.sql requires part 4 (04-triggers.sql) to have run first. Missing: %', $q$to_regclass('public.ticket_updates') IS NOT NULL$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
  IF NOT (EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE NOT t.tgisinternal)) THEN
    RAISE EXCEPTION 'PART ORDER: 05-grants-bucket.sql requires part 4 (04-triggers.sql) to have run first. Missing: %', $q$EXISTS (SELECT 1 FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace n ON n.oid = c.relnamespace WHERE NOT t.tgisinternal)$q$
      USING HINT = 'Run the parts in order: 00-preflight, 01-tables, 02-functions, 03-rls, 04-triggers, 05-grants-bucket, 06-verify.';
  END IF;
END;
$guard$;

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

COMMIT;

