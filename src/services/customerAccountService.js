import { supabase } from '../lib/supabaseClient.js';

export async function updateMyProfile({ fullName, phone }) {
  const { data, error } = await supabase.rpc('update_customer_profile', {
    p_full_name: fullName,
    p_phone: phone || null
  });
  if (error) throw error;
  return data;
}

export async function listMyAddresses(customerId) {
  const { data, error } = await supabase
    .from('customer_addresses')
    .select('*')
    .eq('customer_id', customerId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function saveMyAddress(customerId, payload, existingId = null) {
  if (payload.is_default) {
    await supabase
      .from('customer_addresses')
      .update({ is_default: false })
      .eq('customer_id', customerId);
  }

  if (existingId) {
    const { data, error } = await supabase
      .from('customer_addresses')
      .update(payload)
      .eq('id', existingId)
      .eq('customer_id', customerId)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('customer_addresses')
    .insert({ ...payload, customer_id: customerId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMyAddress(customerId, addressId) {
  const { error } = await supabase
    .from('customer_addresses')
    .delete()
    .eq('id', addressId)
    .eq('customer_id', customerId);
  if (error) throw error;
}

export async function listMyOrders(customerId) {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      id, order_number, status, payment_status, payment_method_label,
      subtotal_selling_paise, discount_paise, shipping_paise, total_paise, placed_at,
      order_items(id, product_name_snapshot, variant_display_snapshot, quantity, line_total_paise)
    `
    )
    .eq('customer_id', customerId)
    .order('placed_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getMyOrderDetail(customerId, orderId) {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      order_status_history(*),
      shipments(*)
    `
    )
    .eq('id', orderId)
    .eq('customer_id', customerId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listMyReviews(customerId) {
  const { data, error } = await supabase
    .from('product_reviews')
    .select('*, products(id, name, slug)')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function placeCustomerOrder({ addressId, couponCode, paymentMode = 'cod', idempotencyKey }) {
  const { data, error } = await supabase.rpc('place_customer_order', {
    p_address_id: addressId,
    p_coupon_code: couponCode || null,
    p_payment_mode: paymentMode,
    p_idempotency_key: idempotencyKey || null
  });
  if (error) throw error;
  return data;
}
