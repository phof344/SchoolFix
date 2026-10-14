# Roadmap: Ticket Detail Redesign (pages + drawer)

> **Goal:** replace the bare ticket detail views with one rich, role-aware **Ticket Detail** layout
> that is shared by all three detail pages (`/tickets/[id]`, `/maintenance/tickets/[id]`,
> `/admin/tickets/[id]`) and the admin slide-over drawer (`components/admin/TicketDrawer.tsx`).
>
> The redesigned view has:
> - a **header** with the category icon, location, short ID (copyable), status badge and age
> - a **status progress stepper** (Pending → Assigned → In Progress → Completed, plus a Cancelled state)
> - a **two-column layout** on desktop: main column (description, photo, activity) + side column
>   (people, dates, resolution time)
> - a **role-aware action bar** (sticky on mobile)
> - a **richer activity timeline** (an icon and colour for each status, relative times, a synthetic
>   "Ticket created" event, notes shown as quotes)
>
> **Why this exists:** the current detail pages are too simple:
> - All three pages render only the photo (`TicketDetailsClient`) and a timeline. The
>   **description, status, reporter, assignee and dates are never shown** on any full page.
> - `/admin/tickets/[id]` has no heading at all. The other two show only "category · location".
> - The timeline uses the same grey `Clock` dot for every event and only absolute timestamps.
> - The drawer (`TicketDetailPanel`) shows the data, but only as a plain label/value list.

---

## Ground rules (read before starting)

