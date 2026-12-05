import { supabase } from '../lib/supabaseClient.js';

export async function recordAdminActivity({
  actionKey,
  entityType,
  entityId = null,
  summary,
  beforeData = null,
  afterData = null
}) {
  if (!supabase) return;
  try {
    await supabase.rpc('log_admin_activity', {
      p_action_key: actionKey,
      p_entity_type: entityType,
      p_entity_id: entityId,
      p_summary: summary,
      p_before_data: beforeData,
      p_after_data: afterData
    });
  } catch {
    // Non-blocking audit call for client-side mutations; DB RPCs handle strict inline audits.
  }
}
