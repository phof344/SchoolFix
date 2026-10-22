# Roadmap: Completion Checklist

Source: `leftoff/03_WHERE_WE_LEFT_OFF.md` sections 4 and 5 (housekeeping lines 96-107,
recommended features lines 111-138) and the infrastructure note in section 6, step 4
(lines 84-92).

Status snapshot: October 2026. Legend: `[x]` done in the working tree, `[ ]` not done,
`[~]` done but needs a decision or an environment action.

> **Deploy order:** apply the database migration before deploying application code.
> The new pages and triggers reference tables, functions, and columns that do not exist
> until the migration runs. Never run `supabase/schema.sql` or `parts/01-tables.sql` on
> production - they delete data.

---

## Stage 1 - Housekeeping

### 1.1 Remove dead code

- [x] Delete `components/charts/TicketCharts.tsx`
- [x] Delete `getAdminStats` from `lib/utils/admin.ts`
- [x] Delete the placeholder `/admin/seed` page and `lib/utils/seed.ts`
- [x] Confirm no imports remain and the build passes

Acceptance: `npx tsc --noEmit`, `npm run lint`, and `npm run build` pass with the files
gone. **Met.**

### 1.2 Fix the `AssignTicketModal` effect warning

- [x] Create the Supabase client inside `useEffect`
- [x] Guard state updates with an `active` flag and clean up
- [x] `npm run lint` reports no warnings

Acceptance: no `react-hooks/exhaustive-deps` warning. **Met.**

### 1.3 Align password rules

- [x] Registration minimum raised from 6 to 8 characters
- [x] Client validation, error copy, and the register hint all use 8
- [x] Matches the change-password page requirement

Acceptance: registering with a 7-character password fails on both client and server.
**Met.**

### 1.4 Remaining housekeeping (not part of this pass)

- [ ] Archive or delete the stale root docs (`USER_MANUAL.md`, `PAGES_TO_CREATE.md`,
      `PROGRESS.md`, `PROJECT_ANALYSIS.md`, `TESTING_REPORT.md`, `UI_UX_ROADMAP*.md`,
      `roadmap.md`, `verification roadmap.md`)
- [x] Refresh `README.md` (live URL, setup, tests, documentation links)
- [ ] Delete local branches `old-history` and `backup-before-cleanup` when no longer needed
- [ ] Keep the old Supabase test project for testing only, never for real data

---

## Stage 2 - Authentication and onboarding

### 2.1 Forgot / reset password

- [x] "Forgot password?" link on `app/login/page.tsx`
- [x] `app/forgot-password/page.tsx` sends a Supabase recovery email
- [x] `app/account/reset/page.tsx` lets the user set a new password
- [x] Middleware allows `/account/reset` even when `must_change_password` is set
- [ ] Verify the Supabase Auth redirect URL includes
      `https://school-fix-eight.vercel.app/**`
- [ ] Verify the production sender (built-in email is rate-limited; custom SMTP is better)

Acceptance: a real recovery email arrives, the link opens `/account/reset`, and the new
password works. **Code complete; environment verification pending.**

### 2.2 Restrict signups to school email domains

- [x] `allowed_email_domains` table with anon `SELECT` and admin management policies
- [x] `handle_new_user()` rejects domains that are not allowlisted
- [x] Register form validates the domain and shows the allowed list
- [~] Allowlist ships empty, so every domain is currently accepted

Decision: "allow all for now." To enforce, insert rows:

```sql
insert into allowed_email_domains (domain) values ('school.edu');
```

Acceptance: with at least one row present, registering from another domain fails with
`Registration is limited to school email addresses`. **Met.**

---

## Stage 3 - Notifications and status board

### 3.1 In-app notifications

- [x] `notifications` table with per-user RLS
- [x] Triggers for new tickets (admins), assignment, progress step, and completion
- [x] `components/notifications/NotificationBell.tsx` with unread count, mark read, mark all
- [x] Bell integrated into `components/layout/Navbar.tsx`
- [x] Polling refresh (60 seconds)
- [ ] Email notifications (out of scope for now; requires an email provider/webhook)
- [ ] Admin "Needs attention" notifications (not implemented)

