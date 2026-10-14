# Roadmap: Admin Ticket Slide-Over Drawer

> **Goal:** replace the icon-only **Eye → full-page navigation** in Admin ▸ All Tickets
> (`/admin/tickets`) with a **right-side slide-over drawer** (a full-screen bottom sheet on
> mobile) that shows the *complete* ticket — photo, category, location, description, status,
> reporter, assignee, created/updated timestamps, notes — plus quick actions
> (Assign / Update Status / Delete) and the activity timeline, so an admin can triage without
> losing their place in the list.
>
> The existing `/admin/tickets/[id]` page stays as a **deep-link fallback** and the drawer offers
> an "Open full page" link to it.
>
> **Why this exists:** today the Eye button navigates to a page that renders only a photo and a
> "Cancel Ticket" button — the ticket's description, status, people and history are never shown
> (`components/tickets/TicketDetailsClient.tsx`). The list itself is the only place with real
> data. The drawer fixes the "view is lacking" problem without a full page transition.

---

## Ground rules (read before starting)

- **One phase at a time.** Every phase is deliberately tiny (1–3 files, one obvious change).
- After **every** phase run `npx tsc --noEmit` from the project root:
  `Set-Location 'C:\Users\Pololoers\Desktop\New folder\projman'` → `npx tsc --noEmit`.
- At the end of each **Stage**, also run the full gate set:
  - `npx tsc --noEmit`
  - `npm run lint`
  - `npm run check:sql`
  - `npm run build` (expect "Compiled successfully")
- Do **not** start the next phase until the previous phase's **Acceptance** line is true.
- **Scope discipline:** implement *only* what a phase describes. Do not opportunistically refactor
  neighbouring files.
- **Conventions to follow** (already in the codebase):
  - `"use client"` for interactive components; server components stay server.
  - Reuse primitives: `components/ui/{Button,Input,Select,Textarea,Badge,Modal}`.
  - Semantic tokens + `dark:` variants everywhere; `.focus-ring` on focusable controls.
  - Touch targets `min-h-[44px]` / `min-w-[44px]`.
  - Guard all motion with `useReducedMotion()` (framer springs run in JS, so the global CSS
    `prefers-reduced-motion` rule cannot neutralize them).
  - No comments unless a phase explicitly asks for one; match surrounding style.
- **No commits** unless the user explicitly asks.

## Reference — current state (assets & facts)

- **Trigger today:** `components/lists/AdminTicketsList.tsx:171` — an `<Eye>` icon button wrapped in
  a `<Link href={`/admin/tickets/${t.id}`}>`. Icon-only, `aria-label="View ticket details"`,
  `min-h-[44px] min-w-[44px]`, revealed on row hover (`opacity-0 group-hover:opacity-100`).
  Next to it sits a permanently **disabled** `UserPlus` "Assign" button (line ~180).
- **Mobile list:** `StaggerList` / `StaggerItem` cards that are themselves `<Link>`s to the detail
  page (`AdminTicketsList.tsx` lines ~205–230). No Eye on mobile.
- **Data already available in the list:** `getAllTickets()` (`lib/utils/admin.ts`) selects `*` +
  `reporter:profiles!tickets_reporter_id_fkey(full_name,email)` +
  `assignee:profiles!tickets_assigned_to_fkey(full_name,email)`. So each row already has
  `description`, `photo_url`, `notes`, `completed_at`, `updated_at`, and both people. The local
  `Ticket` interface in `AdminTicketsList.tsx` just doesn't declare `photo_url`/`notes` yet.
- **Detail page:** `app/admin/tickets/[id]/page.tsx` = `TicketDetailsClient` + `AdminTicketActions`
  + `TicketTimeline`. No header/back link. Keep as-is (fallback).
- **Actions:** `components/admin/AdminTicketActions.tsx` renders Assign / Update Status / Delete
  buttons and owns `AssignTicketModal`, `StatusUpdateModal`, `ConfirmDeleteModal`. It already takes
  `onUpdate?`; on delete it hard-navigates with `router.push('/admin/tickets')`.
- **Modal shell to copy:** `components/ui/Modal.tsx` — `AnimatePresence`, backdrop `z-40`, panel
  `z-50`, focus trap, Escape, return-focus, body-scroll lock, reduced-motion, `aria-modal`.
