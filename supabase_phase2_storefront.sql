-- ============================================================================
-- GetIT — Phase 2 Customer Storefront Additive SQL Script
-- ============================================================================
-- File: supabase_phase2_storefront.sql
-- Purpose: Additive tables, public-read storefront RLS, customer self-service
--          RLS, cart/wishlist/reviews schema, and trusted server-side RPCs
--          for Phase 2 Customer Website.
--
-- IMPORTANT EXECUTION NOTES:
-- 1. Execute database_setup.sql (Phase 1) FIRST if not already executed.
-- 2. Execute this script manually in Supabase SQL Editor.
-- 3. Non-destructive & rerunnable (no DROP TABLE / DROP SCHEMA / TRUNCATE).
-- 4. Checkout order creation strictly verifies shipping_settings.cod_enabled;
--    if COD is disabled in Admin Shipping Settings, order placement is blocked
--    until COD is approved or a Phase 5 Payment Gateway is integrated.
-- ============================================================================


-- ============================================================================
-- SECTION 1: ADDITIVE ORDER IDEMPOTENCY COLUMN
-- ============================================================================
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_customer_idempotency
  ON public.orders(customer_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;


-- ============================================================================
-- SECTION 2: ADDITIVE STOREFRONT TABLES (CARTS, WISHLISTS, PRODUCT REVIEWS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT carts_customer_unique UNIQUE (customer_id)
);

CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0 AND quantity <= 20),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT cart_items_unique_variant UNIQUE (cart_id, variant_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON public.cart_items(cart_id);

CREATE TABLE IF NOT EXISTS public.wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT wishlists_customer_unique UNIQUE (customer_id)
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id uuid NOT NULL REFERENCES public.wishlists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT wishlist_items_unique_product UNIQUE (wishlist_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_items_wishlist_id ON public.wishlist_items(wishlist_id);

CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_verified_purchase boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT product_reviews_unique_customer_product UNIQUE (product_id, customer_id)
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_product ON public.product_reviews(product_id, status, created_at DESC);


-- ============================================================================
-- SECTION 3: UPDATED_AT TRIGGERS FOR ADDITIVE TABLES
-- ============================================================================
DO $$
DECLARE
  v_tbl text;
  v_tables text[] := ARRAY['carts', 'cart_items', 'wishlists', 'product_reviews'];
BEGIN
  FOREACH v_tbl IN ARRAY v_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', v_tbl, v_tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      v_tbl, v_tbl
    );
  END LOOP;
END $$;


-- ============================================================================
-- SECTION 4: PUBLIC-READ & CUSTOMER SELF-SERVICE RLS POLICIES
-- ============================================================================
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- 4.1 Public catalogue read (active & approved only)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='brands' AND policyname='brands_public_read') THEN
    CREATE POLICY brands_public_read ON public.brands FOR SELECT TO anon, authenticated
      USING (status = 'active');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='categories' AND policyname='categories_public_read') THEN
    CREATE POLICY categories_public_read ON public.categories FOR SELECT TO anon, authenticated
      USING (is_active = true AND is_archived = false);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attributes' AND policyname='attributes_public_read') THEN
    CREATE POLICY attributes_public_read ON public.attributes FOR SELECT TO anon, authenticated
      USING (is_active = true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attribute_values' AND policyname='attribute_values_public_read') THEN
    CREATE POLICY attribute_values_public_read ON public.attribute_values FOR SELECT TO anon, authenticated
      USING (is_active = true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='products_public_read') THEN
    CREATE POLICY products_public_read ON public.products FOR SELECT TO anon, authenticated
      USING (status = 'active' AND approval_status IN ('not_required', 'approved'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_variants' AND policyname='product_variants_public_read') THEN
    CREATE POLICY product_variants_public_read ON public.product_variants FOR SELECT TO anon, authenticated
      USING (
        is_active = true
        AND EXISTS (
          SELECT 1 FROM public.products p
          WHERE p.id = product_id
            AND p.status = 'active'
            AND p.approval_status IN ('not_required', 'approved')
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='variant_attribute_values' AND policyname='variant_attr_values_public_read') THEN
    CREATE POLICY variant_attr_values_public_read ON public.variant_attribute_values FOR SELECT TO anon, authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.product_variants pv
          JOIN public.products p ON p.id = pv.product_id
          WHERE pv.id = variant_id
            AND pv.is_active = true
            AND p.status = 'active'
            AND p.approval_status IN ('not_required', 'approved')
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_images' AND policyname='product_images_public_read') THEN
    CREATE POLICY product_images_public_read ON public.product_images FOR SELECT TO anon, authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.products p
          WHERE p.id = product_id
            AND p.status = 'active'
            AND p.approval_status IN ('not_required', 'approved')
        )
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='homepage_banners' AND policyname='homepage_banners_public_read') THEN
    CREATE POLICY homepage_banners_public_read ON public.homepage_banners FOR SELECT TO anon, authenticated
      USING (
        is_active = true
        AND is_archived = false
        AND (starts_at IS NULL OR starts_at <= timezone('utc', now()))
        AND (ends_at IS NULL OR ends_at >= timezone('utc', now()))
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='coupons' AND policyname='coupons_public_active_read') THEN
    CREATE POLICY coupons_public_active_read ON public.coupons FOR SELECT TO anon, authenticated
      USING (
        status = 'active'
        AND (starts_at IS NULL OR starts_at <= timezone('utc', now()))
        AND (ends_at IS NULL OR ends_at >= timezone('utc', now()))
      );
  END IF;
END $$;

-- 4.2 Customer address CRUD & shipment read scoped to auth.uid()
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='customer_addresses' AND policyname='customer_addresses_insert_self') THEN
    CREATE POLICY customer_addresses_insert_self ON public.customer_addresses FOR INSERT TO authenticated
      WITH CHECK (customer_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='customer_addresses' AND policyname='customer_addresses_update_self') THEN
    CREATE POLICY customer_addresses_update_self ON public.customer_addresses FOR UPDATE TO authenticated
      USING (customer_id = auth.uid())
      WITH CHECK (customer_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='customer_addresses' AND policyname='customer_addresses_delete_self') THEN
    CREATE POLICY customer_addresses_delete_self ON public.customer_addresses FOR DELETE TO authenticated
      USING (customer_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shipments' AND policyname='shipments_select_owner') THEN
    CREATE POLICY shipments_select_owner ON public.shipments FOR SELECT TO authenticated
      USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid()));
  END IF;
