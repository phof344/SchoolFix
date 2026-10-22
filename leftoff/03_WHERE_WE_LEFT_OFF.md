# SchoolFix — Where We Left Off & What To Do Next

*Written 2026-10-20 as a hand-over note. Read this first when resuming work.*

---

## 1. Current status in one paragraph

SchoolFix is **built, deployed and live** at <https://school-fix-eight.vercel.app>, running from the
`main` branch of <https://github.com/alchemistUser/SchoolFix> on Vercel, with a fresh, fully set-up
production Supabase project (`schoolfix-production`, ref `arctsetklsfyacblxkgg`). The production
database passed every setup check (tables 3, policies 13, indexes 12, RLS on 3; progress function,
comment rule, photo upload rule, photo bucket and an admin account all present). The live site's
configuration was verified (correct Supabase address, valid publishable key, email sign-up on,
confirm-email off, server region Singapore). The owner has signed in as admin and reports that
registering a student, submitting a ticket with a photo, commenting, the profile page, the admin
dashboard and the Users page all work. **What remains is finishing the live test of the maintenance
workflow, a short go-live safety checklist, some housekeeping, and then new features.**

---

## 2. What is finished

| Area | State | Plan / record |
|---|---|---|
| Core app (report, track, maintenance, admin, analytics) | ✅ Done | `roadmap.md`, older `ROADMAP_*` |
| First UI redesign | ✅ Done | `ROADMAP_UI_UX_REDESIGN.md` |
| Ticket detail redesign + admin drawer + comments | ✅ Done | `ROADMAP_TICKET_DETAIL_REDESIGN.md`, `ROADMAP_ADMIN_TICKET_DRAWER.md` |
| App-wide UI/UX polish (8 stages) | ✅ Done | `ROADMAP_UI_UX_POLISH.md` |
| Shared maintenance queue (claim with Start work) | ✅ Done | — |
| Admin Update status (all statuses), correct attribution | ✅ Done | — |
| Photo upload fix (storage policy) + client-side compression | ✅ Done | — |
| Photos shown uncropped + full-screen viewer | ✅ Done | — |
| Account system (admin-issued maintenance accounts, forced password change, change password) | ✅ Done | — |
| Maintenance progress steps (DB, posting, display, smarter Needs attention, step filters) | ✅ Done | `ROADMAP_PROGRESS_STEPS.md` |
| GitHub repo on own account, clean history | ✅ Done | `ROADMAP_DEPLOY_VERCEL.md` Stage 1 |
| Production Supabase (Stages 2–3) | ✅ Done | `ROADMAP_DEPLOY_VERCEL.md` |
| Vercel deployment + configuration (Stages 4–5) | ✅ Done | `ROADMAP_DEPLOY_VERCEL.md` |
| Live testing — student + admin parts (6.1–6.7) | ✅ Reported working by owner | `ROADMAP_DEPLOY_VERCEL.md` Stage 6 |
| Documentation: overview, system docs, user manual | ✅ Done | `PROJECT_OVERVIEW.md`, `leftoff/` |

---

## 3. Do these next — in this order

### Step 1 — Finish the live test of the maintenance workflow (≈ 10 min)
Not yet confirmed on the live site. Use a private window and the **Test Worker** account created in
test 6.7 (`ROADMAP_DEPLOY_VERCEL.md`, Stage 6):
- [ ] **6.8** Sign in with the temporary password → forced to **Choose your password** → set it.
- [ ] **6.9** Dashboard shows the student's ticket under **Open tickets** → open it → **Start work**.
- [ ] **6.10** **Post update**: Inspected → Parts ordered (with a date) → Waiting / on hold (with a reason).
- [ ] **6.11** **Mark completed**.
- [ ] **6.12** As the student: ticket shows **Completed** with every step and comment in Activity.
- [ ] **6.13** Open the site on a real phone; take a photo with the camera when submitting.

If "Progress updates aren't set up yet" appears here, production is missing the function — but the
health check said it exists, so report the exact message.

