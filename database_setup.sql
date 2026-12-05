-- ============================================================================
-- GetIT — Consolidated Supabase PostgreSQL Database Setup (Phase 1)
-- ============================================================================
-- File: database_setup.sql
-- Purpose: Single canonical Phase 1 schema, functions, triggers, RLS policies,
--          Storage buckets/policies, essential role/permission seeds, guarded
--          first-admin bootstrap instructions, and verification queries.
--
-- IMPORTANT EXECUTION NOTES:
-- 1. Execute this script manually in the intended Supabase project's SQL Editor.
-- 2. Designed to be non-destructive and safely rerunnable (no blanket DROP/RESET).
-- 3. Monetary columns use integer minor units (INR paise: 1 INR = 100 paise)
--    using BIGINT to avoid floating-point rounding discrepancies.
-- 4. Tax percentages (CGST/SGST/IGST) use NUMERIC(5,2). No GST rates or
--    business GSTIN details are pre-seeded until supplied by the owner.
-- 5. No super_admin Auth user or password is seeded. Create the first admin
--    in Supabase Authentication Dashboard, then run Section 31 manually.
-- ============================================================================


-- ============================================================================
-- SECTION 1: PREREQUISITES & EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ============================================================================
-- SECTION 2: ENUMS & LOOKUP TYPES (IDEMPOTENT)
-- ============================================================================
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'account_type') THEN
    CREATE TYPE public.account_type AS ENUM ('customer', 'admin', 'staff');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'brand_status') THEN
    CREATE TYPE public.brand_status AS ENUM ('active', 'inactive', 'archived');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'attribute_input_type') THEN
    CREATE TYPE public.attribute_input_type AS ENUM ('select', 'color', 'text');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'attribute_applies_to') THEN
    CREATE TYPE public.attribute_applies_to AS ENUM ('all', 'footwear', 'clothing');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'product_type') THEN
    CREATE TYPE public.product_type AS ENUM ('footwear', 'clothing', 'accessory', 'other');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'product_status') THEN
    CREATE TYPE public.product_status AS ENUM ('draft', 'pending_approval', 'active', 'inactive', 'archived');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'approval_status') THEN
    CREATE TYPE public.approval_status AS ENUM ('not_required', 'pending', 'approved', 'rejected');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'partner_status') THEN
    CREATE TYPE public.partner_status AS ENUM ('active', 'inactive', 'suspended', 'archived');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'partner_role_type') THEN
    CREATE TYPE public.partner_role_type AS ENUM ('dealer', 'supplier', 'vendor');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'inventory_movement_type') THEN
    CREATE TYPE public.inventory_movement_type AS ENUM (
      'opening_stock',
      'purchase_receipt',
      'manual_adjustment',
      'damage_writeoff',
      'return_restock',
      'order_deduction',
      'correction'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'gst_registration_status') THEN
    CREATE TYPE public.gst_registration_status AS ENUM ('unconfigured', 'registered', 'composition', 'unregistered');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'tax_supply_type') THEN
    CREATE TYPE public.tax_supply_type AS ENUM ('goods', 'services');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'tax_supply_mode') THEN
    CREATE TYPE public.tax_supply_mode AS ENUM ('intra_state', 'inter_state', 'unconfigured');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'coupon_discount_type') THEN
    CREATE TYPE public.coupon_discount_type AS ENUM ('percentage', 'fixed_paise');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'coupon_scope') THEN
    CREATE TYPE public.coupon_scope AS ENUM ('all', 'category', 'brand', 'product');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'coupon_status') THEN
    CREATE TYPE public.coupon_status AS ENUM ('draft', 'active', 'paused', 'expired', 'archived');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'order_status') THEN
    CREATE TYPE public.order_status AS ENUM (
      'pending',
      'confirmed',
      'processing',
      'packed',
      'shipped',
      'delivered',
      'cancelled',
      'return_requested',
      'returned',
      'refunded'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'payment_record_status') THEN
    CREATE TYPE public.payment_record_status AS ENUM (
      'pending',
      'authorized',
      'paid',
      'failed',
      'partially_refunded',
      'refunded',
      'cod_pending'
    );
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'invoice_status') THEN
    CREATE TYPE public.invoice_status AS ENUM ('draft', 'issued', 'void');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'refund_record_status') THEN
    CREATE TYPE public.refund_record_status AS ENUM ('requested', 'approved', 'rejected', 'recorded');
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'shipment_status') THEN
    CREATE TYPE public.shipment_status AS ENUM (
      'pending',
      'packed',
      'dispatched',
      'in_transit',
      'delivered',
      'exception',
      'returned'
    );
  END IF;
END $$;


-- ============================================================================
-- SECTION 3: TIMESTAMP HELPER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;


-- ============================================================================
-- SECTION 4: PROFILES & ADMIN IDENTITY MAPPING
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text,
  account_type public.account_type NOT NULL DEFAULT 'customer',
  is_active boolean NOT NULL DEFAULT true,
  avatar_url text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT profiles_email_unique UNIQUE (email)
);

CREATE INDEX IF NOT EXISTS idx_profiles_account_type ON public.profiles(account_type);
CREATE INDEX IF NOT EXISTS idx_profiles_is_active ON public.profiles(is_active);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at DESC);

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, account_type, is_active)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.id::text || '@unknown.local'),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    'customer',
    true
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;


-- ============================================================================
-- SECTION 5: ROLES, PERMISSIONS, ROLE_PERMISSIONS & USER_ROLES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL,
  name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT roles_key_unique UNIQUE (key),
  CONSTRAINT roles_key_format CHECK (key ~ '^[a-z0-9_]+$')
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL,
  module text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT permissions_key_unique UNIQUE (key)
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  revoked_at timestamptz,
  revoked_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT user_roles_user_role_unique UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS public.staff_role_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('assigned', 'revoked', 'reactivated')),
  acted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role_id ON public.user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_staff_role_history_user_id ON public.staff_role_history(user_id, created_at DESC);


-- ============================================================================
-- SECTION 6: NON-RECURSIVE RBAC HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.id
    JOIN public.roles r ON r.id = ur.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND ur.is_active = true
      AND r.is_active = true
      AND r.key = 'super_admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_admin_or_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    JOIN public.user_roles ur ON ur.user_id = p.id
    JOIN public.roles r ON r.id = ur.role_id
    WHERE p.id = auth.uid()
      AND p.is_active = true
      AND p.account_type IN ('admin', 'staff')
      AND ur.is_active = true
      AND r.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_permission(p_permission_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    public.is_super_admin()
    OR EXISTS (
      SELECT 1
      FROM public.profiles p
      JOIN public.user_roles ur ON ur.user_id = p.id
      JOIN public.roles r ON r.id = ur.role_id
      JOIN public.role_permissions rp ON rp.role_id = r.id
      JOIN public.permissions perm ON perm.id = rp.permission_id
      WHERE p.id = auth.uid()
        AND p.is_active = true
        AND p.account_type IN ('admin', 'staff')
        AND ur.is_active = true
        AND r.is_active = true
        AND perm.key = p_permission_key
    )
  );
$$;

REVOKE ALL ON FUNCTION public.is_super_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_active_admin_or_staff() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_permission(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_admin_or_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_permission(text) TO authenticated;


-- ============================================================================
-- SECTION 7: BUSINESS SETTINGS & GST CONFIGURATION
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_key text NOT NULL DEFAULT 'default',
  store_name text NOT NULL DEFAULT 'GetIT',
  legal_name text,
  support_email text,
  support_phone text,
  business_address text,
  city text,
  state text,
  state_code text,
  pincode text,
  country text NOT NULL DEFAULT 'India',
  currency_code text NOT NULL DEFAULT 'INR',
  locale text NOT NULL DEFAULT 'en-IN',
  logo_bucket text DEFAULT 'brand-assets',
  logo_path text,
  gstin text,
  gst_registration_status public.gst_registration_status NOT NULL DEFAULT 'unconfigured',
  invoice_prefix text,
  operating_model_status text NOT NULL DEFAULT 'pending_owner_decision',
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  policy_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT store_settings_key_unique UNIQUE (store_key),
  CONSTRAINT store_settings_gstin_format CHECK (
    gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
  )
);

