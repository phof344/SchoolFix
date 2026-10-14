# Roadmap: Maintenance Progress Steps

> **Goal:** while a ticket is **In Progress**, maintenance (and admins) can post progress steps,
> **Inspected · Parts ordered · Waiting / on hold · Scheduled**, each with an optional note, in any
> order and as often as needed. Everyone on the ticket (reporter, maintenance, admins) sees them, both
> in the timeline and next to the status ("In Progress · Parts ordered"). A ticket can be **marked
> done at any point**, whatever step it is on.
>
> **Why steps, not new statuses:** the five statuses (pending → assigned → in_progress → completed /
> cancelled) drive the stepper, filters, dashboards, analytics, `protect_ticket_columns()` and RLS.
> Adding four more statuses would ripple through all of them. Steps live *inside* In Progress, so
> none of that changes.

---

## Ground rules

- One phase at a time. After every phase run `npx tsc --noEmit`. At the end of every stage run
  `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`, `npm run build` and a visual check
  (light/dark × 375/1280).
- **Schema source of truth is `supabase/schema.sql`.** There is no generator, so mirror every change
  into the matching `supabase/parts/*.sql` by hand. `npm run check:sql` catches drift.
- **Existing databases must not be rebuilt** (`01-tables.sql` drops tables). Every DB change also goes
  into one idempotent migration file that is safe to re-run.
- No commits unless the user asks.

## Design

**Steps** (stored values → labels):

| value | label | extra input | timeline sentence |
|---|---|---|---|
| `inspected` | Inspected | — | "Ben inspected the problem" |
| `parts_ordered` | Parts ordered | optional expected-arrival date | "Ben ordered parts · expected Oct 20" |
| `on_hold` | Waiting / on hold | **reason required** (note) | "Ben put this on hold" + reason |
| `scheduled` | Scheduled | **date & time required** | "Ben scheduled the repair for Oct 18, 3:30 PM" |

**Data**
- `ticket_updates.step TEXT NULL` (CHECK in the four values) and `ticket_updates.step_at TIMESTAMPTZ NULL`
  (expected arrival / scheduled time). Step rows keep `old_status = new_status = 'in_progress'`.
- `tickets.progress_step TEXT NULL` + `tickets.progress_step_at TIMESTAMPTZ NULL`: the *current* step,
  so lists can show it without reading history.
- A trigger clears `tickets.progress_step*` whenever `status` leaves `in_progress` (completed,
  cancelled, reassigned back to pending…).

**Writing a step:** one RPC, `public.post_progress_step(p_ticket_id, p_step, p_note, p_step_at)`,
`SECURITY DEFINER`, which:
1. Allows the caller only if they are the ticket's assignee **or** an admin.
2. If the ticket is `assigned` and the caller is the assignee, moves it to `in_progress` first,
   because posting "Inspected" means work has started. Pending/unclaimed tickets must be claimed (Start
   work) first.
3. Rejects `completed` / `cancelled` tickets.
4. Validates: `on_hold` needs a non-empty note. `scheduled` needs `p_step_at`.
5. Inserts the `ticket_updates` row **and** updates `tickets.progress_step*` in one transaction.

One RPC instead of two client writes means no half-saved step and no client-side permission logic.

**RLS:** the "Participants can add comments" policy gains `AND step IS NULL`, so reporters can never
post steps by inserting directly.

---

## Stage 1 — Database

### Phase 1.1 — Columns
**Files:** `supabase/schema.sql`, `supabase/parts/01-tables.sql`
**Change:** add the four columns above with CHECK constraints (`step IN (...)`,
`progress_step IN (...)`).
**Acceptance:** `npm run check:sql` passes.

### Phase 1.2 — Clear-step trigger
**Files:** `schema.sql`, `parts/02-functions.sql` (function), `parts/04-triggers.sql` (trigger)
**Change:** `clear_progress_step()`: BEFORE UPDATE on `tickets`. When `NEW.status <> 'in_progress'`,
set `progress_step` and `progress_step_at` to NULL. Bump the "Expect: N functions / N triggers"
headers and README table.
**Acceptance:** check:sql passes. Counts in headers, README and `06-verify.sql` agree.

### Phase 1.3 — `post_progress_step` RPC
**Files:** `schema.sql`, `parts/02-functions.sql`, `parts/05-grants-bucket.sql` (GRANT EXECUTE to
authenticated)
**Change:** implement the RPC per the design. Raise clear errors (`'Only the assigned worker or an
admin can post progress'`, `'A reason is required when putting a ticket on hold'`, …) with ERRCODE
`42501` / `22023` so the UI can show them.
**Acceptance:** check:sql passes.

### Phase 1.4 — Lock steps out of the comment policy
**Files:** `schema.sql`, `parts/03-rls.sql`
**Change:** add `AND step IS NULL` to "Participants can add comments".
**Acceptance:** check:sql passes. Policy count unchanged (13).

### Phase 1.5 — Migration for existing databases
**New file:** `supabase/migrations/2026-10-progress-steps.sql`
**Change:** one idempotent script (`ADD COLUMN IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`,
`DROP TRIGGER/POLICY IF EXISTS` + create) that applies 1.1–1.4 to a live database without dropping
anything. Mention it in `supabase/README.md`.
**Acceptance:** the script contains no `DROP TABLE`. Running it twice is harmless.

