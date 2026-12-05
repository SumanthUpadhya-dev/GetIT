# Current State

Last updated: 2026-12-04 15:42 +05:30
Current phase: Phase 3 — Staff Panel and Management System
Status: IMPLEMENTATION & SQL MIGRATION APPLIED (OWNER-CONFIRMED)

## Repository state
- Workspace: `C:\Users\ASUS\OneDrive\Desktop\GetIT` (`.env` gitignored).
- Working tree contains Phase 1 Admin Panel (`/admin/*`), Phase 2 Customer Website (`/`), Phase 3 Staff Portal (`/staff/*`) + Admin Governance extensions (`/admin/tasks`, `/admin/support`, Staff overrides, Order assignment, Inventory adjustment request approvals), plus `database_setup.sql`, `supabase_phase2_storefront.sql`, `supabase_phase3_staff.sql`, `docs/`, `.ai/`, and untouched `ref/`.

## Database Setup Status
- `database_setup.sql`, `supabase_phase2_storefront.sql`, and `supabase_phase3_staff.sql`: **Owner confirmed SQL Editor execution succeeded (`shows success`)**. Live runtime E2E verification in the running app is next.

## Completed in Phase 3
- `supabase_phase3_staff.sql` (idempotent additive tables `user_permission_overrides`, `inventory_adjustment_requests`, `staff_tasks`, `support_tickets`, `support_ticket_messages`; `orders.assigned_staff_id`; 12 permission keys; hardened `has_permission(text)` with deny/grant overrides; hardened customer-only `profiles_update_customer_status_only`, recipient-scoped `admin_notifications`, own `activity_logs` select, and 10 `SECURITY DEFINER` RPCs) + `docs/PHASE3_DATABASE_SETUP.md`.
- Strict `/admin/*` (`isAdmin`) vs `/staff/*` (`isAdminOrStaff`) route boundary and `ProtectedStaffRoot` + lazy-loaded `/staff/*`, `/admin/tasks`, `/admin/support`.
- `src/lib/permissions.js` + `AuthContext.jsx` override-aware permission evaluation.
- Admin Staff (`Overrides` modal & `manage_staff_account_status`), Roles (optional Create Role templates), Orders (staff assignment), Inventory (adjustment request review tab), `AdminTasksPage`, and `AdminSupportPage`.
- Full Staff Portal (`StaffLayout`, `StaffLoginPage`, `StaffDashboardPage`, `StaffProfilePage`, `StaffTasksPage`, `StaffOperationsPages`).
- Verification: `npm.cmd run lint` (pass), `npm.cmd test` (`5` files, `19` tests pass), `npm.cmd run build` (clean lazy build), and static SQL cross-check (`20/20` RPCs, `39/39` tables matched).

## Out of Phase 3 Scope / Deferred
- Live payment gateway & automated refunds, external courier APIs, live GST invoices, HR/payroll/employee rankings, Vendor Portal, public wishlist link sharing, 3D viewer, and AI recommendations.

## Exact next action
1. Start the local dev server (`npm.cmd run dev`) and perform live E2E verification across `/`, `/admin`, `/staff/login`, `/staff/*`, `/admin/tasks`, `/admin/support`, staff role/override assignments, order assignment, and maker-checker stock requests.
