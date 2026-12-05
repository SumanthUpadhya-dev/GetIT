import { supabase } from '../lib/supabaseClient.js';
import { recordAdminActivity } from './auditHelper.js';
import { removeStorageAsset } from './storageService.js';

// ---------------- BRANDS ----------------
export async function listBrands({ search = '', status = 'all', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('brands')
    .select('*', { count: 'exact' })
    .order('name', { ascending: true });

  if (status !== 'all') query = query.eq('status', status);
  if (search.trim()) query = query.ilike('name', `%${search.trim()}%`);

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function listActiveBrands() {
  const { data, error } = await supabase
    .from('brands')
    .select('id, name, status')
    .neq('status', 'archived')
    .order('name');
  if (error) throw error;
  return data || [];
}

export async function saveBrand(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('brands')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'brand.updated',
      entityType: 'brand',
      entityId: data.id,
      summary: `Updated brand ${data.name}`,
      afterData: { status: data.status }
    });
    return data;
  }

  const { data, error } = await supabase.from('brands').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'brand.created',
    entityType: 'brand',
    entityId: data.id,
    summary: `Created brand ${data.name}`
  });
  return data;
}

// ---------------- CATEGORIES ----------------
export async function listCategories({ includeArchived = false } = {}) {
  let query = supabase
    .from('categories')
    .select('*')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });

  if (!includeArchived) query = query.eq('is_archived', false);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function saveCategory(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'category.updated',
      entityType: 'category',
      entityId: data.id,
      summary: `Updated category ${data.name}`
    });
    return data;
  }
  const { data, error } = await supabase.from('categories').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'category.created',
    entityType: 'category',
    entityId: data.id,
    summary: `Created category ${data.name}`
  });
  return data;
}

// ---------------- ATTRIBUTES & VALUES ----------------
export async function listAttributes() {
  const { data, error } = await supabase
    .from('attributes')
    .select('*, attribute_values(*)')
    .order('display_order', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw error;
  return (data || []).map((attr) => ({
    ...attr,
    attribute_values: (attr.attribute_values || []).sort(
      (a, b) => a.display_order - b.display_order || a.label.localeCompare(b.label)
    )
  }));
}

export async function saveAttribute(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('attributes')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from('attributes').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function saveAttributeValue(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('attribute_values')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }
  const { data, error } = await supabase.from('attribute_values').insert(payload).select().single();
  if (error) throw error;
  return data;
}

// ---------------- PRODUCTS, VARIANTS & IMAGES ----------------
export async function listProducts({ search = '', status = 'all', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('products')
    .select(
      `
      *,
      brands(id, name),
      categories(id, name),
      tax_codes(id, hsn_code),
      product_variants(id, sku, is_active),
      product_images(id, storage_bucket, storage_path, is_primary, display_order)
    `,
      { count: 'exact' }
    )
    .order('created_at', { ascending: false });

  if (status !== 'all') query = query.eq('status', status);
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`name.ilike.%${term}%,product_code.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function getProductDetail(productId) {
  const { data, error } = await supabase
    .from('products')
    .select(
      `
      *,
      product_variants(
        *,
        inventory_balances(quantity_on_hand, low_stock_threshold),
        variant_attribute_values(attribute_value_id, attribute_values(id, label, value, swatch_hex, attribute_id, attributes(name, code)))
      ),
      product_images(*)
    `
    )
    .eq('id', productId)
    .single();
  if (error) throw error;
  if (data?.product_images) {
    data.product_images.sort((a, b) => a.display_order - b.display_order);
  }
  return data;
}

export async function saveProduct(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('products')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'product.updated',
      entityType: 'product',
      entityId: data.id,
      summary: `Updated product ${data.name} (${data.product_code})`,
      afterData: { status: data.status, mrp_paise: data.mrp_paise, selling_price_paise: data.selling_price_paise }
    });
    return data;
  }

  const { data, error } = await supabase.from('products').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'product.created',
    entityType: 'product',
    entityId: data.id,
    summary: `Created product ${data.name} (${data.product_code})`
  });
  return data;
}

export async function deleteDraftProduct(productId, productName) {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'product.deleted',
    entityType: 'product',
    entityId: productId,
    summary: `Deleted draft product ${productName}`
  });
}

export async function saveVariant(payload, attributeValueIds = [], existingId = null) {
  let variant;
  if (existingId) {
    const { data, error } = await supabase
      .from('product_variants')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    variant = data;
  } else {
    const { data, error } = await supabase.from('product_variants').insert(payload).select().single();
    if (error) throw error;
    variant = data;
  }

  // Sync attribute values
  const { error: delError } = await supabase
    .from('variant_attribute_values')
    .delete()
    .eq('variant_id', variant.id);
  if (delError) throw delError;

  if (attributeValueIds.length > 0) {
    const rows = attributeValueIds.map((avid) => ({
      variant_id: variant.id,
      attribute_value_id: avid
    }));
    const { error: insError } = await supabase.from('variant_attribute_values').insert(rows);
    if (insError) throw insError;
  }

  return variant;
}

export async function addProductImage(payload) {
  if (payload.is_primary) {
    await supabase
      .from('product_images')
      .update({ is_primary: false })
      .eq('product_id', payload.product_id);
  }
  const { data, error } = await supabase.from('product_images').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function setPrimaryProductImage(productId, imageId) {
  const { error: clearErr } = await supabase
    .from('product_images')
    .update({ is_primary: false })
    .eq('product_id', productId);
  if (clearErr) throw clearErr;

  const { error } = await supabase
    .from('product_images')
    .update({ is_primary: true })
    .eq('id', imageId);
  if (error) throw error;
}

export async function reorderProductImage(imageId, displayOrder) {
  const { error } = await supabase
    .from('product_images')
    .update({ display_order: displayOrder })
    .eq('id', imageId);
  if (error) throw error;
}

export async function removeProductImage(imageRow) {
  const { error } = await supabase.from('product_images').delete().eq('id', imageRow.id);
  if (error) throw error;
  // Only delete storage object after database row is removed so no broken references remain.
  try {
    await removeStorageAsset(imageRow.storage_bucket, imageRow.storage_path);
  } catch {
    // Storage cleanup is best-effort if object was already absent.
  }
}