### Step 2 — Go-live safety checklist (≈ 20 min) — `ROADMAP_DEPLOY_VERCEL.md` Stage 7
- [ ] Turn on **two-factor authentication** for the GitHub, Vercel and Supabase accounts.
- [ ] Delete the test accounts (Test Student, Test Worker) in Supabase → Authentication → Users.
- [ ] Create the real maintenance accounts (Users → Add maintenance account).
- [ ] Record which **Supabase region** production uses (shown on the project home page) and confirm it
      is near Vercel's `sin1`; add it to `leftoff/01_SYSTEM_DOCUMENTATION.md` §10.
- [ ] Decide on a backup routine (All tickets → Export CSV, monthly at minimum).
- [ ] Note the free-plan risks for the school (Supabase pauses after ~1 week idle; Vercel Hobby is for
      non-commercial use) and decide whether to move to paid plans if the school adopts it officially.
- [ ] Write a one-paragraph "who owns what" note (site URL, admin, who holds the GitHub / Vercel /
      Supabase accounts).

### Step 3 — Commit the documentation (≈ 2 min)
`PROJECT_OVERVIEW.md` and the `leftoff/` folder exist only on this PC.
```bash
git add PROJECT_OVERVIEW.md leftoff
```
```bash
git commit -m "Docs: project overview, system documentation, user manual, hand-over note"
```
```bash
git push
```
(A push triggers a harmless Vercel redeploy.)

### Step 4 — Fix the local development database (only if you'll develop locally)
`.env.local` points to the **test** Supabase project (ref `kgzziecpaauzvzcyfmdn`), which was never
given the progress-steps migration (`progress function = false`). Either:
- run `supabase/migrations/2026-10-progress-steps.sql` in the **test** project's SQL Editor, then
  `NOTIFY pgrst, 'reload schema';`, **or**
- create a new clean dev project from `supabase/parts/00–06` and point `.env.local` at it.

Also make sure the test project has the storage upload policy (re-run `parts/05-grants-bucket.sql`
there if photo uploads fail locally). **Never** point `.env.local` at production.

---

## 4. Housekeeping backlog (small, low risk)

> **Status (Oct 2026):** unused chart/seed code removed, the `AssignTicketModal` lint
> warning is fixed, registration now requires 8+ characters, and the README is
> refreshed. Archiving the old root docs is still pending.

| Item | Why | Suggested action |
|---|---|---|
| Old docs in the project root (`USER_MANUAL.md`, `FEATURES.md`, `PAGES_TO_CREATE.md`, `PROGRESS.md`, `PROJECT_ANALYSIS.md`, `TESTING_REPORT.md`, `UI_UX_ROADMAP*.md`, `roadmap.md`, `verification roadmap.md`) | Written before the redesigns; partly out of date. The old `USER_MANUAL.md` is superseded by `leftoff/02_USER_MANUAL.md` | Move them to `docs/archive/` or delete; keep `README.md` and update it to link to `PROJECT_OVERVIEW.md` and `leftoff/` |
| `README.md` | Still describes the original setup (demo accounts, older features) | Refresh: live URL, link to the three `leftoff` docs and `ROADMAP_DEPLOY_VERCEL.md` |
| Unused code: `components/charts/TicketCharts.tsx`, `getAdminStats` in `lib/utils/admin.ts`, placeholder page `/admin/seed` | Dead code / confusing | Remove (or make `/admin/seed` admin-dev only) |
| Lint warning in `components/admin/AssignTicketModal.tsx` (useEffect dependency) | Only remaining lint warning | Create the Supabase client inside the effect |
| Password length mismatch: register needs 6+, change-password needs 8+ | Inconsistent | Make registration require 8+ too |
| Local git branches `old-history`, `backup-before-cleanup` | Contain 1.9 GB files in history | **Never push them.** Delete when no longer needed: `git branch -D old-history backup-before-cleanup` |
| Root `.claude/launch.json` | Dev preview config only | Harmless; keep or remove |
| Old Supabase test project | Contains demo accounts with published passwords (`admin123`) | Keep for testing only; never use for real data |

