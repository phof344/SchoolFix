# Pages That Need to Be Created (Missing Routes)

Based on analysis of nav links, existing components, and the 404s.

## Tickets Section (Reporter + Shared)
| Route | File to Create | Components to Use | Notes |
|---|---|---|---|
| /tickets/my | pp/tickets/my/page.tsx | MyTicketsList | Reporter only (or own tickets). Server component to fetch tickets via getTicketsByUser. |
| /tickets/submit | pp/tickets/submit/page.tsx | TicketForm | Dir exists but empty. Needs auth. Should redirect to /tickets/my on success. |
| /tickets/[id] | pp/tickets/[id]/page.tsx | TicketDetailsClient, TicketTimeline | Dir exists but empty. Needs permission checks (owner/assigned/admin). |
| /tickets/layout.tsx | pp/tickets/layout.tsx | MainLayout | **Required** - only dashboard/admin/maintenance have layouts. Without this, ticket pages won't have sidebar/nav. |

## Admin Section (Tickets)
| Route | File to Create | Components to Use | Notes |
|---|---|---|---|
| /admin/tickets | pp/admin/tickets/page.tsx | AdminTicketsList | Admin-only. Dir has only .gitkeep. |
| /admin/tickets/[id] | pp/admin/tickets/[id]/page.tsx | AdminTicketActions, modals | Admin-only ticket details/management. |

## Maintenance Section (Tickets)
| Route | File to Create | Components to Use | Notes |
|---|---|---|---|
| /maintenance/tickets/[id] | pp/maintenance/tickets/[id]/page.tsx | MaintenanceActions, StatusUpdateModal | Dir may have .gitkeep. Maintenance can see assigned; admin can see all. |

## Profile
| Route | File to Create | Components to Use | Notes |
|---|---|---|---|
| /profile | pp/profile/page.tsx | Card, UI components | MobileNav links here. Show name/email/role. |

## Summary
Total: **7 page files + 1 layout file** = 8 files to create.

Also need to fix navigation: "Assigned Tickets" in Sidebar currently points to /tickets/assigned (doesn't exist) — should point to /maintenance/tickets (page exists). MobileNav should be role-aware. This is covered in roadmap Phase 1.
