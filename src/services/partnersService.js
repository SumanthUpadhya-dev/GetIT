import { supabase } from '../lib/supabaseClient.js';
import { recordAdminActivity } from './auditHelper.js';

export async function listPartners({ search = '', roleFilter = 'all', status = 'all', page = 1, pageSize = 20 }) {
  let query = supabase
    .from('business_partners')
    .select('*, partner_roles(id, role_type, is_active)', { count: 'exact' })
    .order('display_name', { ascending: true });

  if (status !== 'all') query = query.eq('status', status);
  if (search.trim()) {
    const term = search.trim();
    query = query.or(`display_name.ilike.%${term}%,legal_name.ilike.%${term}%,partner_code.ilike.%${term}%`);
  }

  const from = (page - 1) * pageSize;
  const { data, error, count } = await query.range(from, from + pageSize - 1);
  if (error) throw error;

  let rows = data || [];
  if (roleFilter !== 'all') {
    rows = rows.filter((p) => (p.partner_roles || []).some((r) => r.role_type === roleFilter && r.is_active));
  }
  return { rows, count: count || 0 };
}

export async function listActivePartners() {
  const { data, error } = await supabase
    .from('business_partners')
    .select('id, display_name, partner_code')
    .eq('status', 'active')
    .order('display_name');
  if (error) throw error;
  return data || [];
}

export async function savePartner(payload, roles = [], existingId = null) {
  let partner;
  if (existingId) {
    const { data, error } = await supabase
      .from('business_partners')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    partner = data;
  } else {
    const { data, error } = await supabase.from('business_partners').insert(payload).select().single();
    if (error) throw error;
    partner = data;
  }

  const { error: delErr } = await supabase.from('partner_roles').delete().eq('partner_id', partner.id);
  if (delErr) throw delErr;

  if (roles.length > 0) {
    const rows = roles.map((r) => ({ partner_id: partner.id, role_type: r, is_active: true }));
    const { error: insErr } = await supabase.from('partner_roles').insert(rows);
    if (insErr) throw insErr;
  }

  await recordAdminActivity({
    actionKey: existingId ? 'partner.updated' : 'partner.created',
    entityType: 'business_partner',
    entityId: partner.id,
    summary: `${existingId ? 'Updated' : 'Created'} business partner ${partner.display_name}`,
    afterData: { roles, status: partner.status }
  });

  return partner;
}
