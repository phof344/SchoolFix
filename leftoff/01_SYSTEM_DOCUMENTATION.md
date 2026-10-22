# SchoolFix — System Documentation (current state)

*Snapshot date: 2026-10-20. Describes the system exactly as it is deployed now.*

| | |
|---|---|
| **Live site** | <https://school-fix-eight.vercel.app> |
| **Source code** | <https://github.com/alchemistUser/SchoolFix> (branch `main`, private) |
| **Hosting** | Vercel (Hobby plan), server functions in Singapore (`sin1`) |
| **Database / auth / storage** | Supabase project `schoolfix-production` (ref `arctsetklsfyacblxkgg`), free plan |
| **Team** | Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy |
| **Course** | IS 005 — Introduction to Project Management |

---

## 1. Purpose and scope

SchoolFix is a web application that lets students, teachers and staff report maintenance problems
in a school (with a photo), lets maintenance staff pick up and work through those reports with
visible progress updates, and gives administrators an overview of everything that is open, stuck
or finished. It replaces informal reporting (word of mouth, paper, chat) with one accountable
system where every ticket has an owner, a status and a full history.

## 2. Users and roles

| Role | How the account is created | Main area | Can do |
|---|---|---|---|
| `student`, `teacher`, `staff` ("reporters") | Self-registration on `/register` | `/dashboard`, `/tickets/*` | Submit tickets, view **their own** tickets, comment, cancel while Pending, edit own name/password/theme |
| `maintenance` | **Only by an admin** (Users → Add maintenance account) | `/maintenance/*` | See the open queue + own tickets, claim (Start work), post progress steps, complete, comment |
| `admin` | Promoted with SQL (or by another admin on the Users page) | `/admin/*` | Everything: all tickets, assign, any status, delete, progress steps, users & roles, create maintenance accounts, analytics, CSV export |

Role is stored in `public.profiles.role`. Self-registration can only produce reporter roles; the
database forces anything else to `student`. Only an admin can change a role.

## 3. Ticket model and lifecycle

**Categories:** `electrical`, `plumbing`, `furniture`, `ac` (Air Conditioning), `it_equipment`
(IT Equipment), `other`.

**Statuses:**

```
pending ──(claim: Start work)──────────────▶ in_progress ──(Mark completed)──▶ completed
   │  └─(admin assigns)──▶ assigned ──(Start work / first progress step)──▶ in_progress
   │                           └───────────────(Mark completed)─────────────────▶ completed
   └─(reporter cancels while pending, or admin)──▶ cancelled
```

- **Shared queue:** a `pending` ticket with no assignee is visible to *every* maintenance worker.
  The first to press **Start work** (or **Mark completed**) claims it. The claim is a conditional
  update (`assigned_to IS NULL AND status = 'pending'`), so two workers can never both claim it.
- **Mark completed** is available from any active state (open queue, assigned, in progress).
  `completed_at` is set automatically by the database.
