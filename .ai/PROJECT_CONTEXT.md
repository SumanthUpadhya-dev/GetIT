# GetIT — Project Context

**Project:** GetIT E-commerce Platform  
**Current Phase:** Phase 3 — Staff Panel and Management System (built cleanly atop Phase 1 Admin Panel + Phase 2 Customer Website)  
**Initial Market:** India (Pan-India delivery ambition; international expansion is future scope)  
**Design Direction:** Modern Athletic Premium (warm ivory `#FCFBF8`, sand `#EFE9DD`, near-black `#171613`, restrained gold `#D99A24`, Manrope sans-serif).

## Phase 1, Phase 2 & Phase 3 Scope Summary
- **Phase 1 (Admin Panel at `/admin/*`, `/admin/login`):** Complete admin operations backed by `database_setup.sql`.
- **Phase 2 (Customer Website at `/`, `/shop`, `/products/:slug`, etc.):** Storefront catalogue browsing, search/filters, PDP with variants & reviews, customer auth & address book, persistent cart (guest merge + live revalidation), private wishlist, offers/coupons, server-validated checkout (`shipping_settings.cod_enabled`), customer order history, and policy pages backed by `supabase_phase2_storefront.sql`.
- **Phase 3 (Staff Panel at `/staff/*`, `/staff/login` + Admin Governance Upgrades):**
  - Strictly separated `account_type === 'admin'` (`/admin/*`) vs `account_type IN ('admin', 'staff')` (`/staff/*`).
  - Granular RBAC with per-user permission overrides (`user_permission_overrides`: explicit `deny` > explicit `grant` > active role), server-side `has_permission(text)` + shared client `evaluateEffectivePermissions`.
  - Staff Portal: `StaffLayout`, `StaffLoginPage`, `StaffDashboardPage`, `StaffProfilePage`, `StaffTasksPage`, `StaffOrdersPage`, `StaffInventoryPage` (direct adjust + maker-checker request flow), `StaffProductsPage` (read + optional copy edit only), `StaffSupportPage` (minimized customer view), `StaffShipmentsPage` (manual tracking/handoff), `StaffNotificationsPage` (recipient-scoped), `StaffActivityPage` (own logs), and `StaffReportsPage` (non-financial workload counts).
  - Admin Phase 3 Additions: `StaffPage` overrides/suspension (`manage_user_permission_override`, `manage_staff_account_status`), `RolesPage` optional role presets in Create modal (not pre-seeded in DB), `AdminTasksPage` (`/admin/tasks`), `AdminSupportPage` (`/admin/support`), `OrdersPage` order assignment (`assign_order_to_staff`), and `InventoryPage` `"Adjustment Requests"` maker-checker review tab (`review_stock_adjustment_request`).

## Explicitly Deferred / Out of Phase 3 Scope
- Payment gateway integration or live payment refund execution, courier API integration or automated AWB/label generation, live GST invoice issuance, HR/payroll/attendance/employee rankings, vendor self-service dashboard, public wishlist sharing, 3D viewer, and AI recommendations.
