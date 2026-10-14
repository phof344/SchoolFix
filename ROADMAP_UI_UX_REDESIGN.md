# Roadmap: Applied UI/UX Redesign for All Existing Pages

> Goal: apply the "Invisible Design" framework (8pt grid, typography hierarchy, semantic color +
> dark/light modes, glassmorphism, micro-interactions, adaptive mobile/desktop, WCAG 2.2 AA,
> performance, design tokens) to **every page** of SchoolFix.
>
> **Execution rule:** one phase at a time. Every phase is deliberately tiny (1–3 files, one obvious
> change). After each phase run `npx tsc --noEmit` (and the gates listed in Stage 12 at stage ends).
> Do not start the next phase until the previous phase's acceptance line is true.

## Baseline audit (already performed)

**Assets we start from (good):**
- Variable font **Geist Sans** + Geist Mono already loaded in `app/layout.tsx` (font-display fine).
- `components/ui/*` primitive set: Button, Input, Select, Textarea, Card, Badge, Modal, EmptyState,
  LoadingSpinner.
- Login page already: top-aligned labels, `aria-invalid`, `aria-describedby`, error text, focus rings.
- Admin table already degrades to mobile link-cards.
- Maintenance dashboard is the only "real" dashboard (admin + reporter are placeholders).
- `react-hot-toast` Toaster present; `lucide-react` icons; `recharts` for analytics.

**Gaps to close (the work):**
- No design tokens beyond `primary`; no semantic/surface/elevation tokens.
- No dark mode (`dark:` variants unused, `darkMode` unset).
- Shell (Sidebar/Navbar/MobileNav) is flat solid-white; no glass/blur; no `aria-current`.
- No skeleton screens; only spinners; zero `loading.tsx` / `error.tsx` / `not-found.tsx`.
- No `prefers-reduced-motion` handling; no micro-interaction/pressed states; no focus-visible sweep.
- Icon-only buttons missing `aria-label` (e.g. admin table row actions).
- Forms validate on submit, not on blur; duplicated field class strings in login/register.
- Photo rendering uses plain `<img>` (no `next/image`); no CLS reserve.
- Reporter + admin dashboards are placeholder stubs.
- Toaster styled with defaults only.

---

## Stage 1 — Design tokens & foundations
*(Files: `tailwind.config.ts`, `app/globals.css`)*

- **Phase 1.1** — Enable dark mode: add `darkMode: "class"` to `tailwind.config.ts`.
- **Phase 1.2** — Add semantic color tokens to `theme.extend.colors`:
  `success`, `warning`, `danger`, `info` (full 50–700 stops each, AA-tested values).
- **Phase 1.3** — Add `surface` token (`surface` light / `surface-dark`) for the elevated layer, and
  wire `Card`/`Navbar`/`Sidebar` backgrounds through it in later phases.
- **Phase 1.4** — Add `shadow` system token overrides: redefine `shadow-sm/md/lg/xl` as large,
  diffuse, low-opacity shadows (e.g. `0 10px 40px rgba(0,0,0,.05)`); add dark-mode shadow overrides
  (`dark:shadow-...` handled via `.dark` class in globals).
- **Phase 1.5** — Base layer (`globals.css`): `body` becomes `bg-gray-50 dark:bg-gray-950
  dark:text-gray-100`; add `::selection` color; styled thin scrollbar for the app scroll region.
- **Phase 1.6** — Focus-visible ring default: a `.focus-ring` utility (``focus:outline-none
  focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2``) in
  `@layer utilities`.
- **Phase 1.7** — Typography rhythm: heading classes (`.heading-lg/.heading-md`) with the
  `1.25`-ratio scale, near-perfect `line-height` (1.1–1.3 headings, 1.6 body), and a `.max-w-prose`
  wrapper (`measure` ≤ 75ch).
- **Phase 1.8** — Motion safety: global `@media (prefers-reduced-motion: reduce)` block disabling
  animations/transitions (used by every later animation).

## Stage 2 — Component library upgrade
*(Files: `components/ui/*`)*

