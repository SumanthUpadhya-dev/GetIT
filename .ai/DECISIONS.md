# Decisions Register

## DEC-001 to DEC-006 (Phase 1)
- Phase 1 Stack: React + Vite + JavaScript + Tailwind CSS v4 + Supabase (`database_setup.sql` at root).
- Money stored in integer paise (`INR`, `BIGINT`); zero invented GST rates or admin users.
- Unified `business_partners` + `partner_roles` preserving Dealer/Supplier/Vendor distinctions.

## DEC-007 to DEC-010 (Phase 2)
- Relocated Admin Panel routes to `/admin/*` & `/admin/login` while Customer Storefront owns `/`.
- Delivered additive `supabase_phase2_storefront.sql` with public/customer RLS and `SECURITY DEFINER` RPCs; COD checkout gated on `shipping_settings.cod_enabled`.
- Guest cart `{ variantId, quantity }` merges on sign-in with live DB revalidation; Wishlists remain private; 3D viewer and AI recommendations deferred.

## DEC-011: Strict `/admin/*` vs `/staff/*` Route Isolation (Phase 3)
- **Status:** Implemented
- **Decision:** Restrict `ProtectedAdminRoot` strictly to `account_type === 'admin'` (`isAdmin`) and create an isolated `/staff/*` portal (`ProtectedStaffRoot`) for `account_type IN ('admin', 'staff')`.

## DEC-012: Override-Capable Least-Privilege RBAC without Unapproved Pre-Seeded Staff Roles (Phase 3)
- **Status:** Implemented
- **Decision:** Add `user_permission_overrides` (`deny` > `grant` > role union) and harden `has_permission(text)` in `supabase_phase3_staff.sql`. Keep operational role definitions (`order_staff`, `inventory_staff`, etc.) as optional UI templates inside `RolesPage.jsx` rather than seeding them unapproved into `public.roles`.

## DEC-013: Hardened Phase 1 Profile Mutation & Scoped Notifications/Activity RLS (Phase 3)
- **Status:** Implemented (Pending owner SQL execution)
- **Decision:** Restrict `profiles_update_customer_status_only` to `account_type = 'customer'` and require `manage_staff_account_status` RPC for staff suspension/reactivation; scope `admin_notifications` strictly to `recipient_user_id = auth.uid()` unless holding `staff.manage`; allow `activity.view_own` strictly for `actor_id = auth.uid()`.

## DEC-014: Maker-Checker Inventory Adjustment Request Workflow & Non-Financial Staff Reports (Phase 3)
- **Status:** Implemented
- **Decision:** Warehouse staff without `inventory.adjust` submit requests (`submit_stock_adjustment_request`) reviewed by Admin (`review_stock_adjustment_request` blocking self-approval except `super_admin`). `get_staff_operational_summary` excludes revenue, profit, margins, and peer rankings.