CREATE TABLE IF NOT EXISTS public.tax_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hsn_code text NOT NULL,
  description text NOT NULL,
  supply_type public.tax_supply_type NOT NULL DEFAULT 'goods',
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT tax_codes_hsn_unique UNIQUE (hsn_code)
);

CREATE TABLE IF NOT EXISTS public.tax_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tax_code_id uuid NOT NULL REFERENCES public.tax_codes(id) ON DELETE CASCADE,
  rate_name text NOT NULL,
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  igst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  effective_from date NOT NULL,
  effective_to date,
  is_active boolean NOT NULL DEFAULT true,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT tax_rates_non_negative CHECK (cgst_rate >= 0 AND sgst_rate >= 0 AND igst_rate >= 0),
  CONSTRAINT tax_rates_upper_bound CHECK (cgst_rate <= 100 AND sgst_rate <= 100 AND igst_rate <= 100),
  CONSTRAINT tax_rates_gst_split CHECK (igst_rate = cgst_rate + sgst_rate),
  CONSTRAINT tax_rates_dates CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE INDEX IF NOT EXISTS idx_tax_rates_code_id ON public.tax_rates(tax_code_id);


-- ============================================================================
-- SECTION 8: BRANDS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  logo_bucket text DEFAULT 'brand-assets',
  logo_path text,
  website_url text,
  status public.brand_status NOT NULL DEFAULT 'active',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT brands_name_unique UNIQUE (name),
  CONSTRAINT brands_slug_unique UNIQUE (slug)
);

CREATE INDEX IF NOT EXISTS idx_brands_status ON public.brands(status);


-- ============================================================================
-- SECTION 9: CATEGORIES & SUBCATEGORIES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  image_bucket text DEFAULT 'category-images',
  image_path text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT categories_slug_unique UNIQUE (slug),
  CONSTRAINT categories_no_self_parent CHECK (parent_id IS DISTINCT FROM id)
);

CREATE INDEX IF NOT EXISTS idx_categories_parent_id ON public.categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_order ON public.categories(display_order, name);

CREATE OR REPLACE FUNCTION public.prevent_category_cycle()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_curr uuid;
BEGIN
  IF NEW.parent_id IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.parent_id = NEW.id THEN
    RAISE EXCEPTION 'Category cannot be its own parent.';
  END IF;
  v_curr := NEW.parent_id;
  WHILE v_curr IS NOT NULL LOOP
    IF v_curr = NEW.id THEN
      RAISE EXCEPTION 'Circular category hierarchy detected.';
    END IF;
    SELECT parent_id INTO v_curr FROM public.categories WHERE id = v_curr;
  END LOOP;
  RETURN NEW;
END;
$$;


-- ============================================================================
-- SECTION 10: ATTRIBUTES & ATTRIBUTE VALUES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.attributes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  input_type public.attribute_input_type NOT NULL DEFAULT 'select',
  applies_to public.attribute_applies_to NOT NULL DEFAULT 'all',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT attributes_code_unique UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS public.attribute_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attribute_id uuid NOT NULL REFERENCES public.attributes(id) ON DELETE CASCADE,
  value text NOT NULL,
  label text NOT NULL,
  swatch_hex text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT attribute_values_unique_per_attr UNIQUE (attribute_id, value),
  CONSTRAINT attribute_values_hex_format CHECK (
    swatch_hex IS NULL OR swatch_hex ~ '^#[0-9A-Fa-f]{6}$'
  )
);

CREATE INDEX IF NOT EXISTS idx_attribute_values_attr ON public.attribute_values(attribute_id, display_order);


-- ============================================================================
-- SECTION 11: PRODUCTS & PRODUCT VARIANTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_code text NOT NULL,
  name text NOT NULL,
  slug text NOT NULL,
  description text,
  brand_id uuid REFERENCES public.brands(id) ON DELETE RESTRICT,
  category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  tax_code_id uuid REFERENCES public.tax_codes(id) ON DELETE SET NULL,
  product_type public.product_type NOT NULL DEFAULT 'footwear',
  mrp_paise bigint NOT NULL,
  selling_price_paise bigint NOT NULL,
  sale_price_paise bigint,
  status public.product_status NOT NULL DEFAULT 'draft',
  approval_status public.approval_status NOT NULL DEFAULT 'not_required',
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  is_featured boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT products_code_unique UNIQUE (product_code),
  CONSTRAINT products_slug_unique UNIQUE (slug),
  CONSTRAINT products_mrp_non_negative CHECK (mrp_paise >= 0),
  CONSTRAINT products_selling_non_negative CHECK (selling_price_paise >= 0),
  CONSTRAINT products_selling_lte_mrp CHECK (selling_price_paise <= mrp_paise),
  CONSTRAINT products_sale_valid CHECK (
    sale_price_paise IS NULL OR (sale_price_paise >= 0 AND sale_price_paise <= selling_price_paise)
  )
);

CREATE TABLE IF NOT EXISTS public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku text NOT NULL,
  variant_label text NOT NULL,
  mrp_paise bigint,
  selling_price_paise bigint,
  sale_price_paise bigint,
  is_active boolean NOT NULL DEFAULT true,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT product_variants_sku_unique UNIQUE (sku),
  CONSTRAINT product_variants_threshold_non_neg CHECK (low_stock_threshold >= 0),
  CONSTRAINT product_variants_mrp_non_neg CHECK (mrp_paise IS NULL OR mrp_paise >= 0),
  CONSTRAINT product_variants_selling_non_neg CHECK (selling_price_paise IS NULL OR selling_price_paise >= 0),
  CONSTRAINT product_variants_price_order CHECK (
    mrp_paise IS NULL OR selling_price_paise IS NULL OR selling_price_paise <= mrp_paise
  ),
  CONSTRAINT product_variants_sale_valid CHECK (
    sale_price_paise IS NULL OR (
      sale_price_paise >= 0 AND (selling_price_paise IS NULL OR sale_price_paise <= selling_price_paise)
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_products_brand_id ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);


-- ============================================================================
-- SECTION 12: VARIANT ATTRIBUTE VALUES & PRODUCT IMAGES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.variant_attribute_values (
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  attribute_value_id uuid NOT NULL REFERENCES public.attribute_values(id) ON DELETE RESTRICT,
  PRIMARY KEY (variant_id, attribute_value_id)
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  storage_bucket text NOT NULL DEFAULT 'product-images',
  storage_path text NOT NULL,
  alt_text text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR file_size_bytes > 0),
  mime_type text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT product_images_bucket_path_unique UNIQUE (storage_bucket, storage_path)
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id, display_order);


-- ============================================================================
-- SECTION 13: BUSINESS PARTNERS (DEALERS / SUPPLIERS / CONDITIONAL VENDORS)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.business_partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_code text NOT NULL,
  legal_name text NOT NULL,
  display_name text NOT NULL,
  contact_person text,
  email text,
  phone text,
  gstin text,
  billing_address text,
  city text,
  state text,
  pincode text,
  notes text,
  status public.partner_status NOT NULL DEFAULT 'active',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT business_partners_code_unique UNIQUE (partner_code),
  CONSTRAINT business_partners_gstin_format CHECK (
    gstin IS NULL OR gstin ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$'
  )
);

CREATE TABLE IF NOT EXISTS public.partner_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id uuid NOT NULL REFERENCES public.business_partners(id) ON DELETE CASCADE,
  role_type public.partner_role_type NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT partner_roles_unique UNIQUE (partner_id, role_type)
);

CREATE INDEX IF NOT EXISTS idx_business_partners_status ON public.business_partners(status);
CREATE INDEX IF NOT EXISTS idx_partner_roles_partner_id ON public.partner_roles(partner_id);