- **One phase at a time.** Each phase touches 1–3 files and makes one obvious change.
- After **every** phase run `npx tsc --noEmit` from the project root.
- At the end of each **Stage**, run the full gate set:
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npm run check:sql`
  - `npm run build` (expect "Compiled successfully")
  - Manual check in `npm run start` as a **student**, a **maintenance** user and an **admin**, in light and dark mode,
    at desktop and phone width (375px).
- Do **not** start the next phase until the previous phase's **Acceptance** line is true.
- **Scope discipline:** implement only what a phase describes.
- **Conventions** (already in the codebase):
  - `"use client"` only where interaction is needed. Page files stay server components.
  - Reuse `components/ui/{Button,Badge,Card,Modal,Drawer,Skeleton,EmptyState}` and
    `lib/utils/status.ts` (`getStatusBadgeVariant`, `formatStatus`).
  - Semantic tokens + `dark:` variants. `.focus-ring` on focusable controls.
    Touch targets `min-h-[44px]`.
  - Guard framer-motion with `useReducedMotion()`.
  - Dates: use `date-fns` (already installed): `formatDistanceToNow` for relative time, `format` for
    absolute time. Always put the absolute time in a `title`/`<time dateTime>`.
  - Icons: `lucide-react` with named imports only.
- **No commits** unless the user explicitly asks.

## Reference — current state (facts)

| File | What it does today |
|---|---|
| `app/tickets/[id]/page.tsx` | Fetches `tickets.*` + updates. Renders heading, `TicketDetailsClient`, `TicketTimeline`. |
| `app/maintenance/tickets/[id]/page.tsx` | Same, plus `MaintenanceActions`. Passes **`userId={ticket.reporter_id}`** to `TicketDetailsClient` (bug, see 1.1). |
| `app/admin/tickets/[id]/page.tsx` | `getTicketById` cast to `any`, `TicketDetailsClient`, `AdminTicketActions`, `TicketTimeline`. No heading. |
| `components/tickets/TicketDetailsClient.tsx` | Renders **either** the photo **or** the "Cancel Ticket" button, never both. |
| `components/tickets/TicketTimeline.tsx` | Vertical list, same `Clock` icon for every event, `toLocaleString()`. |
| `components/admin/TicketDetailPanel.tsx` | Drawer body: photo + `<dl>` of fields. |
| `components/admin/TicketDrawer.tsx` | Panel + `AdminTicketActions` + `TicketActivity` + "Open full page" link. |

**Data / permission facts that constrain the design:**
- `Ticket` (`lib/types/database.ts`) has: `id, reporter_id, category, location, description,
  photo_url, status, assigned_to, created_at, updated_at, completed_at, notes`. There is **no**
  title or priority column. The design must not depend on one (see the optional Stage 7).
- RLS on `profiles`: non-admin users can read **only their own profile**. So for a student, a join
  to `reporter`/`assignee`/timeline `user` comes back `null`. The UI must degrade gracefully
  ("Maintenance staff" / "You" instead of "Unknown").
- RLS on `ticket_updates` INSERT: **maintenance/admin only**. A reporter cancelling their own
  ticket succeeds on `tickets` (pending → cancelled is allowed by `protect_ticket_columns`), but
  the history insert in `TicketDetailsClient.handleCancel` is rejected, and nothing reports the error.
- Reporters may only cancel while status is `pending` (trigger-enforced).

---

## Stage 1 — Fix bugs in the current views

Fix these first so the redesign doesn't carry them over.

### Phase 1.1 — Maintenance page passes the wrong user id
**File:** `app/maintenance/tickets/[id]/page.tsx`
**Change:** `userId={ticket.reporter_id}` → `userId={user.id}`.
**Acceptance:** tsc passes. Prop now uses the signed-in user.

### Phase 1.2 — Cancel shows/hides correctly
**File:** `components/tickets/TicketDetailsClient.tsx`
**Change:** add a `canCancel: boolean` prop. Render the Cancel button whenever `canCancel` is true,
**independent** of whether a photo exists. Pages pass
`canCancel={isOwner && ticket.status === "pending"}` (admin/maintenance pages pass `false`).
**Acceptance:** a student viewing their own *pending* ticket that has a photo sees both the photo and Cancel. On a non-pending ticket, nobody sees Cancel.

### Phase 1.3 — Cancel reports failures
**File:** `components/tickets/TicketDetailsClient.tsx`
**Change:** check `error` on the `tickets` update and throw it if set. Treat the `ticket_updates` insert as
best-effort: don't fail the cancel if RLS rejects it. Add a code comment pointing at Stage 7.
**Acceptance:** forcing a failure (e.g. cancelling an `assigned` ticket via devtools) shows the error toast, not "Ticket cancelled".

### Phase 1.4 — Stage 1 gate
Run the full gate set.

---

## Stage 2 — Shared building blocks

Small, presentational, server-safe components in `components/tickets/detail/`.

### Phase 2.1 — Category metadata helper
**New file:** `lib/utils/category.ts`
**Change:** export `getCategoryMeta(category: TicketCategory): { label: string; icon: LucideIcon }`.
Map: electrical→`Zap`, plumbing→`Droplets`, furniture→`Armchair`, ac→`Wind`,
it_equipment→`Monitor`, other→`Wrench`. Labels: "Electrical", "Plumbing", "Furniture",
"Air Conditioning", "IT Equipment", "Other".
**Acceptance:** tsc passes. No consumers yet.

### Phase 2.2 — `RelativeTime` component
**New file:** `components/tickets/detail/RelativeTime.tsx`
**Change:** `<time dateTime={iso} title={format(d, "PPpp")}>{formatDistanceToNow(d, { addSuffix: true })}</time>`.
Client component, so the relative text doesn't cause a hydration mismatch. Wrap the text in
`suppressHydrationWarning`.
**Acceptance:** renders "3 days ago" with the full date on hover.

### Phase 2.3 — `PersonChip`
**New file:** `components/tickets/detail/PersonChip.tsx`
**Props:** `name?: string | null; email?: string | null; fallback: string; isYou?: boolean`.
**Render:** a 32px circle with initials (or the `User` icon if there's no name) + name + muted email line.
`isYou` adds a small "You" badge.
**Acceptance:** renders correctly with full data, with email only, and with nothing (shows `fallback`).

### Phase 2.4 — `TicketStatusStepper`
**New file:** `components/tickets/detail/TicketStatusStepper.tsx`
**Props:** `status: TicketStatus`.
**Render:** 4 steps, Pending · Assigned · In Progress · Completed, as a horizontal stepper
(it becomes a vertical one under `sm`). Steps before the current one: filled primary + `Check`. Current step: ring +
bold label. Later steps: muted. If `status === "cancelled"`, render all steps muted and append a red
"Cancelled" end node with `XCircle`. Use `aria-current="step"` on the current step and wrap it in
`<ol aria-label="Ticket progress">`.
**Acceptance:** each of the 5 statuses looks correct in light and dark mode. Screen readers announce the current step.

### Phase 2.5 — `TicketHeader`
**New file:** `components/tickets/detail/TicketHeader.tsx`
**Props:** `ticket: Ticket; backHref: string; backLabel: string`.
**Render:**
- Back link (`ArrowLeft` + label), `min-h-[44px]`.
- Row: category icon in a 48px tinted square · `<h1>` = category label · status `Badge`.
- Sub-row (muted): `MapPin` location · `#` + first 8 chars of the id · "Opened" + `RelativeTime`.
**Acceptance:** renders as a server component (only `RelativeTime` is client-side).

