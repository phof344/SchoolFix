-- =============================================================================
-- SchoolFix - seed users
-- =============================================================================
-- Run this AFTER supabase/schema.sql, once the two accounts below exist in
-- Supabase Dashboard > Authentication > Users (or Auth > Users).
--
-- Step 1 - create the two users in the dashboard. Use the "Add user" form and
--          leave "Auto Confirm User" ON, otherwise sign-in is rejected until the
--          email is confirmed. Do NOT bother setting User Metadata; the signup
--          trigger now forces any role it sees down to 'student'.
--
--            admin@schoolfix.com        / admin123
--            maintenance@schoolfix.com / maint123
--
-- Step 2 - run this script to grant the privileged roles.
--
-- Why this is a separate step: the signup trigger deliberately ignores any role
-- in user metadata, because metadata is supplied by the person signing up. If it
-- were trusted, anyone could register themselves as an admin. Roles therefore
-- have to be granted from here, where only someone with SQL access can run it.
--
-- Step 3 - copy the Project URL and the Publishable key (sb_publishable_..., called
--          the anon key on legacy projects) from Dashboard > Project Settings >
--          API Keys into .env.local, then restart npm run dev.
--          The secret key (sb_secret_..., formerly the service role key) is NOT
--          needed and must stay out of the project: it bypasses RLS entirely and
--          would be exposed to the browser if placed in a NEXT_PUBLIC_ variable.
-- =============================================================================

-- Grant the roles.
--
-- Each block warns if it matched no profile. A bare UPDATE ... WHERE email=...
-- that matches zero rows is not an error, so without the guard a forgotten Step 1
-- (creating the user in the dashboard) would run "successfully" and silently
-- grant nothing. Re-running is safe: an UPDATE that sets the same value still
-- counts as one affected row, so no false warning is raised.
DO $$
DECLARE
  affected integer;
BEGIN
  UPDATE public.profiles
  SET role = 'admin'
  WHERE email = 'admin@schoolfix.com';

  GET DIAGNOSTICS affected = ROW_COUNT;

  IF affected = 0 THEN
    RAISE WARNING
      'No profile for admin@schoolfix.com - its role was NOT granted. Create the user in Authentication > Users (Auto Confirm User ON), then re-run this script.';
  END IF;
END
$$;

DO $$
DECLARE
  affected integer;
BEGIN
  UPDATE public.profiles
  SET role = 'maintenance'
  WHERE email = 'maintenance@schoolfix.com';

  GET DIAGNOSTICS affected = ROW_COUNT;

  IF affected = 0 THEN
    RAISE WARNING
      'No profile for maintenance@schoolfix.com - its role was NOT granted. Create the user in Authentication > Users (Auto Confirm User ON), then re-run this script.';
  END IF;
END
$$;

-- -----------------------------------------------------------------------------
-- Verification - expect exactly two rows with these roles
-- -----------------------------------------------------------------------------
SELECT email, full_name, role, created_at
FROM public.profiles
WHERE role IN ('admin', 'maintenance')
ORDER BY role;

-- Sanity check: no profile should hold a privileged role that nobody expected.
SELECT role, count(*) AS users
FROM public.profiles
GROUP BY role
ORDER BY role;
