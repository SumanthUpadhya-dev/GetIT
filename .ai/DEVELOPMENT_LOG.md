# Development Log (Phase 1)

## 2026-12-03 (Pre-Code Inspection)
- Inspected `C:\Users\ASUS\OneDrive\Desktop\GetIT\ref\` (`PROJECT_OVERVIEW.md`, `DESIGN.md`, `Premium GetIT Gold E-Commerce Emblem.png`).
- Verified emblem is `1536x1024` `Format32bppArgb` with genuine alpha transparency.

## 2026-12-03 (Phase 1 Implementation)
- **Prior directory state observed:** Empty `apps/`, `packages/`, `supabase/`, `.ai/`, `.github/` directories, stale `dist/` artifacts, `package-lock.json` without any `package.json` or source files, plus `apps/web/public/assets/brand/getit-logo-original.png` (identical SHA-256 to `ref/` emblem).
- **Cleanup:** Copied `getit-logo-original.png` to root `public/assets/brand/getit-logo-original.png` and removed empty stub directories (`apps/`, `packages/`, `supabase/`, `.github/`, stale `package-lock.json`) while keeping `ref/` untouched.
- **Database deliverable:** Created root `database_setup.sql` (27 numbered sections, 36 tables, 8 functions/RPCs, triggers, RLS policies, 4 Storage buckets/policies, role/permission & initial settings seeds, guarded manual bootstrap block, and 9 verification queries) and `docs/DATABASE_SETUP.md`.
- **Frontend deliverable:** Built React + Vite + JavaScript + Tailwind CSS v4 Admin Panel across all 18 admin routes (`Dashboard`, `Products`, `Categories`, `Brands`, `Attributes`, `Partners`, `Inventory`, `Orders`, `Customers`, `Coupons`, `Tax`, `Banners`, `Settings`, `Shipping`, `Notifications`, `Activity`, `Staff`, `Roles`).
- **Verification:** `npm.cmd run lint` (pass), `npm.cmd test` (8/8 pass), `npm.cmd run build` (pass), and static SQL/bucket/security cross-check (pass).
- **Supabase client wiring:** Updated `src/config/env.js` and `.env.example` to support `VITE_SUPABASE_PUBLISHABLE_KEY` alongside `VITE_SUPABASE_ANON_KEY`; created gitignored local `.env` with owner-supplied `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Confirmed `@supabase/supabase-js` `2.120.0` installed.
- **Database execution state:** `database_setup.sql` is **NOT YET EXECUTED**; awaiting owner execution in Supabase SQL Editor.

## 2026-12-04 (Bugfix: Modal Textbox Focus Loss)
- **Root cause (`BUG-001`):** `src/components/common/Modal.jsx` ran `panelRef.current?.focus()` inside `useEffect(..., [open, onClose])`. Because parent pages pass inline `onClose` handlers, every keystroke inside any modal form triggered a parent re-render, re-ran the effect, and stole focus back from the active `<input>`/`<textarea>`.
- **Fix:** Stored `onClose` in `onCloseRef` and changed the focus/Escape effect dependency array to `[open]`.
- **Regression test:** Added `src/test/modal.test.jsx`.

## 2026-12-04 (Phase 2 — Customer Website Implementation)
- **Pre-code Audit:** Inspected repository, Phase 1 `database_setup.sql`, router, and `AuthContext.jsx`; reported Phase 1 verification matrix & schema gaps and received owner authorization (`start`).
- **Additive Database Script:** Created `supabase_phase2_storefront.sql` and `docs/PHASE2_DATABASE_SETUP.md` (not executed against live Supabase by agent).
- **Route & Auth Split:** Relocated Admin Panel routes to `/admin/*` and `/admin/login`; updated `AuthContext.jsx` to support customer sessions cleanly while keeping admin RBAC strict; added route-level `React.lazy` code splitting in `src/app/router.jsx`.
- **Storefront & Customer Flows:** Built `StorefrontLayout`, `ProductCard`, `HomePage`, `ShopPage`, `ProductDetailPage`, `OffersPage`, `CartContext`, `WishlistContext`, `CartPage`, `WishlistPage`, `CustomerAuthPages`, `AccountPages`, `CheckoutPage`, `CustomerOrdersPages`, `PolicyPages`, and `src/test/storefront.test.jsx`.
- **Warning Fix:** Memoized `selectedAttrIds` in `ShopPage.jsx` to clear `react-hooks/exhaustive-deps`.

## 2026-12-04 (Phase 3 — Staff Panel & Management System Implementation)
- **Pre-code Audit:** Inspected Phase 1 & Phase 2 codebase/SQL and reported verification findings, security gap on `profiles_update_admin_only`, and role seeding boundary; received owner approval (`go ahead`).
- **Additive Database Script:** Created idempotent `supabase_phase3_staff.sql` and `docs/PHASE3_DATABASE_SETUP.md` (not executed against live Supabase by agent). Fixed `DROP POLICY IF EXISTS` on notification policies for re-run safety.
- **Auth & Routing Isolation:** Added `src/lib/permissions.js`, override loading in `AuthContext.jsx`, `ProtectedStaffRoot`, strict `isAdmin` check on `ProtectedAdminRoot`, and lazy routes for `/admin/tasks`, `/admin/support`, `/staff/login`, and `/staff/*`.
- **Admin Governance & Staff Operations:** Extended `StaffPage` (permission overrides & suspension), `RolesPage` (optional role templates), `OrdersPage` (staff assignment), `InventoryPage` (maker-checker adjustment review), added `AdminTasksPage` & `AdminSupportPage`, and built the full `/staff/*` portal (`StaffLayout`, `StaffLoginPage`, `StaffDashboardPage`, `StaffProfilePage`, `StaffTasksPage`, `StaffOperationsPages`).
- **Verification:** Added `src/test/staff.test.jsx`; confirmed `npm.cmd run lint`, `npm.cmd test` (`19` tests), `npm.cmd run build`, and static SQL cross-check (`20/20` RPCs, `39/39` tables) all passed cleanly.

## 2026-12-05 (In-App Staff Account Creation)
- Added `createStaffUserAccount` (`src/services/staffService.js`) using an isolated `/auth/v1/signup` request + `manage_user_role` RPC so Admins can create new staff Auth accounts and assign roles directly inside `/admin/staff` (`StaffPage.jsx`) without opening Supabase Dashboard or disrupting their active Admin session.
- Added duplicate-email precheck, temporary password generator, and copyable credentials confirmation modal (including automatic detection if Supabase email confirmation is enabled).
- Added unit tests in `src/test/staff.test.jsx` (`21` total passing tests, clean `eslint src` and `vite build`).