- **Timeline:** `components/tickets/TicketTimeline.tsx` is a pure (server-safe) component taking
  `updates` with `user?.full_name/email`. **Bug:** the timeline dot span at line ~28 contains a
  mojibake glyph (`�?�`).
- **Status→Badge variant map** is currently duplicated inside `AdminTicketsList.tsx` (and similar
  lists). Stage 2 extracts it.
- **Body-scroll-lock caveat:** both `Modal` and the new `Drawer` will set
  `document.body.style.overflow`. Closing a nested modal while the drawer is still open must not
  unlock the page (Stage 5 handles this).

---

## Stage 1 — Drawer primitive (the shell)

*(Files: `components/ui/Drawer.tsx`, `components/motion/transitions.ts`, `components/ui/index.ts` if present)*

### Phase 1.1 — Add drawer motion tokens
**File:** `components/motion/transitions.ts`
**Change:** append two `Variants` (or plain objects) for the panel:
- `drawerPanelVariants` for desktop: `hidden: { x: "100%" }` → `visible: { x: 0 }` → `exit: { x: "100%" }`, transition `SPRING`.
- `drawerMobileVariants`: `hidden: { y: "100%" }` → `visible: { y: 0 }` → `exit: { y: "100%" }`.
**Acceptance:** file exports the new variants; `tsc` clean.

### Phase 1.2 — Add the backdrop fade token (if not reused inline)
**File:** `components/motion/transitions.ts`
**Change:** reuse existing fade values; if a named export helps, add `backdropVariants` (`opacity`
0→1, ~`0.15s easeOut`). Otherwise skip and inline in 1.3.
**Acceptance:** no duplicate/confusing exports; `tsc` clean.

### Phase 1.3 — Create `Drawer` shell component
**File:** `components/ui/Drawer.tsx` (new)
**Change:** create a `"use client"` component with props `{ isOpen, onClose, title?, children }`
that mirrors `Modal.tsx` reusing the same a11y/focus/scroll plumbing **exactly**, but:
- Backdrop: `fixed inset-0 z-30 bg-black/40 backdrop-blur-sm`, `onClick={onClose}`.
- Panel wrapper: `fixed inset-0 z-40 flex items-end justify-end sm:items-stretch`.
- Panel: mobile bottom sheet `relative w-full max-h-[92vh] rounded-t-2xl ...` and at `sm:` a right
  panel `sm:h-full sm:max-h-none sm:w-full sm:max-w-lg sm:rounded-none sm:rounded-l-2xl`.
- Reuse `panelRef`, `triggerRef`, `onCloseRef`, Tab trap, Escape, `panelRef.current?.focus()`,
  `document.body.style.overflow` lock + restore-focus cleanup — copy verbatim from `Modal`.
- `role="dialog"`, `aria-modal="true"`, `aria-label={title}` (and/or
  `aria-labelledby` to a heading id), `tabIndex={-1}`, `focus:outline-none`.
- Header row: title (when provided) + a `min-h-[44px] min-w-[44px]` close button (`<X/>`,
  `aria-label="Close"`), border-bottom.
- Body: `flex-1 overflow-y-auto p-4`, so the content can scroll independently of the header.
- Animation: `AnimatePresence`; desktop uses `drawerPanelVariants` (x), mobile uses
  `drawerMobileVariants` (y) — choose via a `useMediaQuery`/`matchMedia("(min-width: 640px)")` hook
  **or** the simpler approach of one variant set with both `x` and `y` handled by responsive
  classes; if responsive-different animation is too fiddly, default to the slide-from-right for all
  breakpoints (document this choice in the phase).
**Acceptance:** `Drawer` renders when `isOpen`, slides in, Escape closes, focus is trapped, focus
returns to the trigger on close, and body scroll is locked while open.

### Phase 1.4 — Reduced-motion handling in `Drawer`
**File:** `components/ui/Drawer.tsx`
**Change:** `const reduce = useReducedMotion();` → when `reduce`, use `{ duration: 0 }` transitions
and `initial={false}` (mirror `Modal`).
**Acceptance:** with OS reduced-motion on, the drawer appears/disappears with no animation.