END $$;

-- 4.3 Carts & Wishlists RLS (strict customer ownership)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='carts' AND policyname='carts_owner_all') THEN
    CREATE POLICY carts_owner_all ON public.carts FOR ALL TO authenticated
      USING (customer_id = auth.uid())
      WITH CHECK (customer_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='cart_items' AND policyname='cart_items_owner_all') THEN
    CREATE POLICY cart_items_owner_all ON public.cart_items FOR ALL TO authenticated
      USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.customer_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.customer_id = auth.uid()));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='wishlists' AND policyname='wishlists_owner_all') THEN
    CREATE POLICY wishlists_owner_all ON public.wishlists FOR ALL TO authenticated
      USING (customer_id = auth.uid())
      WITH CHECK (customer_id = auth.uid());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='wishlist_items' AND policyname='wishlist_items_owner_all') THEN
    CREATE POLICY wishlist_items_owner_all ON public.wishlist_items FOR ALL TO authenticated
      USING (EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.customer_id = auth.uid()))
      WITH CHECK (EXISTS (SELECT 1 FROM public.wishlists w WHERE w.id = wishlist_id AND w.customer_id = auth.uid()));
  END IF;
END $$;

-- 4.4 Product Reviews RLS (public reads approved; customer writes own; admin moderates)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_reviews' AND policyname='product_reviews_public_approved_read') THEN
    CREATE POLICY product_reviews_public_approved_read ON public.product_reviews FOR SELECT TO anon, authenticated
      USING (status = 'approved' OR customer_id = auth.uid() OR public.has_permission('products.update'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_reviews' AND policyname='product_reviews_customer_insert') THEN
    CREATE POLICY product_reviews_customer_insert ON public.product_reviews FOR INSERT TO authenticated
      WITH CHECK (customer_id = auth.uid() AND status = 'pending');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_reviews' AND policyname='product_reviews_customer_update') THEN
    CREATE POLICY product_reviews_customer_update ON public.product_reviews FOR UPDATE TO authenticated
      USING (customer_id = auth.uid())
      WITH CHECK (customer_id = auth.uid() AND status = 'pending');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_reviews' AND policyname='product_reviews_admin_moderate') THEN
    CREATE POLICY product_reviews_admin_moderate ON public.product_reviews FOR UPDATE TO authenticated
      USING (public.has_permission('products.update'))
      WITH CHECK (public.has_permission('products.update'));
  END IF;
END $$;


-- ============================================================================
-- SECTION 5: TRUSTED PUBLIC & CUSTOMER SERVER-SIDE RPCS
-- ============================================================================

-- 5.1 Safe public store & shipping policy summary (no internal secrets/GSTIN leakage)
CREATE OR REPLACE FUNCTION public.get_public_store_info()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'store_name', COALESCE(ss.store_name, 'GetIT'),
    'support_email', ss.support_email,
    'support_phone', ss.support_phone,
    'city', ss.city,
    'state', ss.state,
    'currency_code', COALESCE(ss.currency_code, 'INR'),
    'gst_registration_status', COALESCE(ss.gst_registration_status::text, 'unconfigured'),
    'social_links', COALESCE(ss.social_links, '{}'::jsonb),
    'policy_content', COALESCE(ss.policy_content, '{}'::jsonb),
    'shipping', jsonb_build_object(
      'is_configured', COALESCE(sh.is_configured, false),
      'courier_selection_status', COALESCE(sh.courier_selection_status, 'undecided'),
      'standard_shipping_paise', sh.standard_shipping_paise,
      'free_shipping_threshold_paise', sh.free_shipping_threshold_paise,
      'cod_enabled', COALESCE(sh.cod_enabled, false),
      'cod_fee_paise', sh.cod_fee_paise,
      'delivery_notes', sh.delivery_notes,
      'return_policy_summary', sh.return_policy_summary,
      'serviceable_regions', COALESCE(sh.serviceable_regions, '[]'::jsonb)
    )
  )
  FROM public.store_settings ss
  LEFT JOIN public.shipping_settings sh ON sh.config_key = 'default'
  WHERE ss.store_key = 'default'
  LIMIT 1;
$$;

-- 5.2 Safe public stock availability for active variants
CREATE OR REPLACE FUNCTION public.get_public_variant_stock(p_variant_ids uuid[])
RETURNS TABLE (
  variant_id uuid,
  available_quantity integer,
  in_stock boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pv.id AS variant_id,
    GREATEST(0, COALESCE(ib.quantity_on_hand, 0) - COALESCE(ib.reserved_quantity, 0))::integer AS available_quantity,
    (GREATEST(0, COALESCE(ib.quantity_on_hand, 0) - COALESCE(ib.reserved_quantity, 0)) > 0) AS in_stock
  FROM public.product_variants pv
  JOIN public.products p ON p.id = pv.product_id
  LEFT JOIN public.inventory_balances ib ON ib.variant_id = pv.id
  WHERE pv.id = ANY(p_variant_ids)
    AND pv.is_active = true
    AND p.status = 'active'
    AND p.approval_status IN ('not_required', 'approved');
$$;

-- 5.3 Customer profile safe self-update (prevents role/account_type tampering)
CREATE OR REPLACE FUNCTION public.update_customer_profile(
  p_full_name text,
  p_phone text DEFAULT NULL
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.profiles%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  UPDATE public.profiles
  SET full_name = COALESCE(trim(p_full_name), ''),
      phone = NULLIF(trim(COALESCE(p_phone, '')), ''),
      updated_at = timezone('utc', now())
  WHERE id = auth.uid()
    AND is_active = true
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active profile not found.';
  END IF;

  RETURN v_row;
END;
$$;

-- 5.4 Server-side coupon validation (computes discount in integer paise)
CREATE OR REPLACE FUNCTION public.validate_coupon_for_cart(
  p_code text,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
  v_total_selling bigint := 0;
  v_eligible_selling bigint := 0;
  v_total_redemptions integer := 0;
  v_customer_redemptions integer := 0;
  v_discount bigint := 0;
  v_item jsonb;
  v_var_id uuid;
  v_qty integer;
  v_unit_selling bigint;
  v_prod_id uuid;
  v_brand_id uuid;
  v_cat_id uuid;
  v_is_eligible boolean;
BEGIN
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Enter a coupon code.');
  END IF;

  SELECT * INTO v_coupon
  FROM public.coupons
  WHERE upper(code) = upper(trim(p_code));

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Coupon code not found.');
  END IF;

  IF v_coupon.status <> 'active' THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'This coupon is not currently active.');
  END IF;

  IF v_coupon.starts_at IS NOT NULL AND v_coupon.starts_at > timezone('utc', now()) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'This coupon is not active yet.');
  END IF;

  IF v_coupon.ends_at IS NOT NULL AND v_coupon.ends_at < timezone('utc', now()) THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'This coupon has expired.');
  END IF;

  IF v_coupon.usage_limit_total IS NOT NULL THEN
    SELECT count(*) INTO v_total_redemptions FROM public.coupon_redemptions WHERE coupon_id = v_coupon.id;
    IF v_total_redemptions >= v_coupon.usage_limit_total THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'Coupon redemption limit has been reached.');
    END IF;
  END IF;

  IF v_coupon.usage_limit_per_customer IS NOT NULL AND auth.uid() IS NOT NULL THEN
    SELECT count(*) INTO v_customer_redemptions
    FROM public.coupon_redemptions
    WHERE coupon_id = v_coupon.id AND customer_id = auth.uid();
    IF v_customer_redemptions >= v_coupon.usage_limit_per_customer THEN
      RETURN jsonb_build_object('valid', false, 'reason', 'You have already reached the usage limit for this coupon.');
    END IF;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_items, '[]'::jsonb)) LOOP
    v_var_id := (v_item ->> 'variant_id')::uuid;
    v_qty := GREATEST(1, LEAST(COALESCE((v_item ->> 'quantity')::integer, 1), 20));

    SELECT
      p.id, p.brand_id, p.category_id,
      COALESCE(pv.sale_price_paise, pv.selling_price_paise, p.sale_price_paise, p.selling_price_paise)
    INTO v_prod_id, v_brand_id, v_cat_id, v_unit_selling
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    WHERE pv.id = v_var_id
      AND pv.is_active = true
      AND p.status = 'active'
      AND p.approval_status IN ('not_required', 'approved');

    IF v_prod_id IS NOT NULL THEN
      v_total_selling := v_total_selling + (v_unit_selling * v_qty);
      v_is_eligible := CASE v_coupon.applicable_scope
        WHEN 'all' THEN true
        WHEN 'product' THEN v_prod_id = ANY(COALESCE(v_coupon.applicable_ids, ARRAY[]::uuid[]))
        WHEN 'brand' THEN v_brand_id = ANY(COALESCE(v_coupon.applicable_ids, ARRAY[]::uuid[]))
        WHEN 'category' THEN v_cat_id = ANY(COALESCE(v_coupon.applicable_ids, ARRAY[]::uuid[]))
        ELSE false
      END;
      IF v_is_eligible THEN
        v_eligible_selling := v_eligible_selling + (v_unit_selling * v_qty);
      END IF;
    END IF;
  END LOOP;

  IF v_total_selling <= 0 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Your cart has no eligible active items.');
  END IF;

  IF v_eligible_selling <= 0 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'This coupon does not apply to items in your cart.');
  END IF;

  IF v_coupon.min_order_paise IS NOT NULL AND v_total_selling < v_coupon.min_order_paise THEN
    RETURN jsonb_build_object(
      'valid', false,
      'reason', format('Minimum order value of ₹%s required.', to_char(v_coupon.min_order_paise / 100.0, 'FM999999990.00'))
    );
  END IF;

  IF v_coupon.discount_type = 'percentage' THEN
    v_discount := floor((v_eligible_selling * v_coupon.discount_value) / 100.0)::bigint;
  ELSE
    v_discount := LEAST(v_eligible_selling, v_coupon.discount_value);
  END IF;

  IF v_coupon.max_discount_paise IS NOT NULL THEN
    v_discount := LEAST(v_discount, v_coupon.max_discount_paise);
  END IF;

  v_discount := GREATEST(0, LEAST(v_discount, v_total_selling));

  RETURN jsonb_build_object(
    'valid', true,
    'coupon_id', v_coupon.id,
    'code', v_coupon.code,
    'description', v_coupon.description,
    'discount_paise', v_discount
  );