-- ============================================================================
-- SECTION 14: INVENTORY BALANCES & MOVEMENTS (WITH ATOMIC ADJUSTMENT RPC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.inventory_balances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity_on_hand integer NOT NULL DEFAULT 0,
  reserved_quantity integer NOT NULL DEFAULT 0,
  low_stock_threshold integer NOT NULL DEFAULT 5,
  last_adjusted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT inventory_balances_variant_unique UNIQUE (variant_id),
  CONSTRAINT inventory_balances_non_neg CHECK (quantity_on_hand >= 0 AND reserved_quantity >= 0),
  CONSTRAINT inventory_balances_threshold_non_neg CHECK (low_stock_threshold >= 0)
);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  partner_id uuid REFERENCES public.business_partners(id) ON DELETE SET NULL,
  movement_type public.inventory_movement_type NOT NULL,
  quantity_delta integer NOT NULL CHECK (quantity_delta <> 0),
  balance_before integer NOT NULL CHECK (balance_before >= 0),
  balance_after integer NOT NULL CHECK (balance_after >= 0),
  reason text NOT NULL,
  reference_type text,
  reference_id uuid,
  acted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_variant ON public.inventory_movements(variant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_balances_qty ON public.inventory_balances(quantity_on_hand);

CREATE OR REPLACE FUNCTION public.ensure_variant_inventory_row()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.inventory_balances (variant_id, quantity_on_hand, reserved_quantity, low_stock_threshold)
  VALUES (NEW.id, 0, 0, NEW.low_stock_threshold)
  ON CONFLICT (variant_id) DO UPDATE
  SET low_stock_threshold = EXCLUDED.low_stock_threshold,
      updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;


-- ============================================================================
-- SECTION 15: COUPONS & COUPON REDEMPTIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  description text,
  discount_type public.coupon_discount_type NOT NULL,
  discount_value bigint NOT NULL CHECK (discount_value > 0),
  min_order_paise bigint CHECK (min_order_paise IS NULL OR min_order_paise >= 0),
  max_discount_paise bigint CHECK (max_discount_paise IS NULL OR max_discount_paise >= 0),
  usage_limit_total integer CHECK (usage_limit_total IS NULL OR usage_limit_total > 0),
  usage_limit_per_customer integer CHECK (usage_limit_per_customer IS NULL OR usage_limit_per_customer > 0),
  applicable_scope public.coupon_scope NOT NULL DEFAULT 'all',
  applicable_ids uuid[],
  starts_at timestamptz,
  ends_at timestamptz,
  status public.coupon_status NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT coupons_code_unique UNIQUE (code),
  CONSTRAINT coupons_pct_bound CHECK (
    discount_type <> 'percentage' OR (discount_value >= 1 AND discount_value <= 100)
  ),
  CONSTRAINT coupons_date_range CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);

CREATE INDEX IF NOT EXISTS idx_coupons_status ON public.coupons(status);


-- ============================================================================
-- SECTION 16: CUSTOMER ADDRESSES (FOUNDATIONAL)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  address_line_1 text NOT NULL,
  address_line_2 text,
  landmark text,
  city text NOT NULL,
  state text NOT NULL,
  state_code text,
  pincode text NOT NULL,
  country text NOT NULL DEFAULT 'India',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses(customer_id);


-- ============================================================================
-- SECTION 17: ORDERS, ORDER ITEMS & ORDER STATUS HISTORY (FOUNDATIONAL)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text NOT NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status public.order_status NOT NULL DEFAULT 'pending',
  payment_status public.payment_record_status NOT NULL DEFAULT 'pending',
  payment_method_label text,
  currency_code text NOT NULL DEFAULT 'INR',
  subtotal_mrp_paise bigint NOT NULL DEFAULT 0 CHECK (subtotal_mrp_paise >= 0),
  subtotal_selling_paise bigint NOT NULL DEFAULT 0 CHECK (subtotal_selling_paise >= 0),
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  taxable_value_paise bigint NOT NULL DEFAULT 0 CHECK (taxable_value_paise >= 0),
  cgst_paise bigint NOT NULL DEFAULT 0 CHECK (cgst_paise >= 0),
  sgst_paise bigint NOT NULL DEFAULT 0 CHECK (sgst_paise >= 0),
  igst_paise bigint NOT NULL DEFAULT 0 CHECK (igst_paise >= 0),
  shipping_paise bigint NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  total_paise bigint NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  coupon_code_snapshot text,
  customer_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  shipping_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  billing_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text,
  placed_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT orders_order_number_unique UNIQUE (order_number),
  CONSTRAINT orders_tax_exclusivity CHECK (NOT ((cgst_paise > 0 OR sgst_paise > 0) AND igst_paise > 0))
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL,
  product_name_snapshot text NOT NULL,
  brand_name_snapshot text,
  partner_name_snapshot text,
  sku_snapshot text NOT NULL,
  variant_display_snapshot text NOT NULL DEFAULT '',
  hsn_code_snapshot text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_mrp_paise bigint NOT NULL CHECK (unit_mrp_paise >= 0),
  unit_selling_paise bigint NOT NULL CHECK (unit_selling_paise >= 0),
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  taxable_value_paise bigint NOT NULL DEFAULT 0 CHECK (taxable_value_paise >= 0),
  tax_supply_mode public.tax_supply_mode NOT NULL DEFAULT 'unconfigured',
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  igst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  cgst_paise bigint NOT NULL DEFAULT 0 CHECK (cgst_paise >= 0),
  sgst_paise bigint NOT NULL DEFAULT 0 CHECK (sgst_paise >= 0),
  igst_paise bigint NOT NULL DEFAULT 0 CHECK (igst_paise >= 0),
  line_total_paise bigint NOT NULL CHECK (line_total_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT order_items_tax_exclusivity CHECK (NOT ((cgst_paise > 0 OR sgst_paise > 0) AND igst_paise > 0))
);

CREATE TABLE IF NOT EXISTS public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status public.order_status,
  to_status public.order_status NOT NULL,
  reason text,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  customer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  discount_applied_paise bigint NOT NULL CHECK (discount_applied_paise >= 0),
  redeemed_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON public.orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_placed_at ON public.orders(placed_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coupon_redemptions_coupon ON public.coupon_redemptions(coupon_id);


-- ============================================================================
-- SECTION 18: PAYMENT METADATA, INVOICES & REFUND RECORDS (FOUNDATIONAL)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.payment_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method text NOT NULL,
  provider_name text,
  provider_reference text,
  amount_paise bigint NOT NULL CHECK (amount_paise >= 0),
  status public.payment_record_status NOT NULL DEFAULT 'pending',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  recorded_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  invoice_number text NOT NULL,
  issuer_name_snapshot text NOT NULL,
  issuer_gstin_snapshot text,
  issuer_address_snapshot text,
  customer_name_snapshot text NOT NULL,
  billing_address_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  taxable_value_paise bigint NOT NULL DEFAULT 0 CHECK (taxable_value_paise >= 0),
  cgst_paise bigint NOT NULL DEFAULT 0 CHECK (cgst_paise >= 0),
  sgst_paise bigint NOT NULL DEFAULT 0 CHECK (sgst_paise >= 0),
  igst_paise bigint NOT NULL DEFAULT 0 CHECK (igst_paise >= 0),
  total_paise bigint NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  status public.invoice_status NOT NULL DEFAULT 'draft',
  issued_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT invoices_number_unique UNIQUE (invoice_number),
  CONSTRAINT invoices_tax_exclusivity CHECK (NOT ((cgst_paise > 0 OR sgst_paise > 0) AND igst_paise > 0))
);