Acceptance: a reporter sees a notification when their ticket is claimed, progresses, or
completes; an admin sees a notification for a new ticket. **In-app scope met.**

### 3.2 School status board

- [x] `get_public_board()` exposes only category, general area, status, age, me-too count
- [x] Signed-in-only `app/board/page.tsx` and `app/board/layout.tsx`
- [x] "Me too" toggle backed by `ticket_me_too` with RLS
- [x] Sensitive details excluded (no photos, descriptions, room detail, or names)
- [x] Admin hide/restore via `tickets.board_hidden`
- [x] Board link in `components/layout/navItems.ts` for every role

Acceptance: signed-out users are redirected to login; signed-in users see open tickets
and can toggle "Me too"; hidden tickets disappear from the board. **Met.**

---

## Stage 4 - Automated tests

### 4.1 Unit tests

- [x] Vitest configured (`vitest.config.ts`, `npm test`)
- [x] `lib/utils/attention.test.ts` - 9 tests
- [x] `lib/utils/progressStep.test.ts` - 4 tests
- [x] `lib/utils/csv.test.ts` - 3 tests
- [x] `lib/utils/storage.test.ts` - 3 tests
- [x] Total: 19 passing

### 4.2 End-to-end tests

- [x] Playwright configured (`playwright.config.ts`, `npm run test:e2e`)
- [x] Smoke tests for login, forgot password, registration hint, and board redirect
- [x] 4 passing on Chromium (after `npx playwright install chromium`)
- [ ] Full flow test: submit -> claim -> progress step -> complete
- [ ] Test against a non-production Supabase project only

### 4.3 SQL behaviour tests

- [x] Structural schema verification (`npm run check:sql`)
- [ ] Recreate the 19 SQL behaviour tests under `supabase/checks/`
- [ ] Cover RLS boundaries, `handle_new_user()` domain rejection, notification triggers,
      "Me too" uniqueness, and board visibility

Acceptance: `npm test`, `npm run test:e2e`, and the SQL behaviour script all pass.
**Unit and smoke tests met; SQL behaviour tests pending.**

---

## Stage 5 - Photo housekeeping

- [x] `PhotoUpload` only compresses and previews; it no longer uploads
- [x] `TicketForm` uploads on submit and removes the file if the ticket insert fails
- [x] Admin deletion removes the ticket photo (`deleteTicketWithPhoto`)
- [x] `storagePathFromPublicUrl` helper for safe path extraction
- [x] Bucket limits: 5 MB, JPEG/PNG/WebP
- [ ] Confirm the storage policy exists in the local dev project
      (`parts/05-grants-bucket.sql`)

Acceptance: abandoning the form leaves no file; deleting a ticket removes its photo.
**Met; local storage policy still to verify.**

---

## Stage 6 - Admin quality of life

- [x] Edit ticket category, location, and description (`EditTicketModal`)
- [x] Edit writes a timeline note and revalidates the ticket list
- [x] Bulk actions: assign, mark completed, delete (`AdminTicketsList`)
- [x] Select-all for the current page and a selected-count toolbar
- [x] Per-worker workload table (active, completed, total)
- [x] Analytics by worker and average time per step
- [x] Hide/show tickets on the status board

Acceptance: an admin can edit a ticket, act on several tickets at once, and see workload
and time-in-step without leaving analytics. **Met.**

---

## Stage 7 - Infrastructure and deployment (blocking)

These are SQL/config actions, not application features. Do them before deploying code
that depends on the new schema.

- [x] Apply `supabase/migrations/2026-10-board-notifications.sql` to production
      (`schoolfix-production`, applied October 2026)
- [x] Confirm `notifications`, `ticket_me_too`, `allowed_email_domains`, and
      `tickets.board_hidden` now exist in production
