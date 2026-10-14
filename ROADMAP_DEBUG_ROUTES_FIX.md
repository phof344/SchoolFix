# Roadmap: Debug & Fix Broken Ticket Routes

## Incident Summary
Two runtime failures reported while testing as an admin user:

1. **Admin → "All Tickets"** renders Next.js "Application error: a server-side exception has occurred" (`Digest: 3723817030`).
2. **"My Tickets"** renders `404 — This page could not be found.`

Server console evidence captured by the user:

```
○ Compiling /admin/tickets ...
⨯ {
  code: 'PGRST201',
  details: [
    { cardinality: 'many-to-one', embedding: 'tickets with profiles',
      relationship: 'tickets_assigned_to_fkey using tickets(assigned_to) and profiles(id)' },
    { cardinality: 'many-to-one', embedding: 'tickets with profiles',
      relationship: 'tickets_reporter_id_fkey using tickets(reporter_id) and profiles(id)' }
  ],
  hint: "Try changing 'profiles' to one of the following:
         'profiles!tickets_assigned_to_fkey', 'profiles!tickets_reporter_id_fkey'.",
  message: "Could not embed because more than one relationship was found for 'tickets' and 'profiles'",
  digest: '3723817030'
}
...
GET /tickets/my?_rsc=5a2jx 200
○ Compiling /_not-found ...
GET /tickets 404
```

## Root Cause Analysis (already performed)

### Bug A — `PGRST201` on `/admin/tickets`
- File: `lib/utils/admin.ts:9`
- Query: `.select("*, reporter:profiles(full_name,email), assignee:profiles(full_name,email)")`
- The `tickets` table has **two** foreign keys into `profiles`:
  - `reporter_id → profiles.id` (`tickets_reporter_id_fkey`)
  - `assigned_to → profiles.id` (`tickets_assigned_to_fkey`)
- PostgREST cannot decide which relationship `profiles(...)` refers to, so it throws `PGRST201` and the whole page 500s.
- **This is a code bug, not a schema bug.** It must be fixed with an explicit foreign-key hint per alias.

### Bug B — `404` for "My Tickets"
- The failing request in the log is `GET /tickets 404`, **not** `/tickets/my`.
- There is **no** `app/tickets/page.tsx` index route, so `/tickets` legitimately 404s.
- No source file currently links to `/tickets` (verified), so the request is coming from one of:
  - a stale client bundle / bookmark / browser history entry,
  - a manual URL, or
  - a prefetch of a route that used to exist.
- Regardless of origin, the robust fix is to add a `/tickets` index that redirects to `/tickets/my`.

### Bug C (found during investigation) — Broken active-path detection
- `app/tickets/layout.tsx:19-21`, `app/dashboard/layout.tsx`, `app/maintenance/*`, `app/profile/layout.tsx` all read
  `headers().get("x-invoke-path") || headers().get("x-matched-path") || "<fallback>"`.
- These headers are a **Pages Router** feature. In the App Router they are generally absent, so `currentPath`
  always falls back to a constant (e.g. `/tickets`). Sidebar active highlighting is therefore wrong.
- Not the cause of the 404, but it is why nav highlight state looks broken. Track and fix separately.

## Scope
- Bug A: admin ticket list must load without server exception.
- Bug B: "My Tickets" must never 404; `/tickets` resolves to the reporter list.
- Bug C: ticket pages highlight the correct nav item.
- Keep all four quality gates green: `tsc`, `lint`, `check:sql`, `build`.

---

## PHASE 0: Reproduce & Freeze the Baseline
**Goal:** Confirm the failures on a clean tree so fixes can be verified against a known state.
**Estimated:** 3-5 min
**Risk:** None (read-only)

### Steps
0.1 Confirm working tree is clean: `git status --short`
0.2 Start dev server: `npm run dev`
0.3 Log in as `admin@schoolfix.com` and open `/admin/tickets`; confirm the server exception + `PGRST201` in the terminal.
0.4 Open `/tickets` directly; confirm `404`.
0.5 Open `/tickets/my` directly; confirm it renders (200) — this proves the page itself is fine and isolates Bug B to the `/tickets` index.

### Acceptance Criteria
- [ ] Both failures reproduced
- [ ] Root cause of Bug B confirmed as missing `/tickets` index (not a broken `/tickets/my`)

---

## PHASE 1: Fix the Ambiguous Embed (Bug A)
**Goal:** Make `getAllTickets()` disambiguate the two `profiles` relationships.
**File:** `lib/utils/admin.ts`
**Estimated:** 5 min
**Risk:** Low (single-line change)