CREATE TABLE IF NOT EXISTS public.invoice_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  order_item_id uuid REFERENCES public.order_items(id) ON DELETE SET NULL,
  description_snapshot text NOT NULL,
  sku_snapshot text,
  hsn_code_snapshot text,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price_paise bigint NOT NULL CHECK (unit_price_paise >= 0),
  discount_paise bigint NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  taxable_value_paise bigint NOT NULL DEFAULT 0 CHECK (taxable_value_paise >= 0),
  cgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  sgst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  igst_rate numeric(5,2) NOT NULL DEFAULT 0.00,
  cgst_paise bigint NOT NULL DEFAULT 0 CHECK (cgst_paise >= 0),
  sgst_paise bigint NOT NULL DEFAULT 0 CHECK (sgst_paise >= 0),
  igst_paise bigint NOT NULL DEFAULT 0 CHECK (igst_paise >= 0),
  line_total_paise bigint NOT NULL CHECK (line_total_paise >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.refund_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  refund_reference text,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  reason text NOT NULL,
  status public.refund_record_status NOT NULL DEFAULT 'requested',
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_payment_records_order ON public.payment_records(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_order ON public.invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_refund_records_order ON public.refund_records(order_id);


-- ============================================================================
-- SECTION 19: SHIPPING CONFIGURATION & SHIPMENT METADATA (NO LIVE COURIER API)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.shipping_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  config_key text NOT NULL DEFAULT 'default',
  courier_selection_status text NOT NULL DEFAULT 'undecided',
  serviceable_regions jsonb NOT NULL DEFAULT '[]'::jsonb,
  standard_shipping_paise bigint CHECK (standard_shipping_paise IS NULL OR standard_shipping_paise >= 0),
  free_shipping_threshold_paise bigint CHECK (free_shipping_threshold_paise IS NULL OR free_shipping_threshold_paise >= 0),
  cod_enabled boolean NOT NULL DEFAULT false,
  cod_fee_paise bigint CHECK (cod_fee_paise IS NULL OR cod_fee_paise >= 0),
  cod_notes text,
  delivery_notes text,
  return_policy_summary text,
  is_configured boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT shipping_settings_key_unique UNIQUE (config_key)
);

CREATE TABLE IF NOT EXISTS public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  courier_name text,
  tracking_number text,
  status public.shipment_status NOT NULL DEFAULT 'pending',
  notes text,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_shipments_order ON public.shipments(order_id);


-- ============================================================================
-- SECTION 20: HOMEPAGE BANNERS, ADMIN NOTIFICATIONS & ACTIVITY LOGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.homepage_banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  cta_label text,
  cta_url text,
  storage_bucket text NOT NULL DEFAULT 'homepage-banners',
  storage_path text,
  alt_text text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT false,
  starts_at timestamptz,
  ends_at timestamptz,
  is_archived boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  CONSTRAINT homepage_banners_dates CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);

CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_type text NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  entity_type text,
  entity_id uuid,
  recipient_user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  action_key text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  summary text NOT NULL,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_homepage_banners_order ON public.homepage_banners(display_order, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_recipient ON public.admin_notifications(recipient_user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity ON public.activity_logs(entity_type, entity_id);


-- ============================================================================
-- SECTION 21: TRANSACTIONAL RPCS (INVENTORY, ORDER TRANSITIONS, DASHBOARD, STAFF)
-- ============================================================================

-- 21.1 Safe audit log writer callable from authenticated admin context
CREATE OR REPLACE FUNCTION public.log_admin_activity(
  p_action_key text,
  p_entity_type text,
  p_entity_id uuid DEFAULT NULL,
  p_summary text DEFAULT '',
  p_before_data jsonb DEFAULT NULL,
  p_after_data jsonb DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF NOT public.is_active_admin_or_staff() THEN
    RAISE EXCEPTION 'Forbidden: active admin or staff role required.';
  END IF;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, before_data, after_data)
  VALUES (auth.uid(), p_action_key, p_entity_type, p_entity_id, p_summary, p_before_data, p_after_data)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 21.2 Atomic stock adjustment with mandatory reason and low-stock notification
CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_variant_id uuid,
  p_quantity_delta integer,
  p_movement_type public.inventory_movement_type,
  p_reason text,
  p_partner_id uuid DEFAULT NULL
)
RETURNS TABLE (
  variant_id uuid,
  balance_before integer,
  balance_after integer,
  low_stock_threshold integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance public.inventory_balances%ROWTYPE;
  v_after integer;
  v_sku text;
BEGIN
  IF NOT public.has_permission('inventory.adjust') THEN
    RAISE EXCEPTION 'Forbidden: inventory.adjust permission required.';
  END IF;

  IF p_quantity_delta IS NULL OR p_quantity_delta = 0 THEN
    RAISE EXCEPTION 'Quantity delta must be non-zero.';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) < 3 THEN
    RAISE EXCEPTION 'A clear adjustment reason (at least 3 characters) is required.';
  END IF;

  SELECT * INTO v_balance
  FROM public.inventory_balances
  WHERE inventory_balances.variant_id = p_variant_id
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.inventory_balances (variant_id, quantity_on_hand, reserved_quantity)
    VALUES (p_variant_id, 0, 0)
    RETURNING * INTO v_balance;
  END IF;

  v_after := v_balance.quantity_on_hand + p_quantity_delta;
  IF v_after < 0 THEN
    RAISE EXCEPTION 'Insufficient stock: adjustment would result in negative stock (%).', v_after;
  END IF;

  UPDATE public.inventory_balances
  SET quantity_on_hand = v_after,
      last_adjusted_at = timezone('utc', now()),
      updated_at = timezone('utc', now())
  WHERE id = v_balance.id;

  INSERT INTO public.inventory_movements (
    variant_id, partner_id, movement_type, quantity_delta,
    balance_before, balance_after, reason, acted_by
  )
  VALUES (
    p_variant_id, p_partner_id, p_movement_type, p_quantity_delta,
    v_balance.quantity_on_hand, v_after, trim(p_reason), auth.uid()
  );

  SELECT sku INTO v_sku FROM public.product_variants WHERE id = p_variant_id;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, before_data, after_data)
  VALUES (
    auth.uid(),
    'inventory.adjusted',
    'product_variant',
    p_variant_id,
    format('Adjusted stock for SKU %s by %s (%s -> %s)', COALESCE(v_sku, p_variant_id::text), p_quantity_delta, v_balance.quantity_on_hand, v_after),
    jsonb_build_object('quantity_on_hand', v_balance.quantity_on_hand),
    jsonb_build_object('quantity_on_hand', v_after, 'reason', trim(p_reason))
  );

  IF v_after <= v_balance.low_stock_threshold THEN
    INSERT INTO public.admin_notifications (notification_type, title, message, entity_type, entity_id)
    VALUES (
      CASE WHEN v_after = 0 THEN 'out_of_stock' ELSE 'low_stock' END,
      CASE WHEN v_after = 0 THEN 'Out of Stock Alert' ELSE 'Low Stock Alert' END,
      format('SKU %s is at %s units (threshold: %s).', COALESCE(v_sku, p_variant_id::text), v_after, v_balance.low_stock_threshold),
      'product_variant',
      p_variant_id
    );
  END IF;

  RETURN QUERY SELECT p_variant_id, v_balance.quantity_on_hand, v_after, v_balance.low_stock_threshold;
END;
$$;

-- 21.3 Validated order status transition RPC
CREATE OR REPLACE FUNCTION public.transition_order_status(
  p_order_id uuid,
  p_to_status public.order_status,
  p_reason text DEFAULT NULL
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_prev_status public.order_status;
  v_allowed boolean := false;
BEGIN
  IF NOT public.has_permission('orders.manage') THEN
    RAISE EXCEPTION 'Forbidden: orders.manage permission required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_prev_status := v_order.status;
  IF v_prev_status = p_to_status THEN
    RETURN v_order;
  END IF;

  v_allowed := CASE v_prev_status
    WHEN 'pending' THEN p_to_status IN ('confirmed', 'cancelled')
    WHEN 'confirmed' THEN p_to_status IN ('processing', 'packed', 'cancelled')
    WHEN 'processing' THEN p_to_status IN ('packed', 'shipped', 'cancelled')
    WHEN 'packed' THEN p_to_status IN ('shipped', 'cancelled')
    WHEN 'shipped' THEN p_to_status IN ('delivered', 'return_requested')
    WHEN 'delivered' THEN p_to_status IN ('return_requested')
    WHEN 'return_requested' THEN p_to_status IN ('returned', 'delivered')
    WHEN 'returned' THEN p_to_status IN ('refunded')
    ELSE false
  END;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'Invalid order status transition from % to %.', v_prev_status, p_to_status;
  END IF;

  UPDATE public.orders
  SET status = p_to_status,
      updated_at = timezone('utc', now())
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  INSERT INTO public.order_status_history (order_id, from_status, to_status, reason, changed_by)
  VALUES (p_order_id, v_prev_status, p_to_status, p_reason, auth.uid());

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    'order.status_changed',
    'order',
    p_order_id,
    format('Order %s moved to %s', v_order.order_number, p_to_status),
    jsonb_build_object('to_status', p_to_status, 'reason', p_reason)
  );

  RETURN v_order;
END;
$$;

