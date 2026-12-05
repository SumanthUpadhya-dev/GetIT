import { useCallback, useEffect, useState } from 'react';
import { ShoppingBag, Eye, UserCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { getOrderDetail, listOrders, transitionOrderStatus } from '../../services/salesService.js';
import { assignOrderToStaff, listStaffMembers } from '../../services/staffService.js';
import { formatINR } from '../../lib/money.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const ALLOWED_NEXT_STATUSES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'packed', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'return_requested'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
  returned: ['refunded'],
  cancelled: [],
  refunded: []
};

export function OrdersPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission('orders.manage');
  const canAssign = hasPermission('orders.assign');

  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [staffList, setStaffList] = useState([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detail, setDetail] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [transitionReason, setTransitionReason] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [assignReason, setAssignReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listOrders({ search, status, dateFrom, dateTo, page, pageSize: 20 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, dateFrom, dateTo, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!canAssign) return;
    listStaffMembers()
      .then((members) => setStaffList(members.filter((m) => m.is_active && ['staff', 'admin'].includes(m.account_type))))
      .catch(() => setStaffList([]));
  }, [canAssign]);

  const openDetail = async (orderId) => {
    try {
      const data = await getOrderDetail(orderId);
      setDetail(data);
      const allowed = ALLOWED_NEXT_STATUSES[data.status] || [];
      setNextStatus(allowed[0] || '');
      setTransitionReason('');
      setAssigneeId(data.assigned_staff_id || '');
      setAssignReason('');
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleAssignOrder = async (e) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await assignOrderToStaff({
        orderId: detail.id,
        staffId: assigneeId || null,
        reason: assignReason.trim()
      });
      pushToast({
        type: 'success',
        title: assigneeId ? 'Order assigned' : 'Assignment cleared',
        message: `${detail.order_number} assignment updated.`
      });
      await openDetail(detail.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Assignment failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (e) => {
    e.preventDefault();
    if (!detail || !nextStatus) return;
    setSaving(true);
    try {
      await transitionOrderStatus(detail.id, nextStatus, transitionReason.trim());
      pushToast({ type: 'success', title: 'Order status updated', message: `${detail.order_number} → ${nextStatus}` });
      await openDetail(detail.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Transition denied', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'order_number',
      header: 'Order #',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.order_number}</p>
          <p className="text-xs text-stone-500">{formatDateTime(row.placed_at)}</p>
        </div>
      )
    },
    {
      key: 'customer',
      header: 'Customer Snapshot',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-ink">{row.customer_snapshot?.full_name || 'Customer'}</p>
          <p className="text-stone-500">{row.customer_snapshot?.email || '—'}</p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Order / Payment',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={row.status} />
          <StatusBadge status={row.payment_status} />
        </div>
      )
    },
    {
      key: 'total_paise',
      header: 'Total',
      render: (row) => <span className="font-extrabold text-ink">{formatINR(row.total_paise)}</span>
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openDetail(row.id)}
          className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-sand-50"
        >
          <Eye className="h-3.5 w-3.5" />
          Inspect
        </button>
      )
    }
  ];

  const allowedNext = detail ? ALLOWED_NEXT_STATUSES[detail.status] || [] : [];

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Inspect purchase-time snapshots, tax splits, payment metadata, and manage allowed status transitions. Checkout is out of Phase 1 scope."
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
        searchPlaceholder="Search order number..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={ShoppingBag}
        emptyTitle="No Orders Recorded Yet"
        emptyDescription="Customer checkout and payment gateway integration are planned for later phases. Real orders will appear here once placed."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label="Filter from date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-semibold"
            />
            <input
              type="date"
              aria-label="Filter to date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-semibold"
            />
            <select
              aria-label="Filter order status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Statuses</option>
              {Object.keys(ALLOWED_NEXT_STATUSES).map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail ? `Order ${detail.order_number}` : ''}
        subtitle={detail ? `Placed ${formatDateTime(detail.placed_at)}` : ''}
        maxWidth="max-w-4xl"
      >
        {detail && (
          <div className="space-y-6 text-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-bold uppercase text-stone-500">Customer Snapshot</p>
                <p className="mt-1 font-bold text-ink">{detail.customer_snapshot?.full_name || '—'}</p>
                <p className="text-xs text-stone-700">{detail.customer_snapshot?.email || '—'}</p>
                <p className="text-xs text-stone-700">{detail.customer_snapshot?.phone || ''}</p>
              </div>
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-bold uppercase text-stone-500">Delivery Snapshot</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {detail.shipping_address_snapshot?.address_line_1 || 'No address snapshot'}
                </p>
                <p className="text-xs text-stone-500">
                  {[detail.shipping_address_snapshot?.city, detail.shipping_address_snapshot?.state, detail.shipping_address_snapshot?.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-bold uppercase text-stone-500">Totals (INR)</p>
                <p className="mt-1 text-xs text-stone-700">Selling: {formatINR(detail.subtotal_selling_paise)}</p>
                <p className="text-xs text-stone-700">Discount: -{formatINR(detail.discount_paise)}</p>
                <p className="text-xs text-stone-700">
                  Tax: CGST {formatINR(detail.cgst_paise)} / SGST {formatINR(detail.sgst_paise)} / IGST {formatINR(detail.igst_paise)}
                </p>
                <p className="mt-1 font-extrabold text-ink">Total: {formatINR(detail.total_paise)}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                Purchase-Time Line Item Snapshots
              </h3>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand-50 text-stone-700">
                    <tr>
                      <th className="px-3 py-2">Item / SKU</th>
                      <th className="px-3 py-2">HSN</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Unit Selling</th>
                      <th className="px-3 py-2">Tax Split</th>
                      <th className="px-3 py-2 text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(detail.order_items || []).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2.5">
                          <p className="font-bold text-ink">{item.product_name_snapshot}</p>
                          <p className="text-stone-500">
                            {item.sku_snapshot} {item.variant_display_snapshot}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">{item.hsn_code_snapshot || '—'}</td>
                        <td className="px-3 py-2.5 font-semibold">{item.quantity}</td>
                        <td className="px-3 py-2.5">{formatINR(item.unit_selling_paise)}</td>
                        <td className="px-3 py-2.5">
                          {item.tax_supply_mode === 'inter_state'
                            ? `IGST ${item.igst_rate}% (${formatINR(item.igst_paise)})`
                            : `CGST ${item.cgst_rate}% + SGST ${item.sgst_rate}%`}
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold">{formatINR(item.line_total_paise)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {canAssign && (
              <form onSubmit={handleAssignOrder} className="rounded-2xl border border-line bg-paper p-4 space-y-3">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink">
                  <UserCheck className="h-4 w-4 text-accent" />
                  Assign Order to Staff
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField id="ord-assign" label="Assigned Staff Member">
                    <select
                      id="ord-assign"
                      value={assigneeId}
                      onChange={(e) => setAssigneeId(e.target.value)}
                      className={inputClassName}
                    >
                      <option value="">Unassigned</option>
                      {staffList.map((member) => (
                        <option key={member.id} value={member.id}>
                          {member.full_name || member.email} ({member.staff_profiles?.department || member.account_type})
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField id="ord-assign-note" label="Assignment Note">
                      <input
                        id="ord-assign-note"
                        value={assignReason}
                        onChange={(e) => setAssignReason(e.target.value)}
                        placeholder="Optional handoff or priority instruction..."
                        className={inputClassName}
                      />
                    </FormField>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-bold text-ink hover:bg-sand-50">
                    {saving ? 'Saving...' : 'Save Order Assignment'}
                  </button>
                </div>
              </form>
            )}

            {canManage && allowedNext.length > 0 && (
              <form onSubmit={handleTransition} className="rounded-2xl border border-line bg-sand-50/70 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                  Transition Order Status (Current: {detail.status})
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField id="ord-next" label="Next Status">
                    <select
                      id="ord-next"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className={inputClassName}
                    >
                      {allowedNext.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <div className="sm:col-span-2">
                    <FormField id="ord-reason" label="Audit Reason / Note">
                      <input
                        id="ord-reason"
                        value={transitionReason}
                        onChange={(e) => setTransitionReason(e.target.value)}
                        placeholder="Optional status transition note..."
                        className={inputClassName}
                      />
                    </FormField>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">
                    {saving ? 'Updating...' : 'Apply Status Transition'}
                  </button>
                </div>
              </form>
            )}

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                Status History
              </h3>
              {(detail.order_status_history || []).length === 0 ? (
                <p className="text-xs text-stone-500">No status changes logged.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {detail.order_status_history.map((h) => (
                    <li key={h.id} className="rounded-lg border border-line px-3 py-2">
                      <strong>{h.from_status || 'init'} → {h.to_status}</strong> by{' '}
                      {h.profiles?.full_name || h.profiles?.email || 'System'} on {formatDateTime(h.created_at)}
                      {h.reason ? ` — ${h.reason}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
