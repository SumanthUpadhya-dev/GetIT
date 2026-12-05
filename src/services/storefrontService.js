import { supabase } from '../lib/supabaseClient.js';

export async function fetchPublicStoreInfo() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_public_store_info');
  if (error) throw error;
  return data;
}

export async function fetchPublicVariantStock(variantIds = []) {
  if (!supabase || !variantIds || variantIds.length === 0) return new Map();
  const { data, error } = await supabase.rpc('get_public_variant_stock', {
    p_variant_ids: variantIds
  });
  if (error) throw error;
  const map = new Map();
  (data || []).forEach((row) => {
    map.set(row.variant_id, {
      available_quantity: row.available_quantity ?? 0,
      in_stock: Boolean(row.in_stock)
    });
  });
  return map;
}

export async function fetchHomepageData() {
  if (!supabase) throw new Error('Supabase is not configured.');

  const [storeInfo, bannersRes, categoriesRes, brandsRes, latestRes, featuredRes, offersRes] =
    await Promise.all([
      supabase.rpc('get_public_store_info').then((r) => (r.error ? null : r.data)),
      supabase
        .from('homepage_banners')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('display_order', { ascending: true }),
      supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .eq('is_archived', false)
        .order('display_order', { ascending: true })
        .order('name', { ascending: true }),
      supabase.from('brands').select('*').eq('status', 'active').order('name', { ascending: true }),
      listStorefrontProducts({ sortBy: 'newest', page: 1, pageSize: 8 }),
      listStorefrontProducts({ featuredOnly: true, sortBy: 'newest', page: 1, pageSize: 4 }),
      supabase
        .from('coupons')
        .select('id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, starts_at, ends_at')
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(4)
    ]);

  if (bannersRes.error) throw bannersRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (brandsRes.error) throw brandsRes.error;

  return {
    storeInfo,
    banners: bannersRes.data || [],
    categories: categoriesRes.data || [],
    brands: brandsRes.data || [],
    newArrivals: latestRes.rows || [],
    featuredProducts: featuredRes.rows || [],
    activeOffers: offersRes.error ? [] : offersRes.data || []
  };
}

export async function fetchStorefrontFilters() {
  if (!supabase) return { brands: [], categories: [], attributes: [] };
  const [brandsRes, catsRes, attrsRes] = await Promise.all([
    supabase.from('brands').select('id, name, slug').eq('status', 'active').order('name'),
    supabase
      .from('categories')
      .select('id, parent_id, name, slug, display_order')
      .eq('is_active', true)
      .eq('is_archived', false)
      .order('display_order')
      .order('name'),
    supabase
      .from('attributes')
      .select('id, code, name, input_type, applies_to, attribute_values(id, label, value, swatch_hex, display_order)')
      .eq('is_active', true)
      .order('display_order')
  ]);
  if (brandsRes.error) throw brandsRes.error;
  if (catsRes.error) throw catsRes.error;
  if (attrsRes.error) throw attrsRes.error;
  return {
    brands: brandsRes.data || [],
    categories: catsRes.data || [],
    attributes: (attrsRes.data || []).map((a) => ({
      ...a,
      attribute_values: (a.attribute_values || []).sort((x, y) => x.display_order - y.display_order)
    }))
  };
}

const SORT_WHITELIST = {
  newest: { column: 'created_at', ascending: false },
  price_asc: { column: 'selling_price_paise', ascending: true },
  price_desc: { column: 'selling_price_paise', ascending: false },
  name_asc: { column: 'name', ascending: true }
};

