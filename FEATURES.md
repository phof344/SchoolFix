# SchoolFix - Complete Features Documentation

## Overview
SchoolFix is a comprehensive school maintenance request and tracking system built with Next.js 14, TypeScript, Tailwind CSS, and Supabase. It provides role-based access control for reporters (students/staff), maintenance personnel, and administrators.

## 1. Authentication & Authorization
- Email/password registration and login
- Supabase Auth integration
- Secure session management with Auth Helpers
- Role-based access control (RBAC): student, maintenance, admin
- Protected routes via middleware
- Automatic role-based redirects after login
- Session validation on protected pages
- Forgot / reset password via Supabase recovery email
- Passwords require at least 8 characters
- Optional signup restriction to allowed school email domains
- Admin-created accounts must replace their temporary password on first login
- Row Level Security (RLS) on all database tables
- Role verification from profiles table
- Server-side and client-side auth checks

## 2. User Roles & Permissions
### Reporter (Student/Staff)
- Submit maintenance tickets with an optional photo taken with the in-app camera, the device camera, or chosen from the device
- View personal ticket history with filters/search/sort
- View ticket details and timeline
- Cancel tickets while in pending status
- In-app notifications when a ticket is claimed, progresses, or is completed
- Signed-in status board with "Me too" counts (no photos, descriptions, or names)

### Maintenance Personnel
- View assigned tickets
- Update status: assigned → in_progress → completed
- Add notes when updating status
- View ticket details and timeline
- Access maintenance dashboard

### Administrator
- Full system access
- View/manage all tickets
- Assign tickets to maintenance
- Update/delete tickets with confirmations
- User management (view, change roles)
- Admin dashboard with statistics
- Analytics with charts and metrics, including per-worker workload and time per step
- CSV export of tickets
- Edit ticket category, location, and description
- Bulk assign, complete, or delete selected tickets
- Hide or restore tickets on the status board

## 3. Ticket Management
- Ticket submission form with validation
- Categories: AC, Electrical, Plumbing, Furniture, Lighting, Other
- Statuses: pending, assigned, in_progress, completed, cancelled
- Photo upload with drag-drop, validation (type/size), preview, remove
- Photos upload only on submit, and are removed if the ticket insert fails
- Uploads to Supabase Storage (ticket-photos bucket, 5 MB, JPEG/PNG/WebP)
- Deleting a ticket also deletes its photo
- Progress steps (inspected, parts ordered, on hold, scheduled)
- Automatic timestamps and status tracking
- Ticket updates create timeline entries

## 4. Dashboards
- Reporter Dashboard: stats, recent tickets, submit CTA
- Maintenance Dashboard: assigned stats, recent assigned tickets
- Admin Dashboard: system stats, category/status charts, recent activity

## 5. Lists, Search & Filtering
- My Tickets: status filter, search, sort (newest/oldest)
- Assigned Tickets: status filter, search, sort
- All Tickets (Admin): status/category filters, global search, sort, pagination (20/page)
- Responsive: table on desktop, cards on mobile
- CSV export from admin all tickets view

## 6. Ticket Details & Timeline
- Full ticket details with reporter/assignee info
- Photo display with modal preview
- Vertical timeline showing all status updates with notes and timestamps
- Role-based action buttons
- Access control enforced

## 7. Admin Features
- User Management: list, search, filter by role, inline role change
- Analytics: date ranges (7/30/90/all), metrics (avg resolution, completed, top category, busiest location), charts (line/bar)
- Assign tickets with modal
- Edit tickets in a modal
- Hide or restore tickets on the status board
- Bulk actions: assign, mark completed, delete
- Delete tickets with confirmation (and their photos)
- Activity feed

## 8. UI Components & Layout
Layout: Navbar, Sidebar, MobileNav, MainLayout  
UI: Button, Input, Select, Textarea, Card, Badge, Modal, LoadingSpinner, EmptyState  
Tickets: TicketCard, TicketTimeline, TicketDetailsClient, PhotoModal  
Forms: PhotoUpload, TicketForm  
Charts: TicketCharts, SimpleChart  
Admin: ActivityFeed, AdminTicketsList, UserManagementList, AnalyticsClient, AssignTicketModal, ConfirmDeleteModal, AdminTicketActions  
Lists: MyTicketsList, MaintenanceTicketsList

## 9. Utilities
Auth, Tickets, Maintenance, Admin, CSV helpers

## 10. Data Model
Tables: profiles, tickets, ticket_updates  
RLS enabled, FKs with CASCADE deletes  
Storage: ticket-photos bucket (public)

## 11. Technical
Next.js 14 App Router, TypeScript, Tailwind CSS, Supabase, Recharts, React Hot Toast, date-fns, lucide-react  
Responsive design, error handling, loading/empty states