### Phase 2.6 — `CopyIdButton`
**New file:** `components/tickets/detail/CopyIdButton.tsx` (client)
**Change:** a small icon button next to the short id. It copies the full id with
`navigator.clipboard.writeText`, then shows `toast.success("Ticket ID copied")`. It's icon-only, so give it an `aria-label`.
Use it in `TicketHeader`.
**Acceptance:** clicking it copies the id and shows a toast. Keyboard-operable.

### Phase 2.7 — `TicketFactsCard` (side column)
**New file:** `components/tickets/detail/TicketFactsCard.tsx`
**Props:** `ticket: AdminTicket; viewerId: string`.
**Render** inside `Card`, as a `<dl>`:
- **Reporter:** `PersonChip` (fallback "Reporter"; `isYou` when `reporter_id === viewerId`).
- **Assigned to:** `PersonChip` (fallback "Maintenance staff" if `assigned_to` is set, else
  muted "Not assigned yet").
- **Opened / Last updated / Completed:** `RelativeTime`.
- **Time to resolve:** only when `completed_at` is set, `formatDistanceStrict(created_at, completed_at)`.
**Acceptance:** student, maintenance and admin views all show sensible text. No "Unknown".

### Phase 2.8 — `TicketDescription`
**New file:** `components/tickets/detail/TicketDescription.tsx`
**Render:** `Card` with an "Issue description" heading, `whitespace-pre-wrap` body, and an italic empty state.
If `ticket.notes` is set, add a second block "Staff notes" with a left border accent (`border-l-4`).
**Acceptance:** long descriptions wrap without horizontal scroll at 375px.

### Phase 2.9 — `TicketPhoto`
**New file:** `components/tickets/detail/TicketPhoto.tsx` (client)
**Change:** move the photo button and `PhotoModal` logic out of `TicketDetailsClient` /
`TicketDetailPanel` into this one component. Use `aspect-video` instead of a fixed height. Add an
`Expand` icon overlay in the corner. Hide the component when there's no `photo_url`.
**Acceptance:** opens the lightbox. Keyboard and Esc work.

### Phase 2.10 — Stage 2 gate
Run the full gate set. Nothing is wired in yet, so check the components on a throwaway page if
needed, then delete that page.

---

## Stage 3 — Timeline upgrade

### Phase 3.1 — Per-status event styling
**File:** `components/tickets/TicketTimeline.tsx`
**Change:** pick the dot icon and colour from `new_status`: assigned→`UserCheck` (primary),
in_progress→`Wrench` (info/blue), completed→`CheckCircle2` (success/green),
cancelled→`XCircle` (danger/red), pending/other→`Circle` (gray).
Replace the hand-rolled `replace("_", " ")` with `formatStatus`.
**Acceptance:** each event type has its own icon and colour, in both themes.

