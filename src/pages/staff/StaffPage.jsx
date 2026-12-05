import { useCallback, useEffect, useState } from 'react';
import { UserCog, Plus, ShieldAlert, Sliders, UserPlus, Copy, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import {
  createStaffUserAccount,
  listRolesAndPermissions,
  listStaffMembers,
  listStaffRoleHistory,
  lookupUserByEmail,
  manageUserRole,
  saveUserPermissionOverride,
  setProfileActiveStatus
} from '../../services/staffService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

function generateTempPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const arr = new Uint32Array(12);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i += 1) arr[i] = Math.floor(Math.random() * chars.length);
  }
  return Array.from(arr, (v) => chars[v % chars.length]).join('');
}

export function StaffPage() {
  const { profile: currentAdmin, isSuperAdmin, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canEditOverrides = hasPermission('roles.manage') && hasPermission('staff.manage');

  const [staff, setStaff] = useState([]);
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState('accounts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [createModal, setCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState({
    fullName: '',
    email: '',
    password: '',
    roleId: '',
    reason: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  const [assignModal, setAssignModal] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [foundUser, setFoundUser] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const [overrideTarget, setOverrideTarget] = useState(null);
  const [ovPermId, setOvPermId] = useState('');
  const [ovEffect, setOvEffect] = useState('grant');
  const [ovReason, setOvReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [staffList, rp, hist] = await Promise.all([
        listStaffMembers(),
        listRolesAndPermissions(),
        listStaffRoleHistory()
      ]);
      setStaff(staffList);
      setRoles(rp.roles);
      setPermissions(rp.permissions);
      setHistory(hist);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleLookup = async () => {
    if (!emailInput.trim()) return;
    try {
      const user = await lookupUserByEmail(emailInput);
      if (!user) {
        pushToast({
          type: 'error',
          title: 'User not found',
          message: 'Provision the user in Supabase Authentication Dashboard first so their profile exists.'
        });
        setFoundUser(null);
        return;
      }
      setFoundUser(user);
    } catch (err) {
      pushToast({ type: 'error', title: 'Lookup failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleAssignRole = async (e) => {
    e.preventDefault();
    if (!foundUser || !selectedRoleId) return;
    setSaving(true);
    try {
      await manageUserRole({
        targetUserId: foundUser.id,
        roleId: selectedRoleId,
        grant: true,
        reason: reason.trim()
      });
      pushToast({ type: 'success', title: 'Role assigned', message: foundUser.email });
      setAssignModal(false);
      setEmailInput('');
      setFoundUser(null);
      setReason('');
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Assignment denied', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeRole = async (userId, roleId, roleName) => {
    try {
      await manageUserRole({
        targetUserId: userId,
        roleId,
        grant: false,
        reason: 'Revoked via Admin Staff Management'
      });
      pushToast({ type: 'success', title: `Revoked ${roleName}` });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Action blocked', message: getReadableErrorMessage(err) });
    }
  };

  const handleToggleAccount = async (member) => {
    if (member.id === currentAdmin?.id) {
      pushToast({ type: 'error', title: 'Blocked', message: 'You cannot suspend your own active session.' });
      return;
    }
    try {
      await setProfileActiveStatus(
        member.id,
        !member.is_active,
        member.email,
        member.is_active ? 'Suspended via Admin Staff Management' : 'Reactivated via Admin Staff Management'
      );
      pushToast({
        type: 'success',
        title: member.is_active ? 'Account suspended' : 'Account reactivated'
      });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleSaveOverride = async (e) => {
    e.preventDefault();
    if (!overrideTarget || !ovPermId) return;
    setSaving(true);
    try {
      await saveUserPermissionOverride({
        targetUserId: overrideTarget.id,
        permissionId: ovPermId,
        effect: ovEffect,
        reason: ovReason.trim()
      });
      pushToast({ type: 'success', title: 'Permission override saved' });
      setOvReason('');
      await load();
      const updated = (await listStaffMembers()).find((m) => m.id === overrideTarget.id);
      if (updated) setOverrideTarget(updated);
    } catch (err) {
      pushToast({ type: 'error', title: 'Override failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const assignableStaffRoles = roles.filter((r) => r.key !== 'super_admin' || isSuperAdmin);
  const nonSuperAdminRoles = roles.filter((r) => r.key !== 'super_admin' && r.is_active);

  const openCreateModal = () => {
    const preferredRole = nonSuperAdminRoles[0] || assignableStaffRoles[0];
    setCreateForm({
      fullName: '',
      email: '',
      password: generateTempPassword(),
      roleId: preferredRole?.id || '',
      reason: ''
    });
    setShowPassword(true);
    setCreateModal(true);
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await createStaffUserAccount(createForm);
      setCreateModal(false);
      setCreatedResult({
        ...result,
        password: createForm.password,
        roleName: roles.find((r) => r.id === createForm.roleId)?.name || 'Staff'
      });
      pushToast({ type: 'success', title: 'Staff account created', message: result.email });
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Creation failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Staff & Admin Accounts"
        description="Create new staff logins directly from Admin, assign approved roles, configure individual permission overrides, and suspend accounts."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('accounts')}
              className={`rounded-full px-4 py-2 text-xs font-bold ${tab === 'accounts' ? 'bg-ink text-white' : 'border border-line bg-white'}`}
            >
              Accounts ({staff.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('history')}
              className={`rounded-full px-4 py-2 text-xs font-bold ${tab === 'history' ? 'bg-ink text-white' : 'border border-line bg-white'}`}
            >
              Role History
            </button>
            <button
              type="button"
              onClick={() => {
                setFoundUser(null);
                setEmailInput('');
                setSelectedRoleId(roles[0]?.id || '');
                setAssignModal(true);
              }}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-ink hover:bg-sand-50"
            >
              <Plus className="h-4 w-4" />
              Assign Existing User
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-xs font-bold text-white hover:bg-ink-soft"
            >
              <UserPlus className="h-4 w-4" />
              Create Staff Account
            </button>
          </div>
        }
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-sand-200 bg-sand-100/70 p-4 text-xs text-ink-soft">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <div>
          <span className="font-bold text-ink">In-App Onboarding &amp; Precedence:</span> Click{' '}
          <strong>Create Staff Account</strong> to provision a new login and assign its initial role
          without leaving the panel, or use <strong>Assign Existing User</strong> for accounts already
          in Auth. Precedence: disabled account → deny; <code>super_admin</code> → allow; explicit{' '}
          <strong>deny</strong> → deny; explicit <strong>grant</strong> or role grant → allow.
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      ) : tab === 'accounts' ? (
        <div className="space-y-3">
          {staff.map((member) => {
            const activeRoles = (member.user_roles || []).filter((ur) => ur.is_active);
            const overrides = member.user_permission_overrides || [];
            return (
              <div key={member.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-100 font-extrabold text-ink">
                    <UserCog className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-ink">{member.full_name || member.email}</p>
                      <StatusBadge status={member.is_active ? 'active' : 'suspended'} />
                    </div>
                    <p className="text-xs text-stone-500">
                      {member.email} • Type: {member.account_type}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {activeRoles.length === 0 ? (
                        <span className="text-xs text-stone-500">No active roles</span>
                      ) : (
                        activeRoles.map((ur) => (
                          <span
                            key={ur.id}
                            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-ink"
                          >
                            {ur.roles?.name}
                            <button
                              type="button"
                              onClick={() => handleRevokeRole(member.id, ur.roles?.id, ur.roles?.name)}
                              aria-label={`Revoke ${ur.roles?.name} from ${member.email}`}
                              className="ml-1 text-danger hover:underline"
                            >
                              ×
                            </button>
                          </span>
                        ))
                      )}
                      {overrides.map((ov) => (
                        <span
                          key={ov.id}
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            ov.effect === 'deny'
                              ? 'bg-danger-soft text-danger'
                              : 'bg-success-soft text-success'
                          }`}
                        >
                          {ov.effect.toUpperCase()}: {ov.permissions?.key}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canEditOverrides && member.account_type !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setOverrideTarget(member);
                        setOvPermId(permissions[0]?.id || '');
                        setOvEffect('grant');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-line px-3 py-2 text-xs font-bold hover:bg-sand-50"
                    >
                      <Sliders className="h-3.5 w-3.5" />
                      Overrides
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleToggleAccount(member)}
                    className="rounded-xl border border-line px-3.5 py-2 text-xs font-bold hover:bg-sand-50"
                  >
                    {member.is_active ? 'Suspend Account' : 'Reactivate'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line bg-sand-50 text-stone-700">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">By / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-3 text-stone-500">{formatDateTime(h.created_at)}</td>
                  <td className="px-4 py-3 font-bold text-ink">{h.target?.email || '—'}</td>
                  <td className="px-4 py-3">{h.roles?.name || '—'}</td>
                  <td className="px-4 py-3"><StatusBadge status={h.action === 'revoked' ? 'rejected' : 'active'} label={h.action} /></td>
                  <td className="px-4 py-3 text-stone-700">
                    {h.actor?.email || 'System'} {h.reason ? `— ${h.reason}` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Assign Role Modal */}
      <Modal open={assignModal} onClose={() => setAssignModal(false)} title="Assign Role to Existing Auth User" maxWidth="max-w-lg">
        <form onSubmit={handleAssignRole} className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <FormField id="stf-email" label="User Email (must exist in Auth / profiles)">
                <input
                  id="stf-email"
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="staff@getit.in"
                  className={inputClassName}
                />
              </FormField>
            </div>
            <button type="button" onClick={handleLookup} className="rounded-xl border border-line bg-sand-50 px-4 py-2.5 text-xs font-bold">
              Find User
            </button>
          </div>

          {foundUser && (
            <div className="rounded-xl border border-success/30 bg-success-soft p-3 text-xs text-ink">
              Found: <strong>{foundUser.full_name || foundUser.email}</strong> ({foundUser.email}) — Current type: {foundUser.account_type}
            </div>
          )}

          <FormField id="stf-role" label="Role to Assign" required>
            <select
              id="stf-role"
              required
              value={selectedRoleId}
              onChange={(e) => setSelectedRoleId(e.target.value)}
              className={inputClassName}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.key})
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="stf-reason" label="Audit Reason">
            <input
              id="stf-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Approved onboarding / role update"
              className={inputClassName}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAssignModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving || !foundUser} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-40">
              {saving ? 'Assigning...' : 'Assign Role'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Individual Permission Override Modal */}
      <Modal
        open={Boolean(overrideTarget)}
        onClose={() => setOverrideTarget(null)}
        title={`Permission Overrides — ${overrideTarget?.full_name || overrideTarget?.email || ''}`}
        subtitle="Explicit DENY always overrides role grants; explicit GRANT adds access beyond assigned roles."
        maxWidth="max-w-lg"
      >
        {overrideTarget && (
          <div className="space-y-5">
            <form onSubmit={handleSaveOverride} className="space-y-3 rounded-2xl border border-line bg-sand-50/70 p-4">
              <FormField id="ov-perm" label="Permission Key" required>
                <select id="ov-perm" value={ovPermId} onChange={(e) => setOvPermId(e.target.value)} className={inputClassName}>
                  {permissions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.key} ({p.module})
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField id="ov-eff" label="Override Effect">
                <select id="ov-eff" value={ovEffect} onChange={(e) => setOvEffect(e.target.value)} className={inputClassName}>
                  <option value="grant">GRANT (Allow)</option>
                  <option value="deny">DENY (Block even if granted by role)</option>
                  <option value="clear">CLEAR (Remove override)</option>
                </select>
              </FormField>
              <FormField id="ov-reason" label="Reason">
                <input id="ov-reason" value={ovReason} onChange={(e) => setOvReason(e.target.value)} placeholder="Audit reason..." className={inputClassName} />
              </FormField>
              <div className="flex justify-end">
                <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">
                  {saving ? 'Saving...' : 'Apply Override'}
                </button>
              </div>
            </form>

            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                Active Overrides
              </p>
              {(overrideTarget.user_permission_overrides || []).length === 0 ? (
                <p className="text-xs text-stone-500">No individual overrides set for this account.</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {overrideTarget.user_permission_overrides.map((ov) => (
                    <li key={ov.id} className="flex items-center justify-between rounded-xl border border-line px-3 py-2">
                      <div>
                        <strong className={ov.effect === 'deny' ? 'text-danger' : 'text-success'}>
                          {ov.effect.toUpperCase()}
                        </strong>{' '}
                        <code>{ov.permissions?.key}</code>
                        {ov.reason && <span className="ml-2 text-stone-500">— {ov.reason}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await saveUserPermissionOverride({
                            targetUserId: overrideTarget.id,
                            permissionId: ov.permission_id,
                            effect: 'clear',
                            reason: 'Cleared from Admin UI'
                          });
                          await load();
                          const updated = (await listStaffMembers()).find((m) => m.id === overrideTarget.id);
                          if (updated) setOverrideTarget(updated);
                        }}
                        className="text-xs font-bold text-stone-700 hover:underline"
                      >
                        Clear
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Staff Account Modal */}
      <Modal
        open={createModal}
        onClose={() => setCreateModal(false)}
        title="Create New Staff Account"
        subtitle="Creates a Supabase Auth user, registers their profile, and promotes them to a Staff role without interrupting your session."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateStaff} className="space-y-4">
          {nonSuperAdminRoles.length === 0 && (
            <div className="rounded-xl border border-warning/40 bg-amber-50 p-3 text-xs text-ink-soft">
              <strong className="text-ink">Tip:</strong> No operational staff roles have been created yet. Create a role in{' '}
              <strong>Roles &amp; Permissions</strong> first so you do not grant <code>super_admin</code> by mistake.
            </div>
          )}

          <FormField id="create-stf-name" label="Full Name" required>
            <input
              id="create-stf-name"
              required
              minLength={2}
              value={createForm.fullName}
              onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
              placeholder="e.g. Asha Rao"
              className={inputClassName}
            />
          </FormField>

          <FormField id="create-stf-email" label="Work Email" required>
            <input
              id="create-stf-email"
              type="email"
              required
              value={createForm.email}
              onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="asha@getit.in"
              className={inputClassName}
            />
          </FormField>

          <FormField id="create-stf-pass" label="Temporary Password (min 8 chars)" required>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  id="create-stf-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={createForm.password}
                  onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
                  className={`${inputClassName} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setCreateForm((f) => ({ ...f, password: generateTempPassword() }))}
                className="inline-flex items-center gap-1 rounded-xl border border-line bg-sand-50 px-3 py-2.5 text-xs font-bold text-ink hover:bg-sand-100"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Generate
              </button>
            </div>
          </FormField>

          <FormField id="create-stf-role" label="Initial Role" required>
            <select
              id="create-stf-role"
              required
              value={createForm.roleId}
              onChange={(e) => setCreateForm((f) => ({ ...f, roleId: e.target.value }))}
              className={inputClassName}
            >
              {assignableStaffRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.key}){r.key === 'super_admin' ? ' — Full Admin' : ''}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="create-stf-reason" label="Audit Reason">
            <input
              id="create-stf-reason"
              value={createForm.reason}
              onChange={(e) => setCreateForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="Staff onboarding via Admin panel"
              className={inputClassName}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setCreateModal(false)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving || !createForm.roleId} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-40">
              {saving ? 'Provisioning...' : 'Create Staff Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Created Staff Credentials Modal */}
      <Modal
        open={Boolean(createdResult)}
        onClose={() => setCreatedResult(null)}
        title="Staff Account Created"
        subtitle={createdResult ? `${createdResult.fullName} — Role: ${createdResult.roleName}` : ''}
        maxWidth="max-w-md"
      >
        {createdResult && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-line bg-sand-50/70 p-4 space-y-2 text-xs">
              <p>
                <span className="font-bold text-stone-600">Sign-in URL:</span>{' '}
                <code>/staff/login</code>
              </p>
              <p>
                <span className="font-bold text-stone-600">Work Email:</span>{' '}
                <code className="font-bold text-ink">{createdResult.email}</code>
              </p>
              <p>
                <span className="font-bold text-stone-600">Temporary Password:</span>{' '}
                <code className="font-bold text-ink">{createdResult.password}</code>
              </p>
            </div>

            {createdResult.requiresEmailConfirmation ? (
              <div className="rounded-xl border border-warning/40 bg-amber-50 p-3 text-xs text-ink-soft">
                Supabase Auth has email confirmation enabled, so a verification email was sent to{' '}
                <strong>{createdResult.email}</strong>. They must click that verification link before signing in at{' '}
                <code>/staff/login</code> (or you can turn off &quot;Confirm email&quot; in Supabase Auth → Providers → Email).
              </div>
            ) : (
              <div className="rounded-xl border border-success/30 bg-success-soft p-3 text-xs text-ink">
                Account is active immediately — this staff member can sign in right away at <code>/staff/login</code>.
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={async () => {
                  const text = `GetIT Staff Portal Login\nURL: ${window.location.origin}/staff/login\nEmail: ${createdResult.email}\nPassword: ${createdResult.password}`;
                  await navigator.clipboard?.writeText(text);
                  pushToast({ type: 'success', title: 'Credentials copied' });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-xs font-bold text-ink hover:bg-sand-50"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Credentials
              </button>
              <button
                type="button"
                onClick={() => setCreatedResult(null)}
                className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