-- 21.4 Safe staff role assignment/revocation RPC (guards last super_admin and self-escalation)
CREATE OR REPLACE FUNCTION public.manage_user_role(
  p_target_user_id uuid,
  p_role_id uuid,
  p_grant boolean,
  p_reason text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role public.roles%ROWTYPE;
  v_super_admin_count integer;
  v_existing public.user_roles%ROWTYPE;
BEGIN
  IF NOT public.has_permission('staff.manage') THEN
    RAISE EXCEPTION 'Forbidden: staff.manage permission required.';
  END IF;

  SELECT * INTO v_role FROM public.roles WHERE id = p_role_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Role not found.';
  END IF;

  IF v_role.key = 'super_admin' AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only an active super_admin may assign or revoke the super_admin role.';
  END IF;

  IF p_target_user_id = auth.uid() AND p_grant = true AND NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Users cannot self-assign roles.';
  END IF;

  IF p_grant = false AND v_role.key = 'super_admin' THEN
    SELECT count(*) INTO v_super_admin_count
    FROM public.user_roles ur
    JOIN public.profiles p ON p.id = ur.user_id
    WHERE ur.role_id = p_role_id
      AND ur.is_active = true
      AND p.is_active = true
      AND ur.user_id <> p_target_user_id;

    IF v_super_admin_count = 0 THEN
      RAISE EXCEPTION 'Cannot revoke the last active super_admin account.';
    END IF;
  END IF;

  SELECT * INTO v_existing
  FROM public.user_roles
  WHERE user_id = p_target_user_id AND role_id = p_role_id;

  IF p_grant THEN
    IF NOT FOUND THEN
      INSERT INTO public.user_roles (user_id, role_id, assigned_by, is_active)
      VALUES (p_target_user_id, p_role_id, auth.uid(), true);

      INSERT INTO public.staff_role_history (user_id, role_id, action, acted_by, reason)
      VALUES (p_target_user_id, p_role_id, 'assigned', auth.uid(), p_reason);
    ELSIF v_existing.is_active = false THEN
      UPDATE public.user_roles
      SET is_active = true,
          revoked_at = NULL,
          revoked_by = NULL,
          assigned_by = auth.uid(),
          updated_at = timezone('utc', now())
      WHERE id = v_existing.id;

      INSERT INTO public.staff_role_history (user_id, role_id, action, acted_by, reason)
      VALUES (p_target_user_id, p_role_id, 'reactivated', auth.uid(), p_reason);
    END IF;

    UPDATE public.profiles
    SET account_type = CASE WHEN v_role.key = 'super_admin' THEN 'admin'::public.account_type ELSE 'staff'::public.account_type END,
        updated_at = timezone('utc', now())
    WHERE id = p_target_user_id AND account_type = 'customer';
  ELSE
    IF FOUND AND v_existing.is_active = true THEN
      UPDATE public.user_roles
      SET is_active = false,
          revoked_at = timezone('utc', now()),
          revoked_by = auth.uid(),
          updated_at = timezone('utc', now())
      WHERE id = v_existing.id;

      INSERT INTO public.staff_role_history (user_id, role_id, action, acted_by, reason)
      VALUES (p_target_user_id, p_role_id, 'revoked', auth.uid(), p_reason);
    END IF;
  END IF;

  INSERT INTO public.activity_logs (actor_id, action_key, entity_type, entity_id, summary, after_data)
  VALUES (
    auth.uid(),
    CASE WHEN p_grant THEN 'staff.role_assigned' ELSE 'staff.role_revoked' END,
    'profile',
    p_target_user_id,
    format('%s role %s', CASE WHEN p_grant THEN 'Assigned' ELSE 'Revoked' END, v_role.key),
    jsonb_build_object('role_key', v_role.key, 'reason', p_reason)
  );
END;
$$;

-- 21.5 Aggregate dashboard statistics RPC (server-side aggregation only)
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_days integer := GREATEST(1, LEAST(COALESCE(p_days, 30), 365));
  v_since timestamptz := timezone('utc', now()) - make_interval(days => v_days);
  v_result jsonb;
BEGIN
  IF NOT public.has_permission('dashboard.view') THEN
    RAISE EXCEPTION 'Forbidden: dashboard.view permission required.';
  END IF;

  SELECT jsonb_build_object(
    'period_days', v_days,
    'total_orders', (SELECT count(*) FROM public.orders),
    'period_orders', (SELECT count(*) FROM public.orders WHERE placed_at >= v_since),
    'orders_awaiting_processing', (
      SELECT count(*) FROM public.orders WHERE status IN ('pending', 'confirmed', 'processing', 'packed')
    ),
    'period_gross_order_value_paise', (
      SELECT COALESCE(sum(total_paise), 0)
      FROM public.orders
      WHERE placed_at >= v_since
        AND status NOT IN ('cancelled')
    ),
    'active_products', (SELECT count(*) FROM public.products WHERE status = 'active'),
    'pending_product_approvals', (SELECT count(*) FROM public.products WHERE approval_status = 'pending'),
    'low_stock_variants', (
      SELECT count(*) FROM public.inventory_balances
      WHERE quantity_on_hand > 0 AND quantity_on_hand <= low_stock_threshold
    ),
    'out_of_stock_variants', (
      SELECT count(*) FROM public.inventory_balances WHERE quantity_on_hand = 0
    ),
    'registered_customers', (SELECT count(*) FROM public.profiles WHERE account_type = 'customer'),
    'unread_notifications', (SELECT count(*) FROM public.admin_notifications WHERE is_read = false),
    'orders_by_status', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('status', s.status, 'count', s.cnt))
      FROM (
        SELECT status::text AS status, count(*) AS cnt
        FROM public.orders
        GROUP BY status
        ORDER BY cnt DESC
      ) s
    ), '[]'::jsonb),
    'daily_series', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('day', d.day, 'orders', d.orders, 'gross_paise', d.gross_paise) ORDER BY d.day)
      FROM (
        SELECT
          to_char(placed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
          count(*) AS orders,
          COALESCE(sum(total_paise), 0) AS gross_paise
        FROM public.orders
        WHERE placed_at >= v_since AND status <> 'cancelled'
        GROUP BY 1
      ) d
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_activity(text, text, uuid, text, jsonb, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.adjust_inventory_stock(uuid, integer, public.inventory_movement_type, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.transition_order_status(uuid, public.order_status, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.manage_user_role(uuid, uuid, boolean, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats(integer) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.log_admin_activity(text, text, uuid, text, jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.adjust_inventory_stock(uuid, integer, public.inventory_movement_type, text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transition_order_status(uuid, public.order_status, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.manage_user_role(uuid, uuid, boolean, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats(integer) TO authenticated;


-- ============================================================================
-- SECTION 22: TRIGGERS ATTACHMENT
-- ============================================================================
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

DROP TRIGGER IF EXISTS trg_categories_prevent_cycle ON public.categories;
CREATE TRIGGER trg_categories_prevent_cycle
  BEFORE INSERT OR UPDATE OF parent_id ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.prevent_category_cycle();

DROP TRIGGER IF EXISTS trg_variant_ensure_inventory ON public.product_variants;
CREATE TRIGGER trg_variant_ensure_inventory
  AFTER INSERT OR UPDATE OF low_stock_threshold ON public.product_variants
  FOR EACH ROW EXECUTE FUNCTION public.ensure_variant_inventory_row();

DO $$
DECLARE
  v_tbl text;
  v_tables text[] := ARRAY[
    'profiles', 'roles', 'user_roles', 'store_settings', 'tax_codes', 'tax_rates',
    'brands', 'categories', 'attributes', 'attribute_values', 'products',
    'product_variants', 'product_images', 'business_partners', 'inventory_balances',
    'coupons', 'customer_addresses', 'orders', 'payment_records', 'refund_records',
    'shipping_settings', 'shipments', 'homepage_banners'
  ];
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
-- SECTION 23: ROW LEVEL SECURITY (RLS) ENABLEMENT & POLICIES
-- ============================================================================
DO $$
DECLARE
  v_tbl text;
  v_rls_tables text[] := ARRAY[
    'profiles', 'roles', 'permissions', 'role_permissions', 'user_roles', 'staff_role_history',
    'store_settings', 'tax_codes', 'tax_rates', 'brands', 'categories', 'attributes',
    'attribute_values', 'products', 'product_variants', 'variant_attribute_values',
    'product_images', 'business_partners', 'partner_roles', 'inventory_balances',
    'inventory_movements', 'coupons', 'coupon_redemptions', 'customer_addresses',
    'orders', 'order_items', 'order_status_history', 'payment_records', 'invoices',
    'invoice_items', 'refund_records', 'shipping_settings', 'shipments',
    'homepage_banners', 'admin_notifications', 'activity_logs'
  ];
BEGIN
  FOREACH v_tbl IN ARRAY v_rls_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', v_tbl);
  END LOOP;
END $$;

-- Profiles: self-read/safe self-update (account_type/is_active locked), admin read/manage customers/staff
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='profiles_select_self_or_admin') THEN
    CREATE POLICY profiles_select_self_or_admin ON public.profiles FOR SELECT TO authenticated
      USING (id = auth.uid() OR public.has_permission('customers.view') OR public.has_permission('staff.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='profiles_update_admin_only') THEN
    CREATE POLICY profiles_update_admin_only ON public.profiles FOR UPDATE TO authenticated
      USING (public.has_permission('customers.manage') OR public.has_permission('staff.manage'))
      WITH CHECK (public.has_permission('customers.manage') OR public.has_permission('staff.manage'));
  END IF;
END $$;

-- Roles & Permissions
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='roles' AND policyname='roles_select_admin') THEN
    CREATE POLICY roles_select_admin ON public.roles FOR SELECT TO authenticated
      USING (public.is_active_admin_or_staff());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='roles' AND policyname='roles_write_manage') THEN
    CREATE POLICY roles_write_manage ON public.roles FOR ALL TO authenticated
      USING (public.has_permission('roles.manage'))
      WITH CHECK (public.has_permission('roles.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='permissions' AND policyname='permissions_select_admin') THEN
    CREATE POLICY permissions_select_admin ON public.permissions FOR SELECT TO authenticated
      USING (public.is_active_admin_or_staff());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='role_permissions' AND policyname='role_permissions_select_admin') THEN
    CREATE POLICY role_permissions_select_admin ON public.role_permissions FOR SELECT TO authenticated
      USING (public.is_active_admin_or_staff());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='role_permissions' AND policyname='role_permissions_write_manage') THEN
    CREATE POLICY role_permissions_write_manage ON public.role_permissions FOR ALL TO authenticated
      USING (public.has_permission('roles.manage'))
      WITH CHECK (public.has_permission('roles.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='user_roles' AND policyname='user_roles_select_self_or_staff_mgr') THEN
    CREATE POLICY user_roles_select_self_or_staff_mgr ON public.user_roles FOR SELECT TO authenticated
      USING (user_id = auth.uid() OR public.has_permission('staff.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='staff_role_history' AND policyname='staff_role_history_select_staff_mgr') THEN
    CREATE POLICY staff_role_history_select_staff_mgr ON public.staff_role_history FOR SELECT TO authenticated
      USING (public.has_permission('staff.manage'));
  END IF;
END $$;

-- Store settings & tax configuration
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='store_settings' AND policyname='store_settings_select_admin') THEN
    CREATE POLICY store_settings_select_admin ON public.store_settings FOR SELECT TO authenticated
      USING (public.is_active_admin_or_staff());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='store_settings' AND policyname='store_settings_write_manage') THEN
    CREATE POLICY store_settings_write_manage ON public.store_settings FOR ALL TO authenticated
      USING (public.has_permission('settings.manage'))
      WITH CHECK (public.has_permission('settings.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tax_codes' AND policyname='tax_codes_select_tax_view') THEN
    CREATE POLICY tax_codes_select_tax_view ON public.tax_codes FOR SELECT TO authenticated
      USING (public.has_permission('tax.view') OR public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tax_codes' AND policyname='tax_codes_write_tax_manage') THEN
    CREATE POLICY tax_codes_write_tax_manage ON public.tax_codes FOR ALL TO authenticated
      USING (public.has_permission('tax.manage'))
      WITH CHECK (public.has_permission('tax.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tax_rates' AND policyname='tax_rates_select_tax_view') THEN
    CREATE POLICY tax_rates_select_tax_view ON public.tax_rates FOR SELECT TO authenticated
      USING (public.has_permission('tax.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='tax_rates' AND policyname='tax_rates_write_tax_manage') THEN
    CREATE POLICY tax_rates_write_tax_manage ON public.tax_rates FOR ALL TO authenticated
      USING (public.has_permission('tax.manage'))
      WITH CHECK (public.has_permission('tax.manage'));
  END IF;
END $$;

-- Catalogue: brands, categories, attributes, attribute_values, products, variants, images
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='brands' AND policyname='brands_select_admin') THEN
    CREATE POLICY brands_select_admin ON public.brands FOR SELECT TO authenticated
      USING (public.has_permission('brands.manage') OR public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='brands' AND policyname='brands_write_manage') THEN
    CREATE POLICY brands_write_manage ON public.brands FOR ALL TO authenticated
      USING (public.has_permission('brands.manage'))
      WITH CHECK (public.has_permission('brands.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='categories' AND policyname='categories_select_admin') THEN
    CREATE POLICY categories_select_admin ON public.categories FOR SELECT TO authenticated
      USING (public.has_permission('categories.manage') OR public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='categories' AND policyname='categories_write_manage') THEN
    CREATE POLICY categories_write_manage ON public.categories FOR ALL TO authenticated
      USING (public.has_permission('categories.manage'))
      WITH CHECK (public.has_permission('categories.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attributes' AND policyname='attributes_select_admin') THEN
    CREATE POLICY attributes_select_admin ON public.attributes FOR SELECT TO authenticated
      USING (public.has_permission('attributes.manage') OR public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attributes' AND policyname='attributes_write_manage') THEN
    CREATE POLICY attributes_write_manage ON public.attributes FOR ALL TO authenticated
      USING (public.has_permission('attributes.manage'))
      WITH CHECK (public.has_permission('attributes.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attribute_values' AND policyname='attribute_values_select_admin') THEN
    CREATE POLICY attribute_values_select_admin ON public.attribute_values FOR SELECT TO authenticated
      USING (public.has_permission('attributes.manage') OR public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='attribute_values' AND policyname='attribute_values_write_manage') THEN
    CREATE POLICY attribute_values_write_manage ON public.attribute_values FOR ALL TO authenticated
      USING (public.has_permission('attributes.manage'))
      WITH CHECK (public.has_permission('attributes.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='products_select_admin') THEN
    CREATE POLICY products_select_admin ON public.products FOR SELECT TO authenticated
      USING (public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='products_insert_admin') THEN
    CREATE POLICY products_insert_admin ON public.products FOR INSERT TO authenticated
      WITH CHECK (public.has_permission('products.create'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='products_update_admin') THEN
    CREATE POLICY products_update_admin ON public.products FOR UPDATE TO authenticated
      USING (public.has_permission('products.update') OR public.has_permission('products.approve'))
      WITH CHECK (public.has_permission('products.update') OR public.has_permission('products.approve'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='products' AND policyname='products_delete_admin') THEN
    CREATE POLICY products_delete_admin ON public.products FOR DELETE TO authenticated
      USING (public.has_permission('products.delete'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_variants' AND policyname='product_variants_select_admin') THEN
    CREATE POLICY product_variants_select_admin ON public.product_variants FOR SELECT TO authenticated
      USING (public.has_permission('products.view') OR public.has_permission('inventory.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_variants' AND policyname='product_variants_write_admin') THEN
    CREATE POLICY product_variants_write_admin ON public.product_variants FOR ALL TO authenticated
      USING (public.has_permission('products.create') OR public.has_permission('products.update'))
      WITH CHECK (public.has_permission('products.create') OR public.has_permission('products.update'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='variant_attribute_values' AND policyname='variant_attr_values_select_admin') THEN
    CREATE POLICY variant_attr_values_select_admin ON public.variant_attribute_values FOR SELECT TO authenticated
      USING (public.has_permission('products.view') OR public.has_permission('inventory.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='variant_attribute_values' AND policyname='variant_attr_values_write_admin') THEN
    CREATE POLICY variant_attr_values_write_admin ON public.variant_attribute_values FOR ALL TO authenticated
      USING (public.has_permission('products.create') OR public.has_permission('products.update'))
      WITH CHECK (public.has_permission('products.create') OR public.has_permission('products.update'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_images' AND policyname='product_images_select_admin') THEN
    CREATE POLICY product_images_select_admin ON public.product_images FOR SELECT TO authenticated
      USING (public.has_permission('products.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='product_images' AND policyname='product_images_write_admin') THEN
    CREATE POLICY product_images_write_admin ON public.product_images FOR ALL TO authenticated
      USING (public.has_permission('products.create') OR public.has_permission('products.update'))
      WITH CHECK (public.has_permission('products.create') OR public.has_permission('products.update'));
  END IF;
END $$;

-- Business Partners & Inventory
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='business_partners' AND policyname='business_partners_select_admin') THEN
    CREATE POLICY business_partners_select_admin ON public.business_partners FOR SELECT TO authenticated
      USING (public.has_permission('partners.manage') OR public.has_permission('inventory.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='business_partners' AND policyname='business_partners_write_admin') THEN
    CREATE POLICY business_partners_write_admin ON public.business_partners FOR ALL TO authenticated
      USING (public.has_permission('partners.manage'))
      WITH CHECK (public.has_permission('partners.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='partner_roles' AND policyname='partner_roles_select_admin') THEN
    CREATE POLICY partner_roles_select_admin ON public.partner_roles FOR SELECT TO authenticated
      USING (public.has_permission('partners.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='partner_roles' AND policyname='partner_roles_write_admin') THEN
    CREATE POLICY partner_roles_write_admin ON public.partner_roles FOR ALL TO authenticated
      USING (public.has_permission('partners.manage'))
      WITH CHECK (public.has_permission('partners.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='inventory_balances' AND policyname='inventory_balances_select_admin') THEN
    CREATE POLICY inventory_balances_select_admin ON public.inventory_balances FOR SELECT TO authenticated
      USING (public.has_permission('inventory.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='inventory_balances' AND policyname='inventory_balances_update_threshold') THEN
    CREATE POLICY inventory_balances_update_threshold ON public.inventory_balances FOR UPDATE TO authenticated
      USING (public.has_permission('inventory.adjust'))
      WITH CHECK (public.has_permission('inventory.adjust'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='inventory_movements' AND policyname='inventory_movements_select_admin') THEN
    CREATE POLICY inventory_movements_select_admin ON public.inventory_movements FOR SELECT TO authenticated
      USING (public.has_permission('inventory.view'));
  END IF;
END $$;

-- Coupons, Customers, Orders, Invoices, Refunds, Shipping
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='coupons' AND policyname='coupons_select_admin') THEN
    CREATE POLICY coupons_select_admin ON public.coupons FOR SELECT TO authenticated
      USING (public.has_permission('coupons.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='coupons' AND policyname='coupons_write_admin') THEN
    CREATE POLICY coupons_write_admin ON public.coupons FOR ALL TO authenticated
      USING (public.has_permission('coupons.manage'))
      WITH CHECK (public.has_permission('coupons.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='coupon_redemptions' AND policyname='coupon_redemptions_select_admin') THEN
    CREATE POLICY coupon_redemptions_select_admin ON public.coupon_redemptions FOR SELECT TO authenticated
      USING (public.has_permission('coupons.manage') OR public.has_permission('orders.view'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='customer_addresses' AND policyname='customer_addresses_select_self_or_admin') THEN
    CREATE POLICY customer_addresses_select_self_or_admin ON public.customer_addresses FOR SELECT TO authenticated
      USING (customer_id = auth.uid() OR public.has_permission('customers.view'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='orders' AND policyname='orders_select_self_or_admin') THEN
    CREATE POLICY orders_select_self_or_admin ON public.orders FOR SELECT TO authenticated
      USING (customer_id = auth.uid() OR public.has_permission('orders.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='order_items' AND policyname='order_items_select_admin_or_owner') THEN
    CREATE POLICY order_items_select_admin_or_owner ON public.order_items FOR SELECT TO authenticated
      USING (
        public.has_permission('orders.view')
        OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='order_status_history' AND policyname='order_status_history_select_admin_or_owner') THEN
    CREATE POLICY order_status_history_select_admin_or_owner ON public.order_status_history FOR SELECT TO authenticated
      USING (
        public.has_permission('orders.view')
        OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.customer_id = auth.uid())
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='payment_records' AND policyname='payment_records_select_admin') THEN
    CREATE POLICY payment_records_select_admin ON public.payment_records FOR SELECT TO authenticated
      USING (public.has_permission('orders.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='invoices' AND policyname='invoices_select_admin') THEN
    CREATE POLICY invoices_select_admin ON public.invoices FOR SELECT TO authenticated
      USING (public.has_permission('orders.view') OR public.has_permission('tax.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='invoice_items' AND policyname='invoice_items_select_admin') THEN
    CREATE POLICY invoice_items_select_admin ON public.invoice_items FOR SELECT TO authenticated
      USING (public.has_permission('orders.view') OR public.has_permission('tax.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='refund_records' AND policyname='refund_records_select_admin') THEN
    CREATE POLICY refund_records_select_admin ON public.refund_records FOR SELECT TO authenticated
      USING (public.has_permission('orders.view'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='refund_records' AND policyname='refund_records_write_admin') THEN
    CREATE POLICY refund_records_write_admin ON public.refund_records FOR UPDATE TO authenticated
      USING (public.has_permission('orders.manage'))
      WITH CHECK (public.has_permission('orders.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shipping_settings' AND policyname='shipping_settings_select_admin') THEN
    CREATE POLICY shipping_settings_select_admin ON public.shipping_settings FOR SELECT TO authenticated
      USING (public.is_active_admin_or_staff());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shipping_settings' AND policyname='shipping_settings_write_admin') THEN
    CREATE POLICY shipping_settings_write_admin ON public.shipping_settings FOR ALL TO authenticated
      USING (public.has_permission('shipping.manage'))
      WITH CHECK (public.has_permission('shipping.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='shipments' AND policyname='shipments_select_admin') THEN
    CREATE POLICY shipments_select_admin ON public.shipments FOR SELECT TO authenticated
      USING (public.has_permission('orders.view'));
  END IF;
END $$;

-- Banners, Notifications & Append-only Activity Logs
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='homepage_banners' AND policyname='homepage_banners_select_admin') THEN
    CREATE POLICY homepage_banners_select_admin ON public.homepage_banners FOR SELECT TO authenticated
      USING (public.has_permission('banners.manage'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='homepage_banners' AND policyname='homepage_banners_write_admin') THEN
    CREATE POLICY homepage_banners_write_admin ON public.homepage_banners FOR ALL TO authenticated
      USING (public.has_permission('banners.manage'))
      WITH CHECK (public.has_permission('banners.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='admin_notifications' AND policyname='admin_notifications_select_admin') THEN
    CREATE POLICY admin_notifications_select_admin ON public.admin_notifications FOR SELECT TO authenticated
      USING (
        public.has_permission('notifications.view')
        AND (recipient_user_id IS NULL OR recipient_user_id = auth.uid())
      );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='admin_notifications' AND policyname='admin_notifications_update_read') THEN
    CREATE POLICY admin_notifications_update_read ON public.admin_notifications FOR UPDATE TO authenticated
      USING (
        public.has_permission('notifications.view')
        AND (recipient_user_id IS NULL OR recipient_user_id = auth.uid())
      )
      WITH CHECK (
        public.has_permission('notifications.view')
        AND (recipient_user_id IS NULL OR recipient_user_id = auth.uid())
      );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='activity_logs' AND policyname='activity_logs_select_admin') THEN
    CREATE POLICY activity_logs_select_admin ON public.activity_logs FOR SELECT TO authenticated
      USING (public.has_permission('activity_logs.view'));
  END IF;
END $$;


-- ============================================================================
-- SECTION 24: SUPABASE STORAGE BUCKETS & OBJECT POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('brand-assets', 'brand-assets', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('category-images', 'category-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('homepage-banners', 'homepage-banners', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='getit_public_media_read') THEN
    CREATE POLICY getit_public_media_read ON storage.objects FOR SELECT TO public
      USING (bucket_id IN ('product-images', 'brand-assets', 'category-images', 'homepage-banners'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='getit_admin_product_images_write') THEN
    CREATE POLICY getit_admin_product_images_write ON storage.objects FOR ALL TO authenticated
      USING (bucket_id = 'product-images' AND (public.has_permission('products.create') OR public.has_permission('products.update')))
      WITH CHECK (bucket_id = 'product-images' AND (public.has_permission('products.create') OR public.has_permission('products.update')));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='getit_admin_brand_assets_write') THEN
    CREATE POLICY getit_admin_brand_assets_write ON storage.objects FOR ALL TO authenticated
      USING (bucket_id = 'brand-assets' AND (public.has_permission('brands.manage') OR public.has_permission('settings.manage')))
      WITH CHECK (bucket_id = 'brand-assets' AND (public.has_permission('brands.manage') OR public.has_permission('settings.manage')));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='getit_admin_category_images_write') THEN
    CREATE POLICY getit_admin_category_images_write ON storage.objects FOR ALL TO authenticated
      USING (bucket_id = 'category-images' AND public.has_permission('categories.manage'))
      WITH CHECK (bucket_id = 'category-images' AND public.has_permission('categories.manage'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='getit_admin_banners_write') THEN
    CREATE POLICY getit_admin_banners_write ON storage.objects FOR ALL TO authenticated
      USING (bucket_id = 'homepage-banners' AND public.has_permission('banners.manage'))
      WITH CHECK (bucket_id = 'homepage-banners' AND public.has_permission('banners.manage'));
  END IF;
END $$;


-- ============================================================================
-- SECTION 25: ESSENTIAL SEED DATA (NO ADMIN USERS, NO INVENTED GST RATES)
-- ============================================================================
INSERT INTO public.roles (key, name, description, is_system, is_active)
VALUES (
  'super_admin',
  'Super Admin',
  'Full platform administrative control over catalogue, partners, inventory, orders, settings and access control.',
  true,
  true
)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.permissions (key, module, description)
VALUES
  ('dashboard.view', 'Dashboard', 'View admin dashboard aggregate statistics and overview'),
  ('products.view', 'Catalogue', 'View products, variants and product images'),
  ('products.create', 'Catalogue', 'Create new products, variants and upload images'),
  ('products.update', 'Catalogue', 'Edit existing products, pricing and variants'),
  ('products.delete', 'Catalogue', 'Delete unreferenced draft products'),
  ('products.approve', 'Catalogue', 'Approve or reject product listings'),
  ('categories.manage', 'Catalogue', 'Create, update, reorder and archive categories'),
  ('brands.manage', 'Catalogue', 'Create, update and archive brands'),
  ('attributes.manage', 'Catalogue', 'Manage product attributes such as size and colour systems'),
  ('partners.manage', 'Partners', 'Manage dealers, suppliers and partner roles'),
  ('inventory.view', 'Inventory', 'View variant stock balances and movement history'),
  ('inventory.adjust', 'Inventory', 'Adjust stock quantities with mandatory reason and thresholds'),
  ('orders.view', 'Sales', 'View customer orders, snapshots, payments and shipments'),
  ('orders.manage', 'Sales', 'Transition order statuses and review refund records'),
  ('customers.view', 'Sales', 'View customer profiles and permitted address records'),
  ('customers.manage', 'Sales', 'Activate or deactivate customer profiles'),
  ('coupons.manage', 'Sales', 'Create, update, pause and archive promotional coupons'),
  ('tax.view', 'Finance & Tax', 'View HSN codes and GST rate configurations'),
  ('tax.manage', 'Finance & Tax', 'Configure HSN codes and owner-approved CGST/SGST/IGST rates'),
  ('banners.manage', 'Website', 'Manage homepage banners and media assets'),
  ('shipping.manage', 'Operations', 'Configure shipping rules, serviceable regions and COD flags'),
  ('settings.manage', 'Website', 'Manage GetIT store profile, business details and policy content'),
  ('notifications.view', 'Operations', 'View and acknowledge internal admin notifications'),
  ('activity_logs.view', 'Operations', 'Read audit trail of admin actions'),
  ('staff.manage', 'Administration', 'View staff accounts, assign/revoke roles and inspect role history'),
  ('roles.manage', 'Administration', 'Create and edit custom roles and permission mappings')
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.key = 'super_admin'
ON CONFLICT DO NOTHING;

INSERT INTO public.store_settings (store_key, store_name, country, currency_code, locale, gst_registration_status, operating_model_status)
VALUES ('default', 'GetIT', 'India', 'INR', 'en-IN', 'unconfigured', 'pending_owner_decision')
ON CONFLICT (store_key) DO NOTHING;

INSERT INTO public.shipping_settings (config_key, courier_selection_status, cod_enabled, is_configured)
VALUES ('default', 'undecided', false, false)
ON CONFLICT (config_key) DO NOTHING;


-- ============================================================================
-- SECTION 26: MANUAL FIRST-ADMIN BOOTSTRAP INSTRUCTIONS (COMMENTED & GUARDED)
-- ============================================================================
/*
STEP 1: In Supabase Dashboard -> Authentication -> Users -> Add user, create your
        first admin account (email + strong password, auto-confirm email).
STEP 2: Copy that user's UUID from Authentication -> Users.
STEP 3: Replace '00000000-0000-0000-0000-000000000000' below with the real UUID
        and run this block ONCE in Supabase SQL Editor:

DO $$
DECLARE
  v_admin_uid uuid := '00000000-0000-0000-0000-000000000000';
  v_super_role_id uuid;
  v_auth_email text;
BEGIN
  IF v_admin_uid = '00000000-0000-0000-0000-000000000000'::uuid THEN
    RAISE EXCEPTION 'Replace the placeholder UUID with your real Supabase Auth user UUID.';
  END IF;

  SELECT email INTO v_auth_email FROM auth.users WHERE id = v_admin_uid;
  IF v_auth_email IS NULL THEN
    RAISE EXCEPTION 'Auth user % does not exist in auth.users.', v_admin_uid;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, account_type, is_active)
  VALUES (v_admin_uid, v_auth_email, 'GetIT Super Admin', 'admin', true)
  ON CONFLICT (id) DO UPDATE
  SET account_type = 'admin',
      is_active = true,
      updated_at = timezone('utc', now());

  SELECT id INTO v_super_role_id FROM public.roles WHERE key = 'super_admin';

  INSERT INTO public.user_roles (user_id, role_id, assigned_by, is_active)
  VALUES (v_admin_uid, v_super_role_id, v_admin_uid, true)
  ON CONFLICT (user_id, role_id) DO UPDATE
  SET is_active = true, revoked_at = NULL, revoked_by = NULL;

  INSERT INTO public.staff_role_history (user_id, role_id, action, acted_by, reason)
  VALUES (v_admin_uid, v_super_role_id, 'assigned', v_admin_uid, 'Initial manual super_admin bootstrap');
END $$;
*/


-- ============================================================================
-- SECTION 27: VERIFICATION QUERIES (RUN AFTER EXECUTION)
-- ============================================================================
-- 1. Verify tables & RLS enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 2. Verify enums created
SELECT t.typname AS enum_name, count(e.enumlabel) AS value_count
FROM pg_type t
JOIN pg_enum e ON t.oid = e.enumtypid
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public'
GROUP BY t.typname
ORDER BY t.typname;

-- 3. Verify seeded role & permissions (should show super_admin with 26 permissions)
SELECT r.key AS role_key, count(rp.permission_id) AS permission_count
FROM public.roles r
LEFT JOIN public.role_permissions rp ON rp.role_id = r.id
GROUP BY r.key;

-- 4. Verify zero accidental super_admin users seeded before manual bootstrap
SELECT count(*) AS existing_super_admin_assignments
FROM public.user_roles ur
JOIN public.roles r ON r.id = ur.role_id
WHERE r.key = 'super_admin';

-- 5. Verify initial settings exist and GST rates remain empty
SELECT store_key, store_name, currency_code, gst_registration_status FROM public.store_settings;
SELECT count(*) AS tax_codes_count FROM public.tax_codes;
SELECT count(*) AS tax_rates_count FROM public.tax_rates;

-- 6. Verify Storage buckets
SELECT id, name, public, file_size_limit FROM storage.buckets
WHERE id IN ('product-images', 'brand-assets', 'category-images', 'homepage-banners')
ORDER BY id;

-- 7. Verify indexes on public tables
SELECT tablename, indexname FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

-- 8. Verify RLS policies
SELECT schemaname, tablename, policyname, cmd
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 9. Verify public functions & triggers
SELECT routine_name, security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

SELECT event_object_table AS table_name, trigger_name, event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;