END;
$$;

-- 5.5 Trusted server-side COD order placement (blocked unless shipping_settings.cod_enabled = true)
CREATE OR REPLACE FUNCTION public.place_customer_order(
  p_address_id uuid,
  p_coupon_code text DEFAULT NULL,
  p_payment_mode text DEFAULT 'cod',
  p_idempotency_key text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_address public.customer_addresses%ROWTYPE;
  v_shipping public.shipping_settings%ROWTYPE;
  v_existing_order public.orders%ROWTYPE;
  v_cart_id uuid;
  v_items_json jsonb := '[]'::jsonb;
  v_coupon_res jsonb;
  v_coupon_id uuid;
  v_subtotal_mrp bigint := 0;
  v_subtotal_selling bigint := 0;
  v_discount bigint := 0;
  v_shipping_paise bigint := 0;
  v_total_paise bigint := 0;
  v_order public.orders%ROWTYPE;
  v_order_number text;
  v_row record;
  v_available integer;
  v_line_discount bigint := 0;
  v_remaining_discount bigint := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an order.';
  END IF;

  IF p_idempotency_key IS NOT NULL AND length(trim(p_idempotency_key)) > 0 THEN
    SELECT * INTO v_existing_order
    FROM public.orders
    WHERE customer_id = v_uid AND idempotency_key = trim(p_idempotency_key);
    IF FOUND THEN
      RETURN v_existing_order;
    END IF;
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active customer profile not found.';
  END IF;

  SELECT * INTO v_shipping FROM public.shipping_settings WHERE config_key = 'default';
  IF p_payment_mode <> 'cod' OR NOT COALESCE(v_shipping.cod_enabled, false) THEN
    RAISE EXCEPTION 'Order submission unavailable: Cash on Delivery is disabled in Shipping Settings and online payment gateway integration is deferred to a later phase.';
  END IF;

  SELECT * INTO v_address FROM public.customer_addresses WHERE id = p_address_id AND customer_id = v_uid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected delivery address was not found.';
  END IF;

  SELECT id INTO v_cart_id FROM public.carts WHERE customer_id = v_uid;
  IF v_cart_id IS NULL THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  SELECT jsonb_agg(jsonb_build_object('variant_id', ci.variant_id, 'quantity', ci.quantity))
  INTO v_items_json
  FROM public.cart_items ci
  WHERE ci.cart_id = v_cart_id;

  IF v_items_json IS NULL OR jsonb_array_length(v_items_json) = 0 THEN
    RAISE EXCEPTION 'Your cart is empty.';
  END IF;

  -- Lock inventory rows in deterministic variant_id order & compute authoritative totals
  FOR v_row IN
    SELECT
      ci.variant_id,
      ci.quantity,
      pv.sku,
      pv.variant_label,
      p.id AS product_id,
      p.name AS product_name,
      b.name AS brand_name,
      tc.hsn_code,
      COALESCE(pv.mrp_paise, p.mrp_paise) AS unit_mrp,
      COALESCE(pv.sale_price_paise, pv.selling_price_paise, p.sale_price_paise, p.selling_price_paise) AS unit_selling,
      ib.id AS balance_id,
      COALESCE(ib.quantity_on_hand, 0) AS qty_on_hand,
      COALESCE(ib.reserved_quantity, 0) AS qty_reserved
    FROM public.cart_items ci
    JOIN public.product_variants pv ON pv.id = ci.variant_id
    JOIN public.products p ON p.id = pv.product_id
    LEFT JOIN public.brands b ON b.id = p.brand_id
    LEFT JOIN public.tax_codes tc ON tc.id = p.tax_code_id
    JOIN public.inventory_balances ib ON ib.variant_id = pv.id
    WHERE ci.cart_id = v_cart_id
      AND pv.is_active = true
      AND p.status = 'active'
      AND p.approval_status IN ('not_required', 'approved')
    ORDER BY ci.variant_id
    FOR UPDATE OF ib
  LOOP
    v_available := GREATEST(0, v_row.qty_on_hand - v_row.qty_reserved);
    IF v_available < v_row.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for % (%). Available: %.', v_row.product_name, v_row.variant_label, v_available;
    END IF;
    v_subtotal_mrp := v_subtotal_mrp + (v_row.unit_mrp * v_row.quantity);
    v_subtotal_selling := v_subtotal_selling + (v_row.unit_selling * v_row.quantity);
  END LOOP;

  IF v_subtotal_selling <= 0 THEN
    RAISE EXCEPTION 'No active purchasable items remain in your cart.';
  END IF;

  -- Coupon validation
  IF p_coupon_code IS NOT NULL AND length(trim(p_coupon_code)) > 0 THEN
    v_coupon_res := public.validate_coupon_for_cart(p_coupon_code, v_items_json);
    IF NOT COALESCE((v_coupon_res ->> 'valid')::boolean, false) THEN
      RAISE EXCEPTION '%', COALESCE(v_coupon_res ->> 'reason', 'Invalid coupon code.');
    END IF;
    v_discount := COALESCE((v_coupon_res ->> 'discount_paise')::bigint, 0);
    v_coupon_id := (v_coupon_res ->> 'coupon_id')::uuid;
  END IF;

  -- Shipping fee (only when shipping_settings.is_configured = true)
  IF COALESCE(v_shipping.is_configured, false) THEN
    IF v_shipping.standard_shipping_paise IS NOT NULL THEN
      IF v_shipping.free_shipping_threshold_paise IS NOT NULL AND (v_subtotal_selling - v_discount) >= v_shipping.free_shipping_threshold_paise THEN
        v_shipping_paise := 0;
      ELSE
        v_shipping_paise := v_shipping.standard_shipping_paise;
      END IF;
    END IF;
    v_shipping_paise := v_shipping_paise + COALESCE(v_shipping.cod_fee_paise, 0);
  END IF;

  v_total_paise := GREATEST(0, v_subtotal_selling - v_discount + v_shipping_paise);
  v_order_number := 'GETIT-' || to_char(timezone('utc', now()), 'YYYYMMDD') || '-' || upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6));

  INSERT INTO public.orders (
    order_number, customer_id, status, payment_status, payment_method_label,
    currency_code, subtotal_mrp_paise, subtotal_selling_paise, discount_paise,
    taxable_value_paise, cgst_paise, sgst_paise, igst_paise, shipping_paise, total_paise,
    coupon_code_snapshot, idempotency_key,
    customer_snapshot, shipping_address_snapshot, billing_address_snapshot
  ) VALUES (
    v_order_number, v_uid, 'pending', 'cod_pending', 'Cash on Delivery (COD)',
    'INR', v_subtotal_mrp, v_subtotal_selling, v_discount,
    GREATEST(0, v_subtotal_selling - v_discount), 0, 0, 0, v_shipping_paise, v_total_paise,
    CASE WHEN v_coupon_id IS NOT NULL THEN upper(trim(p_coupon_code)) ELSE NULL END,
    NULLIF(trim(COALESCE(p_idempotency_key, '')), ''),
    jsonb_build_object('full_name', v_profile.full_name, 'email', v_profile.email, 'phone', v_profile.phone),
    to_jsonb(v_address),
    to_jsonb(v_address)
  ) RETURNING * INTO v_order;

  v_remaining_discount := v_discount;

  FOR v_row IN
    SELECT
      ci.variant_id,
      ci.quantity,
      pv.sku,
      pv.variant_label,
      p.id AS product_id,
      p.name AS product_name,
      b.name AS brand_name,
      tc.hsn_code,
      COALESCE(pv.mrp_paise, p.mrp_paise) AS unit_mrp,
      COALESCE(pv.sale_price_paise, pv.selling_price_paise, p.sale_price_paise, p.selling_price_paise) AS unit_selling,
      ib.id AS balance_id,
      ib.quantity_on_hand AS qty_on_hand
    FROM public.cart_items ci
    JOIN public.product_variants pv ON pv.id = ci.variant_id
    JOIN public.products p ON p.id = pv.product_id
    LEFT JOIN public.brands b ON b.id = p.brand_id
    LEFT JOIN public.tax_codes tc ON tc.id = p.tax_code_id
    JOIN public.inventory_balances ib ON ib.variant_id = pv.id
    WHERE ci.cart_id = v_cart_id
    ORDER BY ci.variant_id
  LOOP
    IF v_remaining_discount > 0 THEN
      v_line_discount := LEAST(v_remaining_discount, v_row.unit_selling * v_row.quantity);
      v_remaining_discount := v_remaining_discount - v_line_discount;
    ELSE
      v_line_discount := 0;
    END IF;

    INSERT INTO public.order_items (
      order_id, product_id, variant_id, product_name_snapshot, brand_name_snapshot,
      sku_snapshot, variant_display_snapshot, hsn_code_snapshot, quantity,
      unit_mrp_paise, unit_selling_paise, discount_paise, taxable_value_paise,
      tax_supply_mode, line_total_paise
    ) VALUES (
      v_order.id, v_row.product_id, v_row.variant_id, v_row.product_name, v_row.brand_name,
      v_row.sku, v_row.variant_label, v_row.hsn_code, v_row.quantity,
      v_row.unit_mrp, v_row.unit_selling, v_line_discount,
      GREATEST(0, (v_row.unit_selling * v_row.quantity) - v_line_discount),
      'unconfigured',
      GREATEST(0, (v_row.unit_selling * v_row.quantity) - v_line_discount)
    );

    UPDATE public.inventory_balances
    SET quantity_on_hand = v_row.qty_on_hand - v_row.quantity,
        last_adjusted_at = timezone('utc', now()),
        updated_at = timezone('utc', now())
    WHERE id = v_row.balance_id;

    INSERT INTO public.inventory_movements (
      variant_id, movement_type, quantity_delta, balance_before, balance_after,
      reason, reference_type, reference_id, acted_by
    ) VALUES (
      v_row.variant_id, 'order_deduction', -v_row.quantity,
      v_row.qty_on_hand, v_row.qty_on_hand - v_row.quantity,
      format('Customer COD order %s', v_order.order_number), 'order', v_order.id, v_uid
    );
  END LOOP;

  INSERT INTO public.order_status_history (order_id, from_status, to_status, reason, changed_by)
  VALUES (v_order.id, NULL, 'pending', 'Order placed via COD checkout', v_uid);

  INSERT INTO public.payment_records (order_id, payment_method, amount_paise, status)
  VALUES (v_order.id, 'Cash on Delivery (COD)', v_total_paise, 'cod_pending');

  IF v_coupon_id IS NOT NULL THEN
    INSERT INTO public.coupon_redemptions (coupon_id, order_id, customer_id, discount_applied_paise)
    VALUES (v_coupon_id, v_order.id, v_uid, v_discount);
  END IF;

  INSERT INTO public.admin_notifications (notification_type, title, message, entity_type, entity_id)
  VALUES (
    'new_order',
    'New Customer Order Placed',
    format('Order %s placed (%s INR, COD pending).', v_order.order_number, to_char(v_total_paise / 100.0, 'FM999999990.00')),
    'order',
    v_order.id
  );

  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;

  RETURN v_order;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_store_info() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_public_variant_stock(uuid[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_customer_profile(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.validate_coupon_for_cart(text, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.place_customer_order(uuid, text, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_public_store_info() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_variant_stock(uuid[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.update_customer_profile(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.validate_coupon_for_cart(text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_customer_order(uuid, text, text, text) TO authenticated;