### Steps
1.1 Open `lib/utils/admin.ts`
1.2 Replace the ambiguous select with explicit FK hints.

### Change
```ts
// before
.select("*, reporter:profiles(full_name,email), assignee:profiles(full_name,email)")

// after
.select(
  "*, reporter:profiles!tickets_reporter_id_fkey(full_name,email), assignee:profiles!tickets_assigned_to_fkey(full_name,email)"
)
```

### Acceptance Criteria
- [ ] Query uses `!tickets_reporter_id_fkey` and `!tickets_assigned_to_fkey`
- [ ] No other ambiguous `profiles(` embed remains on `tickets`

### Verification
```bash
npx tsc --noEmit
```

---

## PHASE 2: Audit Other `profiles` Embeds for the Same Class of Bug
**Goal:** Ensure no other query will hit `PGRST201` when exercised.
**Files:** `lib/utils/*.ts`, `app/**/*.tsx`, `components/**/*.tsx`
**Estimated:** 5 min
**Risk:** None (investigation)

### Steps
2.1 Grep for `profiles(` across the codebase.
2.2 For each hit, confirm the source table has only one FK into `profiles`:
   - `ticket_updates.user_id` is the **only** FK from `ticket_updates` to `profiles` → `user:profiles(...)` is safe.
   - `tickets` has two FKs → must always use hints (fixed in Phase 1).
   - Any direct `from("profiles")` query is safe.

### Known hits
- `lib/utils/admin.ts:9` — fixed in Phase 1.
- `app/tickets/[id]/page.tsx:42` — `ticket_updates` embed, safe.
- `app/maintenance/tickets/[id]/page.tsx:45` — `ticket_updates` embed, safe.

### Acceptance Criteria
- [ ] All `profiles(` embeds classified as safe or fixed
- [ ] No remaining ambiguous embed on `tickets`

---

## PHASE 3: Add a `/tickets` Index Redirect (Bug B)
**Goal:** Guarantee `/tickets` resolves instead of 404ing.
**File:** `app/tickets/page.tsx` (new)
**Estimated:** 3 min
**Risk:** Very low

### Steps
3.1 Create `app/tickets/page.tsx` as a server component.
3.2 Redirect to `/tickets/my`.
3.3 Rely on `app/tickets/layout.tsx` for auth (`/tickets` is already protected by middleware).

### Implementation
```tsx
import { redirect } from "next/navigation";

export default function TicketsIndexPage() {
  redirect("/tickets/my");
}
```

### Acceptance Criteria
- [ ] `GET /tickets` no longer 404s (redirects to `/tickets/my`)
- [ ] Unauthenticated `/tickets` still redirects to login via middleware
- [ ] `tsc --noEmit` passes

---

## PHASE 4: Explain & Harden the `/tickets/my` Path
**Goal:** Prove `/tickets/my` is correct and make it resilient to the observed behavior.
**Files:** `app/tickets/my/page.tsx`, `app/tickets/layout.tsx`
**Estimated:** 5 min
**Risk:** Very low

### Steps
4.1 Re-read `app/tickets/my/page.tsx`; confirm auth redirect uses `redirectTo=/tickets/my`, then `getTicketsByUser(user.id)` and `MyTicketsList`.
4.2 Confirm `app/tickets/layout.tsx` does not redirect `/tickets/my` anywhere unexpected.
4.3 Note in the roadmap: bug B was a `/tickets` index gap, not a defect in `/tickets/my`.

### Acceptance Criteria
- [ ] `/tickets/my` renders for an authenticated user
- [ ] Unauthenticated `/tickets/my` → `/login?redirectTo=/tickets/my`

---

## PHASE 5: Fix Active-Path Detection (Bug C)
**Goal:** Highlight the correct sidebar/mobile nav item on ticket pages.
**Files:** `app/tickets/layout.tsx` (and align other layouts if chosen)
**Estimated:** 10-15 min
**Risk:** Medium (shared layout behavior)

### Background
`x-invoke-path` / `x-matched-path` are not reliably set in the App Router, so `currentPath` always equals the
fallback string. Options:

- **Option A (recommended, client-side):** make `Sidebar`/`MobileNav` derive the active path from
  `usePathname()`.
- **Option B (server, limited):** keep accepting `currentPath` but pass the real path from a client wrapper.