### Phase 1.5 — Drawer scroll-lock hardening
**File:** `components/ui/Drawer.tsx`
**Change:** because nested `Modal`s also toggle `body.style.overflow`, implement a tiny shared
overlay counter (module-level in a new `lib/overlayScrollLock.ts`, or a `useOverlayScrollLock()`
hook) so the last overlay to close unlocks and closing a nested modal does **not** unlock while the
drawer is open. (Stage 5 wires `Modal` to the same helper.)
**Acceptance:** opening drawer → opening a modal inside → closing the modal leaves the page still
scroll-locked; closing the drawer unlocks.

### Phase 1.6 — Stage 1 gate
**Change:** run `npx tsc --noEmit`, `npm run lint`.
**Acceptance:** both clean (only the known pre-existing warning in
`components/admin/AssignTicketModal.tsx:42` is allowed).

---

## Stage 2 — Ticket detail content components

*(Files: `components/admin/TicketDetailPanel.tsx`, `components/admin/TicketActivity.tsx`, `lib/utils/status.ts`)*

### Phase 2.1 — Extract shared status→variant helper
**File:** `lib/utils/status.ts` (new)
**Change:** move the `statusVariant(status)` switch (currently inline in `AdminTicketsList.tsx`)
into `export function getStatusBadgeVariant(status: string): "default" | "success" | "warning" |
"danger" | "info"`. Also export `formatStatus(status: string)` returning
`status.replace("_", " ")`.
**Acceptance:** helper compiles; no behaviour change yet.

### Phase 2.2 — Consume the helper in `AdminTicketsList`
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** delete the local `statusVariant`, import and use `getStatusBadgeVariant` +
`formatStatus` in both the table and the mobile cards.
**Acceptance:** admin list renders identical badges to before; `tsc`/lint clean.

### Phase 2.3 — `TicketDetailPanel` skeleton (fields only)
**File:** `components/admin/TicketDetailPanel.tsx` (new, `"use client"` — it will own the photo
lightbox state)
**Change:** props `{ ticket: AdminTicket }`. Render a definition-style stack:
- **Status** row → `Badge variant={getStatusBadgeVariant(ticket.status)}` + `formatStatus`.
- **Category** → `formatCategory(ticket.category)`.
- **Location**.
- **Description** → `<p className="whitespace-pre-wrap ...">`.
No photo, no people, no timestamps yet (added in later phases so each phase stays tiny).
**Acceptance:** component renders the four fields with dark styles; not wired anywhere yet.

### Phase 2.4 — Add "reporter / assignee" rows
**File:** `components/admin/TicketDetailPanel.tsx`
**Change:** render `ticket.reporter?.full_name || ticket.reporter?.email` and
`ticket.assignee?.full_name || ticket.assignee?.email || "Unassigned"`.
**Acceptance:** both rows show correct fallbacks.

### Phase 2.5 — Add timestamps
**File:** `components/admin/TicketDetailPanel.tsx`
**Change:** render **Created** (`toLocaleString()`), **Last updated**, and **Completed** (only when
`ticket.completed_at` is set).
**Acceptance:** dates render; completed row hidden when null.

### Phase 2.6 — Add admin notes block
**File:** `components/admin/TicketDetailPanel.tsx`
**Change:** when `ticket.notes` is non-empty, render a "Notes" section (`whitespace-pre-wrap`).
**Acceptance:** notes render when present; section absent when empty.

### Phase 2.7 — Add photo with lightbox
**File:** `components/admin/TicketDetailPanel.tsx`
**Change:** when `ticket.photo_url`, render a `next/image` thumbnail (`fill`, `sizes`, rounded,
`object-cover`, ~`h-56`) inside a `<button>` (`aria-label="View full size photo"`, `.focus-ring`)
that opens the existing `components/tickets/PhotoModal`.
**Acceptance:** photo shows; clicking opens the lightbox; keyboard (Enter/Space) works.

### Phase 2.8 — Panel empty/edge polish
**File:** `components/admin/TicketDetailPanel.tsx`
**Change:** handle missing description ("No description provided.") and long values
(`break-words`), and ensure all labels use muted text tokens.
**Acceptance:** no layout overflow with a long location/description.

