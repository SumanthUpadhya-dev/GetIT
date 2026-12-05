# GetIT — Database Schema (`database_setup.sql`)

> **Execution status:** GENERATED ONLY — NOT YET EXECUTED by owner in Supabase SQL Editor.

## Overview
All monetary fields use integer paise (`BIGINT`, 1 INR = 100 paise). All timestamps use `timestamptz` (UTC) with `updated_at` triggers. Every `public` table has Row-Level Security enabled.

## Table Inventory (36 Tables)

| Domain | Table | Purpose | Key Constraints / Notes |
|---|---|---|---|
| Identity | `profiles` | Maps `auth.users(id)` to GetIT user metadata (`customer`/`admin`/`staff`) | Unique `email`; auto-populated via `on_auth_user_created` |
| RBAC | `roles` | Role definitions (`super_admin` seeded; custom roles admin-managed) | Unique `key` (`^[a-z0-9_]+$`) |
| RBAC | `permissions` | 26 granular permission keys across admin modules | Unique `key` |
| RBAC | `role_permissions` | M2M mapping between `roles` and `permissions` | PK `(role_id, permission_id)` |
| RBAC | `user_roles` | Active/revoked role assignments per `profiles` user | Unique `(user_id, role_id)` |
| RBAC | `staff_role_history` | Append-only history of `assigned`/`revoked`/`reactivated` role events | FK `user_id`, `role_id` |
| Settings/Tax | `store_settings` | Store profile, GSTIN, state code, policy/social JSONB (`default` row seeded) | Valid Indian GSTIN regex check |
| Settings/Tax | `tax_codes` | HSN/SAC codes (`goods`/`services`) | Unique `hsn_code`; empty until owner configures |
| Settings/Tax | `tax_rates` | Effective-dated CGST/SGST/IGST rates | `igst_rate = cgst_rate + sgst_rate`, date range check |
| Catalogue | `brands` | Brand directory & archival status | Unique `name`, `slug` |
| Catalogue | `categories` | Self-referencing hierarchical categories & order | `parent_id <> id` + `prevent_category_cycle()` trigger |
| Catalogue | `attributes` | Configurable attributes (`all`/`footwear`/`clothing`) | Unique `code` |
| Catalogue | `attribute_values` | Selectable option values & optional hex swatch | Unique `(attribute_id, value)` |
| Catalogue | `products` | Parent products, pricing in paise, status & approval status | `selling_price_paise <= mrp_paise`; `sale_price_paise <= selling_price_paise` |
| Catalogue | `product_variants` | Sellable SKUs with optional price overrides & low-stock threshold | Unique `sku`; triggers `ensure_variant_inventory_row()` |
| Catalogue | `variant_attribute_values` | M2M mapping between variants and attribute values | PK `(variant_id, attribute_value_id)` |
| Catalogue | `product_images` | Storage bucket/path references, primary flag, sort order, MIME/size | Unique `(storage_bucket, storage_path)` |
| Partners | `business_partners` | Shared partner organization record | Unique `partner_code`, GSTIN regex check |
| Partners | `partner_roles` | Role tags per partner (`dealer`, `supplier`, `vendor`) | Unique `(partner_id, role_type)` |
| Inventory | `inventory_balances` | Variant stock on hand, reserved qty, low-stock threshold | Non-negative checks; unique `variant_id` |
| Inventory | `inventory_movements` | Immutable ledger of every stock delta, reason & actor | `quantity_delta <> 0`, non-negative balances |
| Promotions | `coupons` | Coupon rules (`percentage` 1-100 or `fixed_paise`), validity & scope | Unique `code`, date range check |
| Promotions | `coupon_redemptions` | Redemption records per order & customer | Non-negative `discount_applied_paise` |
| Customers | `customer_addresses` | Foundational delivery/billing addresses | FK `customer_id -> profiles(id)` |
| Orders | `orders` | Order headers with address/customer snapshots & paise totals | Unique `order_number`, CGST/SGST vs IGST exclusivity |
| Orders | `order_items` | Purchase-time snapshots (name, SKU, brand, HSN, prices, tax split) | CGST/SGST vs IGST exclusivity |
| Orders | `order_status_history` | Order status transition log | Records `from_status`, `to_status`, `reason`, `changed_by` |
| Finance | `payment_records` | Foundational payment status/provider metadata (no gateway integration) | Non-negative `amount_paise` |
| Finance | `invoices` | Foundational invoice headers with issuer & GSTIN snapshots | Unique `invoice_number`, tax exclusivity |
| Finance | `invoice_items` | Foundational invoice line-item tax snapshots | Line tax rates & paise amounts |
| Finance | `refund_records` | Admin refund request/approval metadata (no live refund processing) | Positive `amount_paise` |
| Shipping | `shipping_settings` | Admin shipping/COD configuration (`default` row seeded unconfigured) | Unique `config_key` |
| Shipping | `shipments` | Foundational shipment metadata (no live courier API) | FK `order_id` |
| Content | `homepage_banners` | Banner title, CTA, Storage path, schedule & active flag | Date range check |
| Ops | `admin_notifications` | Internal alerts (e.g. low/out-of-stock from atomic stock RPC) | Read/unread tracking |
| Ops | `activity_logs` | Append-only audit log of admin mutations | Select-only for `activity_logs.view` |

