# Supabase setup (Phase 5)

The schema and seed scripts live here instead of only inside `roadmap.md`, so they
can be reviewed, diffed, and re-run.

| File | What it does |
|---|---|
| `parts/00-preflight.sql` | Read-only check that you are on a Supabase project database |
| `parts/01-tables.sql` … `parts/05-grants-bucket.sql` | The schema, split into five small files |
| `parts/06-verify.sql` | Read-only check that reports the four counts |
| `schema.sql` | The same schema as one file — the source of truth |
| `checks/verify-sql.mjs` | Static checks; run via `npm run check:sql` |
| `seed.sql` | Grants `admin` / `maintenance` roles to the two demo accounts |

## Setup order

Order matters: the schema must run before `seed.sql`, and both must run before
you try to log in.

### Step 1 — create the project

1. Create a project at [supabase.com](https://supabase.com).
2. **Authentication → Providers → Email → disable "Confirm email".** Without this,
   new accounts cannot sign in until the email is confirmed, which breaks Phase 6.

### Step 2 — run the schema

Use **SQL Editor → New query → Run** once per file, in this order:

| # | File | Expect |
|---|---|---|
| 0 | `parts/00-preflight.sql` | `PREFLIGHT PASSED`, then a one-row report |
| 1 | `parts/01-tables.sql` | 3 tables and 12 indexes |
| 2 | `parts/02-functions.sql` | 8 functions |
| 3 | `parts/03-rls.sql` | RLS on 3 tables, 13 policies |
| 4 | `parts/04-triggers.sql` | 6 triggers |
| 5 | `parts/05-grants-bucket.sql` | privileges applied, `ticket-photos` created |
| 6 | `parts/06-verify.sql` | `tables 3`, `policies 13`, `indexes 12`, `rls_enabled 3` |

Each file is wrapped in its own transaction, is safe to run twice, and refuses to
run out of order with a message naming the part you are missing. Stop at the first
red result and fix that one before continuing.

**Why the parts exist.** Running `schema.sql` as a single ~17 KB paste is easy to
get subtly wrong, and a paste that stops halfway produces errors that point at the
wrong thing. The files in `parts/` are generated from `schema.sql` and verified to
contain exactly the same statements, so either route builds the same schema.

**After editing `schema.sql`**, regenerate the parts and run `npm run check:sql`.
That check fails if a part is out of sync, if a statement reads a table that is
created later in the file, or if a `DROP TRIGGER`/`DROP POLICY` names a table that
does not exist yet — the two mistakes that are invisible until they run against a
real database.

> ### A trap worth knowing about
>
> An earlier version of `schema.sql` dropped four triggers by name *before*
> creating the tables. `IF EXISTS` covers the trigger name rather than the table,
> so the statement referenced a table that was not there yet, and on a brand new
> project the whole transaction aborted with
> `ERROR: 42P01: relation "public.profiles" does not exist`.
>
> PostgreSQL 18 only emits a notice for this, which is why it could pass a local
> test run and fail on a Supabase project.
>
> **This is fixed.** The trigger drops now sit in section 5, after the tables
> exist, where they belong — and they are load-bearing there, because `CREATE
> TRIGGER` has no `IF NOT EXISTS`. The statements were redundant in section 0,
> where `DROP TABLE ... CASCADE` had already removed every trigger on those
> tables. Both routes now apply cleanly to an empty database.

### Step 3 — create the demo users

3. Create the two demo users in **Authentication → Users → Add user**, leaving
   *Auto Confirm User* on:
   - `admin@schoolfix.com` / `admin123`
   - `maintenance@schoolfix.com` / `maint123`

   Leave **User Metadata empty**. Roles come from the `profiles` table, and
   metadata is ignored by design.

### Step 4 — grant their roles

4. Run `seed.sql`. No warnings means both profiles were found.

### Step 5 — point the app at the project

5. **Project Settings → API Keys** → copy two things into `.env.local`:

   | `.env.local` | Where it comes from |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the **Project URL** field at the top of that page, e.g. `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the **Publishable key** (`sb_publishable_...`) named `default` |

   Supabase renamed the anon key to *Publishable key*. Projects still on the old
   keys show an `anon` JWT under the **Legacy anon, service_role API keys** tab —
   either one works, so use whichever your dashboard offers.

   **Do not use the secret key** (`sb_secret_...`). It bypasses row level security
   entirely, and in a `NEXT_PUBLIC_` variable it would be delivered to every
   visitor's browser. Nothing in this app needs it: both `lib/supabase/client.ts`
   and `lib/supabase/server.ts` authenticate with the key above.

   The region shown in Project Settings does not affect the Project URL.

   Then restart `npm run dev`, because `NEXT_PUBLIC_*` values are inlined when the
   dev server starts — editing the file without a restart changes nothing.

   `.env.local` is already covered by `.gitignore` (`.env*.local`), so the key
   cannot be committed by accident.

   **If you see `Missing environment variable: NEXT_PUBLIC_SUPABASE_URL`** (or the
   `ANON_KEY` equivalent), it means the value is absent or blank, and the most
   likely cause is a typo in the Project URL rather than a missing step.

### If a script fails

**`ERROR: 42P01: relation "public.profiles" does not exist`** almost never means
the schema is wrong. It means the `auth` schema is missing from the database you
are connected to — the usual cause is running the SQL somewhere other than the
project's own SQL Editor, or against a different project. Run
`parts/00-preflight.sql` first and it will say so in plain words instead of
leaving you to guess.

Every part runs inside a transaction, so a failed run is rolled back in full and
leaves no half-built schema behind. Two consequences:

- **Only the first `ERROR` matters.** Everything after it reads
  `current transaction is aborted, commands ignored until end of transaction
  block`. That is noise, not additional problems.
- You do not need to clean up by hand before re-running the fixed part.

## Starting over

Nothing here is worth keeping yet, so a clean reset is cheap. `schema.sql` drops
and recreates the tables, so re-running it wipes existing tickets and profiles.

**Reset inside the existing project** (keeps your Project URL and keys, ~2 min):

1. **Authentication → Users** → delete `admin@schoolfix.com` and
   `maintenance@schoolfix.com`. Do this *before* re-running the schema, otherwise
   the accounts survive without profiles and `seed.sql` will warn.
2. Run `parts/01-tables.sql` again from a **new** SQL Editor query. This drops and
   recreates the three tables; there is no need to delete the bucket by hand,
   because part 5 recreates it.
3. Recreate the two users, then run `seed.sql`.

**Start a brand new project** (guaranteed clean state, ~5 min): delete the
project in Supabase → Project Settings, create a new one, then repeat steps 2-7
above. You will need new keys in `.env.local` and another `npm run dev` restart.

## Changes from the roadmap's version

The roadmap's SQL parses cleanly — it was verified statement by statement against
the PostgreSQL parser. The problems below are behavioural, so a syntax check does
not catch them.

### 1. Signup could grant itself the `admin` role

The original trigger copied the role straight out of `raw_user_meta_data`, which
is supplied by whoever is signing up. Posting `{"role": "admin"}` to the auth
endpoint would have created an admin account.

`handle_new_user()` now clamps the requested role to `student`, `teacher`, or
`staff`. `maintenance` and `admin` are granted afterwards through `seed.sql`,
which needs SQL access to run.

### 2. A user could rewrite their own role

RLS is row-level only, so `"Users can update own profile"` also permitted changing
the `role` column on that same row — `UPDATE profiles SET role = 'admin'` where
`id = auth.uid()` was enough. The `on_profiles_role_guard` trigger now rejects any
role change unless `public.is_admin()` is already true. Phase 30's admin role
picker keeps working.

### 3. The admin policies on `profiles` recursed infinitely

```sql
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));
```

A policy on a table that reads that same table re-applies RLS to the inner read,
and PostgreSQL aborts the query with *infinite recursion detected in policy*.
Because these sit on `profiles`, which every other policy joins against, it would
have taken down profile lookups and ticket reads across the whole app.

Replaced with `public.is_admin()` and `public.is_maintenance_or_admin()`:
`SECURITY DEFINER` functions that bypass RLS for the inner lookup, so recursion
stops. `auth.uid()` still returns the caller's own subject, so they stay
caller-specific and safe to expose.

### 4. Reporters could complete and reassign their own tickets

`"Users can update own tickets"` is row-level, so a student could set
`status = 'completed'`, `assigned_to = <anyone>`, or backdate `completed_at` on
their own ticket.

`on_tickets_column_guard` now restricts reporters to cancelling a ticket while it
is still `pending` — matching the Cancel button in Phase 22 — and leaves status,
assignment, and `completed_at` to maintenance and admins.

### 5. `completed_at` is now guaranteed

Nothing in the original schema populated it automatically, so Phase 31's average
resolution time would have been computed from mostly `NULL` values. The same
trigger stamps `NOW()` on any transition into `completed`.

### 6. Smaller fixes

- `updated_at` had a `DEFAULT` but no trigger, so it never changed after insert.
  Two `BEFORE UPDATE` triggers now maintain it.
- `ticket_updates.old_status` / `new_status` were unconstrained `TEXT`, free to
  hold values outside the five statuses. Both now have `CHECK` constraints
  matching the TypeScript union.
- `ticket_updates.ticket_id` had no index despite being read by every timeline
  query and by its own RLS policy. Added, along with `tickets.completed_at`,
  `ticket_updates.created_at`, and `profiles.role`.
- The timeline policy compared `WHERE id = ticket_id` unqualified, relying on
  Postgres falling through to the outer table. It worked, but it is now written
  as `tickets.id = ticket_updates.ticket_id`.
- Every `UPDATE` policy got an explicit `WITH CHECK`, which was previously
  inherited from `USING`.
- Added explicit `GRANT`s rather than depending on Supabase's default privileges.

## Updating an existing database (migrations)

`schema.sql` and `parts/01-tables.sql` **drop and recreate the tables**, which deletes all
data. To add a later feature to a project that already has data, run the matching file in
`supabase/migrations/` instead. Each one only adds what is missing and is safe to run twice.

| File | Adds |
|---|---|
| `migrations/2026-10-progress-steps.sql` | Progress steps for maintenance (columns on `tickets` and `ticket_updates`, `post_progress_step()`, `clear_progress_step()` trigger, step-aware insert policies) |

## Note on the storage bucket

`schema.sql` creates `ticket-photos` as a **public** bucket, per the roadmap. That
means anyone holding a photo URL can fetch it, and photo paths are
`{user_id}/{timestamp}_{filename}` — the UUID prefix makes them impractical to
guess but not secret.

A public bucket only makes files **readable** by URL. Uploads still pass through
RLS on `storage.objects`, so `05-grants-bucket.sql` also creates an INSERT policy
limited to the uploader's own `{user_id}/` folder (and a matching DELETE policy).
Without it, every photo upload fails with *new row violates row-level security
policy*.

For a real deployment, make the bucket private and add a read policy instead:

```sql
UPDATE storage.buckets SET public = false WHERE id = 'ticket-photos';

CREATE POLICY "Anyone can read ticket photos" ON storage.objects
  FOR SELECT USING (bucket_id = 'ticket-photos');

CREATE POLICY "Authenticated users can upload ticket photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ticket-photos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can delete their own ticket photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'ticket-photos' AND (storage.foldername(name))[1] = auth.uid()::text);
```

That requires signed URLs, so `photo_url` would store a path rather than a URL and
Phase 17 / Phase 22 would need to request a signed URL before rendering.

## Verification

After running `parts/06-verify.sql` (or the query at the end of `schema.sql`), the
result should be:

```
tables        3
policies     11
indexes      12
rls_enabled   3
```

`indexes` is 12, not 8: the query counts every index on the schema, which is the 8
created explicitly plus 3 primary keys plus the unique constraint on
`profiles.email`.

Confirm the guards actually hold by signing up through the app, then running:

```sql
-- As the signed-up student, this should raise
-- "Only an administrator can change a user role"
UPDATE public.profiles SET role = 'admin' WHERE id = auth.uid();
```