### Phase 2.9 — `TicketActivity` data fetch
**File:** `components/admin/TicketActivity.tsx` (new, `"use client"`)
**Change:** props `{ ticketId: string }`. On mount / when `ticketId` changes, fetch via
`createClient()`:
`from("ticket_updates").select("*, user:profiles(full_name,email)").eq("ticket_id", ticketId).order("created_at", { ascending: true })`.
Track `loading` + `updates` state; cancel/ignore stale responses when `ticketId` changes
(guard with a ref or `AbortController`-less "latest id" check).
**Acceptance:** component fetches and holds updates without rendering them yet.

### Phase 2.10 — `TicketActivity` render + states
**File:** `components/admin/TicketActivity.tsx`
**Change:** while loading → `<Skeleton>` rows; when empty → "No activity yet." (use `EmptyState` or a
muted line); otherwise render the existing `components/tickets/TicketTimeline` with the fetched
updates.
**Acceptance:** loading → timeline transitions look correct for tickets with 0 and with several
updates.

### Phase 2.11 — Fix the timeline glyph bug
**File:** `components/tickets/TicketTimeline.tsx`
**Change:** replace the mojibake dot content (line ~28) with a real icon (e.g. `<Clock>`/`<Dot>`
from `lucide-react`) or a clean glyph, keeping the circular `bg-primary-600 text-white` dot.
**Acceptance:** the dot renders a clean symbol in both themes.

### Phase 2.12 — Stage 2 gate
**Change:** `npx tsc --noEmit`, `npm run lint`.
**Acceptance:** clean (allow the one known pre-existing warning).

---

## Stage 3 — Compose the drawer (detail + actions + activity)

*(Files: `components/admin/AdminTicketActions.tsx`, `components/admin/TicketDrawer.tsx`)*

### Phase 3.1 — Add `onDeleted` callback to `AdminTicketActions`
**File:** `components/admin/AdminTicketActions.tsx`
**Change:** extend props with `onDeleted?: () => void`. In `handleDelete` success branch:
`if (onDeleted) onDeleted(); else router.push('/admin/tickets');`. Keep existing `onUpdate?`
behaviour unchanged.
**Acceptance:** full-page usage still navigates to the list on delete; callers can override.

### Phase 3.2 — Add `onActionComplete` callback to `AdminTicketActions`
**File:** `components/admin/AdminTicketActions.tsx`
**Change:** call a new optional `onActionComplete?: () => void` after successful Assign and Status
update (in addition to `onUpdate`), so the drawer can refetch the ticket. Keep defaults intact.
**Acceptance:** no regression on the full-page route; new callback fires once per success.

### Phase 3.3 — `TicketDrawer` component (structure)
**File:** `components/admin/TicketDrawer.tsx` (new, `"use client"`)
**Change:** props `{ ticket: AdminTicket | null; onClose: () => void }`. Render the `Drawer`
(`isOpen={!!ticket}`, `title={ticket ? "Ticket " + ticket.id.slice(0,8) : ""}`) containing:
`<TicketDetailPanel ticket={ticket} />`, `<AdminTicketActions ticket={ticket} … />`, and
`<TicketActivity ticketId={ticket.id} />`. Return `null` when no ticket.
**Acceptance:** given a ticket, the drawer shows info + actions + activity.

### Phase 3.4 — "Open full page" link
**File:** `components/admin/TicketDrawer.tsx`
**Change:** add a secondary link (`<Link href={`/admin/tickets/${ticket.id}`}>Open full page</Link>`)
in the drawer footer or header area, keyboard-focusable with `.focus-ring`.
**Acceptance:** the link navigates to the existing detail page.

### Phase 3.5 — Wire refresh + close on delete
**File:** `components/admin/TicketDrawer.tsx`
**Change:** `const router = useRouter();` pass `onUpdate={router.refresh}`
and `onActionComplete={router.refresh}` and `onDeleted={() => { onClose(); router.refresh(); }}` to
`AdminTicketActions`.
**Acceptance:** assign/status refresh the list behind the drawer; delete closes the drawer and the
row disappears after refresh.