## Security Functions & RPCs
- `is_super_admin()`, `is_active_admin_or_staff()`, `has_permission(text)` — `SECURITY DEFINER`, `SET search_path = public`, execute granted to `authenticated` only.
- `adjust_inventory_stock(...)` — Locks row (`FOR UPDATE`), prevents negative stock, writes movement + audit log, triggers low/out-of-stock notification.
- `transition_order_status(...)` — Enforces allowed status state machine, logs `order_status_history` & `activity_logs`.
- `manage_user_role(...)` — Enforces `staff.manage` (and `is_super_admin()` for `super_admin` role), blocks self-assignment & removing last active `super_admin`.
- `get_admin_dashboard_stats(p_days)` — Server-side aggregate metrics & daily series.
- `log_admin_activity(...)` — Authenticated admin audit writer.

## Storage Buckets
- `product-images`, `brand-assets`, `category-images`, `homepage-banners`: public read, 5 MB limit, `image/jpeg|png|webp|avif`, admin-permission-gated writes.

---

## Phase 2 Additive Schema (`supabase_phase2_storefront.sql`)
> **Execution status:** GENERATED ONLY — NOT YET EXECUTED by owner in Supabase SQL Editor.

### Additive Column & Index
- `orders.idempotency_key` (`text`) + partial unique index `idx_orders_customer_idempotency(customer_id, idempotency_key)`.

### Additive Tables (5 Tables, RLS Enabled)
- `carts` (`id`, `customer_id` unique FK -> `profiles(id)`)
- `cart_items` (`id`, `cart_id`, `variant_id`, `quantity` 1–20, unique `(cart_id, variant_id)`)
- `wishlists` (`id`, `customer_id` unique FK -> `profiles(id)`) — private only
- `wishlist_items` (`id`, `wishlist_id`, `product_id`, `variant_id`, unique `(wishlist_id, product_id)`)
- `product_reviews` (`id`, `product_id`, `customer_id`, `rating` 1–5, `title`, `body`, `status` `'pending'|'approved'|'rejected'`, `is_verified_purchase`, unique `(product_id, customer_id)`)

### Additive RLS & Trusted Storefront RPCs
- Public `SELECT` RLS on active/approved `brands`, `categories`, `attributes`, `attribute_values`, `products`, `product_variants`, `variant_attribute_values`, `product_images`, `homepage_banners` (active & within dates), `coupons` (active & within dates).
- Customer `INSERT`/`UPDATE`/`DELETE` RLS on `customer_addresses` (`customer_id = auth.uid()`) and `SELECT` on `shipments` (for own orders).
- RPCs: `get_public_store_info()`, `get_public_variant_stock(uuid[])`, `update_customer_profile(text, text)`, `validate_coupon_for_cart(text, jsonb)`, `place_customer_order(uuid, text, text, text)`.

---

## Phase 3 Additive Schema & Hardening (`supabase_phase3_staff.sql`)
> **Execution status:** Owner confirmed SQL Editor execution succeeded (`2026-12-04`).

### Additive Column & Index
- `orders.assigned_staff_id` (`uuid` FK -> `profiles(id)` `ON DELETE SET NULL`) + index `idx_orders_assigned_staff`.

### Additive Permissions (12 Keys)
- `orders.assign`, `inventory.request_adjustment`, `tasks.view_assigned`, `tasks.manage`, `tasks.update_assigned`, `support.view`, `support.reply`, `support.assign`, `shipments.view`, `shipments.update`, `activity.view_own`, `reports.view_operational`.

### Additive Tables (5 Tables, RLS Enabled)
- `user_permission_overrides` (`id`, `user_id`, `permission_id`, `effect` `'grant'|'deny'`, `reason`, `updated_by`, unique `(user_id, permission_id)`)
- `inventory_adjustment_requests` (`id`, `variant_id`, `requested_by`, `quantity_delta`, `movement_type`, `reason`, `status` `'pending'|'approved'|'rejected'`, `reviewed_by`, `reviewed_at`, `review_note`)
- `staff_tasks` (`id`, `title`, `description`, `task_type`, `priority`, `status`, `assigned_to`, `created_by`, `related_order_id`, `related_variant_id`, `due_at`, `completed_at`, `completion_note`)
- `support_tickets` (`id`, `ticket_number`, `customer_id`, `order_id`, `subject`, `category`, `priority`, `status`, `assigned_to`, `last_message_at`)
- `support_ticket_messages` (`id`, `ticket_id`, `sender_id`, `sender_role`, `is_internal_note`, `message`)

### Hardened RLS & 10 `SECURITY DEFINER` RPCs
- `has_permission(text)` updated with precedence: inactive/non-staff -> `false`, `super_admin` -> `true`, explicit `'deny'` override -> `false`, explicit `'grant'` override -> `true`, active role permission -> `true`.
- Hardened `profiles_update_customer_status_only` (`account_type = 'customer'`), `admin_notifications_*_scoped` (`recipient_user_id = auth.uid()` unless `staff.manage`), and `activity_logs_select_own_staff` (`actor_id = auth.uid()`).
- RPCs: `manage_staff_account_status`, `manage_user_permission_override`, `staff_update_own_profile`, `assign_order_to_staff`, `submit_stock_adjustment_request`, `review_stock_adjustment_request` (maker-checker guard), `staff_update_task_status`, `staff_reply_support_ticket`, `staff_update_shipment`, `get_staff_operational_summary`.
