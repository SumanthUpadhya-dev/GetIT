import { supabase } from '../lib/supabaseClient.js';
import { recordAdminActivity } from './auditHelper.js';

// ---------------- ORDERS ----------------
export async function listOrders({ search = '', status = 'all', dateFrom = '', dateTo = '', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('orders')
    .select('*', { count: 'exact' })
    .order('placed_at', { ascending: false });

  if (status !== 'all') query = query.eq('status', status);
  if (dateFrom) query = query.gte('placed_at', `${dateFrom}T00:00:00Z`);
  if (dateTo) query = query.lte('placed_at', `${dateTo}T23:59:59Z`);
  if (search.trim()) {
    query = query.ilike('order_number', `%${search.trim()}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function getOrderDetail(orderId) {
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items(*),
      order_status_history(*, profiles(full_name, email)),
      payment_records(*),
      invoices(*, invoice_items(*)),
      refund_records(*),
      shipments(*)
    `
    )
    .eq('id', orderId)
    .single();
  if (error) throw error;
  return data;
}

export async function transitionOrderStatus(orderId, toStatus, reason = '') {
  const { data, error } = await supabase.rpc('transition_order_status', {
    p_order_id: orderId,
    p_to_status: toStatus,
    p_reason: reason || null
  });
  if (error) throw error;
  return data;
}

// ---------------- CUSTOMERS ----------------
export async function listCustomers({ search = '', status = 'all', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('profiles')
    .select('id, email, full_name, phone, account_type, is_active, created_at', { count: 'exact' })
    .eq('account_type', 'customer')
    .order('created_at', { ascending: false });

  if (status === 'active') query = query.eq('is_active', true);
  if (status === 'inactive') query = query.eq('is_active', false);
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`email.ilike.%${term}%,full_name.ilike.%${term}%,phone.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function getCustomerDetail(customerId) {
  const [addressesRes, ordersRes] = await Promise.all([
    supabase.from('customer_addresses').select('*').eq('customer_id', customerId).order('is_default', { ascending: false }),
    supabase
      .from('orders')
      .select('id, order_number, status, payment_status, total_paise, placed_at')
      .eq('customer_id', customerId)
      .order('placed_at', { ascending: false })
      .limit(20)
  ]);
  if (addressesRes.error) throw addressesRes.error;
  if (ordersRes.error) throw ordersRes.error;
  return {
    addresses: addressesRes.data || [],
    orders: ordersRes.data || []
  };
}

export async function toggleCustomerActive(customerId, isActive) {
  const { data, error } = await supabase
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', customerId)
    .select('id, email, full_name, is_active')
    .single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: isActive ? 'customer.activated' : 'customer.deactivated',
    entityType: 'profile',
    entityId: customerId,
    summary: `${isActive ? 'Activated' : 'Deactivated'} customer ${data.email}`
  });
  return data;
}

// ---------------- COUPONS ----------------
export async function listCoupons({ search = '', status = 'all', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('coupons')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status !== 'all') query = query.eq('status', status);
  if (search.trim()) query = query.ilike('code', `%${search.trim()}%`);

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}

export async function saveCoupon(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('coupons')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'coupon.updated',
      entityType: 'coupon',
      entityId: data.id,
      summary: `Updated coupon ${data.code} (${data.status})`
    });
    return data;
  }

  const { data, error } = await supabase.from('coupons').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'coupon.created',
    entityType: 'coupon',
    entityId: data.id,
    summary: `Created coupon ${data.code}`
  });
  return data;
}
