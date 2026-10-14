# Roadmap: App-wide UI/UX Polish

> **Goal:** make SchoolFix feel like one finished product instead of a set of separate pages.
> `ROADMAP_UI_UX_REDESIGN.md` (stages 1–12) already delivered tokens, a component library,
> accessibility basics and motion. This roadmap fixes what is still lacking: navigation that
> ignores roles, dead-end dashboards, duplicated and inconsistent components, bare entry pages,
> and no user-facing settings.
>
> The ticket detail pages from `ROADMAP_TICKET_DETAIL_REDESIGN.md` are the quality bar. Every
> other page should feel like they do.

---

## Ground rules

- **One phase at a time**, 1–3 files per phase. Do not start a phase until the previous phase's
  **Acceptance** line is true.
- After every phase: `npx tsc --noEmit`.
- At the end of every **Stage**: `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`,
  `npm run build`, and a visual check as **student / maintenance / admin**, in light and dark mode,
  at 1280px and 375px.
- Reuse what exists: `components/ui/*`, `components/tickets/detail/*` (`RelativeTime`,
  `PersonChip`, `TicketThumbnail`), `lib/utils/status.ts`, `lib/utils/category.ts`.
- Semantic tokens + `dark:` variants everywhere, `.focus-ring` on every control,
  `min-h-[44px]` touch targets, framer motion guarded by `useReducedMotion()`.
- **No database changes** in this roadmap.
- **No commits** unless the user asks.

## Audit: what is lacking today (facts, with locations)

**Navigation and shell**
1. **The mobile nav ignores roles.** `components/layout/MobileNav.tsx` shows the same four items
   (Dashboard, Tickets, Submit, Profile) to everyone. On a phone, maintenance staff cannot reach
   *Maintenance Tickets*, and admins cannot reach *All Tickets*, *Users* or *Analytics*.
2. **Desktop has no Profile link.** It only exists in the mobile nav. The navbar has a static
   avatar and a separate "Sign Out" button, with no user menu.
3. **Dark mode does not exist in production.** `app/layout.tsx` renders `DarkModeToggle` only when
   `NODE_ENV !== "production"`, and `darkMode: "class"` means real users always get light mode.
4. **The sidebar groups are wrong for most roles.** A maintenance worker's main page sits under an
   "Administration" heading, below "My Tickets" and "Submit Ticket", which they rarely use. The
   `.slice(0, 3)` / hard-coded `href` lists in `Sidebar.tsx` are fragile.
5. **The brand appears twice on desktop.** "SchoolFix" shows in the sidebar *and* the navbar
   (`Navbar.tsx` `md:block`). There is no logo mark anywhere, and the navbar does not show which
   page you're on.

**Dashboards**
6. **Recent tickets are dead ends.** In `app/dashboard/page.tsx` and `app/admin/dashboard/page.tsx`
   the rows are plain `<div>`s, not links.
7. **The stat cards do nothing,** and look different on each dashboard: icon size, tinted circle
   or not, and the admin "Total Tickets" card uses a `Clock` icon.
8. **No primary action.** The student dashboard has no "Submit a ticket" button. The greeting uses
   the email ("Welcome back, ana@school.edu") even though `full_name` exists.

**Consistency**
9. **Two `TicketCard` components** (`components/cards/TicketCard.tsx`,
   `components/tickets/TicketCard.tsx`) with different layouts, and a third category-icon map that
   disagrees with `lib/utils/category.ts`.
10. **The status→badge logic is copy-pasted in 4 files** instead of using `lib/utils/status.ts`. Status
    text is lowercase ("in progress") in some places and Title Case in others.
11. **Page headers are hand-rolled** on every page (`h1` + `p`), with different sizes and colours.
    The `.heading-*` classes in `globals.css` are unused.

**Lists and forms**
12. **The admin table hides its actions until hover** (`opacity-0 group-hover:opacity-100`),
    which is invisible on touch and to discovery, and keeps a permanently **disabled** "Assign"
    button. Clicking a row does nothing; only the eye icon opens the drawer.
13. **The submit form is a plain stack of fields.** Category is a `<select>`, and there's no
    confirmation screen. After submitting, the user is dropped on the detail page with only a toast.

**Entry pages and settings**
14. **The landing page (`app/page.tsx`) is a title and two buttons.** Login and register are an
    unbranded card on an empty background.
15. **Profile is read-only.** You can't edit your name and there's no theme preference.
16. **Missing loading states:** `/dashboard`, `/admin/dashboard`, `/admin/users`,
    `/admin/analytics` and `/profile` have no `loading.tsx` matching their layout, so they fall back
    to the generic `app/loading.tsx`.