- **Phase 2.1** — `Button`: add `active:scale-[0.98] transition-transform`, all variants get dark
  styles (`dark:bg-...`), enforce `min-h-[40px]` (sm) / `min-h-[44px]` (md+).
- **Phase 2.2** — `Input`: `min-h-[44px]`, dark border/bg/text, fix autofill styling
  (webkit box-shadow override), keep existing `label/error/required` API.
- **Phase 2.3** — `Select`: add chevron icon (CSS `bg-[url]`), dark styles, `min-h-[44px]`.
- **Phase 2.4** — `Textarea`: dark styles, `min-h-[44px]`, monospace for debug only (none).
- **Phase 2.5** — `Badge`: dark variants (translucent bg, brighter text) for success/warning/danger/info.
- **Phase 2.6** — `Card`: use surface token, soft `shadow-md`, optional `hover` lift
  (`hover:-translate-y-0.5 hover:shadow-lg`), dark surface.
- **Phase 2.7** — `Modal`: becomes a **bottom sheet on mobile** (`items-end sm:items-center`,
  `rounded-t-2xl sm:rounded-xl`), entrance slide/fade animation (respect reduced-motion), backdrop
  blur (`backdrop-blur-sm bg-black/40`), dark panel, focus trap + return focus to trigger.
- **Phase 2.8** — `EmptyState`: dark styles, icon sits in a soft circular tinted chip.
- **Phase 2.9** — New `components/ui/Skeleton.tsx` (shimmer block with `dark:` variant);
  add `components/ui/SkeletonText.tsx` helpers for card/virtual-row placeholders.
- **Phase 2.10** — Style the `Toaster` in `app/layout.tsx` with `toastOptions` (rounded, surface
  colors, dark-aware) replacing default styling.

## Stage 3 — Accessibility & interaction standards (all pages)
*(Files: `app/*/layout.tsx`, `components/**`)*

- **Phase 3.1** — Add "Skip to content" link (visually hidden until focus) into `MainLayout`,
  `app/login/layout.tsx`, `app/register` markup.
- **Phase 3.2** — `aria-current="page"` on active nav link in `Sidebar` and `MobileNav`.
- **Phase 3.3** — `aria-label`s for all icon-only controls: admin table Eye/UserPlus buttons,
  ticket action icon buttons, photo controls (upload/delete), toast closers. (Grep `lucide` icon-only
  buttons and label each.)
- **Phase 3.4** — Touch targets ≥44px: filter chips (MyTickets/admin lists), nav items, icon
  buttons, close button, Export CSV — add `min-h`/padding where smaller.
- **Phase 3.5** — Focus sweep: replace ad-hoc `focus:outline-none` with the `.focus-ring` utility on
  buttons/links/inputs; verify Tab order per page in Stage 12.
- **Phase 3.6** — Pressed states: `active:bg-*`/`active:scale-*` on buttons, cards, nav links,
  chips (mobile feedback).
- **Phase 3.7** — Contrast check pass on the semantic tokens chosen in 1.2; adjust stops to pass
  WCAG AA (4.5:1 body, 3:1 large) in both modes; document in `globals.css` comment.

## Stage 4 — App shell & navigation (all routes inherit)
*(Files: `components/layout/*`, `app/*/layout.tsx`)*

- **Phase 4.1** — `Sidebar`: `bg-white/80 backdrop-blur` (glass), dark surface, section labels,
  active item gets a left accent bar + tinted pill (keeps `usePathname` active logic).
- **Phase 4.2** — `Navbar`: sticky (`sticky top-0 z-20`), glass (`bg-white/80 backdrop-blur dark:bg-gray-900/80`),
  add avatar chip with initials, keep Sign Out; hide "SchoolFix" link on desktop (sidebar already
  brands) to reduce duplication.
- **Phase 4.3** — `MobileNav`: dark surface, active **pill** behind icon, safe-area padding
  (`pb-[env(safe-area-inset-bottom)]`), guaranteed ≥44px taps.