### Phase 1.6 — Types
**File:** `lib/types/database.ts`
**Change:** `ProgressStep` union. `Ticket.progress_step` / `progress_step_at`.
`TicketUpdate.step` / `step_at`. New `lib/utils/progressStep.ts` with labels, icons
(`Search`, `Package`, `PauseCircle`, `CalendarClock`) and a `describeStep()` sentence helper.
**Acceptance:** tsc passes.

### Phase 1.7 — Stage 1 gate

---

## Stage 2 — Posting steps

### Phase 2.1 — `PostProgressModal`
**New file:** `components/maintenance/PostProgressModal.tsx`
**Change:** four step tiles (radio group, same pattern as the submit form's category tiles). The fields
change with the step: date (parts, optional), date+time (scheduled, required), note (required for
on hold, optional otherwise, 500 chars). Calls `supabase.rpc("post_progress_step", …)`, shows the
RPC's error message on failure, and refreshes on success.
**Acceptance:** each step validates as designed. A server-side rejection shows a readable message.

### Phase 2.2 — Action bar: "Post update" + "Mark completed" at any point
**Files:** `components/maintenance/MaintenanceActions.tsx`, `components/tickets/detail/TicketActionBar.tsx`
**Change:** for the assignee:
- `assigned` → **Start work**, **Post update**, **Mark completed**
- `in_progress` → **Post update**, **Mark completed**
- open queue (`pending`, unassigned) → **Start work** (claims) and **Mark completed** (claims +
  completes in one step, reusing the claim guard so two workers can't both take it)

Admins get **Post update** in `AdminTicketActions` too.
**Acceptance:** a worker can complete a ticket from any active state in one action.

### Phase 2.3 — Stage 2 gate

---

## Stage 3 — Showing steps everywhere

### Phase 3.1 — Timeline
**File:** `components/tickets/TicketTimeline.tsx`
**Change:** rows with `step` render with the step's icon and sentence (`describeStep`), the date for
parts/scheduled, and the note bubble. Make sure step rows are **not** treated as comments
(`isComment` must also require `!step`).
**Acceptance:** each step type reads naturally. Comments are unaffected.

### Phase 3.2 — Status + step label
**New file:** `components/ui/TicketStatus.tsx`: `StatusBadge` plus, when `in_progress` and a step
exists, a muted `· Parts ordered` (with the date for scheduled/parts).
**Files:** `TicketCard`, `AdminTicketsList` (table + cards), admin dashboard rows, `TicketHeader`.
Make sure every list query selects `progress_step, progress_step_at`.
**Acceptance:** lists show the current step without opening the ticket.

### Phase 3.3 — Progress stepper
**File:** `components/tickets/detail/TicketStatusStepper.tsx`
**Change:** under the "In Progress" node show the current step label (full and compact variants).
**Acceptance:** fits in the 512px drawer and at 375px.

### Phase 3.4 — Stage 3 gate

---

## Stage 4 — Smarter "Needs attention"

### Phase 4.1 — Step-aware rules
**File:** `app/admin/dashboard/page.tsx`
**Change:**
- `on_hold` → not "stuck". Show it in a separate **On hold** count instead.
- `parts_ordered` with `progress_step_at` in the past → "Parts overdue".
- `scheduled` with `progress_step_at` more than a day in the past and no newer update → "Missed schedule".
- Otherwise keep the existing "no update in 3+ days" rule.
**Acceptance:** a ticket waiting on parts with a future ETA never appears as stuck.

### Phase 4.2 — Filter by step (maintenance + admin lists)
**Files:** `MaintenanceTicketsList.tsx`, `AdminTicketsList.tsx`
**Change:** when the status filter is In Progress, show secondary chips: All · Inspected · Parts
ordered · On hold · Scheduled.
**Acceptance:** chips filter correctly and sync to `?step=` in the URL.

### Phase 4.3 — Stage 4 gate + QA
Manual pass as reporter / maintenance / admin. Post each step type, complete from each state,
confirm reporters see steps but cannot post them.

---

## Out of scope
- Notifications (email/push) when a step is posted.
- Cost tracking, supplier names, purchase orders.
- Analytics on time spent per step.

---

## Build notes (as built)

- **Stage 1:** SQL verified on a local PostgreSQL 18 with stubbed `auth`/`storage`: `schema.sql`
  applies cleanly, and 19 behaviour tests pass (permissions, validation, ordering, step cleared on completion).
  The migration was also run twice on a copy of the pre-feature schema, then the same 19 tests passed.
  Beyond the plan: `protect_ticket_columns()` blocks non-staff from writing `progress_step*`, and
  all three `ticket_updates` insert policies (not just the comment one) require `step IS NULL`, so
  steps can only enter through `post_progress_step()`.
- **Stage 2:** "Mark completed" from the open queue reuses the claim guard (`assigned_to IS NULL AND
  status = 'pending'`). The claim note is worded per action.
- **Stage 3:** step labels come from `ProgressStepLabel` / `TicketStatus`. Explicit column lists in
  the maintenance dashboard and ticket list now include `progress_step, progress_step_at`.
- **Stage 4:** the rules live in `lib/utils/attention.ts` (12-case unit check passed). Admin dashboard
  has an **On hold** card linking to `/admin/tickets?status=in_progress&step=on_hold`. Step chips
  appear only while the In Progress filter is active, and `?step=` is dropped when it isn't.
