import { supabase } from '../lib/supabaseClient.js';
import { env } from '../config/env.js';
import { recordAdminActivity } from './auditHelper.js';

export async function createStaffUserAccount({ fullName, email, password, roleId, reason }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = fullName.trim();

  if (cleanName.length < 2) {
    throw new Error('Full name must be at least 2 characters.');
  }
  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Enter a valid work email address.');
  }
  if (!password || password.length < 8) {
    throw new Error('Temporary password must be at least 8 characters.');
  }
  if (!roleId) {
    throw new Error('Select a role to assign to the new staff account.');
  }

  const existing = await lookupUserByEmail(cleanEmail);
  if (existing?.id) {
    throw new Error(
      `An account for ${cleanEmail} already exists (${existing.account_type}). Use "Assign Role" instead.`
    );
  }

  const res = await fetch(`${env.supabaseUrl}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: env.supabaseAnonKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: cleanEmail,
      password,
      data: { full_name: cleanName }
    })
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.msg || payload.error_description || payload.message || 'Unable to provision staff Auth user.');
  }

  const authUser = payload.user || payload;
  const userId = authUser?.id;
  if (!userId || (Array.isArray(authUser?.identities) && authUser.identities.length === 0)) {
    throw new Error('This email may already be registered in Supabase Auth. Use "Assign Role" to locate them.');
  }

  await manageUserRole({
    targetUserId: userId,
    roleId,
    grant: true,
    reason: reason?.trim() || 'Created & onboarded via Admin Staff Management'
  });

  return {
    userId,
    email: cleanEmail,
    fullName: cleanName,
    requiresEmailConfirmation: !payload.access_token && !authUser?.email_confirmed_at
  };
}

export async function listStaffMembers() {
  const { data, error } = await supabase
    .from('profiles')
    .select(
      `
      id, email, full_name, phone, account_type, is_active, created_at,
      user_roles!user_roles_user_id_fkey(id, is_active, created_at, revoked_at, roles(id, key, name)),
      user_permission_overrides!user_permission_overrides_user_id_fkey(id, effect, reason, permission_id, permissions(id, key, module))
    `
    )
    .in('account_type', ['admin', 'staff'])
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function lookupUserByEmail(email) {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, account_type, is_active')
    .ilike('email', email.trim())
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function manageUserRole({ targetUserId, roleId, grant, reason }) {
  const { error } = await supabase.rpc('manage_user_role', {
    p_target_user_id: targetUserId,
    p_role_id: roleId,
    p_grant: grant,
    p_reason: reason || null
  });
  if (error) throw error;
}

export async function setProfileActiveStatus(userId, isActive, _email, reason = null) {
  const { error } = await supabase.rpc('manage_staff_account_status', {
    p_target_user_id: userId,
    p_is_active: isActive,
    p_reason: reason
  });
  if (error) throw error;
}

export async function saveUserPermissionOverride({ targetUserId, permissionId, effect, reason }) {
  const { error } = await supabase.rpc('manage_user_permission_override', {
    p_target_user_id: targetUserId,
    p_permission_id: permissionId,
    p_effect: effect,
    p_reason: reason || null
  });
  if (error) throw error;
}

export async function listStaffRoleHistory() {
  const { data, error } = await supabase
    .from('staff_role_history')
    .select(
      `
      id, action, reason, created_at,
      target:profiles!staff_role_history_user_id_fkey(email, full_name),
      actor:profiles!staff_role_history_acted_by_fkey(email, full_name),
      roles(key, name)
    `
    )
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

export async function listRolesAndPermissions() {
  const [rolesRes, permsRes] = await Promise.all([
    supabase
      .from('roles')
      .select('*, role_permissions(permission_id)')
      .order('is_system', { ascending: false })
      .order('name'),
    supabase.from('permissions').select('*').order('module').order('key')
  ]);
  if (rolesRes.error) throw rolesRes.error;
  if (permsRes.error) throw permsRes.error;
  return {
    roles: rolesRes.data || [],
    permissions: permsRes.data || []
  };
}

export async function saveRoleWithPermissions(payload, permissionIds = [], existingId = null) {
  let role;
  if (existingId) {
    const { data, error } = await supabase
      .from('roles')
      .update(payload)
      .eq('id', existingId)
      .select()
      .single();
    if (error) throw error;
    role = data;
  } else {
    const { data, error } = await supabase.from('roles').insert(payload).select().single();
    if (error) throw error;
    role = data;
  }

  if (role.key !== 'super_admin') {
    const { error: delErr } = await supabase.from('role_permissions').delete().eq('role_id', role.id);
    if (delErr) throw delErr;
    if (permissionIds.length > 0) {
      const rows = permissionIds.map((pid) => ({ role_id: role.id, permission_id: pid }));
      const { error: insErr } = await supabase.from('role_permissions').insert(rows);
      if (insErr) throw insErr;
    }
  }

  await recordAdminActivity({
    actionKey: existingId ? 'role.updated' : 'role.created',
    entityType: 'role',
    entityId: role.id,
    summary: `${existingId ? 'Updated' : 'Created'} role ${role.name} (${role.key})`
  });
  return role;
}

// ---------------- STAFF TASKS ----------------
export async function listStaffTasks({ assignedTo = null } = {}) {
  let query = supabase
    .from('staff_tasks')
    .select(
      `
      *,
      assignee:profiles!staff_tasks_assigned_to_fkey(id, full_name, email),
      creator:profiles!staff_tasks_created_by_fkey(id, full_name, email)
    `
    )
    .order('created_at', { ascending: false });

  if (assignedTo) query = query.eq('assigned_to', assignedTo);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function createStaffTask(payload) {
  const { data, error } = await supabase.from('staff_tasks').insert(payload).select().single();
  if (error) throw error;
  await recordAdminActivity({
    actionKey: 'task.created',
    entityType: 'staff_task',
    entityId: data.id,
    summary: `Assigned task "${data.title}"`
  });
  await supabase.from('admin_notifications').insert({
    notification_type: 'task_assigned',
    title: 'New Task Assigned',
    message: `Task "${data.title}" (${data.priority}) has been assigned to you.`,
    entity_type: 'staff_task',
    entity_id: data.id,
    recipient_user_id: data.assigned_to
  });
  return data;
}

export async function updateStaffTaskStatus({ taskId, status, completionNote = '' }) {
  const { data, error } = await supabase.rpc('staff_update_task_status', {
    p_task_id: taskId,
    p_status: status,
    p_completion_note: completionNote || null
  });
  if (error) throw error;
  return data;
}

// ---------------- SUPPORT TICKETS ----------------
export async function listSupportTickets() {
  const { data, error } = await supabase
    .from('support_tickets')
    .select(
      `
      *,
      customer:profiles!support_tickets_customer_id_fkey(id, full_name, email, phone),
      assignee:profiles!support_tickets_assigned_to_fkey(id, full_name, email),
      orders(id, order_number, status)
    `
    )
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function getSupportTicketMessages(ticketId) {
  const { data, error } = await supabase
    .from('support_ticket_messages')
    .select('*, sender:profiles!support_ticket_messages_sender_id_fkey(id, full_name, email)')
    .eq('ticket_id', ticketId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function replySupportTicket({ ticketId, message, isInternalNote = false, newStatus = null, assignTo = null }) {
  const { data, error } = await supabase.rpc('staff_reply_support_ticket', {
    p_ticket_id: ticketId,
    p_message: message,
    p_is_internal_note: isInternalNote,
    p_new_status: newStatus || null,
    p_assign_to: assignTo || null
  });
  if (error) throw error;
  return data;
}

// ---------------- ORDER ASSIGNMENT, SHIPMENTS & STOCK REQUESTS ----------------
export async function assignOrderToStaff({ orderId, staffId, reason = '' }) {
  const { data, error } = await supabase.rpc('assign_order_to_staff', {
    p_order_id: orderId,
    p_staff_id: staffId || null,
    p_reason: reason || null
  });
  if (error) throw error;
  return data;
}

export async function listShipments() {
  const { data, error } = await supabase
    .from('shipments')
    .select(
      `
      *,
      orders(id, order_number, status, assigned_staff_id, shipping_address_snapshot)
    `
    )
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function staffUpdateShipment({ orderId, courierName, trackingNumber, status, notes = '' }) {
  const { data, error } = await supabase.rpc('staff_update_shipment', {
    p_order_id: orderId,
    p_courier_name: courierName,
    p_tracking_number: trackingNumber,
    p_status: status,
    p_notes: notes || null
  });
  if (error) throw error;
  return data;
}

export async function listStockAdjustmentRequests() {
  const { data, error } = await supabase
    .from('inventory_adjustment_requests')
    .select(
      `
      *,
      product_variants(id, sku, variant_label, products(name)),
      requester:profiles!inventory_adjustment_requests_requested_by_fkey(full_name, email),
      reviewer:profiles!inventory_adjustment_requests_reviewed_by_fkey(full_name, email)
    `
    )
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function submitStockAdjustmentRequest({ variantId, quantityDelta, movementType, reason }) {
  const { data, error } = await supabase.rpc('submit_stock_adjustment_request', {
    p_variant_id: variantId,
    p_quantity_delta: Number(quantityDelta),
    p_movement_type: movementType,
    p_reason: reason
  });
  if (error) throw error;
  return data;
}

export async function reviewStockAdjustmentRequest({ requestId, approve, reviewNote = '' }) {
  const { data, error } = await supabase.rpc('review_stock_adjustment_request', {
    p_request_id: requestId,
    p_approve: approve,
    p_review_note: reviewNote || null
  });
  if (error) throw error;
  return data;
}

// ---------------- STAFF DASHBOARD, PROFILE & OWN LOGS ----------------
export async function fetchStaffOperationalSummary(days = 30) {
  const { data, error } = await supabase.rpc('get_staff_operational_summary', { p_days: days });
  if (error) throw error;
  return data;
}

export async function updateStaffOwnProfile({ fullName, phone }) {
  const { data, error } = await supabase.rpc('staff_update_own_profile', {
    p_full_name: fullName,
    p_phone: phone || null
  });
  if (error) throw error;
  return data;
}

export async function listOwnActivityLogs(userId) {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('*')
    .eq('actor_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data || [];
}