- **Phase 4.4** — `MainLayout`: `h-dvh` fallbacks, consistent scroll area with gutter, container
  `max-w-5xl` for lists/detail, `max-w-7xl` for dashboards/analytics; keep `py-6`.
- **Phase 4.5** — `app/loading.tsx` fallback using `Skeleton` (top-level route group);
  per-group `loading.tsx` placeholders for `tickets`, `admin/tickets`, `maintenance`.
- **Phase 4.6** — Styled `app/error.tsx` and `app/not-found.tsx` (surface card, tokens, dark,
  "Go home" button) + `not-found` for missing ticket ids already returns `notFound()`.

## Stage 5 — Auth pages & placeholder dashboards
- **Phase 5.1** — `app/login/page.tsx`: swap duplicated field classes for `ui/Input`; add
  **on-blur** validation (validate the blurred field, clear on focus); glass auth card
  (`bg-white/70 backdrop-blur` → dark); heading/paragraph spacing rhythm; submit uses `Button`.
- **Phase 5.2** — `app/register/page.tsx`: same treatment as login (on-blur validation, Input/Select,
  glass card, `Button`).
- **Phase 5.3** — Reporter `app/dashboard/page.tsx`: replace placeholder stub with a real, minimal
  dashboard — stat tiles (own tickets, pending, in-progress, completed), recent tickets list
  (reuses `getTicketsByUser`) — all token- and dark-aware.
- **Phase 5.4** — Admin `app/admin/dashboard/page.tsx`: replace placeholder stub with stat tiles
  (total, pending, in-progress, completed) + recent activity feed (reuses existing
  `lib/utils/admin.ts` queries), token/dark-aware.

## Stage 6 — Reporter tickets
- **Phase 6.1** — `components/cards/TicketCard.tsx`: card polish (padded radius, hover lift now from
  Card, dark lists), category→icon mapping for visual scannability.
- **Phase 6.2** — `app/tickets/my/page.tsx` + `MyTicketsList`: chips → 44px pill buttons with active
  fill, dark, use `Skeleton` for the list while suspended.
- **Phase 6.3** — `components/forms/TicketForm.tsx` + `app/tickets/submit/page.tsx`: single-column
  form, inline on-blur validation, dark, sticky submit bar on mobile.
- **Phase 6.4** — `app/tickets/[id]/page.tsx` + `TicketDetailsClient` + `TicketTimeline`:
  header hierarchy ("category · location" sub-line), timeline nodes styled (dot + connector line,
  dark), action buttons use `Button`, confirm-cancel via `Modal` (bottom-sheet on mobile).

## Stage 7 — Admin
- **Phase 7.1** — `components/lists/AdminTicketsList.tsx`: dark table (`thead` tinted, row hover
  reveal actions), aria-labels on action buttons, 44px row-actions, mobile cards polish, pagination
  polish (Page X of Y + prev/next as `Button`s).
- **Phase 7.2** — `app/admin/tickets/[id]/page.tsx` + `AdminTicketActions` + `AssignTicketModal`:
  detail layout polish, modal bottom-sheet + dark (inherits Modal upgrade), select/buttons token-aware.
- **Phase 7.3** — `app/admin/users/page.tsx` + `UserManagementList` + `ConfirmDeleteModal`: card/table
  polish, dark, touch targets, delete confirm via Modal bottom-sheet.
- **Phase 7.4** — `app/admin/analytics/page.tsx` + `AnalyticsClient` + charts: chart colors from CSS
  variables (dark-aware palette), card polish, tooltip surface styling.
- **Phase 7.5** — `app/admin/seed/page.tsx`: spacing/label polish only (minor), ensure it matches shell.

## Stage 8 — Maintenance
- **Phase 8.1** — `app/maintenance/tickets/page.tsx` + `MaintenanceTicketsList`: card polish, dark,
  status chips consistent with Stage 6.
- **Phase 8.2** — `app/maintenance/tickets/[id]/page.tsx` + `StatusUpdateModal` + `MaintenanceActions`:
  modal bottom-sheet/dark, note-field on-blur validation, buttons token-aware.