### Steps (Option A sketch)
5.1 Import `usePathname` into `Sidebar.tsx` and `MobileNav.tsx`.
5.2 Replace the `currentPath` prop usage with `usePathname()` internally.
5.3 Optionally keep the prop for backward compatibility; prefer `const activePath = usePathname() ?? currentPath`.
5.4 Remove the now-unnecessary header lookups from layouts (optional cleanup).

### Acceptance Criteria
- [ ] Visiting `/tickets/my` highlights "My Tickets"
- [ ] Visiting `/tickets/submit` highlights "Submit Ticket"
- [ ] Visiting `/admin/tickets` highlights "All Tickets"
- [ ] No behavior regression in dashboard/admin/maintenance nav

> Note: delay this phase if the only goal is to unblock the two reported errors. It can ship independently.

---

## PHASE 6: Type Check
**File:** n/a
**Estimated:** 1-2 min

### Command
```bash
npx tsc --noEmit
```

### Acceptance Criteria
- [ ] 0 errors

---

## PHASE 7: Lint
**Estimated:** 1-2 min

### Command
```bash
npm run lint
```

### Acceptance Criteria
- [ ] No new errors (pre-existing `AssignTicketModal` hook warning is acceptable)

---

## PHASE 8: SQL / Schema Check
**Estimated:** 1-2 min

### Command
```bash
npm run check:sql
```

### Acceptance Criteria
- [ ] `all schema checks passed`

---

## PHASE 9: Production Build
**Estimated:** 2-5 min

### Command
```bash
npm run build
```

### Acceptance Criteria
- [ ] Build succeeds
- [ ] Route table includes `/tickets` (index), `/tickets/my`, `/admin/tickets`

---

## PHASE 10: Runtime Smoke Test (the actual fix verification)
**Goal:** Verify Bug A and Bug B are fixed in a running server.
**Estimated:** 5-10 min

### Test Cases
10.1 Start `npm run dev`.
10.2 As admin, open `/admin/tickets` → renders `AdminTicketsList`; terminal shows **no** `PGRST201`.
10.3 Confirm reporter/assignee names resolve in the list and detail pages.
10.4 Open `/tickets` → redirects to `/tickets/my` (no 404).
10.5 Open `/tickets/my` → renders list/empty state.
10.6 Open `/tickets/submit` → renders form.
10.7 Open a ticket detail from "My Tickets" → loads; timeline renders.

### Acceptance Criteria
- [ ] No server-side exception on `/admin/tickets`
- [ ] No 404 on `/tickets` or `/tickets/my`
- [ ] Reporter/assignee columns populated

---

## PHASE 11: Regression Check (other embeds)
**Goal:** Confirm adjacent pages that embed profiles still work.
**Estimated:** 5 min

### Test Cases
11.1 `/admin/tickets/[id]` loads with actions.
11.2 `/maintenance/tickets` list loads; open one → details + actions.
11.3 Timeline on detail pages shows author names.

### Acceptance Criteria
- [ ] No `PGRST` errors anywhere in the terminal during these navigations

---

## PHASE 12: Commit
**Goal:** Land the fixes with a descriptive message.

### Steps
12.1 Stage: `lib/utils/admin.ts`, `app/tickets/page.tsx` (+ layout files if Bug C fixed).
12.2 Commit.

### Suggested message
```
Fix ticket routes: disambiguate profiles embed in getAllTickets; add /tickets index redirect
```

### Acceptance Criteria
- [ ] Committed
- [ ] Working tree clean
- [ ] Commit message describes root causes

---

## Summary of Changes
| File | Change | Fixes |
|---|---|---|
| `lib/utils/admin.ts` | Add FK hints to `reporter`/`assignee` embeds | Bug A (`PGRST201`) |
| `app/tickets/page.tsx` (new) | Redirect `/tickets` → `/tickets/my` | Bug B (404) |
| `app/tickets/layout.tsx` (+ `Sidebar`/`MobileNav`) | Use real pathname for active state (optional) | Bug C (highlight) |

## Notes / Follow-ups
- **Schema correct as-is.** `tickets` intentionally has two FKs to `profiles`; the fix belongs in the query, not the DB.
- **`TicketDetailsClient` observation (out of scope):** it renders only a "Cancel Ticket" button / photo and does
  not display ticket fields; the detail pages pass only `ticketId`/`userId`. Consider a follow-up to render
  category/location/description/status. Not part of this incident.
- **Order matters:** do Phase 1 and Phase 3 first — they are the minimal changes that resolve both reported errors.
- **If Bug B persists** after Phase 3, capture the browser Network tab request that produces `/tickets` to identify
  the exact origin (bookmark vs. bundle) in Phase 10.
