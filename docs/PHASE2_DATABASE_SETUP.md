# GetIT — Phase 2 Storefront Database Migration Guide

> **Important:** `supabase_phase2_storefront.sql` is an **additive** Phase 2 script generated locally at project root. It does **not** replace `database_setup.sql`, and has **not** been executed by the agent.

## 1. Execution Steps in Supabase SQL Editor

1. Ensure `database_setup.sql` (Phase 1) has already been executed in your Supabase project (`cipwalnxovnjulbryqpl`).
2. Open **SQL Editor** → **New query** in Supabase Dashboard.
3. Open `supabase_phase2_storefront.sql` from the GetIT project root, copy the entire contents, and click **Run**.
4. Confirm execution succeeds without errors.

## 2. What `supabase_phase2_storefront.sql` Adds

- **Tables:** `carts`, `cart_items`, `wishlists`, `wishlist_items`, `product_reviews` (all with RLS enabled).
- **Order Idempotency:** Adds `orders.idempotency_key` with a per-customer unique index.
- **Public Read RLS Policies:** Grants `anon` and `authenticated` read access strictly to active/approved `products`, `product_variants`, `variant_attribute_values`, `product_images`, `brands`, `categories`, `attributes`, `attribute_values`, active scheduled `homepage_banners`, and active scheduled `coupons`.
- **Customer Self-Service RLS:** Grants `authenticated` customers CRUD on their own `customer_addresses`, `carts`/`cart_items`, `wishlists`/`wishlist_items`, review submission (`pending`), and read access to their own `shipments`.
- **Trusted Server-Side RPCs:**
  - `get_public_store_info()` — returns safe public store & shipping configuration (no secrets).
  - `get_public_variant_stock(uuid[])` — returns live stock availability for active variants.
  - `update_customer_profile(text, text)` — safely updates `full_name` and `phone` without allowing `account_type` or `is_active` tampering.
  - `validate_coupon_for_cart(text, jsonb)` — server-side coupon validation and INR paise discount calculation.
  - `place_customer_order(uuid, text, text, text)` — atomic stock-locked COD order creation (strictly blocked unless `shipping_settings.cod_enabled = true` in `/admin/shipping`).

## 3. Enabling COD Testing (Optional)

By default in Phase 1, `shipping_settings.cod_enabled` is `false`. Without a Phase 5 Payment Gateway, `/checkout` will show `"Payment setup pending"` and keep order placement disabled until you enable **Cash on Delivery (COD)** inside `/admin/shipping`.