- **Admins** can set any status from the Update status dialog: moving to *Pending* removes the
  assignee; *Assigned*/*In Progress* require an assignee; leaving *Completed* clears `completed_at`.
- **Reporters** may only cancel, and only while the ticket is `pending`.

**Progress steps** (only while `in_progress`; posted by the assignee or an admin, in any order,
repeatable):

| Step | Extra data | Shown as |
|---|---|---|
| `inspected` | optional note | "inspected the problem" |
| `parts_ordered` | optional expected-arrival date | "ordered parts · expected Oct 20" |
| `on_hold` | **required** reason (note) | "put this on hold" + reason |
| `scheduled` | **required** date & time | "scheduled the repair for Oct 18, 3:30 PM" |

Posting a step on an `assigned` ticket automatically moves it to `in_progress` (recording a
"started work" entry first). The current step is cleared automatically when the ticket leaves
`in_progress`.

**History (`ticket_updates`)** holds three kinds of rows: status changes (`old_status ≠ new_status`),
progress steps (`step` set), and comments (`old_status = new_status`, no step, with a note). The
UI turns them into one timeline, plus a synthetic "Ticket opened" event from `tickets.created_at`.

## 4. Feature inventory (what exists today)

**Public:** landing page (redirects signed-in users to their dashboard), login, register (Student /
Teacher / Staff), branded split-screen auth layout, show/hide password.

**All signed-in users:** role-aware sidebar and mobile bottom bar; user menu (Profile, Theme:
Light/Dark/System, Sign out); profile page (edit name 2–80 chars, change password ≥ 8 chars,
appearance); `/account/password` page; consistent loading skeletons and not-found pages.

**Reporters:** dashboard (greeting, clickable stat cards, recent tickets, empty state); submit form
(category tiles, location, description with live counter 10–1000 chars, optional photo with
in-browser compression, success screen); My tickets (status chips with counts, search, sort, URL-
synced filters); ticket page (header, progress stepper, uncropped photo + full-screen viewer,
description, staff notes, details card, timeline sortable newest/oldest, comment box, Cancel while
pending, copy link / copy ID).

**Maintenance:** dashboard (Open queue count, Assigned to me, In progress, Completed this week;
Open tickets oldest-first; Your active work); Maintenance tickets list (Open/Assigned/In Progress/
Completed chips with counts, step chips when In Progress, search, sort); actions on a ticket:
Start work, Post update, Mark completed; forced password change on first sign-in.

**Admin:** dashboard (stat cards, **Needs attention** panel, On hold card, users & cancelled
counts, recent tickets); All tickets table (photo thumbnails, sticky header, whole-row click opens a
slide-out drawer, status + step chips, category filter, search, sort, CSV export, pagination);
drawer and full page with Assign, Update status, Post update, Delete, comments; Users (role filter,
change role for others, **Add maintenance account** with one-time temporary password); Analytics
(date range 7/30/90 days/all; avg resolution, completed, top category, busiest location; charts over
time, by category, by location).

**Needs attention rules** (`lib/utils/attention.ts`):

| Ticket | Flagged when |
|---|---|
| Pending, unassigned | older than 24 h → "Unclaimed for over a day" |
| Assigned | not updated for 48 h → "Assigned but not started" |
| In progress, step *on hold* | never (counted in the On hold card instead) |
| In progress, *parts ordered* with date | date has passed → "Parts overdue" |
| In progress, *scheduled* | > 24 h past the scheduled time → "Missed schedule" |
| In progress, otherwise | not updated for 72 h → "No update in 3+ days" |

## 5. Technology stack

| Layer | Technology |
|---|---|
| Framework | Next.js **14.2.35** (App Router, server components, server actions, middleware) |
| Language / UI | TypeScript, React 18, Tailwind CSS 3.4 |
| Libraries | `@supabase/supabase-js` 2, `@supabase/auth-helpers-nextjs` 0.15, `lucide-react` (icons), `framer-motion` (motion), `recharts` (charts), `date-fns` (dates), `react-hot-toast` (toasts) |
| Backend | Supabase: PostgreSQL 17, Auth (email + password), Storage (`ticket-photos` bucket) |
| Hosting | Vercel (builds from GitHub `main`, auto-deploy on push) |
| Tooling | ESLint (`next lint`), `tsc`, `npm run check:sql` (custom SQL consistency checker) |

## 6. Architecture

```
Browser ──HTTPS──▶ Vercel (Next.js)
                     ├─ middleware.ts  (every request: session check, role routing, forced password change)
                     ├─ Server components (pages) ──┐
                     ├─ Server actions (create maintenance account) ── uses secret key (server only)
                     └─ Client components ──────────┤
                                                    ▼
                                      Supabase (Auth · Postgres + RLS · Storage)
```

- **Rendering:** most pages are server components that query Supabase with the user's session
  cookie, so a user only ever receives rows that row-level security allows.
- **Client writes** (submit ticket, comments, status changes, progress steps via RPC, photo upload)
  go directly from the browser to Supabase with the public key; the database rules decide what is
  allowed.
- **Middleware** (`middleware.ts`): redirects signed-out users away from `/dashboard`, `/admin`,
  `/maintenance`, `/tickets`; keeps non-admins out of `/admin` and non-maintenance/non-admins out of
  `/maintenance`; sends users with `user_metadata.must_change_password = true` to `/account/password`.
- **Server-only secret:** `lib/supabase/admin.ts` imports `server-only` (build fails if a client
  component imports it) and is used for exactly one call: `auth.admin.createUser` inside
  `app/admin/users/actions.ts`, after verifying the caller is an admin. The new account's role is
  then set using the **admin's own session**, so the role-protection trigger still applies.

### Directory map

```
app/                       one folder per route (page.tsx, layout.tsx, loading.tsx, not-found.tsx)
  page.tsx                 landing          login/ register/       auth pages
  dashboard/               reporter dashboard
  tickets/ my/ submit/ [id]/   reporter tickets
  maintenance/ dashboard/ tickets/ tickets/[id]/
  admin/ dashboard/ tickets/ tickets/[id]/ users/ (actions.ts) analytics/ seed/
  profile/  account/password/
components/
  ui/          Button, ButtonLink, Input, PasswordInput, Textarea, Select, Badge, StatusBadge, Card,
               StatCard, PageHeader, FilterChips, EmptyState, Modal (portal), Drawer, Skeletons, BrandMark
  layout/      MainLayout, Sidebar, MobileNav, Navbar, UserMenu, ThemeProvider, themeScript, navItems, AuthLayout
  tickets/     TicketCard, TicketStatus, ProgressStepLabel, TicketThumbnail, TicketTimeline, PhotoViewer,
               CancelTicketButton, detail/* (TicketDetailView and its parts, CommentComposer, ActionBar…)
  lists/       MyTicketsList, MaintenanceTicketsList, AdminTicketsList, UserManagementList
  maintenance/ MaintenanceActions, StatusUpdateModal (start/complete/claim), PostProgressModal
  admin/       AdminTicketActions, AdminStatusModal, AssignTicketModal, AddMaintenanceAccount,
               TicketDrawer, TicketDetailPanel, TicketActivity, AnalyticsClient, ActivityFeed
  forms/       TicketForm, PhotoUpload       profile/  ProfileNameField, ChangePasswordForm, AppearanceSetting
lib/
  supabase/    client.ts (browser), server.ts (server components), admin.ts (secret key, server-only)
  utils/       status, category, progressStep, attention, compressImage, tickets, admin, auth, names, csv
  types/database.ts     constants/index.ts (roles, ROLE_HOME_ROUTES)
supabase/
  schema.sql            full schema — source of truth (DROPS AND RECREATES TABLES)
  parts/00–06           the same schema split into 7 runnable files
  migrations/           additive, re-runnable updates for existing databases
  checks/verify-sql.mjs consistency checker (npm run check:sql)
  seed.sql              demo roles — development only, never production
```

## 7. Database

### Tables

| Table | Key columns |
|---|---|
| `profiles` | `id` (= auth user id), `email` (unique), `full_name`, `role` (student/teacher/staff/maintenance/admin), timestamps |
| `tickets` | `id`, `reporter_id`, `category`, `location`, `description`, `photo_url`, `status`, `assigned_to`, `notes`, `created_at`, `updated_at`, `completed_at`, `progress_step`, `progress_step_at` |
| `ticket_updates` | `id`, `ticket_id`, `user_id`, `old_status`, `new_status`, `note`, `step`, `step_at`, `created_at` |

**Indexes (8 explicit + 4 automatic = 12):** tickets by reporter, assignee, status, created_at,
completed_at; ticket_updates by ticket and created_at; profiles by role; plus primary keys and the
unique email.

### Row level security — 13 policies on `public`

| Table | Policy | Effect |
|---|---|---|
| profiles | Users can view own profile / Users can update own profile | self only |
| profiles | Admins can view all profiles / Admins can update all profiles | admin |
| tickets | Users can view own tickets | reporter, assignee, maintenance, admin |
| tickets | Users can create tickets | as yourself |
| tickets | Users can update own tickets | reporter (columns limited by trigger) |
| tickets | Maintenance and Admin can update all tickets | maintenance, admin |
| tickets | Admin can delete tickets | admin |
| ticket_updates | Users can view updates for their tickets | reporter, assignee, maintenance, admin |
| ticket_updates | Maintenance and Admin can create updates | maintenance/admin, **no step** |
| ticket_updates | Participants can add comments | reporter/assignee, same status, current status, **no step** |
| ticket_updates | Reporters can log their own cancellation | pending→cancelled by the reporter, **no step** |

Plus 2 storage policies on `storage.objects`: users may **upload** and **delete** only inside their
own `{user_id}/` folder of `ticket-photos`. The bucket is public-read.

### Functions (8) and triggers (6)

| Function | Used by | Purpose |
|---|---|---|
| `is_admin()`, `is_maintenance_or_admin()` | policies | role checks |
| `set_updated_at()` | triggers `on_profiles_updated_at`, `on_tickets_updated_at` | maintain `updated_at` |
| `handle_new_user()` | trigger `on_auth_user_created` (auth.users) | create profile; clamp role to student/teacher/staff |
| `protect_profile_role()` | trigger `on_profiles_role_guard` | only admins (or DB superuser) change roles |
| `protect_ticket_columns()` | trigger `on_tickets_column_guard` | set `completed_at`; reporters may only cancel a pending ticket; non-staff can't touch assignee, completion or progress step |
| `clear_progress_step()` | trigger `on_tickets_step_clear` | clear step when status leaves `in_progress` |
| `post_progress_step(ticket, step, note, at)` | RPC from the app | the only way to post a step: checks assignee/admin, validates, auto-starts assigned tickets, writes ticket + history atomically |

### Schema files

- `supabase/schema.sql` / `parts/00–06` build a **new** database (they drop tables first).
  Verification expects: **tables 3, policies 13, indexes 12, rls_enabled 3**.
- `supabase/migrations/2026-10-progress-steps.sql` updates an **existing** database (additive,
  idempotent). Production was built fresh from the parts, so it already includes this.
- `npm run check:sql` verifies parts ⇄ schema consistency, ordering and LF line endings
  (`.gitattributes` keeps SQL files LF).

## 8. Photos

`components/forms/PhotoUpload.tsx` + `lib/utils/compressImage.ts`: accepts JPG/PNG/WebP up to 25 MB,
resizes to ≤ 1600 px on the longest side and re-encodes as WebP (JPEG on Safari) at quality 0.8 in the
browser, which also strips EXIF/GPS metadata. Typical result 150–400 KB. Uploaded to
`ticket-photos/{user_id}/{timestamp}.webp`; the public URL is saved in `tickets.photo_url`. Submit is
disabled while uploading. Ticket pages load the photo eagerly and show it uncropped; the full-screen
viewer shows the stored (compressed) file.

## 9. Configuration

| Variable | Where | Type | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local`, Vercel | Config (public) | **Exactly** `https://<ref>.supabase.co` — nothing after `.co`. Also read at build time by `next.config.mjs` (image domains) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `.env.local`, Vercel | Config (public) | Publishable key; safe because RLS protects data |
| `SUPABASE_SECRET_KEY` | `.env.local`, Vercel **Production only** | Secret/Sensitive | Only for creating maintenance accounts. Never `NEXT_PUBLIC_` |

`NEXT_PUBLIC_*` values are baked in at build time — changing them requires a redeploy.
Supabase Auth settings in production: **Confirm email OFF**, Site URL
`https://school-fix-eight.vercel.app`, redirect `https://school-fix-eight.vercel.app/**`.

## 10. Environments

| | Local development | Production |
|---|---|---|
| App | `npm run dev` on this PC | Vercel, `school-fix-eight.vercel.app` |
| Supabase project | test project (ref `kgzziecpaauzvzcyfmdn`) via `.env.local` | `schoolfix-production` (ref `arctsetklsfyacblxkgg`) |
| Data | test data + demo accounts | real data; no demo accounts |

⚠️ The **test** project has **not** had the progress-steps migration applied (its health check showed
`progress function = false`), so "Post update" fails locally until
`supabase/migrations/2026-10-progress-steps.sql` is run there.

## 11. Build, quality gates and deployment

- Commands: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`, `npx tsc --noEmit`,
  `npm run check:sql`.
- Quality gate used for every change: tsc ✓, lint ✓ (one known warning in `AssignTicketModal.tsx`),
  check:sql ✓, build ✓, visual check light/dark at 375 px and 1280 px.
- Deploy: push to `main` → Vercel builds and publishes in ~2 minutes. Rollback: Vercel → Deployments
  → Promote to Production. Database changes: run a migration **before** pushing code that needs it.
- Full procedure and troubleshooting: `ROADMAP_DEPLOY_VERCEL.md`.

## 12. Security summary

- All authorisation is enforced in Postgres (RLS + triggers + one validated RPC), not only in the UI.
- Self-registration cannot create maintenance or admin accounts; roles change only via admins.
- The secret key never reaches browsers (server-only module, no public prefix, Production-only on
  Vercel), and is used for a single admin-checked action.
- Photos: per-user upload folders; metadata (GPS) stripped before upload; bucket is public-read by URL.
- Git history was checked for leaked keys before publishing; `.env.local` is git-ignored.
- Known weaknesses: email confirmation is off (any email can register); no self-service password
  reset; photo URLs are unguessable but not private.

## 13. Known limitations

No "Forgot password" page; no notifications (email/push); email ownership not verified at sign-up;
free-plan limits (Supabase pauses after ~1 week idle, limited backups; Vercel Hobby is for
non-commercial use); no automated test suite (verification is manual + SQL checks); analytics are
computed client-side from all tickets (fine at school scale).
