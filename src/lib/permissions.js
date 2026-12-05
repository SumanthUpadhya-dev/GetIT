/**
 * Evaluates effective permissions with strict least-privilege precedence:
 * 1. Inactive or non-admin/staff profile -> no permissions
 * 2. Active super_admin role -> full access
 * 3. Explicit 'deny' override -> denied (overrides role grants)
 * 4. Explicit 'grant' override or active role permission -> granted
 */
export function evaluateEffectivePermissions({ profile, activeRoles = [], overrides = [] }) {
  if (!profile || !profile.is_active || !['admin', 'staff'].includes(profile.account_type)) {
    return {
      isSuperAdmin: false,
      isAdmin: false,
      isStaff: false,
      permissions: new Set(),
      denied: new Set()
    };
  }

  const validRoles = activeRoles.filter((r) => r && r.is_active);
  const isSuperAdmin = validRoles.some((r) => r.key === 'super_admin');

  const rolePermSet = new Set();
  validRoles.forEach((role) => {
    (role.role_permissions || []).forEach((rp) => {
      if (rp.permissions?.key) rolePermSet.add(rp.permissions.key);
    });
  });

  const denied = new Set();
  const explicitGrants = new Set();
  (overrides || []).forEach((ov) => {
    const key = ov.permissions?.key || ov.permission_key;
    if (!key) return;
    if (ov.effect === 'deny') denied.add(key);
    else if (ov.effect === 'grant') explicitGrants.add(key);
  });

  const finalPermissions = new Set(rolePermSet);
  explicitGrants.forEach((k) => finalPermissions.add(k));
  denied.forEach((k) => finalPermissions.delete(k));

  return {
    isSuperAdmin,
    isAdmin: profile.account_type === 'admin' && validRoles.length > 0,
    isStaff: profile.account_type === 'staff' && validRoles.length > 0,
    permissions: finalPermissions,
    denied
  };
}