---

## Stage 1 — Shared building blocks (fixes 9, 10, 11)

### Phase 1.1 — One status label helper
**File:** `lib/utils/status.ts`
**Change:** add `getStatusLabel(status)` → "Pending", "Assigned", "In Progress", "Completed",
"Cancelled". Make `formatStatus` an alias so existing callers keep working.
**Acceptance:** tsc passes. No UI change yet.

### Phase 1.2 — `StatusBadge` component
**New file:** `components/ui/StatusBadge.tsx`: `<Badge variant={getStatusBadgeVariant(s)}>{getStatusLabel(s)}</Badge>`.
**Acceptance:** renders all five statuses in both themes.

### Phase 1.3 — Remove the 4 duplicate `statusVariant` functions
**Files:** each file reported by `grep -rn "const statusVariant" app components`.
**Change:** replace the local function + `Badge` with `StatusBadge`. One file per commit-sized step
is fine, but do them all in this phase.
**Acceptance:** that grep returns nothing. Every status reads in Title Case.
*As built:* also replaced every hand-written `.replace("_", " ")` label (activity feed, analytics,
charts, toasts, filter options) with `getStatusLabel` / `getCategoryLabel`. Category options for
the submit form now come from `CATEGORY_OPTIONS` in `lib/utils/category.ts`.

### Phase 1.4 — One category helper everywhere
**Files:** `components/cards/TicketCard.tsx`, any other `categoryIconMap`.
**Change:** delete local maps and use `getCategoryMeta` from `lib/utils/category.ts` for both the
icon and the label.
**Acceptance:** `grep -rn "categoryIconMap" components` returns nothing. Labels read "IT Equipment",
"Air Conditioning" (not "it equipment").

### Phase 1.5 — `PageHeader` component
**New file:** `components/ui/PageHeader.tsx`
**Props:** `title`, `description?`, `actions?: ReactNode` (right-aligned, wraps under the title on
mobile). Uses `.heading-md` and `.body-base`.
**Acceptance:** renders with and without actions at 375px and 1280px.

### Phase 1.6 — `StatCard` component
**New file:** `components/ui/StatCard.tsx`
**Props:** `label`, `value`, `icon`, `tone: "neutral" | "warning" | "info" | "success" | "danger"`,
`href?`. With `href`, the whole card is a `Link` with hover/focus states and a small `ChevronRight`.
The icon always sits in a 40px tinted circle.
**Acceptance:** linked and unlinked variants look identical apart from the hover affordance.

### Phase 1.7 — Single `TicketCard`
**Files:** `components/tickets/TicketCard.tsx` (keep), `components/cards/TicketCard.tsx` (delete),
`components/lists/MyTicketsList.tsx`.
**Change:** one card. Left: `TicketThumbnail` (or category icon tile when no photo). Body: category
label, location with `MapPin`, 1-line description. Right: `StatusBadge` + `RelativeTime`.
Optional `href` (defaults to `/tickets/[id]`). Point `MyTicketsList` at it.
**Acceptance:** student list, maintenance list and maintenance dashboard all use the same card.
`components/cards/` is gone.

### Phase 1.8 — Stage 1 gate

---

## Stage 2 — Navigation & app shell (fixes 1–5)

### Phase 2.1 — Single nav config
**New file:** `components/layout/navItems.ts`
**Change:** export `getNavSections(role)` returning labelled sections, each with
`{ name, href, icon, mobile?: boolean }`:
- **student/teacher/staff:** *Main*: Dashboard, My Tickets, Submit Ticket.
- **maintenance:** *Work*: Dashboard, Maintenance Tickets. *Personal*: My Tickets, Submit Ticket.
- **admin:** *Overview*: Dashboard, Analytics. *Manage*: All Tickets, Users. *Personal*: My
  Tickets, Submit Ticket.
Mark at most 4 items per role `mobile: true`.
**Acceptance:** a unit-free check: logging `getNavSections` for each role shows the lists above.

### Phase 2.2 — Sidebar renders the config
**File:** `components/layout/Sidebar.tsx`
**Change:** remove the hard-coded `slice(0, 3)` / href filters and render sections from 2.1.
**Acceptance:** maintenance sees "Work" first. Admin sees no "Administration" grab-bag.