### Phase 3.2 — Readable event sentences + relative time
**File:** same
**Change:** sentence = **`{actor}`** + verb: "assigned this ticket", "started work",
"marked this completed", "cancelled this ticket", or a generic "changed status from X to Y". Time →
`RelativeTime`. Actor fallback is "Staff" instead of "User" (non-admins can't read other profiles).
**Acceptance:** sentences read naturally. Hovering a time shows the absolute date.

### Phase 3.3 — Notes as quotes
**File:** same
**Change:** render `update.note` in a rounded, tinted bubble (`bg-gray-100 dark:bg-gray-800/60`, `p-3`)
below the sentence. Skip notes that just repeat the default text ("Ticket cancelled").
**Acceptance:** notes are visually separate from the event text.

### Phase 3.4 — Synthetic "Ticket created" event
**File:** same
**Change:** add an optional `createdAt?: string` prop. When it's set, prepend a first event
("Ticket opened", `PlusCircle`, gray) at that time. The pages and `TicketActivity` pass `ticket.created_at`.
**Acceptance:** a brand-new ticket shows one event instead of an empty list.

### Phase 3.5 — Newest-first toggle
**File:** same (client island if needed)
**Change:** a small "Oldest first / Newest first" segmented toggle above the list. Default: newest first.
Remember the choice in `localStorage` (wrapped in try/catch).
**Acceptance:** the toggle reorders the list. The choice survives a reload.

### Phase 3.6 — Stage 3 gate
Run the full gate set.

---

## Stage 4 — Role-aware action bar

### Phase 4.1 — `TicketActionBar` shell
**New file:** `components/tickets/detail/TicketActionBar.tsx` (client)
**Props:** `ticket: AdminTicket; viewer: { id: string; role: UserRole }`.
**Layout:** a `variant` prop. `"card"`: a card titled "Actions" for the side column on `lg+`.
`"sticky"`: a bar that is the **last child of the page wrapper** with `sticky bottom-0` (inside
`<main>`'s scroll area), used under `lg`. Stage 5 renders both, with `hidden lg:block` / `lg:hidden`.
*As built:* not `fixed`, because `PageTransition` can transform its children and the mobile nav is
already fixed at the bottom. `<main>`'s `pb-20` already keeps a sticky bar above the mobile nav. The
bar has no z-index or blur, and `Modal` now portals to `<body>` (sticky creates a stacking context
that would otherwise trap dialogs under the `z-30` mobile nav). No `pb-24` is needed on pages.
**Acceptance:** an empty shell renders in both placements.

### Phase 4.2 — Fill actions per role
**File:** same
- **Reporter** (`reporter_id === viewer.id`, status `pending`): "Cancel ticket" (danger,
  `components/tickets/CancelTicketButton.tsx`, extracted from `TicketDetailsClient`).
- **Maintenance** (assigned to the viewer): reuse `MaintenanceActions` (Start work / Mark completed).
- **Admin:** reuse `AdminTicketActions` (Assign / Update status / Delete).
- Nothing applicable → don't render the bar at all.
**Acceptance:** each role sees only its own actions. A completed ticket shows no bar to a student.

### Phase 4.3 — Secondary actions
**File:** same
**Change:** a "Copy link" button (copies `window.location.href`, shows a toast) for every role, in the
`card` variant only. The sticky bar still hides when there are no primary actions.
**Acceptance:** the link is copied, and opening it in a new tab shows the same ticket.

### Phase 4.4 — Stage 4 gate
Run the full gate set.

---

## Stage 5 — Compose the full pages

### Phase 5.1 — `TicketDetailView` layout
**New file:** `components/tickets/detail/TicketDetailView.tsx` (server)
**Props:** `ticket: AdminTicket; updates; viewer; backHref; backLabel`.
**Layout:**
```
TicketHeader
TicketStatusStepper
┌──────────── lg:col-span-2 ────────────┐ ┌──── side ────┐
│ TicketPhoto                           │ │ ActionBar    │
│ TicketDescription                     │ │ FactsCard    │
│ Activity (TicketTimeline)             │ └──────────────┘
└───────────────────────────────────────┘
```
`grid gap-6 lg:grid-cols-3`. Single column under `lg`, ordered: photo, description, facts,
activity.
**Acceptance:** renders without errors when given mock data.

### Phase 5.2 — Admin page uses it
**File:** `app/admin/tickets/[id]/page.tsx`
**Change:** drop the `any` cast by typing `getTicketById` to return `AdminTicket | null` (it must
select the `reporter`/`assignee` joins; add them if missing). Render `TicketDetailView` with
`backHref="/admin/tickets"`, `backLabel="All tickets"`.
**Acceptance:** the admin page shows every field, the stepper, actions and the timeline.

### Phase 5.3 — Maintenance page uses it
**File:** `app/maintenance/tickets/[id]/page.tsx`
**Change:** select `*, reporter:profiles!tickets_reporter_id_fkey(full_name,email), assignee:profiles!tickets_assigned_to_fkey(full_name,email)`
(nulls are fine under RLS). Render `TicketDetailView`, back to `/maintenance/tickets` ("My assignments").
**Acceptance:** maintenance sees Start/Complete in the action bar and the full details.

### Phase 5.4 — Reporter page uses it
**File:** `app/tickets/[id]/page.tsx`
**Change:** same select as 5.3. Back to `/tickets/my` ("My tickets").
**Acceptance:** a student sees their ticket fully, can cancel only while it's pending, and never sees "Unknown".

### Phase 5.5 — Loading + not-found states
**New files:** `app/{tickets,maintenance/tickets,admin/tickets}/[id]/loading.tsx` with a skeleton
that matches the new layout (header bar, stepper, 2/3 + 1/3 cards). One shared
`TicketDetailSkeleton` component, re-exported by the three files.
Add `app/tickets/[id]/not-found.tsx` using `EmptyState` ("Ticket not found", link back).
**Acceptance:** navigation shows a skeleton with the same shape as the page, with no layout jump when the page loads.

### Phase 5.6 — Remove dead code
**File:** `components/tickets/TicketDetailsClient.tsx`
**Change:** delete the file once nothing imports it (`grep -r TicketDetailsClient` returns nothing).
**Acceptance:** build passes.

### Phase 5.7 — Stage 5 gate
Run the full gate set, including the full manual role × theme × width matrix.

---

## Stage 6 — Bring the drawer in line

### Phase 6.1 — Drawer uses the shared pieces
**Files:** `components/admin/TicketDetailPanel.tsx`, `components/admin/TicketDrawer.tsx`
**Change:** rebuild the panel from the Stage 2 parts in a single column: compact `TicketHeader`
variant (no back link, `h2` instead of `h1`; add a `compact` prop), `TicketStatusStepper`,
`TicketPhoto`, `TicketDescription`, `TicketFactsCard`. Keep `AdminTicketActions` + `TicketActivity`
as they are.
**Acceptance:** the drawer and the full admin page look like the same product. The drawer has no duplicated logic.
*As built:* the stepper also got a `compact` prop (4 columns, labels under the circles), because the
horizontal stepper overflowed the 512px drawer. Its layout follows the viewport width, not the drawer width.

### Phase 6.2 — Drawer sticky footer
**File:** `components/admin/TicketDrawer.tsx` (and `components/ui/Drawer.tsx` if it needs a `footer` slot)
**Change:** move `AdminTicketActions` + "Open full page" into a sticky footer so actions stay visible
while scrolling through the activity.
**Acceptance:** with a long timeline, the actions stay pinned. Focus order is still logical.
*As built:* `Drawer` gained a `footer` slot. It also now ignores Escape while focus is in another
dialog (the portaled `Modal`), so Escape closes only the top layer.

### Phase 6.3 — Stage 6 gate
Run the full gate set.

---

## Stage 7 (optional) — Comments thread

> Needs a **schema/RLS change**. Only start after the user approves it.

### Phase 7.1 — Allow reporter notes in history
**Files:** `supabase/parts/03-rls.sql` (+ regenerate `supabase/schema.sql` the usual way)
**Change:** add the policy "Participants can add comments" on `ticket_updates` FOR INSERT
`WITH CHECK (user_id = auth.uid() AND old_status = new_status AND EXISTS(ticket where reporter_id
= auth.uid() OR assigned_to = auth.uid()))`. This also fixes the silent history insert from
Phase 1.3 if cancellation is moved to an RPC. Run `npm run check:sql`.
**Acceptance:** a reporter can insert a no-status-change row for their own ticket. Other inserts are still denied.
*As built:* two policies (11 → 13): "Participants can add comments" (reporter or assignee, as
themselves, with `old_status = new_status = tickets.status`) and "Reporters can log their own
cancellation" (pending → cancelled, after the ticket is cancelled), which fixes the Phase 1.3 history
gap without an RPC. The name avoids " on " because `verify-sql.mjs` reads it as `ON <table>`. There
is no generator script, so `schema.sql` and `parts/03-rls.sql` were edited identically and the
count was updated in `verify-sql.mjs`, `06-verify.sql` and the README. For an existing database, re-run
**only** `parts/03-rls.sql`, because `01-tables.sql` drops the tables.

### Phase 7.2 — Comment composer
**New file:** `components/tickets/detail/CommentComposer.tsx`
**Change:** a `Textarea` + "Post" button under the timeline. It inserts `{old_status: status,
new_status: status, note}` and then calls `router.refresh()`. The timeline renders rows where status didn't change
as comments (`MessageSquare` icon, no status sentence).
**Acceptance:** reporter, assigned maintenance user and admin can all comment. Comments appear in the timeline.
*As built:* the comment box is also in the admin drawer. A same-status row with the note "Ticket assigned"
is a reassignment, not a comment.

### Phase 7.3 — Stage 7 gate
Run the full gate set.

---

## Out of scope (do not do here)

- Priority / title columns, SLA timers, multiple photos, realtime subscriptions.
- Changing list pages (`/tickets/my`, `/admin/tickets`) beyond what the drawer needs.
