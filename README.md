# SchoolFix: School Maintenance Request and Tracking System

**Team Members:** Gabriel Baldovino, Ralph Basilio, Paul Hofileña, Keanne Quicoy  
**Course:** IS 005 - Introduction to Project Management  
**Section:** BSCS/CS41S2  
**Instructor:** Ms. Janice Capule  
**Date:** October 2026

## Tech Stack
- Next.js 14.2.35
- TypeScript
- Tailwind CSS
- Supabase (Auth, Database, Storage)
- Recharts
- React Hot Toast

## Features
- Role-based access control (Admin, Maintenance, Student/Staff)
- Ticket submission with photo uploads
- Ticket lifecycle management
- Dashboard and analytics
- User management

## Prerequisites
- Node.js 18+
- npm
- Supabase account

## Setup
1. Install dependencies: \
pm install\
2. Configure environment variables in \.env.local\:
   - NEXT_PUBLIC_SUPABASE_URL
   - NEXT_PUBLIC_SUPABASE_ANON_KEY
3. Run SQL schema: \supabase/schema.sql\
4. Create storage bucket: \	icket-photos\ (public)
5. Seed data: \supabase/seed.sql\
6. Run dev server: \
pm run dev\

## Default Test Accounts
- Admin: admin@schoolfix.com / admin123
- Maintenance: maintenance@schoolfix.com / maint123

## Scripts
- \
pm run dev\ - Development server
- \
pm run build\ - Production build
- \
pm run lint\ - Lint
- \
pm run typecheck\ - Type check
- \
pm run check:sql\ - Validate SQL

## Deployment
Deployed on Vercel. Set environment variables in Vercel dashboard.