- **Phase 8.3** — `app/maintenance/dashboard/page.tsx`: stat card polish (icon tinted chips, dark),
  recent list dark, page-level skeleton via group `loading.tsx`.

## Stage 9 — Profile
- **Phase 9.1** — `app/profile/page.tsx`: card polish, avatar chip with initials, dark, labeled value
  rows with better rhythm; aligns with `MainLayout` visuals.
- **Phase 9.2** — Consolidate duplicate field markup: replace login/register inline classes with
  `ui/Input`/`ui/Select` everywhere (single source of truth for dark + validation styling).

## Stage 10 — Motion & delight (respects reduced-motion)
*(require Phase 1.8 done first)*
- **Phase 10.1** — Add `framer-motion` dependency (`npm i framer-motion`); create
  `components/motion/*` primitives: `fade-in`, `slide-up`, `scale-in` with spring easing and a
  `motion-safe` guard (skip entirely under reduced-motion).
- **Phase 10.2** — Apply subtle entrance animations to page content in `MainLayout`
  (fade/slide-up per route change) — low amplitude, fast.
- **Phase 10.3** — Animate `Modal` open/close (spring scale/slide) and backdrop fade.
- **Phase 10.4** — List polish: row entrance stagger for lists (my tickets, admin table, maintenance
  cards) — very subtle, disabled on reduced-motion.
- **Phase 10.5** — Micro-interactions: pressed states finish (from 3.6), hover-reveal secondary
  actions (admin rows, ticket cards), success "draw" on status-change toasts.
- **Phase 10.6** — Add mobile scroll-to-top button in `MainLayout` (appears after scroll, `Motion` fade).

## Stage 11 — Performance as UX
- **Phase 11.1** — `next/image` for ticket photos in cards/detail (lazy, `sizes`, explicit
  `aspect`/width-height to kill CLS); keep public-URL sources for storage links.
- **Phase 11.2** — CLS audit: reserve card/list heights while `loading`/suspense (Skeleton already),
  `min-h` on paragraphs with missing data, image aspect ratios.
- **Phase 11.3** — Capture baseline Lighthouse (Mobile + Desktop) before changes and re-run after:
  record LCP/INP/CLS; fix anything failing (<1.5s LCP, <100ms INP, <0.05 CLS target).

## Stage 12 — Verification & gates (final)
- **Phase 12.1** — Dark-mode sweep: walk every route with `.dark` toggled (add a temporary
  `dark` class toggle on `<html>` in dev only), fix contrast/readability findings.
- **Phase 12.2** — Keyboard-only sweep: Tab through every page; all controls operable, focus visible,
  modal traps/releases correctly.
- **Phase 12.3** — Touch/thumb sweep (viewport ≤430px): all key actions reachable with the bottom
  nav/thumb; no hover-only interactions; targets ≥44px.
- **Phase 12.4** — Reduced-motion sweep: `prefers-reduced-motion: reduce` → no spring/page
  animations, content still fully usable.
- **Phase 12.5** — Automated a11y scan (axe via Lighthouse) on all routes; fix AA failures.
- **Phase 12.6** — Full gate run: `npx tsc --noEmit`, `npm run lint`, `npm run check:sql`,
  `npm run build` — all green; then commit (all 12 stages).

## Files touched (overview)
- `tailwind.config.ts`, `app/globals.css` — tokens, dark mode, motion safety
- `components/ui/*` — Button/Input/Select/Textarea/Badge/Card/Modal/EmptyState/Skeleton/Toaster styles
- `components/layout/*` — Sidebar/Navbar/MobileNav/MainLayout shells
- `app/*` — loading/error/not-found, dashboards, auth, tickets, admin, maintenance, profile pages
- `components/lists/*`, `components/cards/*`, `components/forms/*`, `components/tickets/*`,
  `components/admin/*`, `components/maintenance/*`, `components/charts/*` — per-page application
- `package.json` — `framer-motion` (Phase 10.1)