- [x] Confirm the new trigger and helper functions exist in production
- [ ] Rebuild the local dev Supabase project and apply `parts/01` through `parts/06`
      in order (blocked: `.env.local` points at a Supabase project that no longer
      resolves; do not point it at production)
- [ ] Apply `parts/05-grants-bucket.sql` so photo uploads and deletions work locally
- [x] Confirm the production `ticket-photos` bucket limits: 5 MB, JPEG/PNG/WebP
- [x] Confirm admins can delete any `ticket-photos` object (storage RLS policy)
- [x] Verify `get_public_board()` returns rows (4 open tickets at migration time)
- [x] Verify `allowed_email_domains` is empty, so all domains are currently allowed
- [x] Verify notification triggers exist on `tickets` insert/update and
      `ticket_updates` insert
- [x] Confirm the production Auth redirect allow list includes
      `https://school-fix-eight.vercel.app/**`
- [x] Revoke anon execute on `get_public_board()` and `is_ticket_on_board()`, keeping
      the board signed-in-only
- [ ] Deploy the application only after the migration succeeds (migration is done;
      code has not been pushed yet)

### Stage 7 completion log (2026-10-22)

Target: Supabase project `schoolfix-production` (`arctsetklsfyacblxkgg`).

- Pre-migration counts: 6 tickets, 4 profiles, 4 auth users, 7 ticket updates.
- Captured the previous `handle_new_user()` definition for rollback reference.
- Applied `supabase/migrations/2026-10-board-notifications.sql`.
- Applied a hardening follow-up: `REVOKE EXECUTE` on `get_public_board()` and
  `is_ticket_on_board()` from `PUBLIC, anon` (new functions default to public execute).
- Verified `anon` can no longer execute either board function; `authenticated` still can.
- Verified the board returns 4 rows, `allowed_email_domains` is empty, and notification
  tables start empty.
- Auth configuration: `uri_allow_list` includes the live URL; `site_url` is the older
  `school-fix-alchemist-user.vercel.app` alias. SMTP is not configured and email
  autoconfirm is on.
- Post-audit hardening re-applied (2026-10-22): admins can delete any ticket photo,
  allowlist comparison lowercases stored domains, and system edit-history rows no
  longer generate "new comment" notifications.
- Verified the storage policy exists, `anon` still cannot call the board functions,
  and both new function definitions are live.

Note: the project has no `supabase_migrations.schema_migrations` table, so this
migration was applied through the Supabase Management API rather than `supabase db push`.
The migration is additive and re-runnable.

### Deploy order

1. Back up the production database.
2. Run the migration in the Supabase SQL editor and confirm no errors.
3. Smoke-test the board, notifications, registration, and photo deletion on production.
4. Push application code and let Vercel deploy.
5. If the deploy breaks, promote the previous Vercel deployment.

### Rollback notes

The migration is additive and re-runnable. If part of it fails, read the error and re-run
after fixing; do not drop tables that already contain notifications or me-too rows.

---

## Quality gate

Run before every push:

```powershell
npx tsc --noEmit
npm run lint
npm test
npm run check:sql
npm run build
```

Run when a browser and a non-production Supabase project are available:

```powershell
npm run test:e2e
```

Visual check: light and dark mode, phone and desktop widths.

---

## Open items summary

| Item | Status | Action |
|---|---|---|
| Dead code, effect warning, 8+ passwords | Done | None |
| Forgot/reset password | Code done | Verify Auth redirect URL and sender |
| Domain allowlist | Code done | Insert domains to enforce |
| In-app notifications | Done | Email and "Needs attention" are optional follow-ups |
| Status board with "Me too" | Done | None |
| Unit and Playwright smoke tests | Done | Add the full submit-to-complete flow |
| SQL behaviour tests | Pending | Recreate under `supabase/checks/` |
| Photo housekeeping | Done | Verify local storage policy |
| Admin QoL | Done | None |
| Production migration and auth config | Done | Code still needs to be pushed/deployed |
| Local dev Supabase project | Blocked | `.env.local` points to a deleted project; create/link a dev project (never production) |
| Stale root docs and old branches | Pending | Archive/delete |