### Phase 3.6 — Loading state for the drawer body
**File:** `components/admin/TicketDrawer.tsx`
**Change:** if `ticket` is briefly null while closing (AnimatePresence exit), ensure no crash —
render the last non-null ticket during exit (keep a `lastTicket` ref/state) so the exit animation
isn't empty.
**Acceptance:** closing the drawer animates out with content, no flash of empty panel.

### Phase 3.7 — Stage 3 gate
**Change:** `npx tsc --noEmit`, `npm run lint`, `npm run build`.
**Acceptance:** build compiles; no new warnings.

---

## Stage 4 — Wire the admin list to the drawer

*(Files: `components/lists/AdminTicketsList.tsx`, maybe `lib/types/database.ts`)*

### Phase 4.1 — Extend the list's `Ticket` interface
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** add `photo_url?: string | null` and `notes?: string | null` to the local interface
(`completed_at` already present). No runtime change.
**Acceptance:** `tsc` clean; listing still renders.

### Phase 4.2 — Introduce a shared `AdminTicket` type
**File:** `lib/types/database.ts` (or a new `lib/types/tickets.ts`)
**Change:** export `AdminTicket = Ticket & { reporter?: {full_name?,email?} | null; assignee?: {...} | null }`
so `TicketDrawer`, `TicketDetailPanel`, and the list share one type; re-point the local interface to
it.
**Acceptance:** `tsc` clean; no duplicate ad-hoc ticket types remain in the list.

### Phase 4.3 — Add drawer state to the list
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** `const [selectedId, setSelectedId] = useState<string | null>(null);` derive
`const selected = useMemo(() => tickets.find(t => t.id === selectedId) ?? null, [tickets, selectedId]);`
Render `<TicketDrawer ticket={selected} onClose={() => setSelectedId(null)} />` at the root.
**Acceptance:** state exists; drawer not yet triggered (still compiled from 4.1/4.2).

### Phase 4.4 — Swap the desktop Eye link for a button
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** replace `<Link><Button><Eye/></Button></Link>` with
`<Button variant="secondary" aria-label="View ticket details" onClick={() => setSelectedId(t.id)} />`.
Keep `min-h-[44px] min-w-[44px]` and the hover-reveal classes.
**Acceptance:** clicking the Eye opens the drawer on desktop; no navigation.

### Phase 4.5 — Make the mobile card open the drawer
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** convert the mobile `StaggerItem`'s inner `<Link>` into a `<button type="button">` that
calls `setSelectedId(t.id)` (keep the existing card styling + `.focus-ring`,
`text-left w-full`). Preserve the deep-link page via the drawer's "Open full page" link.
**Acceptance:** tapping a mobile card opens the drawer.

### Phase 4.6 — Keep the drawer in sync after refresh
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** verify `selected` derives from the latest `tickets` prop (so after `router.refresh()`
the open drawer shows updated status/assignee). Add nothing if already satisfied by 4.3.
**Acceptance:** assign/status inside the drawer visibly updates the panel fields.

### Phase 4.7 — Decide the disabled `UserPlus` button
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** either (a) leave it disabled exactly as-is, or (b) remove it to avoid a dead control.
Pick one and note the choice in the phase. **Default: leave as-is** (out of scope for this roadmap).
**Acceptance:** no new dead/confusing controls introduced.

### Phase 4.8 — Stage 4 gate
**Change:** `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`, `npm run build`.
**Acceptance:** all green.

---

## Stage 5 — Accessibility, polish & verification

*(Files: `components/ui/Modal.tsx`, `components/ui/Drawer.tsx`, plus verification artifacts)*

### Phase 5.1 — Share the scroll-lock helper with `Modal`
**File:** `components/ui/Modal.tsx`
**Change:** adopt the `lib/overlayScrollLock.ts` helper introduced in 1.5 so nested
drawer+modal combinations never unlock prematurely.
**Acceptance:** drawer + nested modal + close sequence leaves the page locked until the drawer
closes; standalone modal still locks/unlocks correctly.

### Phase 5.2 — Focus restoration across the drawer
**File:** `components/admin/TicketDrawer.tsx` / `components/ui/Drawer.tsx`
**Change:** confirm that when the drawer closes, focus returns to the Eye/card button that opened
it. If `AdminTicketsList` re-renders and the trigger is re-created, pass an explicit `returnFocusTo`
ref or element id. Verify Tab order inside the drawer wraps correctly.
**Acceptance:** keyboard-only: open drawer → Tab cycles within → Escape → focus is on the trigger.

