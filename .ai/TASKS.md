# GetIT — Task Register (Phase 1 – Phase 3)

| ID | Phase | Task | Priority | Status | Notes |
|---|---|---|---|---|---|
| P1-001..011 | 1 | Complete Admin Panel, `database_setup.sql`, tests & `Modal` focus fix | P0 | DONE | Verified locally; Admin under `/admin/*` |
| P2-001..007 | 2 | `supabase_phase2_storefront.sql`, Storefront pages, Cart, Wishlist, Checkout | P0 | DONE | Frontend verified; SQL awaiting owner execution |
| P2-008 | 2 | Execute `supabase_phase2_storefront.sql` in Supabase SQL Editor | P0 | DONE (OWNER CONFIRMED) | Confirmed by owner SQL Editor execution |
| P3-001 | 3 | Phase 3 architectural/security audit & owner approval | P0 | DONE | Approved (`go ahead`) |
| P3-002 | 3 | Write additive & hardened `supabase_phase3_staff.sql` + `docs/PHASE3_DATABASE_SETUP.md` | P0 | DONE | Generated locally; idempotent |
| P3-003 | 3 | Add `src/lib/permissions.js`, `AuthContext` overrides, `staffNavigation.js`, `staffService.js` | P0 | DONE | Tested with `staff.test.jsx` |
| P3-004 | 3 | Upgrade `StaffPage`, `RolesPage`, `OrdersPage`, `InventoryPage`, and build `AdminTasksPage`, `AdminSupportPage` | P0 | DONE | Wired to Phase 3 RPCs |
| P3-005 | 3 | Build `StaffLayout`, `StaffLoginPage`, `StaffDashboardPage`, `StaffProfilePage`, `StaffTasksPage`, `StaffOperationsPages` | P0 | DONE | Strict route & data minimization enforced |
| P3-006 | 3 | Enforce `/admin/*` (`isAdmin`) vs `/staff/*` (`isAdminOrStaff`) in `src/app/router.jsx` | P0 | DONE | Lazy route splitting preserved |
| P3-007 | 3 | Run static SQL cross-check, ESLint, Vitest (`19` tests), and Vite build | P0 | DONE | 0 lint/test/build failures |
| P3-008 | 3 | Execute `supabase_phase3_staff.sql` in Supabase SQL Editor | P0 | DONE (OWNER CONFIRMED) | Owner reported `shows success` |
| P3-009 | 3 | Live E2E verification (`npm.cmd run dev`) | P1 | PENDING | Verify `/staff/login`, RBAC isolation, tasks, support, stock requests |