### Phase 2.3 — Role-aware mobile nav
**File:** `components/layout/MobileNav.tsx`
**Change:** render the `mobile: true` items + a final **Profile** item. Admin:
Dashboard · Tickets (`/admin/tickets`) · Users · Profile. Maintenance: Dashboard · Queue
(`/maintenance/tickets`) · Submit · Profile.
**Acceptance:** at 375px every role can reach its main pages.

### Phase 2.4 — Brand mark
**New file:** `components/ui/BrandMark.tsx`: a 32px rounded-lg primary square with a `Wrench`
icon + "SchoolFix" wordmark (`showText` prop). Use it in the sidebar header. Remove the duplicate
navbar brand on `md+` (keep it on mobile, where there's no sidebar).
**Acceptance:** the brand shows exactly once at every width.

### Phase 2.5 — Navbar user menu
**New file:** `components/layout/UserMenu.tsx` (client)
**Change:** the avatar becomes a button opening a small menu: name + role, **Profile**,
**Theme** (Light / Dark / System), **Sign out** (reuses the `signOut` server action via
`<form>`). Esc and click-outside close it. Arrow keys move between items, and focus returns to
the button. Replace the separate "Sign Out" button in `Navbar.tsx`.
**Acceptance:** keyboard-only users can open it, pick each item, and close it.

### Phase 2.6 — Real theme switching in production
**Files:** `components/layout/ThemeProvider.tsx` (new), `app/layout.tsx`
**Change:** store the preference in `localStorage` (`"light" | "dark" | "system"`, wrapped in
try/catch). Apply the `dark` class on `<html>`. Follow `prefers-color-scheme` for `system`. Add a tiny
inline script in `<head>` that applies the class before paint (no flash). Keep `DarkModeToggle`
for dev or delete it once the menu works.
**Acceptance:** in `npm run start`, choosing Dark persists across reloads with no white flash.
*As built:* the head script lives in `components/layout/themeScript.ts`, because exports from a
`"use client"` file reach server components as references, not strings. The provider waits for the
stored value before applying, so it never overrides the head script. Default is **System**. The dev-only
`components/dev/DarkModeToggle.tsx` is deleted. Admins no longer have "Maintenance Tickets" in the
sidebar (per 2.1). They reach every ticket from All Tickets.

### Phase 2.7 — Stage 2 gate

---

## Stage 3 — Dashboards that lead somewhere (fixes 6–8)

### Phase 3.1 — Student dashboard
**File:** `app/dashboard/page.tsx`
**Change:** `PageHeader` "Hi, {first name}" + primary action **Submit a ticket**. Four `StatCard`s
linking to `/tickets/my?status=…`. "Recent tickets" uses `TicketCard` (clickable). The empty state
uses `EmptyState` with a "Submit your first ticket" link.
**Acceptance:** every number and ticket on the page is clickable.

### Phase 3.2 — Maintenance dashboard
**File:** `app/maintenance/dashboard/page.tsx`
**Change:** `PageHeader` with greeting + action **Open queue**. `StatCard`s link to
`/maintenance/tickets?status=pending|assigned|in_progress|completed`. "Open tickets" shows the oldest
first and says how long each has waited (`RelativeTime`). Fix "Completed this week" to use
`completed_at`, not `created_at`.
**Acceptance:** the oldest waiting ticket is the first thing a worker sees.

### Phase 3.3 — Admin dashboard
**File:** `app/admin/dashboard/page.tsx`
**Change:** `StatCard`s link to `/admin/tickets?status=…` (fix the `Clock` icon on Total).
**Needs attention** panel: unassigned pending tickets older than 24h, and in-progress tickets not
updated in 3 days, each linking to the ticket. Recent tickets become clickable rows with thumbnail +
`StatusBadge`. Quick stats keep users / cancelled.
**Acceptance:** an admin can go from the dashboard to any stuck ticket in one click.

### Phase 3.4 — Lists read `?status=` from the URL
**Files:** `components/lists/MyTicketsList.tsx`, `MaintenanceTicketsList.tsx`, `AdminTicketsList.tsx`
**Change:** initialise the status filter from `searchParams` and keep the URL in sync. The
maintenance list already does this, so copy its pattern.
**Acceptance:** links from 3.1–3.3 land on correctly filtered lists. Back/forward works.

### Phase 3.5 — Dashboard loading states
**New files:** `app/dashboard/loading.tsx`, `app/admin/dashboard/loading.tsx`,
`app/maintenance/dashboard/loading.tsx`: a shared `DashboardSkeleton` (header, 4 stat tiles, list).
**Acceptance:** no layout jump when the dashboard data arrives.

### Phase 3.6 — Stage 3 gate

---

## Stage 4 — Lists & tables (fixes 12)

### Phase 4.1 — Filter chips with counts
**Files:** the three list components.
**Change:** a shared `FilterChips` (`components/ui/FilterChips.tsx`) showing `Label (n)` per status.
It replaces the plain button row / `<select>`. It scrolls horizontally on mobile without a visible scrollbar.
**Acceptance:** counts match the data. The active chip has `aria-pressed`.

### Phase 4.2 — Admin table: whole row opens the drawer
**File:** `components/lists/AdminTicketsList.tsx`
**Change:** the row is clickable (and Enter/Space when focused, `tabIndex=0`). Remove the
hover-only action cell and the disabled Assign button. Add a sticky table header. Column order:
Photo, Ticket (category + location stacked), Reporter, Assigned (`PersonChip` small or "Open"),
Status, Age (`RelativeTime`).
**Acceptance:** a touch user can open any ticket. No control is invisible until hover.
*As built:* the table container no longer scrolls sideways (that broke the sticky header). The page resets to 1
when filters change. Desktop rows and phone cards now have distinct ids, so drawer focus-return hits the
right element. List URL syncing uses the current pathname and keeps query parameters it doesn't own.
Assigned shows "Open" for unclaimed pending tickets.

### Phase 4.3 — Better empty and no-results states
**Files:** the three lists.
**Change:** distinguish "no tickets at all" (with a call to action) from "no tickets match your filters"
(with a **Clear filters** button).
**Acceptance:** clearing filters from the empty state restores the full list.

### Phase 4.4 — Stage 4 gate

---

## Stage 5 — Submit a ticket (fixes 13)

### Phase 5.1 — Category tiles
**File:** `components/forms/TicketForm.tsx`
**Change:** replace the category `<select>` with a radio-group grid of tiles (icon + label from
`getCategoryMeta`, 2 columns on mobile, 3 on desktop). Use real `<input type="radio">` for
accessibility.
**Acceptance:** keyboard arrows move between tiles. The selected tile is obvious in both themes.

### Phase 5.2 — Form layout and guidance
**File:** same
**Change:** group into three titled sections: *What's wrong* (category), *Where* (location),
*Details* (description + photo). Add helper text under each ("e.g. Building B, Room 204") and a live
character count on the description.
**Acceptance:** the form reads top-to-bottom without needing the labels explained.

### Phase 5.3 — Success screen
**Files:** `components/forms/TicketForm.tsx`, `app/tickets/submit/page.tsx`
**Change:** after submit, show an in-place success state: animated check (reuse `check-draw`),
"Ticket submitted", the short ID, and two actions: **View ticket** / **Submit another**.
**Acceptance:** the user always knows the submission worked and what to do next.
*As built:* the form no longer inserts a "Ticket created" history row. It always failed, because
`old_status` is `NOT NULL`, and the timeline already shows "Ticket opened". `Textarea` now links its label
and error to the field (`useId`) and uses `aria-required` (not `required`, so native browser
validation popups don't compete with ours). Inputs are trimmed before saving, and descriptions are capped at 1000 characters.

### Phase 5.4 — Stage 5 gate

---

## Stage 6 — Landing, login, register (fixes 14)

### Phase 6.1 — Auth layout
**New file:** `components/layout/AuthLayout.tsx`
**Change:** a split layout on `lg+`. Left: a brand panel (primary gradient, `BrandMark`, one-line
pitch, three short benefit bullets). Right: the form card. On mobile, the brand mark sits above the card.
**Acceptance:** login and register share the layout (wire them up in 6.2).

### Phase 6.2 — Use it on login and register
**Files:** `app/login/page.tsx`, `app/register/page.tsx`
**Change:** wrap them in `AuthLayout`. Add a show/hide password toggle (an icon button with an
`aria-label`).
**Acceptance:** both pages look like the same product as the app shell.

### Phase 6.3 — Landing page
**File:** `app/page.tsx`
**Change:** hero (headline, sub-headline, Sign in / Create account), a 3-step "How it works"
(Report → Get it fixed → Track progress) with icons, and a footer. Signed-in users are redirected to
their role's dashboard instead of seeing the landing page.
**Acceptance:** looks intentional at 375px and 1280px in both themes.

### Phase 6.4 — Stage 6 gate

---

## Stage 7 — Profile & settings (fixes 15, 16)

### Phase 7.1 — Editable name
**File:** `app/profile/page.tsx` + new `components/profile/ProfileForm.tsx` (client)
**Change:** edit `full_name` (2–80 chars) with Save / Cancel and a toast. Email and role stay
read-only, with a note that an admin changes roles. (Check that RLS "Users can update own profile"
+ `protect_profile_role()` already allow this. Stop and ask if not, since this roadmap makes no DB changes.)
**Acceptance:** the name change shows up in the navbar after save.

### Phase 7.2 — Appearance section
**File:** same page
**Change:** a Light / Dark / System segmented control wired to the Stage 2 theme provider.
**Acceptance:** the setting matches the user menu and persists.

### Phase 7.3 — Remaining loading states
**New files:** `app/profile/loading.tsx`, `app/admin/users/loading.tsx`,
`app/admin/analytics/loading.tsx`.
**Acceptance:** every authenticated route has a loading skeleton that matches its layout.
*As built:* also added `app/tickets/submit/loading.tsx` (it inherited a list skeleton) and
`app/maintenance/tickets/loading.tsx` (it inherited a dashboard skeleton; it now reuses the ticket-list one).
7.1 needed no DB change: "Users can update own profile" plus `protect_profile_role()` already allow
name edits and block role changes. `Button` now forwards refs so focus can return to "Edit".

### Phase 7.4 — Stage 7 gate

---

## Stage 8 — Final consistency pass

### Phase 8.1 — `PageHeader` everywhere
**Files:** every `app/**/page.tsx` that still hand-rolls an `h1`.
**Acceptance:** `grep -rn "<h1" app` only finds `PageHeader`, the ticket header and the landing/auth pages.

### Phase 8.2 — Copy pass
**Change:** consistent wording: "ticket" (not "request"), sentence-case buttons ("Submit ticket"),
Title Case statuses, friendly empty states. List every changed string in the phase notes.
**Acceptance:** no two pages name the same action differently.

### Phase 8.3 — Full QA matrix
**Change:** walk every route as each role × light/dark × 375/1280. Record issues found and fixed in
this file under a "QA log" heading.
**Acceptance:** no horizontal scroll, no invisible controls, no unreadable text in any combination.

---

## Out of scope

- New features beyond presentation: notifications, search across all pages, SLA rules, realtime.
- Database or RLS changes. Phase 7.1 stops and asks if it would need one.
- Changing the brand colour (stays primary blue). Say so if you want a different palette before Stage 2.

---

## Stage 8 notes (as built)

**8.1:** `PageHeader` now heads My tickets, Maintenance tickets, All tickets (it had no heading
before), Users, Analytics (date range moved into `actions`) and Seed demo data. Analytics' four
hand-built cards became `StatCard`s. `StatCard` truncates long text values (e.g. busiest location)
and shows the full value on hover. The only remaining raw `<h1>`s are the error/404 pages, the
landing page and `AuthLayout`.

**8.2: copy changes**
- Buttons/titles → sentence case: Update status, Delete ticket, Assign ticket, Cancel ticket,
  Keep ticket, "Yes, cancel it", Start work, Mark as completed, Mark completed, Previous (was Prev).
- Nav: My tickets, Submit ticket, Maintenance tickets, All tickets.
- Stat labels: Total tickets, Open queue, Assigned to me, Completed this week. Status names stay
  Title Case ("In Progress") because they are names, matching `StatusBadge`.
- Analytics headings: Tickets over time / by category / by location. Users table: Tickets submitted.
- "request" → "ticket": student dashboard and My tickets descriptions, site description, landing footer.
- Errors read "Could not … Please try again." (status update, delete, assign, cancel, role, seed).
  "Please select a maintenance personnel" → "Pick a maintenance worker first".
- Page titles: Users (was User Management), Admin dashboard.

## QA log (8.3)

Checked in the browser (light/dark × 375/1280): landing, login, register (real pages), and every
shared component on preview pages with mock data. **Not** checked signed-in: authenticated routes need a
real session against the hosted Supabase project, so a manual pass as student / maintenance / admin is
still required.

Static checks across `app/` and `components/`:
- No hover-only controls (`opacity-0 group-hover`) remain.
- No `bg-white` without a `dark:` background.
- No fixed widths wider than a phone except decorative/`max-w` cases (AuthLayout blur, 400px card).
- Touch targets: timeline sort toggle 36px → 44px, filter chips 40px → 44px. `Button size="sm"`
  (40px) is left as-is for dense desktop toolbars.
- Raw `red-*` classes remain only in form primitives / danger button. Their contrast is documented in `globals.css`.