### Phase 5.3 — `aria`/labelling review of the drawer
**File:** `components/admin/TicketDrawer.tsx`
**Change:** ensure the panel has an accessible name (`aria-labelledby` to the header title), the
activity region has `aria-label="Activity"`, and any list of changes is semantic.
**Acceptance:** screen-reader name is announced; no "empty button/link" warnings.

### Phase 5.4 — Dark mode pass on drawer surfaces
**File:** `components/admin/{TicketDrawer,TicketDetailPanel,TicketActivity}.tsx`
**Change:** verify all new surfaces use `dark:` variants (panel `dark:bg-surface-dark`, borders
`dark:border-gray-700`, muted text `dark:text-gray-400`).
**Acceptance:** flip the dev `DarkModeToggle` — no light-on-light or dark-on-dark text.

### Phase 5.5 — Reduced-motion verification
**Change:** test with reduced-motion enabled: drawer open/close has no animation, timeline/list
animations stay off, no layout jump.
**Acceptance:** no motion when reduced-motion is on.

### Phase 5.6 — Mobile sheet behaviour verification
**Change:** at ≤430px confirm the drawer reads as a bottom sheet, respects
`safe-area-inset-bottom`, is dismissible by backdrop tap + Escape-equivalent (Android back button
closes it — add a `popstate`/`history` guard if needed; otherwise document the limitation).
**Acceptance:** sheet is usable one-handed; close affordances work.

### Phase 5.7 — Empty / edge dataset pass
**Change:** open the drawer for: a ticket with a photo, without a photo, with notes, without notes,
with 0 updates, with many updates, unassigned, and each status value.
**Acceptance:** every case renders cleanly; no `undefined`/`Invalid Date`.

### Phase 5.8 — Optimistic/consistency check
**Change:** assign a ticket from the drawer and confirm: toast fires, drawer fields update,
background list row updates, activity timeline gains the new entry.
**Acceptance:** all four stay consistent without a manual reload.

### Phase 5.9 — axe scan with the drawer open
**Change:** reuse the existing temp a11y infra (script at
`C:\Users\POLOLO~1\AppData\Local\Temp\opencode\a11y.cjs`, puppeteer-core + @axe-core/puppeteer
already in `node_modules`) to scan `/admin/tickets` **with the drawer open**.
**Acceptance:** 0 violations attributable to the drawer.

### Phase 5.10 — Final gate + Lighthouse spot check
**Change:** `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`, `npm run build`. If desired,
re-run Lighthouse on `/admin/tickets`.
**Acceptance:** all gates green; no perf regression from the drawer.

### Phase 5.11 — Optional: delete the leftover demo ticket
**Change:** optionally delete the demo ticket `3afa5a25-5e4f-4a77-981e-95a2447d93e9` created during
the earlier 12.5 scan (only if the user asks).
**Acceptance:** DB clean if requested.

---

## Out of scope (explicitly NOT in this roadmap)

- Suggestion **A** (richer full-page detail), **C** (quick-view modal), **D** (full row-action
  overhaul / enabling the table Assign button), **E** (inline expandable row), **F** beyond the
  timeline glyph fix.
- Adding note/comment creation from the drawer.
- Changing the data layer / SQL / RLS.
- Any change to reporter or maintenance detail pages.

## Final acceptance (definition of done)

1. Clicking the Eye (desktop) or a card (mobile) opens a slide-over drawer — no page navigation.
2. The drawer shows: photo (lightbox), status, category, location, description, reporter,
   assignee, created/updated/completed, and notes.
3. The drawer shows the activity timeline with loading + empty states.
4. Assign / Update Status / Delete work from the drawer; nested modals stack **above** the drawer;
   delete closes it and updates the list.
5. "Open full page" still reaches `/admin/tickets/[id]`.
6. Keyboard + screen-reader usable; focus returns to the trigger; body scroll locks correctly
   through nested modals.
7. Dark mode, reduced-motion, and ≤430px mobile all verified.
8. Zero axe violations attributable to the drawer; all four gates green.
