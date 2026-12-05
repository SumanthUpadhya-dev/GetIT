import { supabase } from '../lib/supabaseClient.js';
import { recordAdminActivity } from './auditHelper.js';

// ---------------- BANNERS ----------------
export async function listBanners({ includeArchived = false } = {}) {
  let query = supabase
    .from('homepage_banners')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });
  if (!includeArchived) query = query.eq('is_archived', false);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function saveBanner(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('homepage_banners')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'banner.updated',
      entityType: 'homepage_banner',
      entityId: data.id,
      summary: `Updated banner "${data.title}"`
    });
    return data;
  }
  const { data, error } = await supabase.from('homepage_banners').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'banner.created',
    entityType: 'homepage_banner',
    entityId: data.id,
    summary: `Created banner "${data.title}"`
  });
  return data;
}

// ---------------- SHIPPING SETTINGS ----------------
export async function getShippingSettings() {
  const { data, error } = await supabase
    .from('shipping_settings')
    .select('*')
    .eq('config_key', 'default')
    .single();
  if (error) throw error;
  return data;
}

export async function saveShippingSettings(id, payload) {
  const { data, error } = await supabase
    .from('shipping_settings')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'shipping_settings.updated',
    entityType: 'shipping_settings',
    entityId: data.id,
    summary: 'Updated shipping configuration'
  });
  return data;
}

// ---------------- NOTIFICATIONS ----------------
export async function listAdminNotifications({ unreadOnly = false } = {}) {
  let query = supabase
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (unreadOnly) query = query.eq('is_read', false);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(id, isRead = true) {
  const { error } = await supabase
    .from('admin_notifications')
    .update({ is_read: isRead, read_at: isRead ? new Date().toISOString() : null })
    .eq('id', id);
  if (error) throw error;
}

// ---------------- ACTIVITY LOGS ----------------
export async function listActivityLogs({ search = '', entityType = 'all', page = 1, pageSize = 25 }) {
  let query = supabase
    .from('activity_logs')
    .select('*, profiles(full_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (entityType !== 'all') query = query.eq('entity_type', entityType);
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`summary.ilike.%${term}%,action_key.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;
  return { rows: data || [], count: count || 0 };
}
