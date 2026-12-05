import { useCallback, useEffect, useState } from 'react';
import { Handshake, Plus, Pencil, Info } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { listPartners, savePartner } from '../../services/partnersService.js';
import { GSTIN_REGEX } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const emptyForm = {
  partner_code: '',
  legal_name: '',
  display_name: '',
  contact_person: '',
  email: '',
  phone: '',
  gstin: '',
  billing_address: '',
  city: '',
  state: '',
  pincode: '',
  notes: '',
  status: 'active',
  roles: ['supplier']
};

export function PartnersPage() {
  const { pushToast } = useToast();
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPartners({ search, roleFilter, status, page, pageSize: 20 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      partner_code: p.partner_code || '',
      legal_name: p.legal_name || '',
      display_name: p.display_name || '',
      contact_person: p.contact_person || '',
      email: p.email || '',
      phone: p.phone || '',
      gstin: p.gstin || '',
      billing_address: p.billing_address || '',
      city: p.city || '',
      state: p.state || '',
      pincode: p.pincode || '',
      notes: p.notes || '',
      status: p.status || 'active',
      roles: (p.partner_roles || []).filter((r) => r.is_active).map((r) => r.role_type)
    });
    setModalOpen(true);
  };

  const toggleRole = (role) => {
    setForm((f) => ({
      ...f,
      roles: f.roles.includes(role) ? f.roles.filter((r) => r !== role) : [...f.roles, role]
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const gstin = form.gstin.trim().toUpperCase();
    if (gstin && !GSTIN_REGEX.test(gstin)) {
      pushToast({ type: 'error', title: 'Invalid GSTIN', message: 'Enter a valid 15-character Indian GSTIN.' });
      return;
    }
    if (form.roles.length === 0) {
      pushToast({ type: 'error', title: 'Role required', message: 'Select at least one role (Dealer, Supplier, or Vendor).' });
      return;
    }

    setSaving(true);
    try {
      await savePartner(
        {
          partner_code: form.partner_code.trim().toUpperCase(),
          legal_name: form.legal_name.trim(),
          display_name: form.display_name.trim() || form.legal_name.trim(),
          contact_person: form.contact_person.trim() || null,
          email: form.email.trim() || null,
          phone: form.phone.trim() || null,
          gstin: gstin || null,
          billing_address: form.billing_address.trim() || null,
          city: form.city.trim() || null,
          state: form.state.trim() || null,
          pincode: form.pincode.trim() || null,
          notes: form.notes.trim() || null,
          status: form.status
        },
        form.roles,
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Partner updated' : 'Partner created' });
      setModalOpen(false);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Save failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'display_name',
      header: 'Partner',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.display_name}</p>
          <p className="text-xs text-stone-500">
            {row.partner_code} • {row.legal_name}
          </p>
        </div>
      )
    },
    {
      key: 'roles',
      header: 'Roles',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {(row.partner_roles || [])
            .filter((r) => r.is_active)
            .map((r) => (
              <span
                key={r.id}
                className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-ink-soft"
              >
                {r.role_type}
              </span>
            ))}
        </div>
      )
    },
    {
      key: 'contact',
      header: 'Contact & GSTIN',
      render: (row) => (
        <div className="text-xs text-stone-700">
          <p>{row.contact_person || '—'} {row.phone ? `(${row.phone})` : ''}</p>
          <p className="text-stone-500">GSTIN: {row.gstin || 'Not provided'}</p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openEdit(row)}
          className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Dealers & Suppliers"
        description="Unified business partner directory supporting distinct Dealer, Supplier, and optional Vendor classifications without duplicating records."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Add Partner
          </button>
        }
      />

      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-sand-200 bg-sand-100/70 p-4 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <div>
          Partner entities preserve distinct Dealer, Supplier, and Vendor roles until the final
          marketplace vs D2C model is confirmed. Vendor portals, payouts, and commissions are out
          of Phase 1 scope.
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        searchPlaceholder="Search partner name or code..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={Handshake}
        emptyTitle="No Business Partners"
        emptyDescription="Add wholesale dealers or brand suppliers associated with GetIT inventory."
        filters={
          <>
            <select
              aria-label="Filter by partner role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Roles</option>
              <option value="dealer">Dealers</option>
              <option value="supplier">Suppliers</option>
              <option value="vendor">Vendors</option>
            </select>
            <select
              aria-label="Filter by partner status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
              <option value="archived">Archived</option>
            </select>
          </>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Partner' : 'Add Business Partner'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="p-code" label="Partner Code" required>
              <input
                id="p-code"
                required
                value={form.partner_code}
                onChange={(e) => setForm((f) => ({ ...f, partner_code: e.target.value }))}
                placeholder="SUP-001"
                className={inputClassName}
              />
            </FormField>
            <FormField id="p-status" label="Status">
              <select
                id="p-status"
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className={inputClassName}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="p-legal" label="Legal Name" required>
              <input
                id="p-legal"
                required
                value={form.legal_name}
                onChange={(e) => setForm((f) => ({ ...f, legal_name: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
            <FormField id="p-display" label="Display / Trade Name" required>
              <input
                id="p-display"
                required
                value={form.display_name}
                onChange={(e) => setForm((f) => ({ ...f, display_name: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <FormField label="Partner Roles" required>
            <div className="flex flex-wrap gap-3 pt-1">
              {['dealer', 'supplier', 'vendor'].map((role) => (
                <label key={role} className="inline-flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold uppercase text-ink">
                  <input
                    type="checkbox"
                    checked={form.roles.includes(role)}
                    onChange={() => toggleRole(role)}
                    className="h-4 w-4 rounded border-line"
                  />
                  {role}
                </label>
              ))}
            </div>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="p-contact" label="Contact Person">
              <input
                id="p-contact"
                value={form.contact_person}
                onChange={(e) => setForm((f) => ({ ...f, contact_person: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
            <FormField id="p-email" label="Email">
              <input
                id="p-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
            <FormField id="p-phone" label="Phone">
              <input
                id="p-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <FormField id="p-gstin" label="GSTIN (Optional 15-char Indian GSTIN)">
            <input
              id="p-gstin"
              value={form.gstin}
              onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value.toUpperCase() }))}
              placeholder="27ABCDE1234F1Z5"
              className={inputClassName}
            />
          </FormField>

          <FormField id="p-addr" label="Billing / Business Address">
            <input
              id="p-addr"
              value={form.billing_address}
              onChange={(e) => setForm((f) => ({ ...f, billing_address: e.target.value }))}
              className={inputClassName}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="p-city" label="City">
              <input id="p-city" value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="p-state" label="State">
              <input id="p-state" value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="p-pin" label="PIN Code">
              <input id="p-pin" value={form.pincode} onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>

          <FormField id="p-notes" label="Internal Notes">
            <textarea id="p-notes" rows={2} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={inputClassName} />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Partner'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
