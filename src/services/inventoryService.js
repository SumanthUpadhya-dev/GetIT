import { supabase } from '../lib/supabaseClient.js';

export async function listInventoryBalances({ search = '', stockStatus = 'all', page = 1, pageSize = 25 }) {
  let query = supabase
    .from('inventory_balances')
    .select(
      `
      *,
      product_variants!inner (
        id,
        sku,
        variant_label,
        is_active,
        products!inner ( id, name, product_code, status )
      )
    `,
      { count: 'exact' }
    )
    .order('updated_at', { ascending: false });

  if (stockStatus === 'out') {
    query = query.eq('quantity_on_hand', 0);
  }
  if (search.trim()) {
    const term = search.trim();
    query = query.ilike('product_variants.sku', `%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;

  let rows = data || [];
  if (stockStatus === 'low') {
    rows = rows.filter((r) => r.quantity_on_hand > 0 && r.quantity_on_hand <= r.low_stock_threshold);
  }
  return { rows, count: count || 0 };
}

export async function adjustInventoryStock({ variantId, quantityDelta, movementType, reason, partnerId = null }) {
  const { data, error } = await supabase.rpc('adjust_inventory_stock', {
    p_variant_id: variantId,
    p_quantity_delta: Number(quantityDelta),
    p_movement_type: movementType,
    p_reason: reason,
    p_partner_id: partnerId || null
  });
  if (error) throw error;
  return data;
}

export async function updateLowStockThreshold(balanceId, threshold) {
  const { data, error } = await supabase
    .from('inventory_balances')
    .update({ low_stock_threshold: Number(threshold) })
    .eq('id', balanceId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function listInventoryMovements({ variantId = null, limit = 50 } = {}) {
  let query = supabase
    .from('inventory_movements')
    .select(
      `
      *,
      product_variants(sku, variant_label, products(name)),
      business_partners(display_name),
      profiles(full_name, email)
    `
    )
    .order('created_at', { ascending: false })
    .limit(limit);

  if (variantId) query = query.eq('variant_id', variantId);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}
