# Class Manager (frontend)

Frontend for the Tuition Class Manager (SRS v2.0). This repo is **frontend only**: all data is mock data in `src/lib/mock` and `src/lib/permissions/data.ts`. Auth is a mock session in `localStorage`.

## Stack
Next.js (App Router) · TypeScript · Tailwind CSS v4 · TanStack Query · lucide-react

## Run
```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```
Demo login: any valid email and a 6+ character password. Choose Teacher or Assistant on the login screen to see the role-based dashboard.

## Routes
Pages follow the SRS mockup breadcrumbs: `/login`, `/dashboard`, `/students`, `/students/[id]`, later `/classes/[slug]/materials|quizzes|gradebook` and `/quizzes/[slug]`.

API routes live in `src/app/api/**` at the exact paths in SRS §7. They return **mock data** from `src/server/mock-db.ts`. When the backend is built, replace the inside of each handler (or point `src/lib/api/client.ts` at the real server). Screens only talk to `src/lib/api/*`, so they do not change.
Paths marked ASSUMED in the code (`/api/students`, `/api/classes`, `/api/students/:id/approve`) are not in the SRS yet; confirm them with the v1.0 API list.
Errors use the SRS shape `{ "error": "...", "reason": "..." }`.

## Built so far
- `/login`
- `/dashboard` (teacher and assistant variants, mobile friendly)
- `/permissions` (role dropdown, per-user overrides, pagination, add new feature)
- App shell: sidebar on desktop, bottom tab bar on mobile (320px, no horizontal scroll)
- `/students` (search, class and status filters, pagination, approve, add student via API) and `/students/[id]` (basic profile)
- `/classes` (search, pagination, add and edit class with per-class fee and grace period) and `/classes/[slug]` (overview and students tabs)
- `/attendance` (pick class and date, scan or type a student ID, manual Present/Absent, mark all present; opened from the dashboard with `?class=&date=`)
- `/fees` (monthly dues with month, class and status filters, record payment, bank slip upload and teacher review, grace extension, printable receipts)
- Receipts print in thermal style (80 mm by default). The header (name, address, phone, logo), footer and paper width come from the shop profile at `GET/PATCH /api/settings/shop`, which the Settings page will edit
- Other routes show a "not built yet" placeholder

## Structure
```
src/
  app/                 routes only (thin pages)
    login/
    (app)/             authenticated shell: dashboard, permissions, [section] placeholder
  components/
    ui/                Button, Card, Field, StatusPill
    layout/            Sidebar, Topbar, BottomNav, AppShell, nav config
  features/            one folder per feature (auth, dashboard, permissions)
  lib/
    mock/              mock data (replace with API calls)
    permissions/       types, pure logic, mock data
```
Add new screens as `src/features/<name>/` plus a thin page in `src/app/(app)/<name>/page.tsx`, and remove its entry from the placeholder by adding the real route.

## Design rules (SRS §8, NFR-1, NFR-11)
See `docs/ui-guidelines.md` for the button, badge and pill rules.
- Flat, dense, border-led. No gradients, no shadows.
- Colours and fonts live only in `src/app/globals.css`.
- Status is always a `StatusPill` (dot + text), never colour alone.
- Every screen must work at 320px with no horizontal scroll.

## Next steps
1. Replace mock auth with real auth; enforce roles server-side (SRS §3).
2. Wire the dashboard's assistant rules and the sidebar to the permission store.
3. Build Students (list, add + guardian OTP, profile + QR), then Attendance, Fees, Overdue, Messages.
4. LMS (v2.0): add tabs and nav items later; the shell and permission matrix already support new features.