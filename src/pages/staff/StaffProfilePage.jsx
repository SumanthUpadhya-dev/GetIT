import { useState } from 'react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { updateStaffOwnProfile } from '../../services/staffService.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function StaffProfilePage() {
  const { profile, roles, permissions, overrides, isSuperAdmin, refreshAuthorization } = useAuth();
  const { pushToast } = useToast();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateStaffOwnProfile({ fullName, phone });
      await refreshAuthorization();
      pushToast({ type: 'success', title: 'Staff profile updated' });
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Staff Profile"
        description="Edit non-privileged contact details. Roles, overrides, and account status are administrator-controlled."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-line bg-white p-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
            Profile Details
          </h2>
          <FormField id="sp-email" label="Work Email (Locked)">
            <input id="sp-email" disabled value={profile?.email || ''} className={inputClassName} />
          </FormField>
          <FormField id="sp-name" label="Full Name" required>
            <input id="sp-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClassName} />
          </FormField>
          <FormField id="sp-phone" label="Phone Number">
            <input id="sp-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClassName} />
          </FormField>
          <button type="submit" disabled={saving} className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        <div className="space-y-4 rounded-2xl border border-line bg-white p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Assigned Roles &amp; Permissions (Read-Only)
            </h2>
            <StatusBadge status={profile?.is_active ? 'active' : 'suspended'} />
          </div>

          <div>
            <p className="text-xs font-bold text-stone-500">Active Roles</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {roles.map((r) => (
                <span key={r.id} className="rounded-full bg-sand-100 px-3 py-1 text-xs font-bold text-ink">
                  {r.name} ({r.key})
                </span>
              ))}
            </div>
          </div>

          {overrides.length > 0 && (
            <div>
              <p className="text-xs font-bold text-stone-500">Individual Overrides</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {overrides.map((ov) => (
                  <span
                    key={ov.id}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      ov.effect === 'deny' ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'
                    }`}
                  >
                    {ov.effect.toUpperCase()}: {ov.permissions?.key}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-xs font-bold text-stone-500">Effective Permissions</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {isSuperAdmin ? (
                <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">
                  All Permissions (super_admin)
                </span>
              ) : (
                Array.from(permissions).map((p) => (
                  <code key={p} className="rounded bg-paper px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
                    {p}
                  </code>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
