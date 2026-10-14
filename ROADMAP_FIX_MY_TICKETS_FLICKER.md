# Roadmap: Fix "My Tickets" Page Flickering & Bugs

## Incident Summary
The **My Tickets** page (`/tickets/my`) is "flickering and buggy":

- The page visibly re-loads / flashes when it is opened and again on **every** status-filter or sort change.
- Filters don't persist in the URL (a filter you set is lost if the page reloads or you share the link).
- Console warning (visible the moment the page mounts):
  `useSearchParams() should be wrapped in a suspense boundary at page "/tickets/my"`

## Root Cause Analysis (already performed)

### Bug 1 — `router.replace` targets `/tickets`, not `/tickets/my` (the flicker engine)
File: `components/lists/MyTicketsList.tsx:60-65`

```tsx
useEffect(() => {
  const params = new URLSearchParams();
  if (sort !== "newest") params.set("sort", sort);
  if (statusFilter !== "all") params.set("status", statusFilter);
  router.replace(`/tickets${params.toString() ? `?${params.toString()}` : ""}`);
}, [sort, statusFilter, router]);
```

This effect fires on **mount** and on **every sort/filter change**, and navigates to `/tickets`.

With the redirect index added in `ROADMAP_DEBUG_ROUTES_FIX.md` Phase 3 (`app/tickets/page.tsx` →
`redirect("/tickets/my")`), every one of those `router.replace` calls starts a **server round-trip**:

1. Client navigates to `/tickets?...`
2. Server runs `/tickets` → `redirect("/tickets/my")` → **307**
3. Browser follows to `/tickets/my` → full re-render of layout (2 auth DB calls) + page (1 more DB call)
4. Since the redirect drops the query string (no `searchParams` preserved), the URL ends up with no
   `?sort=...` / `?status=...` even though the user selected them.

Result: the `GET /tickets → 307 → /tickets/my` chain on every interaction = the flicker; the dropped
params = the "buggy" filter behavior.

### Bug 2 — `useSearchParams` used without a Suspense boundary
File: `components/lists/MyTicketsList.tsx:26` (`const searchParams = useSearchParams();`)

Next.js 14 requires any component calling `useSearchParams()` to be inside a `<Suspense>` boundary.
Without it, the client subtree is **de-optimized to pure client-side rendering** during SSR, which:
- logs the console warning above, and
- contributes to a flash of default/empty state before hydration.

### Bug 3 — no `loading.tsx` for `/tickets/my`
No `app/tickets/loading.tsx` exists. During any server re-render/redirect inside `/tickets`, the user
sees the previous screen with no transition, amplifying the "jumpy" feel. (Contributing factor only.)

## Fix Plan

### Phase 1 — Stop the navigation loop (primary fix)
File: `components/lists/MyTicketsList.tsx`

- Delete the `useEffect` that calls `router.replace` (lines 60-65) and the now-unused `useRouter` import.
- Keep `sort` / `statusFilter` as **local client state** seeded once from `searchParams`:
  ```tsx
  const [sort, setSort] = useState(() => searchParams.get("sort") || "newest");
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get("status") || "all");
  ```
- Filters become ephemeral UI state: clicking a chip / changing sort re-sorts **in place** with zero
  navigation → flicker gone by construction.

Acceptance:
- Clicking "Pending"/"In Progress"/… and changing sort causes **no URL change** and **no server request**.
- `GET /tickets` no longer appears in the dev log while interacting with the list.

### Phase 2 — Fix the hydration warning
File: `app/tickets/my/page.tsx`

- Wrap `<MyTicketsList ... />` in `<Suspense fallback={null}>` (or a small spinner) so the
  `useSearchParams` consumer is legitimately boundary-protected.
  ```tsx
  <Suspense fallback={<div className="text-gray-500">Loading tickets…</div>}>
    <MyTicketsList tickets={tickets} />
  </Suspense>
  ```

Acceptance:
- Dev/browser console no longer shows the "should be wrapped in a suspense boundary" warning.
- `npx tsc --noEmit` passes.

### Phase 3 — Defensive: preserve search params on the `/tickets` redirect
File: `app/tickets/page.tsx`

- Change the page to forward the incoming query string, so any stale `/tickets?sort=oldest&status=pending`
  bookmark/link keeps its filters:
  ```tsx
  export default async function TicketsIndexPage({
    searchParams,
  }: { searchParams: Record<string, string | string[] | undefined> }) {
    const search = new URLSearchParams();
    if (searchParams.sort) search.set("sort", String(searchParams.sort));
    if (searchParams.status) search.set("status", String(searchParams.status));
    redirect(`/tickets/my${search.toString() ? `?${search.toString()}` : ""}`);
  }
  ```
- Keep the plain `redirect("/tickets/my")` behavior for the no-params case.

Acceptance:
- `/tickets?status=in_progress` (authenticated) lands on `/tickets/my?status=in_progress`.
- `/tickets` still lands on `/tickets/my`.

### Phase 4 — (Optional, deferrable) reduce server latency per navigation
Files: `app/tickets/layout.tsx`, `app/tickets/[id]/page.tsx`, `lib/utils/auth.ts`

- Wrap `getUser()` / `getUserProfile()` results in React `cache()` (from `react`) so repeated Supabase
  auth lookups inside one render pass are deduplicated (layout calls `getUser` + `getUserProfile`;
  pages call them again).
- Note: with Phase 1 in place the redirect round-trip disappears, so this is purely a latency nicety.
- **Skip this phase unless the page still feels slow after Phases 1-3.**

### Phase 5 — Verify & quality gates
- Start dev server, log in as a regular user (`demo`/school account) and as admin.
- Manual checks:
  1. Open `/tickets/my` — renders once, **no** mid-mount flicker.
  2. Click each status chip and both sort options — list updates instantly, browser URL unchanged,
     dev-log shows no `GET /tickets` and no new `GET /tickets/my` per click.
  3. Visit `/tickets/my?status=in_progress&sort=oldest` directly — chips/sort reflect the URL.
  4. Visit `/tickets?status=pending` directly — redirects to `/tickets/my?status=pending` with "Pending" active.
  5. Console: no `useSearchParams` suspense warning, no hydration mismatch warnings.
- Automated gates: `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`, `npm run build`.

## Files Touched
- `components/lists/MyTicketsList.tsx` — remove navigation effect (Phase 1)
- `app/tickets/my/page.tsx` — Suspense boundary (Phase 2)
- `app/tickets/page.tsx` — preserve query params on redirect (Phase 3)
- `app/tickets/layout.tsx`, `lib/utils/auth.ts` — optional caching (Phase 4)