# GetIT — Architecture (Phase 1 + Phase 2 + Phase 3)

## System Architecture
- **Frontend:** React 18 + Vite + JavaScript + Tailwind CSS v4 + React Router v7 + Lucide Icons with route-level lazy code splitting (`React.lazy` + `Suspense`).
- **Backend / BaaS:** Supabase (PostgreSQL, Auth, Storage, RLS, and hardened `SECURITY DEFINER` RPCs).

## Route & Security Boundaries
1. **Customer Storefront (`/`, `/shop`, `/categories/:slug`, `/brands/:slug`, `/products/:slug`, `/search`, `/offers`, `/cart`, `/wishlist`, `/login`, `/register`, `/forgot-password`, `/account/*`, `/checkout`, `/order-confirmation/:id`, policy pages):**
   - Public routes read only active/approved catalogue data under `anon`/`authenticated` RLS.
   - Customer routes (`/account/*`, `/checkout`, `/order-confirmation/:id`) isolate data strictly to `auth.uid()`.
2. **Admin Panel (`/admin/*`, `/admin/login`):**
   - Protected by `ProtectedAdminRoot` + `PermissionRoute`, strictly checking `isAdmin` (`account_type === 'admin'` + active roles).
   - Staff accounts (`account_type === 'staff'`) and Customers (`account_type === 'customer'`) attempting to visit `/admin/*` receive `AccessDeniedView`.
3. **Staff Operations Portal (`/staff/*`, `/staff/login`):**
   - Protected by `ProtectedStaffRoot` (`isAdminOrStaff`) + `PermissionRoute`, rendering `StaffLayout`.
   - Admins may inspect or switch into `/staff` (`isAdmin` shows `"Admin Panel"` shortcut); Staff cannot switch into `/admin`.
4. **Effective Permission Precedence (Database + Client):**
   - `evaluateEffectivePermissions` (`src/lib/permissions.js`) mirrors PostgreSQL `has_permission(text)`:
     `inactive / customer -> false` > `super_admin -> true` > `explicit deny override -> false` > `explicit grant override -> true` > `active role permission -> true`.
5. **Trusted Server-Side Logic:**
   - Order pricing/coupons/stock/checkout, staff suspension, permission overrides, order assignment, maker-checker stock request approvals, shipment tracking updates, task transitions, support ticket replies, and non-financial operational workload summaries execute inside PostgreSQL `SECURITY DEFINER` RPCs (`SET search_path = public`).