export async function listStorefrontProducts({
  search = '',
  categorySlug = '',
  brandSlug = '',
  productType = 'all',
  featuredOnly = false,
  minPricePaise = null,
  maxPricePaise = null,
  inStockOnly = false,
  attributeValueIds = [],
  sortBy = 'newest',
  page = 1,
  pageSize = 12
} = {}) {
  if (!supabase) throw new Error('Supabase is not configured.');

  let categoryIds = null;
  if (categorySlug) {
    const { data: cats, error: catErr } = await supabase
      .from('categories')
      .select('id, parent_id, slug')
      .eq('is_active', true)
      .eq('is_archived', false);
    if (catErr) throw catErr;
    const target = (cats || []).find((c) => c.slug === categorySlug);
    if (!target) return { rows: [], count: 0, category: null };
    const ids = new Set([target.id]);
    let added = true;
    while (added) {
      added = false;
      (cats || []).forEach((c) => {
        if (c.parent_id && ids.has(c.parent_id) && !ids.has(c.id)) {
          ids.add(c.id);
          added = true;
        }
      });
    }
    categoryIds = Array.from(ids);
  }

  let brandId = null;
  if (brandSlug) {
    const { data: br, error: brErr } = await supabase
      .from('brands')
      .select('id')
      .eq('slug', brandSlug)
      .eq('status', 'active')
      .maybeSingle();
    if (brErr) throw brErr;
    if (!br) return { rows: [], count: 0 };
    brandId = br.id;
  }

  const sortCfg = SORT_WHITELIST[sortBy] || SORT_WHITELIST.newest;

  let query = supabase
    .from('products')
    .select(
      `
      id, product_code, name, slug, description, product_type,
      mrp_paise, selling_price_paise, sale_price_paise, is_featured, created_at,
      brands(id, name, slug),
      categories(id, name, slug),
      product_images(id, storage_bucket, storage_path, alt_text, is_primary, display_order),
      product_variants(
        id, sku, variant_label, mrp_paise, selling_price_paise, sale_price_paise, is_active,
        variant_attribute_values(attribute_value_id, attribute_values(id, label, value, swatch_hex, attribute_id))
      )
    `,
      { count: 'exact' }
    )
    .eq('status', 'active')
    .in('approval_status', ['not_required', 'approved'])
    .order(sortCfg.column, { ascending: sortCfg.ascending });

  if (featuredOnly) query = query.eq('is_featured', true);
  if (productType !== 'all') query = query.eq('product_type', productType);
  if (categoryIds) query = query.in('category_id', categoryIds);
  if (brandId) query = query.eq('brand_id', brandId);
  if (minPricePaise !== null) query = query.gte('selling_price_paise', minPricePaise);
  if (maxPricePaise !== null) query = query.lte('selling_price_paise', maxPricePaise);
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`name.ilike.%${term}%,product_code.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;

  const products = data || [];
  const allVariantIds = products.flatMap((p) => (p.product_variants || []).map((v) => v.id));
  const stockMap = await fetchPublicVariantStock(allVariantIds);

  let hydrated = products.map((p) => {
    const variants = (p.product_variants || [])
      .filter((v) => v.is_active)
      .map((v) => {
        const stock = stockMap.get(v.id) || { available_quantity: 0, in_stock: false };
        return { ...v, ...stock };
      });
    const images = [...(p.product_images || [])].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
    );
    const hasStock = variants.some((v) => v.in_stock);
    return {
      ...p,
      product_variants: variants,
      product_images: images,
      in_stock: hasStock
    };
  });

  if (inStockOnly) {
    hydrated = hydrated.filter((p) => p.in_stock);
  }
  if (attributeValueIds.length > 0) {
    const targetSet = new Set(attributeValueIds);
    hydrated = hydrated.filter((p) =>
      p.product_variants.some((v) =>
        (v.variant_attribute_values || []).some((vav) => targetSet.has(vav.attribute_value_id))
      )
    );
  }

  return { rows: hydrated, count: count || 0 };
}

export async function fetchProductBySlug(slug) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      brands(id, name, slug, description),
      categories(id, name, slug),
      product_images(id, variant_id, storage_bucket, storage_path, alt_text, is_primary, display_order),
      product_variants(
        id, sku, variant_label, mrp_paise, selling_price_paise, sale_price_paise, is_active,
        variant_attribute_values(
          attribute_value_id,
          attribute_values(id, label, value, swatch_hex, display_order, attributes(id, code, name, input_type))
        )
      )
    `
    )
    .eq('slug', slug)
    .eq('status', 'active')
    .in('approval_status', ['not_required', 'approved'])
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const variants = (data.product_variants || []).filter((v) => v.is_active);
  const stockMap = await fetchPublicVariantStock(variants.map((v) => v.id));

  const hydratedVariants = variants.map((v) => ({
    ...v,
    ...(stockMap.get(v.id) || { available_quantity: 0, in_stock: false })
  }));

  const images = [...(data.product_images || [])].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
  );

  // Reviews + deterministic related products (by category/brand, never labelled AI)
  const [reviewsRes, relatedRes] = await Promise.all([
    supabase
      .from('product_reviews')
      .select('id, rating, title, body, status, is_verified_purchase, created_at, customer_id, profiles(full_name)')
      .eq('product_id', data.id)
      .order('created_at', { ascending: false })
      .limit(30),
    data.category_id || data.brand_id
      ? supabase
          .from('products')
          .select(
            `
            id, name, slug, product_type, mrp_paise, selling_price_paise, sale_price_paise,
            brands(name, slug),
            product_images(storage_bucket, storage_path, is_primary, display_order),
            product_variants(id, is_active)
          `
          )
          .eq('status', 'active')
          .in('approval_status', ['not_required', 'approved'])
          .neq('id', data.id)
          .or(
            [
              data.category_id ? `category_id.eq.${data.category_id}` : null,
              data.brand_id ? `brand_id.eq.${data.brand_id}` : null
            ]
              .filter(Boolean)
              .join(',')
          )
          .limit(4)
      : Promise.resolve({ data: [], error: null })
  ]);

  return {
    ...data,
    product_variants: hydratedVariants,
    product_images: images,
    reviews: reviewsRes.error ? [] : reviewsRes.data || [],
    relatedProducts: (relatedRes.data || []).map((rp) => ({
      ...rp,
      product_images: [...(rp.product_images || [])].sort(
        (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
      )
    }))
  };
}

export async function fetchActiveOffers() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('coupons')
    .select('id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, applicable_scope, starts_at, ends_at')
    .eq('status', 'active')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function validateCouponForCart(code, items) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('validate_coupon_for_cart', {
    p_code: code,
    p_items: items
  });
  if (error) throw error;
  return data;
}

export async function submitProductReview({ productId, customerId, rating, title, body }) {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase
    .from('product_reviews')
    .upsert(
      {
        product_id: productId,
        customer_id: customerId,
        rating: Number(rating),
        title: title.trim(),
        body: body.trim(),
        status: 'pending'
      },
      { onConflict: 'product_id,customer_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return data;
}
