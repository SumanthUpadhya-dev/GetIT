import { supabase } from '../lib/supabaseClient.js';
import { recordAdminActivity } from './auditHelper.js';

export async function listTaxCodes() {
  const { data, error } = await supabase
    .from('tax_codes')
    .select('*, tax_rates(*)')
    .order('hsn_code', { ascending: true });
  if (error) throw error;
  return (data || []).map((tc) => ({
    ...tc,
    tax_rates: (tc.tax_rates || []).sort(
      (a, b) => new Date(b.effective_from) - new Date(a.effective_from)
    )
  }));
}

export async function saveTaxCode(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('tax_codes')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'tax_code.updated',
      entityType: 'tax_code',
      entityId: data.id,
      summary: `Updated HSN code ${data.hsn_code}`
    });
    return data;
  }
  const { data, error } = await supabase.from('tax_codes').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'tax_code.created',
    entityType: 'tax_code',
    entityId: data.id,
    summary: `Created HSN code ${data.hsn_code}`
  });
  return data;
}

export async function saveTaxRate(payload, existingId = null) {
  if (existingId) {
    const { data, error } = await supabase
      .from('tax_rates')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    await recordAdminActivity({
      actionKey: 'tax_rate.updated',
      entityType: 'tax_rate',
      entityId: data.id,
      summary: `Updated tax rate ${data.rate_name} (IGST ${data.igst_rate}%)`
    });
    return data;
  }
  const { data, error } = await supabase.from('tax_rates').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'tax_rate.created',
    entityType: 'tax_rate',
    entityId: data.id,
    summary: `Created tax rate ${data.rate_name} (IGST ${data.igst_rate}%)`
  });
  return data;
}

export async function getStoreSettings() {
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('store_key', 'default')
    .single();
  if (error) throw error;
  return data;
}

export async function saveStoreSettings(id, payload) {
  const { data, error } = await supabase
    .from('store_settings')
    .update(payload)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'settings.updated',
    entityType: 'store_settings',
    entityId: data.id,
    summary: `Updated store & GST configuration (${data.store_name})`
  });
  return data;
}
