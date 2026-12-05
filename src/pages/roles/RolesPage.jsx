import { useCallback, useEffect, useMemo, useState } from 'react';
import { ShieldCheck, Plus, Pencil } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { listRolesAndPermissions, saveRoleWithPermissions } from '../../services/staffService.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const SUGGESTED_ROLE_PRESETS = [
  {
    key: 'order_staff',
    name: 'Order Staff',
    description: 'Order processing, packing and shipment handoff updates (no financial exports or refunds).',
    permKeys: ['orders.view', 'orders.manage', 'shipments.view', 'shipments.update', 'tasks.view_assigned', 'tasks.update_assigned', 'activity.view_own', 'reports.view_operational']
  },
  {
    key: 'inventory_staff',
    name: 'Inventory Staff',
    description: 'Stock monitoring and adjustment requests (maker-checker approval by Admin).',
    permKeys: ['inventory.view', 'inventory.request_adjustment', 'products.view', 'tasks.view_assigned', 'tasks.update_assigned', 'activity.view_own', 'reports.view_operational']
  },
  {
    key: 'support_staff',
    name: 'Customer Support',
    description: 'Assigned support ticket handling with restricted customer context.',
    permKeys: ['support.view', 'support.reply', 'orders.view', 'shipments.view', 'tasks.view_assigned', 'tasks.update_assigned', 'activity.view_own', 'reports.view_operational']
  },
  {
    key: 'product_staff',
    name: 'Product Staff',
    description: 'Catalogue maintenance without pricing/tax/admin settings access.',
    permKeys: ['products.view', 'products.create', 'products.update', 'categories.manage', 'brands.manage', 'attributes.manage', 'tasks.view_assigned', 'tasks.update_assigned', 'activity.view_own']
  }
];

export function RolesPage() {
  const { pushToast } = useToast();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ key: '', name: '', description: '', is_active: true, permissionIds: [] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listRolesAndPermissions();
      setRoles(data.roles);
      setPermissions(data.permissions);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const permsByModule = useMemo(() => {
    const map = new Map();
    permissions.forEach((p) => {
      if (!map.has(p.module)) map.set(p.module, []);
      map.get(p.module).push(p);
    });
    return Array.from(map.entries());
  }, [permissions]);

  const applyPreset = (preset) => {
    const keyToId = new Map(permissions.map((p) => [p.key, p.id]));
    const matchedIds = preset.permKeys.map((k) => keyToId.get(k)).filter(Boolean);
    setForm({
      key: preset.key,
      name: preset.name,
      description: preset.description,
      is_active: true,
      permissionIds: matchedIds
    });
  };

  const openEdit = (role) => {
    setEditing(role);
    setForm({
      key: role.key,
      name: role.name,
      description: role.description || '',
      is_active: role.is_active,
      permissionIds: (role.role_permissions || []).map((rp) => rp.permission_id)
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveRoleWithPermissions(
        {
          key: form.key.trim().toLowerCase().replace(/[^a-z0-9_]/g, '_'),
          name: form.name.trim(),
          description: form.description.trim() || null,
          is_active: form.is_active
        },
        form.permissionIds,
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Role updated' : 'Role created' });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Roles & Permissions"
        description="Relational RBAC definitions enforced by PostgreSQL RLS. Only super_admin is seeded by SQL; create and customize approved staff roles here."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm({ key: '', name: '', description: '', is_active: true, permissionIds: [] });
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Create Staff / Admin Role
          </button>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl border border-line bg-white" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {roles.map((role) => (
            <div key={role.id} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-gold" />
                    <h2 className="text-base font-extrabold text-ink">{role.name}</h2>
                    <StatusBadge status={role.is_active ? 'active' : 'inactive'} />
                  </div>
                  <p className="mt-1 text-xs text-stone-500">
                    Key: <code>{role.key}</code> • {(role.role_permissions || []).length} permission(s)
                  </p>
                  {role.description && <p className="mt-2 text-xs text-stone-700">{role.description}</p>}
                </div>
                {role.key !== 'super_admin' && (
                  <button
                    type="button"
                    onClick={() => openEdit(role)}
                    className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Role: ${editing.name}` : 'Create Role'} maxWidth="max-w-3xl">
        <form onSubmit={handleSave} className="space-y-4">
          {!editing && (
            <div className="rounded-xl border border-sand-200 bg-sand-50 p-3">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-stone-700">
                Optional Starting Templates (Review &amp; Customize Before Saving)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="rounded-full border border-line bg-white px-3 py-1 text-xs font-bold text-ink hover:bg-sand-100"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="r-name" label="Role Name" required>
              <input
                id="r-name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                    key: editing ? f.key : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
                  }))
                }
                placeholder="e.g. Order Staff"
                className={inputClassName}
              />
            </FormField>
            <FormField id="r-key" label="Role Key (snake_case)" required>
              <input
                id="r-key"
                required
                disabled={Boolean(editing)}
                value={form.key}
                onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>
          <FormField id="r-desc" label="Description">
            <input id="r-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputClassName} />
          </FormField>

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
              Granted Permissions
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {permsByModule.map(([mod, list]) => (
                <div key={mod} className="rounded-xl border border-line bg-paper p-3">
                  <p className="mb-2 text-xs font-extrabold uppercase text-ink">{mod}</p>
                  <div className="space-y-1.5">
                    {list.map((perm) => {
                      const checked = form.permissionIds.includes(perm.id);
                      return (
                        <label key={perm.id} className="flex items-start gap-2 text-xs text-ink-soft">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setForm((f) => ({
                                ...f,
                                permissionIds: checked
                                  ? f.permissionIds.filter((id) => id !== perm.id)
                                  : [...f.permissionIds, perm.id]
                              }))
                            }
                            className="mt-0.5"
                          />
                          <span>
                            <strong className="text-ink">{perm.key}</strong> — {perm.description}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white">
              {saving ? 'Saving...' : 'Save Role'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
