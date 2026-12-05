import { useCallback, useEffect, useState } from 'react';
import { TicketPercent, Plus, Pencil } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { listCoupons, saveCoupon } from '../../services/salesService.js';
import { formatINR, paiseToRupeesInput, rupeesToPaise } from '../../lib/money.js';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

const emptyForm = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_input: '',
  min_order_inr: '',
  max_discount_inr: '',
  usage_limit_total: '',
  usage_limit_per_customer: '',
  applicable_scope: 'all',
  starts_at: '',
  ends_at: '',
  status: 'draft'
};

export function CouponsPage() {
  const { pushToast } = useToast();
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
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
      const res = await listCoupons({ search, status, page, pageSize: 20 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description || '',
      discount_type: c.discount_type,
      discount_input:
        c.discount_type === 'percentage' ? String(c.discount_value) : paiseToRupeesInput(c.discount_value),
      min_order_inr: c.min_order_paise !== null ? paiseToRupeesInput(c.min_order_paise) : '',
      max_discount_inr: c.max_discount_paise !== null ? paiseToRupeesInput(c.max_discount_paise) : '',
      usage_limit_total: c.usage_limit_total ?? '',
      usage_limit_per_customer: c.usage_limit_per_customer ?? '',
      applicable_scope: c.applicable_scope || 'all',
      starts_at: c.starts_at ? c.starts_at.slice(0, 10) : '',
      ends_at: c.ends_at ? c.ends_at.slice(0, 10) : '',
      status: c.status
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    let discountValue, minOrderPaise = null, maxDiscountPaise = null;
    try {
      if (form.discount_type === 'percentage') {
        discountValue = Number(form.discount_input);
        if (!Number.isInteger(discountValue) || discountValue < 1 || discountValue > 100) {
          throw new Error('Percentage discount must be a whole number from 1 to 100.');
        }
      } else {
        discountValue = rupeesToPaise(form.discount_input);
        if (!discountValue || discountValue <= 0) {
          throw new Error('Fixed discount must be greater than 0 INR.');
        }
      }
      if (form.min_order_inr.trim()) minOrderPaise = rupeesToPaise(form.min_order_inr);
      if (form.max_discount_inr.trim()) maxDiscountPaise = rupeesToPaise(form.max_discount_inr);
    } catch (err) {
      pushToast({ type: 'error', title: 'Validation', message: err.message });
      return;
    }

    setSaving(true);
    try {
      await saveCoupon(
        {
          code: form.code.trim().toUpperCase(),
          description: form.description.trim() || null,
          discount_type: form.discount_type,
          discount_value: discountValue,
          min_order_paise: minOrderPaise,
          max_discount_paise: maxDiscountPaise,
          usage_limit_total: form.usage_limit_total ? Number(form.usage_limit_total) : null,
          usage_limit_per_customer: form.usage_limit_per_customer
            ? Number(form.usage_limit_per_customer)
            : null,
          applicable_scope: form.applicable_scope,
          starts_at: form.starts_at ? `${form.starts_at}T00:00:00Z` : null,
          ends_at: form.ends_at ? `${form.ends_at}T23:59:59Z` : null,
          status: form.status
        },
        editing?.id || null
      );
      pushToast({ type: 'success', title: editing ? 'Coupon updated' : 'Coupon created' });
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
      key: 'code',
      header: 'Code',
      render: (row) => (
        <div>
          <p className="font-extrabold tracking-wide text-ink">{row.code}</p>
          <p className="text-xs text-stone-500">{row.description || '—'}</p>
        </div>
      )
    },
    {
      key: 'discount',
      header: 'Benefit',
      render: (row) => (
        <span className="font-bold text-ink">
          {row.discount_type === 'percentage' ? `${row.discount_value}% OFF` : `${formatINR(row.discount_value)} OFF`}
        </span>
      )
    },
    {
      key: 'limits',
      header: 'Constraints',
      render: (row) => (
        <div className="text-xs text-stone-700">
          <p>Min order: {row.min_order_paise !== null ? formatINR(row.min_order_paise) : 'None'}</p>
          <p className="text-stone-500">
            Validity: {formatDate(row.starts_at)} → {formatDate(row.ends_at)}
          </p>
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
        title="Coupons & Promotions"
        description="Configure promotional coupon codes, percentage or INR discounts, usage limits, and validity windows."
        actions={
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setForm(emptyForm);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-ink-soft"
          >
            <Plus className="h-4 w-4" />
            Create Coupon
          </button>
        }
      />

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
        searchPlaceholder="Search coupon code..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={TicketPercent}
        emptyTitle="No Coupons Created"
        emptyDescription="Create a promotional coupon when business rules are approved."
        filters={
          <select
            aria-label="Filter coupons by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="draft">Draft</option>
            <option value="paused">Paused</option>
            <option value="expired">Expired</option>
            <option value="archived">Archived</option>
          </select>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.code}` : 'Create Coupon'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cp-code" label="Coupon Code" required>
              <input
                id="cp-code"
                required
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                placeholder="GETIT10"
                className={inputClassName}
              />
            </FormField>
            <FormField id="cp-status" label="Status">
              <select id="cp-status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} className={inputClassName}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="expired">Expired</option>
                <option value="archived">Archived</option>
              </select>
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cp-type" label="Discount Type">
              <select
                id="cp-type"
                value={form.discount_type}
                onChange={(e) => setForm((f) => ({ ...f, discount_type: e.target.value }))}
                className={inputClassName}
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed_paise">Fixed Amount (INR)</option>
              </select>
            </FormField>
            <FormField
              id="cp-val"
              label={form.discount_type === 'percentage' ? 'Percent (1–100)' : 'Amount (INR)'}
              required
            >
              <input
                id="cp-val"
                required
                value={form.discount_input}
                onChange={(e) => setForm((f) => ({ ...f, discount_input: e.target.value }))}
                className={inputClassName}
              />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cp-min" label="Minimum Order (INR)">
              <input id="cp-min" value={form.min_order_inr} onChange={(e) => setForm((f) => ({ ...f, min_order_inr: e.target.value }))} placeholder="Optional" className={inputClassName} />
            </FormField>
            <FormField id="cp-max" label="Max Discount Cap (INR)">
              <input id="cp-max" value={form.max_discount_inr} onChange={(e) => setForm((f) => ({ ...f, max_discount_inr: e.target.value }))} placeholder="Optional" className={inputClassName} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cp-tot" label="Total Redemption Limit">
              <input id="cp-tot" type="number" min="1" value={form.usage_limit_total} onChange={(e) => setForm((f) => ({ ...f, usage_limit_total: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="cp-per" label="Per-Customer Limit">
              <input id="cp-per" type="number" min="1" value={form.usage_limit_per_customer} onChange={(e) => setForm((f) => ({ ...f, usage_limit_per_customer: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cp-start" label="Valid From">
              <input id="cp-start" type="date" value={form.starts_at} onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))} className={inputClassName} />
            </FormField>
            <FormField id="cp-end" label="Valid Until">
              <input id="cp-end" type="date" value={form.ends_at} onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))} className={inputClassName} />
            </FormField>
          </div>

          <FormField id="cp-desc" label="Description">
            <textarea id="cp-desc" rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={inputClassName} />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white">
              {saving ? 'Saving...' : 'Save Coupon'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
