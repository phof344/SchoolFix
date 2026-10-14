# SchoolFix - Comprehensive User Manual

## Table of Contents
1. [Introduction](#introduction)
2. [System Overview](#system-overview)
3. [Getting Started](#getting-started)
4. [Reporter Guide (Students/Staff)](#reporter-guide-studentsstaff)
5. [Maintenance Personnel Guide](#maintenance-personnel-guide)
6. [Administrator Guide](#administrator-guide)
7. [Common Tasks](#common-tasks)
8. [Tips & Best Practices](#tips--best-practices)
9. [Troubleshooting](#troubleshooting)
10. [FAQ](#faq)

## Introduction
SchoolFix is a comprehensive school maintenance request and tracking system designed to streamline the process of reporting, tracking, assigning, and resolving maintenance issues across campus. It provides role-based access control to ensure users only access features appropriate to their role.

**Purpose:** Improve communication between students/staff, maintenance personnel, and administrators for efficient maintenance issue resolution.

## System Overview
SchoolFix consists of three user roles with distinct permissions:

| Role | Primary Responsibility | Key Features |
|---|---|---|
| Reporter (Student/Staff) | Report maintenance issues | Submit tickets, track personal tickets, cancel pending tickets |
| Maintenance Personnel | Resolve maintenance issues | View assigned tickets, update status, add progress notes |
| Administrator | Manage the system | Full system access, assign tickets, manage users, view analytics, export data |

## Getting Started

### Test Accounts
Use these accounts to explore the system:

| Role | Email | Password |
|---|---|---|
| Admin | admin@schoolfix.com | admin123 |
| Maintenance | maintenance@schoolfix.com | maint123 |

**Note:** New registrations create reporter accounts by default.

### Accessing the System
1. Open your web browser and navigate to the application URL
2. Click "Login" or go directly to /login
3. Enter your credentials and click "Login"
4. You will be automatically redirected to your role-specific dashboard

### Registration (New Reporters)
1. Go to /login and click "Sign up" or navigate to /register
2. Enter your full name, email address, and password
3. Click "Register"
4. Log in with your new credentials
5. You will be redirected to the reporter dashboard

---

## Reporter Guide (Students/Staff)

### Dashboard
The reporter dashboard provides an overview of your tickets:
- **Total Tickets** - All tickets you've submitted
- **Pending** - Awaiting assignment
- **In Progress** - Being worked on
- **Completed** - Resolved
- **Cancelled** - Cancelled requests
- **Recent Tickets** - Your 5 most recent tickets
- **Submit Ticket** - Quick access to ticket submission

### Submitting a New Ticket
1. From dashboard: Click "Submit Ticket"
2. Or navigate to "Submit Ticket" in sidebar (or /tickets/submit)
3. Complete the form:
   - **Category**: Select from AC, Electrical, Plumbing, Furniture, Lighting, or Other
   - **Location**: Enter specific location (e.g., "Room 302", "3rd Floor Corridor", "Computer Lab 1")
   - **Description**: Provide detailed description of the issue
   - **Photo (Optional)**: Upload image showing the issue

4. Click "Submit Ticket"
5. You'll see a success notification and be redirected to "My Tickets"

**Photo Upload Requirements:**
- Formats: JPEG, PNG, GIF, WebP
- Maximum size: 5MB
- Can drag and drop or click to select
- Click "Remove" to change photo

### Viewing My Tickets
1. Go to "My Tickets" from sidebar (/tickets)
2. **Filters**: Filter by status (All, Pending, Assigned, In Progress, Completed, Cancelled)
3. **Search**: Search by location, description, or category
4. **Sort**: Sort by Newest or Oldest
5. Click any ticket card to view full details

### Viewing Ticket Details
Ticket details page shows:
- Ticket ID (shortened)
- Category and location
- Full description
- Current status with color-coded badge
- Photo (click to view full size in modal)
- Creation date and time
- Reporter information
- Complete timeline of all updates
- Available actions based on status

### Cancelling a Ticket
1. Open ticket details
2. If status is "Pending", click "Cancel Ticket"
3. Confirm cancellation
4. Ticket status changes to "Cancelled" and appears in timeline

**Note:** Tickets cannot be cancelled once assigned to maintenance personnel.

---

## Maintenance Personnel Guide

### Dashboard
Maintenance dashboard shows:
- **Assigned to Me** - All tickets assigned to you
- **Pending Assigned** - Newly assigned, not started
- **In Progress** - Currently being worked on
- **Completed This Week** - Completed in current week
- **Recent Assigned Tickets** - Your 5 most recent assigned tickets

### Assigned Tickets
1. Go to "Assigned Tickets" (/maintenance/tickets)
2. Filter by status: All, Assigned, In Progress, Completed
3. Search by location, description, or category
4. Sort by Newest or Oldest
5. Click ticket to view details

### Starting Work
1. Open ticket with status "Assigned"
2. Click "Start Work"
3. Add optional notes (e.g., "Arrived on site, diagnosing issue")
4. Click "Confirm"
5. Status changes to "In Progress"
6. Update appears in timeline

### Completing Work
1. Open ticket with status "In Progress"
2. Click "Mark as Completed"
3. Add optional completion notes (e.g., "Repaired, tested, working properly")
4. Click "Confirm"
5. Status changes to "Completed"
6. Completion timestamp recorded
7. Update appears in timeline

### Ticket Timeline
Timeline shows chronological history including:
- When ticket was created
- When assigned
- When work started
- When completed
- All status changes with user, timestamp, and notes

---

## Administrator Guide

### Admin Dashboard
Comprehensive overview:
- Total tickets across all users
- Pending, In Progress, Completed, Cancelled counts
- Total registered users
- Tickets by Category (bar chart)
- Tickets by Status (pie chart)
- Recent Activity feed (last 10 updates)

### All Tickets Management
1. Go to "All Tickets" (/admin/tickets)
2. View as table (desktop) or cards (mobile)
3. **Filters:** By status, by category
4. **Search:** Search across location, description, category, reporter name/email
5. **Sort:** Newest, Oldest, or by Status
6. **Pagination:** Navigate through pages (20 per page)
7. **Export CSV:** Download filtered/results as CSV

**Table Columns:** ID, Category, Location, Reporter, Assigned To, Status, Created, Actions

### Assigning Tickets
1. Open ticket from All Tickets
2. Click "Assign to Personnel"
3. Select maintenance staff from dropdown
4. Add optional assignment note
5. Click "Assign"
6. If pending, status automatically becomes "Assigned"
7. Assignment logged in timeline

### Managing Ticket Status
1. Open ticket details
2. Use status dropdown to change status
3. Change is logged automatically
4. Completion/cancellation timestamps set appropriately

### Deleting Tickets
1. Open ticket details
2. Click "Delete Ticket"
3. Confirm in modal (this action cannot be undone)
4. Ticket and all associated updates deleted (cascade)

### User Management
1. Go to "Users" (/admin/users)
2. View all users with name, email, role, join date, tickets submitted
3. Search by name or email
4. Filter by role (Admin, Maintenance, Student)
5. Change user role using inline dropdown
6. Changes save immediately with confirmation

**User Roles:**
- Student: Reporter access only
- Maintenance: Maintenance access only
- Admin: Full system access

### Analytics
1. Go to "Analytics" (/admin/analytics)
2. Select date range: Last 7 days, 30 days, 90 days, or All time
3. **Metrics:**
   - Average resolution time (completed tickets in period)
   - Tickets completed in selected period
   - Most common category
   - Busiest location
4. **Charts:**
   - Tickets over time (line chart)
   - Tickets by category (bar chart)
   - Tickets by location (bar chart - top 10)

### Seed Demo Data
1. Go to /admin/seed
2. Click "Generate Demo Data" (or use supabase/seed.sql for bulk seeding)

---

## Common Tasks

### How to Report an Issue Quickly
1. Login → Dashboard → Submit Ticket
2. Fill required fields
3. Attach photo if helpful
4. Submit

### How to Check Ticket Status
1. Reporter: My Tickets → Click ticket
2. Maintenance: Assigned Tickets → Click ticket
3. Admin: All Tickets → Click ticket

### How to Resolve an Issue (Maintenance)
1. Open assigned ticket → Start Work (add notes)
2. Complete work → Mark as Completed (add notes)

---

## Tips & Best Practices

- **Be specific**: Include exact room numbers, building names, and detailed descriptions
- **Add photos**: Photos help maintenance identify and prepare for issues faster
- **Check regularly**: Monitor ticket status for updates/requests for clarification
- **Clear notes**: Maintenance should add clear progress/completion notes
- **Proper categories**: Select the most accurate category
- **Search effectively**: Use search to find tickets quickly in large lists
- **Use filters**: Narrow down lists by status for better focus

---

## Troubleshooting

| Issue | Possible Cause | Solution |
|---|---|---|
| Cannot login | Wrong credentials | Check email/password, verify caps lock |
| Photo upload fails | File too large or wrong type | Use JPEG/PNG/GIF/WebP under 5MB |
| Cannot cancel ticket | Status not pending | Only pending tickets can be cancelled |
| Access denied | Wrong role/unauthorized route | Check you're logged in with correct account |
| Page not loading | Network/cache issue | Refresh page, clear cache, check connection |
| Changes not showing | Cache/refresh issue | Refresh browser |
| Form won't submit | Missing required fields | Complete all required fields (marked) |

---

## FAQ

**Q: Who can register?**  
A: Anyone can register. New accounts default to reporter (student/staff) role.

**Q: Can I change my role?**  
A: Only administrators can change user roles.

**Q: How long can photos be?**  
A: Maximum 5MB. Supported formats: JPEG, PNG, GIF, WebP.

**Q: Can I edit a submitted ticket?**  
A: No, tickets cannot be edited after submission. Contact admin if changes needed.

**Q: Who sees my tickets?**  
A: Only you (reporter), assigned maintenance personnel, and administrators.

**Q: What happens when I delete a ticket?**  
A: Only admins can delete. Deletion permanently removes the ticket and all history.

**Q: How are resolution times calculated?**  
A: From ticket creation to completion timestamp (admin analytics).
