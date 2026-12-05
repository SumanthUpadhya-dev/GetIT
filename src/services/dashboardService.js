import { supabase } from '../lib/supabaseClient.js';

export async function fetchDashboardOverview(days = 30) {
  if (!supabase) throw new Error('Supabase is not configured.');

  const [statsRes, recentOrdersRes, recentLogsRes] = await Promise.all([
    supabase.rpc('get_admin_dashboard_stats', { p_days: days }),
    supabase
      .from('orders')
      .select('id, order_number, status, payment_status, total_paise, placed_at, customer_snapshot')
      .order('placed_at', { ascending: false })
      .limit(6),
    supabase
      .from('activity_logs')
      .select('id, action_key, entity_type, summary, created_at, profiles(full_name, email)')
      .order('created_at', { ascending: false })
      .limit(8)
  ]);

  if (statsRes.error) throw statsRes.error;
  if (recentOrdersRes.error) throw recentOrdersRes.error;
  if (recentLogsRes.error) throw recentLogsRes.error;

  return {
    stats: statsRes.data,
    recentOrders: recentOrdersRes.data || [],
    recentLogs: recentLogsRes.data || []
  };
}
