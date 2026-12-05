# GetIT — Progress Tracker

## Phase 1 — Admin Panel & Consolidated Database
- All Admin modules implemented under `/admin/*` (`/admin/login` for admin auth).
- `database_setup.sql` generated (27 sections, 36 tables, 8 RPCs, 4 Storage buckets).

## Phase 2 — Customer Website
| ID | Workstream | Status | Notes / Evidence |
|---|---|---|---|
| P2-SQL | `supabase_phase2_storefront.sql` & `docs/PHASE2_DATABASE_SETUP.md` | **GENERATED (NOT EXECUTED)** | Additive carts, wishlists, reviews, `orders.idempotency_key`, public-read & customer RLS, 5 RPCs. |
| P2-AUTH | Route split (`/admin/*` vs `/`), dual-mode `AuthContext` | **DONE** | Customers access `/login` -> `/`; Admins access `/admin/login` -> `/admin/*`. |
| P2-STORE | `StorefrontLayout`, `HomePage`, `ShopPage`, `ProductDetailPage`, `OffersPage` | **DONE** | Server filters/sorting/pagination, variant imagery, reviews, deterministic related products. |
| P2-ACCT | Customer Auth, Account, Cart, Wishlist, Checkout, Orders, Policies | **DONE** | Guest cart merge + live revalidation; COD gated by `shipping_settings.cod_enabled`. |

## Phase 3 — Staff Panel & Management System
| ID | Workstream | Status | Notes / Evidence |
|---|---|---|---|
| P3-SQL | `supabase_phase3_staff.sql` & `docs/PHASE3_DATABASE_SETUP.md` | **GENERATED (NOT EXECUTED)** | 12 permission keys, `user_permission_overrides`, `staff_tasks`, `support_tickets`, `support_ticket_messages`, `inventory_adjustment_requests`, `orders.assigned_staff_id`, hardened RLS & 10 RPCs. |
| P3-AUTH | `evaluateEffectivePermissions`, `AuthContext` overrides, `/admin` vs `/staff` split | **DONE** | `/admin/*` restricted to `account_type === 'admin'`; `/staff/*` isolated under `ProtectedStaffRoot`. |
| P3-ADMIN | Staff overrides/suspension, Roles presets, `AdminTasksPage`, `AdminSupportPage`, Orders assign, Inventory request approval | **DONE** | Maker-checker stock approval rule enforced in SQL + Admin UI. |
| P3-STAFF | `StaffLayout`, Dashboard, Profile, Tasks, Orders, Inventory, Products, Support, Shipments, Notifications, Own Activity, Reports | **DONE** | Zero financial/margin/ranking widgets; customer contact minimized; verified with `staff.test.jsx`. |