---

## 5. Recommended next features (prioritised)

> **Status (Oct 2026):** all seven items below are implemented. Notifications are in-app
> only (no email provider); the signup domain allowlist ships empty, which allows every
> domain until rows are added to `allowed_email_domains`. Unit tests live next to the
> utilities (`lib/utils/*.test.ts`), browser smoke tests in `e2e/`, and schema checks in
> `supabase/checks/`.

Each should get its own `ROADMAP_*.md` (stages → small phases → acceptance checks → quality gate),
following the pattern of the existing roadmaps.

1. **Forgot / reset password (high priority).** A "Forgot password?" link on the login page that sends
   a Supabase recovery email, and a `/account/reset` page to set a new one. Requires configuring
   Supabase Auth email (the built-in sender is rate-limited; a custom SMTP sender is better) and the
   redirect URL `https://school-fix-eight.vercel.app/**` (already set). Removes the need for the SQL reset.
2. **Verify who signs up (high).** Either restrict registration to the school's email domain (check in
   the form *and* in `handle_new_user()`), or turn **Confirm email** back on with a working email
   sender and change the register success message accordingly.
3. **Notifications (medium).** Email (or in-app) notice to the reporter when their ticket is claimed,
   gets a progress step, or is completed; email to admins for "Needs attention" items. Needs an email
   provider and probably a Supabase database webhook or Edge Function.
4. **School status board (medium).** The safer alternative to the rejected social-feed idea: a
   signed-in-only page listing open issues as *category · general area · status · age* (no photos,
   descriptions or names), a one-tap **"Me too"** to reduce duplicate reports, sensitive categories
   hidden, admin can hide any item. Needs a small DB addition (me-too counts) and RLS-safe view.
5. **Automated tests (medium).** Turn the manual checks into repeatable tests: the 19 SQL behaviour
   tests (they exist as a script used during development — recreate under `supabase/checks/`), unit
   tests for `attention.ts`, `progressStep.ts`, `compressImage.ts`, and a few end-to-end browser tests
   (Playwright) for submit → claim → step → complete.
6. **Photo housekeeping (low).** Upload only on Submit (avoid orphan files when a photo is replaced or
   the form abandoned) and delete a ticket's photo when an admin deletes the ticket; optional bucket
   size/type limits in Supabase.
7. **Admin quality of life (low).** Edit a ticket's category/location/description; bulk actions;
   per-worker workload view; analytics by worker and time-in-step.

---

## 6. How to resume work safely

1. `git pull` (in case anything changed), `npm install`, `npm run dev`.
2. Plan the change in a roadmap; implement one phase at a time.
3. Quality gate before every push: `npx tsc --noEmit`, `npm run lint`, `npm test`,
   `npm run check:sql`, `npm run build`, and a visual check (light/dark, phone/desktop).
   Run `npm run test:e2e` when the app and a non-production Supabase project are available.
4. **Database changes:** edit `supabase/schema.sql` **and** the matching `supabase/parts/*.sql`
   identically, write an additive, re-runnable file in `supabase/migrations/`, run `npm run check:sql`,
   test locally, run the migration on production **before** pushing the code that needs it.
5. Push to `main` → Vercel deploys in ~2 minutes → check the live site. If it breaks: Vercel →
   Deployments → previous deployment → **Promote to Production**.
6. Never run `supabase/schema.sql` or `parts/01-tables.sql` on production — they delete all data.

## 7. Key references

| Need | File |
|---|---|
| What the system is and how it works | `leftoff/01_SYSTEM_DOCUMENTATION.md` |
| How to use it (all roles) | `leftoff/02_USER_MANUAL.md` |
| Readable project summary | `PROJECT_OVERVIEW.md` |
| Deploying, updating, troubleshooting | `ROADMAP_DEPLOY_VERCEL.md` |
| Database setup / migrations | `supabase/README.md`, `supabase/schema.sql`, `supabase/migrations/` |
| Feature histories | `ROADMAP_*.md` |
