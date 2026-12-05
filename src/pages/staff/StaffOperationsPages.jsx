import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  LifeBuoy,
  Package,
  Send,
  ShoppingBag,
  Truck
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDateTime } from '../../lib/formatters.js';
import { formatINR } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { getOrderDetail, listOrders, transitionOrderStatus } from '../../services/salesService.js';
import {
  adjustInventoryStock,
  listInventoryBalances,
  listInventoryMovements
} from '../../services/inventoryService.js';
import { getProductDetail, listProducts, saveProduct } from '../../services/catalogService.js';
import { listAdminNotifications, markNotificationRead } from '../../services/operationsService.js';
import {
  fetchStaffOperationalSummary,
  getSupportTicketMessages,
  listOwnActivityLogs,
  listShipments,
  listStockAdjustmentRequests,
  listSupportTickets,
  replySupportTicket,
  staffUpdateShipment,
  submitStockAdjustmentRequest
} from '../../services/staffService.js';

const ORDER_NEXT_STATUSES = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'packed', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'return_requested'],
  delivered: ['return_requested'],
  return_requested: ['returned', 'delivered'],
  returned: [],
  cancelled: [],
  refunded: []
};

const SHIPMENT_STATUSES = ['pending', 'packed', 'dispatched', 'in_transit', 'delivered', 'exception', 'returned'];
const TICKET_STATUSES = ['open', 'in_progress', 'awaiting_customer', 'resolved', 'closed', 'escalated'];
const MOVEMENT_OPTIONS = [
  { value: 'purchase_receipt', label: 'Purchase Receipt' },
  { value: 'manual_adjustment', label: 'Manual Adjustment / Cycle Count' },
  { value: 'damage_writeoff', label: 'Damage / Write-off' },
  { value: 'return_restock', label: 'Return Restock' }
];

// ============================================================================
// 1. STAFF ORDERS PAGE
// ============================================================================
export function StaffOrdersPage() {
  const { profile, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission('orders.manage');

  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [scope, setScope] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detail, setDetail] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listOrders({ search, status, page, pageSize: 20 });
      const filtered =
        scope === 'mine' ? res.rows.filter((r) => r.assigned_staff_id === profile?.id) : res.rows;
      setRows(filtered);
      setCount(scope === 'mine' ? filtered.length : res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, status, scope, page, profile?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (orderId) => {
    try {
      const data = await getOrderDetail(orderId);
      setDetail(data);
      const allowed = ORDER_NEXT_STATUSES[data.status] || [];
      setNextStatus(allowed[0] || '');
      setReason('');
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleTransition = async (e) => {
    e.preventDefault();
    if (!detail || !nextStatus) return;
    setSaving(true);
    try {
      await transitionOrderStatus(detail.id, nextStatus, reason.trim());
      pushToast({ type: 'success', title: 'Order updated', message: `${detail.order_number} → ${nextStatus}` });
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
      key: 'recipient',
      header: 'Recipient & Destination',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-ink">{row.customer_snapshot?.full_name || 'Customer'}</p>
          <p className="text-stone-500">
            {[row.shipping_address_snapshot?.city, row.shipping_address_snapshot?.state]
              .filter(Boolean)
              .join(', ') || '—'}
          </p>
        </div>
      )
    },
    {
      key: 'assignment',
      header: 'Assignment',
      render: (row) =>
        row.assigned_staff_id === profile?.id ? (
          <StatusBadge status="active" label="Assigned to You" />
        ) : row.assigned_staff_id ? (
          <StatusBadge status="draft" label="Assigned" />
        ) : (
          <span className="text-xs text-stone-500">Unassigned</span>
        )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={row.status} />
          <StatusBadge status={row.payment_status} />
        </div>
      )
    },
    {
      key: 'total_paise',
      header: 'Order Total',
      render: (row) => <span className="font-bold text-ink">{formatINR(row.total_paise)}</span>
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

  const allowedNext = detail ? ORDER_NEXT_STATUSES[detail.status] || [] : [];

  return (
    <div>
      <PageHeader
        title="Orders & Fulfillment"
        description="Inspect fulfillment snapshots, verify items to pack, and process allowed order status updates."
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
        emptyTitle="No Matching Orders"
        emptyDescription="Orders assigned to you or matching your filter will appear here."
        filters={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter order scope"
              value={scope}
              onChange={(e) => {
                setScope(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Visible Orders</option>
              <option value="mine">Assigned to Me</option>
            </select>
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
              {Object.keys(ORDER_NEXT_STATUSES).map((s) => (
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
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-bold uppercase text-stone-500">Recipient</p>
                <p className="mt-1 font-bold text-ink">{detail.customer_snapshot?.full_name || '—'}</p>
                <p className="text-xs text-stone-600">{detail.shipping_address_snapshot?.address_line_1 || '—'}</p>
                <p className="text-xs text-stone-500">
                  {[
                    detail.shipping_address_snapshot?.city,
                    detail.shipping_address_snapshot?.state,
                    detail.shipping_address_snapshot?.pincode
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-bold uppercase text-stone-500">Status Summary</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <StatusBadge status={detail.status} />
                  <StatusBadge status={detail.payment_status} />
                </div>
                <p className="mt-2 font-bold text-ink">Total: {formatINR(detail.total_paise)}</p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-sand-50 text-stone-700">
                  <tr>
                    <th className="px-3 py-2">Item / SKU</th>
                    <th className="px-3 py-2">Variant</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(detail.order_items || []).map((item) => (
                    <tr key={item.id}>
                      <td className="px-3 py-2">
                        <p className="font-bold text-ink">{item.product_name_snapshot}</p>
                        <p className="text-stone-500">{item.sku_snapshot}</p>
                      </td>
                      <td className="px-3 py-2">{item.variant_display_snapshot || '—'}</td>
                      <td className="px-3 py-2 font-semibold">{item.quantity}</td>
                      <td className="px-3 py-2 text-right font-bold">{formatINR(item.line_total_paise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canManage && allowedNext.length > 0 && (
              <form onSubmit={handleTransition} className="rounded-2xl border border-line bg-sand-50/70 p-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                  Update Fulfillment Status (Current: {detail.status})
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField id="staff-ord-next" label="Next Status">
                    <select
                      id="staff-ord-next"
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
                    <FormField id="staff-ord-reason" label="Operational Note">
                      <input
                        id="staff-ord-reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Packing verification or handoff note..."
                        className={inputClassName}
                      />
                    </FormField>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">
                    {saving ? 'Updating...' : 'Apply Status Update'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// 2. STAFF INVENTORY PAGE
// ============================================================================
export function StaffInventoryPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canAdjustDirect = hasPermission('inventory.adjust');
  const canRequestAdjust = hasPermission('inventory.request_adjustment');

  const [tab, setTab] = useState('balances');
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [movements, setMovements] = useState([]);
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [actionTarget, setActionTarget] = useState(null);
  const [actionMode, setActionMode] = useState('request'); // 'direct' | 'request'
  const [form, setForm] = useState({ movementType: 'manual_adjustment', quantityDelta: '', reason: '' });
  const [saving, setSaving] = useState(false);

  const loadBalances = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listInventoryBalances({ search, stockStatus, page, pageSize: 25 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, stockStatus, page]);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRequests(await listStockAdjustmentRequests());
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMovements(await listInventoryMovements({ limit: 60 }));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'balances') loadBalances();
    else if (tab === 'requests') loadRequests();
    else loadMovements();
  }, [tab, loadBalances, loadRequests, loadMovements]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!actionTarget) return;
    const delta = Number(form.quantityDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      pushToast({ type: 'error', title: 'Invalid quantity', message: 'Enter a non-zero integer delta.' });
      return;
    }
    if (form.reason.trim().length < 3) {
      pushToast({ type: 'error', title: 'Reason required', message: 'Enter at least 3 characters.' });
      return;
    }

    setSaving(true);
    try {
      if (actionMode === 'direct') {
        await adjustInventoryStock({
          variantId: actionTarget.variant_id,
          quantityDelta: delta,
          movementType: form.movementType,
          reason: form.reason.trim()
        });
        pushToast({ type: 'success', title: 'Stock adjusted', message: 'Inventory balance updated.' });
      } else {
        await submitStockAdjustmentRequest({
          variantId: actionTarget.variant_id,
          quantityDelta: delta,
          movementType: form.movementType,
          reason: form.reason.trim()
        });
        pushToast({
          type: 'success',
          title: 'Request submitted',
          message: 'Adjustment request sent to Inventory Admin for approval.'
        });
      }
      setActionTarget(null);
      if (tab === 'balances') loadBalances();
      else loadRequests();
    } catch (err) {
      pushToast({ type: 'error', title: 'Action failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const balanceColumns = [
    {
      key: 'sku',
      header: 'SKU & Product',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.product_variants?.sku || '—'}</p>
          <p className="text-xs text-stone-500">
            {row.product_variants?.products?.name || 'Product'}
            {row.product_variants?.variant_label ? ` • ${row.product_variants.variant_label}` : ''}
          </p>
        </div>
      )
    },
    {
      key: 'on_hand',
      header: 'On Hand',
      render: (row) => <span className="font-extrabold text-ink">{row.quantity_on_hand}</span>
    },
    {
      key: 'threshold',
      header: 'Low Threshold',
      render: (row) => <span className="text-xs text-stone-700">{row.low_stock_threshold}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => {
        if (row.quantity_on_hand === 0) return <StatusBadge status="out_of_stock" label="Out of Stock" />;
        if (row.quantity_on_hand <= row.low_stock_threshold) {
          return <StatusBadge status="low_stock" label="Low Stock" />;
        }
        return <StatusBadge status="active" label="In Stock" />;
      }
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          {canRequestAdjust && (
            <button
              type="button"
              onClick={() => {
                setActionMode('request');
                setActionTarget(row);
                setForm({ movementType: 'manual_adjustment', quantityDelta: '', reason: '' });
              }}
              className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-ink hover:bg-sand-50"
            >
              Request Adjust
            </button>
          )}
          {canAdjustDirect && (
            <button
              type="button"
              onClick={() => {
                setActionMode('direct');
                setActionTarget(row);
                setForm({ movementType: 'purchase_receipt', quantityDelta: '', reason: '' });
              }}
              className="rounded-lg bg-ink px-2.5 py-1.5 text-xs font-bold text-white hover:bg-ink-soft"
            >
              Direct Adjust
            </button>
          )}
          {!canAdjustDirect && !canRequestAdjust && <span className="text-xs text-stone-500">Read-only</span>}
        </div>
      )
    }
  ];

  const requestColumns = [
    {
      key: 'created_at',
      header: 'Submitted',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'sku',
      header: 'SKU / Product',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.product_variants?.sku || '—'}</p>
          <p className="text-xs text-stone-500">{row.product_variants?.products?.name || 'Product'}</p>
        </div>
      )
    },
    {
      key: 'delta',
      header: 'Delta',
      render: (row) => (
        <span className={`font-extrabold ${row.quantity_delta > 0 ? 'text-success' : 'text-danger'}`}>
          {row.quantity_delta > 0 ? `+${row.quantity_delta}` : row.quantity_delta}
        </span>
      )
    },
    {
      key: 'reason',
      header: 'Reason / Review Note',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink">{row.reason}</p>
          {row.review_note && <p className="text-stone-500">Review: {row.review_note}</p>}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusBadge
          status={row.status === 'approved' ? 'active' : row.status === 'rejected' ? 'inactive' : 'pending'}
          label={row.status}
        />
      )
    }
  ];

  const movementColumns = [
    {
      key: 'created_at',
      header: 'Time',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => <span className="font-bold text-ink">{row.product_variants?.sku || '—'}</span>
    },
    {
      key: 'delta',
      header: 'Delta',
      render: (row) => (
        <span className={`font-extrabold ${row.quantity_delta > 0 ? 'text-success' : 'text-danger'}`}>
          {row.quantity_delta > 0 ? `+${row.quantity_delta}` : row.quantity_delta}
        </span>
      )
    },
    {
      key: 'balances',
      header: 'Before → After',
      render: (row) => (
        <span className="text-xs font-semibold text-ink-soft">
          {row.balance_before} → {row.balance_after}
        </span>
      )
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (row) => <span className="text-xs text-stone-700">{row.reason}</span>
    }
  ];

  return (
    <div>
      <PageHeader
        title="Inventory & Stock Requests"
        description="Check warehouse stock availability, view movement logs, and submit stock adjustment requests."
        actions={
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'balances', label: 'Stock Balances' },
              { id: 'requests', label: 'Adjustment Requests' },
              { id: 'movements', label: 'Movement Ledger' }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`rounded-full px-4 py-2 text-xs font-bold ${
                  tab === item.id ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === 'balances' ? (
        <DataTable
          columns={balanceColumns}
          rows={rows}
          loading={loading}
          error={error}
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search by variant SKU..."
          page={page}
          pageSize={25}
          totalCount={count}
          onPageChange={setPage}
          emptyIcon={Boxes}
          emptyTitle="No Inventory Rows"
          emptyDescription="Variant inventory balances will appear here."
          filters={
            <select
              aria-label="Filter stock status"
              value={stockStatus}
              onChange={(e) => {
                setStockStatus(e.target.value);
                setPage(1);
              }}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Stock Levels</option>
              <option value="low">Low Stock Only</option>
              <option value="out">Out of Stock Only</option>
            </select>
          }
        />
      ) : tab === 'requests' ? (
        <DataTable
          columns={requestColumns}
          rows={requests}
          loading={loading}
          error={error}
          emptyIcon={ClipboardCheck}
          emptyTitle="No Adjustment Requests"
          emptyDescription="Submitted stock adjustment requests appear here with approval status."
        />
      ) : (
        <DataTable
          columns={movementColumns}
          rows={movements}
          loading={loading}
          error={error}
          emptyIcon={ArrowLeftRight}
          emptyTitle="No Stock Movements"
          emptyDescription="Recent inventory movement ledger entries appear here."
        />
      )}

      <Modal
        open={Boolean(actionTarget)}
        onClose={() => setActionTarget(null)}
        title={
          actionMode === 'direct'
            ? `Direct Stock Adjust: ${actionTarget?.product_variants?.sku || ''}`
            : `Request Stock Adjustment: ${actionTarget?.product_variants?.sku || ''}`
        }
        subtitle={`Current on-hand balance: ${actionTarget?.quantity_on_hand ?? 0} units`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="staff-inv-type" label="Movement Type" required>
            <select
              id="staff-inv-type"
              value={form.movementType}
              onChange={(e) => setForm((f) => ({ ...f, movementType: e.target.value }))}
              className={inputClassName}
            >
              {MOVEMENT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="staff-inv-delta" label="Quantity Delta (+ add, - deduct)" required>
            <input
              id="staff-inv-delta"
              type="number"
              required
              value={form.quantityDelta}
              onChange={(e) => setForm((f) => ({ ...f, quantityDelta: e.target.value }))}
              placeholder="e.g. 5 or -2"
              className={inputClassName}
            />
          </FormField>
          <FormField id="staff-inv-reason" label="Audit Reason" required>
            <textarea
              id="staff-inv-reason"
              rows={3}
              required
              value={form.reason}
              onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="Describe cycle count discrepancy, damage, or incoming stock..."
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setActionTarget(null)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">
              {saving ? 'Submitting...' : actionMode === 'direct' ? 'Apply Adjustment' : 'Submit Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 3. STAFF PRODUCTS PAGE (Read-only + optional descriptive copy edits)
// ============================================================================
export function StaffProductsPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canUpdateCopy = hasPermission('products.update');

  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [detail, setDetail] = useState(null);
  const [copyForm, setCopyForm] = useState({ name: '', short_description: '', description: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listProducts({ search, status, page, pageSize: 20 });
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

  const openProduct = async (productId) => {
    try {
      const data = await getProductDetail(productId);
      setDetail(data);
      setCopyForm({
        name: data.name || '',
        short_description: data.short_description || '',
        description: data.description || ''
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleSaveCopy = async (e) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await saveProduct(
        {
          name: copyForm.name.trim(),
          short_description: copyForm.short_description.trim() || null,
          description: copyForm.description.trim() || null
        },
        detail.id
      );
      pushToast({ type: 'success', title: 'Catalog copy updated', message: `${copyForm.name} saved.` });
      await openProduct(detail.id);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Product',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.name}</p>
          <p className="text-xs text-stone-500">{row.product_code}</p>
        </div>
      )
    },
    {
      key: 'brand',
      header: 'Brand / Category',
      render: (row) => (
        <span className="text-xs text-stone-700">
          {row.brands?.name || '—'} / {row.categories?.name || '—'}
        </span>
      )
    },
    {
      key: 'variants',
      header: 'Variants',
      render: (row) => <span className="text-xs font-semibold">{row.product_variants?.length || 0} SKUs</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Inspect',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openProduct(row.id)}
          className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-sand-50"
        >
          <Eye className="h-3.5 w-3.5" />
          Details
        </button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Product Catalog Reference"
        description={
          canUpdateCopy
            ? 'Inspect SKUs and update permitted descriptive catalog text. Pricing, GST, and publishing remain Admin-only.'
            : 'Read-only product SKU and specification reference for customer support and warehouse verification.'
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
        searchPlaceholder="Search product name or code..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={Package}
        emptyTitle="No Products Found"
        emptyDescription="Active catalog products will appear here."
        filters={
          <select
            aria-label="Filter product status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        }
      />

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.name || 'Product Details'}
        subtitle={detail ? `Code: ${detail.product_code} • Status: ${detail.status}` : ''}
        maxWidth="max-w-3xl"
      >
        {detail && (
          <div className="space-y-5 text-sm">
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full text-left text-xs">
                <thead className="bg-sand-50 text-stone-700">
                  <tr>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Variant</th>
                    <th className="px-3 py-2">Selling Price</th>
                    <th className="px-3 py-2 text-right">Stock On Hand</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {(detail.product_variants || []).map((v) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 font-bold text-ink">{v.sku}</td>
                      <td className="px-3 py-2">{v.variant_label || 'Default'}</td>
                      <td className="px-3 py-2">{formatINR(v.selling_price_paise ?? detail.selling_price_paise)}</td>
                      <td className="px-3 py-2 text-right font-bold">{v.inventory_balances?.[0]?.quantity_on_hand ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canUpdateCopy ? (
              <form onSubmit={handleSaveCopy} className="space-y-3 rounded-2xl border border-line bg-sand-50/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-ink">
                  Update Descriptive Catalog Copy
                </h3>
                <FormField id="sp-name" label="Product Name" required>
                  <input
                    id="sp-name"
                    required
                    value={copyForm.name}
                    onChange={(e) => setCopyForm((f) => ({ ...f, name: e.target.value }))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField id="sp-short" label="Short Description">
                  <input
                    id="sp-short"
                    value={copyForm.short_description}
                    onChange={(e) => setCopyForm((f) => ({ ...f, short_description: e.target.value }))}
                    className={inputClassName}
                  />
                </FormField>
                <FormField id="sp-desc" label="Full Description">
                  <textarea
                    id="sp-desc"
                    rows={3}
                    value={copyForm.description}
                    onChange={(e) => setCopyForm((f) => ({ ...f, description: e.target.value }))}
                    className={inputClassName}
                  />
                </FormField>
                <div className="flex justify-end">
                  <button type="submit" disabled={saving} className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">
                    {saving ? 'Saving...' : 'Save Descriptive Copy'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-xl border border-line bg-paper p-4 text-xs text-stone-700">
                <p className="font-bold text-ink">Description</p>
                <p className="mt-1 whitespace-pre-wrap">{detail.description || detail.short_description || 'No description set.'}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// 4. STAFF CUSTOMER SUPPORT PAGE (Minimized customer context)
// ============================================================================
export function StaffSupportPage() {
  const { profile, hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canReply = hasPermission('support.reply');

  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [scope, setScope] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [activeTicket, setActiveTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [nextStatus, setNextStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTickets(await listSupportTickets());
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openTicket = async (ticket) => {
    setActiveTicket(ticket);
    setNextStatus(ticket.status);
    setReplyText('');
    setIsInternalNote(false);
    try {
      setMessages(await getSupportTicketMessages(ticket.id));
    } catch (err) {
      pushToast({ type: 'error', title: 'Thread load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSaving(true);
    try {
      const updated = await replySupportTicket({
        ticketId: activeTicket.id,
        message: replyText.trim(),
        isInternalNote,
        newStatus: nextStatus !== activeTicket.status ? nextStatus : null
      });
      pushToast({ type: 'success', title: 'Ticket updated', message: `${activeTicket.ticket_number} logged.` });
      setActiveTicket((prev) => (prev ? { ...prev, ...updated } : null));
      setReplyText('');
      setMessages(await getSupportTicketMessages(activeTicket.id));
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Reply failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const filtered = tickets.filter((t) => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchScope = scope === 'all' || t.assigned_to === profile?.id || !t.assigned_to;
    const term = search.trim().toLowerCase();
    const matchTerm =
      !term ||
      t.ticket_number?.toLowerCase().includes(term) ||
      t.subject?.toLowerCase().includes(term) ||
      t.orders?.order_number?.toLowerCase().includes(term);
    return matchStatus && matchScope && matchTerm;
  });

  const columns = [
    {
      key: 'ticket',
      header: 'Ticket',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.ticket_number}</p>
          <p className="text-xs text-stone-600">{row.subject}</p>
        </div>
      )
    },
    {
      key: 'context',
      header: 'Customer / Order Ref',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-ink">{row.customer?.full_name || 'Customer'}</p>
          <p className="text-stone-500">{row.orders?.order_number || 'General inquiry'}</p>
        </div>
      )
    },
    {
      key: 'priority',
      header: 'Priority & Status',
      render: (row) => (
        <div className="flex flex-wrap gap-1.5">
          <StatusBadge status={row.priority} />
          <StatusBadge status={row.status} />
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Thread',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <button
          type="button"
          onClick={() => openTicket(row)}
          className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold hover:bg-sand-50"
        >
          Open Thread
        </button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Customer Support Queue"
        description="Respond to assigned or unassigned support inquiries with minimized customer order references."
      />

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        error={error}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search ticket # or subject..."
        emptyIcon={LifeBuoy}
        emptyTitle="No Support Tickets"
        emptyDescription="Assigned and open customer support tickets will appear here."
        filters={
          <div className="flex flex-wrap gap-2">
            <select
              aria-label="Filter ticket scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Permitted Tickets</option>
              <option value="mine">Mine & Unassigned</option>
            </select>
            <select
              aria-label="Filter ticket status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
            >
              <option value="all">All Statuses</option>
              {TICKET_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={activeTicket ? `${activeTicket.ticket_number}: ${activeTicket.subject}` : ''}
        subtitle={
          activeTicket
            ? `Customer: ${activeTicket.customer?.full_name || 'Customer'}${
                activeTicket.orders?.order_number ? ` • Order ${activeTicket.orders.order_number}` : ''
              }`
            : ''
        }
        maxWidth="max-w-2xl"
      >
        {activeTicket && (
          <div className="space-y-4">
            <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-xl border border-line bg-paper p-3.5">
              {messages.length === 0 ? (
                <p className="text-xs text-stone-500">No messages recorded yet.</p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl border p-3 text-xs ${
                      msg.is_internal_note ? 'border-amber-300 bg-amber-50/70' : 'border-line bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold text-stone-600">
                      <span>
                        {msg.sender?.full_name || msg.sender_role}
                        {msg.is_internal_note ? ' • INTERNAL NOTE' : ''}
                      </span>
                      <span>{formatDateTime(msg.created_at)}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{msg.message}</p>
                  </div>
                ))
              )}
            </div>

            {canReply && (
              <form onSubmit={handleReply} className="space-y-3 rounded-2xl border border-line bg-sand-50/70 p-4">
                <FormField id="staff-sup-msg" label="Reply or Internal Note" required>
                  <textarea
                    id="staff-sup-msg"
                    rows={3}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a helpful customer reply or internal handoff note..."
                    className={inputClassName}
                  />
                </FormField>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                      <input
                        type="checkbox"
                        checked={isInternalNote}
                        onChange={(e) => setIsInternalNote(e.target.checked)}
                      />
                      Internal note only
                    </label>
                    <select
                      aria-label="Update ticket status"
                      value={nextStatus}
                      onChange={(e) => setNextStatus(e.target.value)}
                      className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {TICKET_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          Status: {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {saving ? 'Sending...' : 'Post Update'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ============================================================================
// 5. STAFF SHIPMENTS PAGE (Manual tracking/status updates; no courier API claims)
// ============================================================================
export function StaffShipmentsPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canUpdate = hasPermission('shipments.update');
  const canMarkDelivered = hasPermission('orders.manage');

  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [target, setTarget] = useState(null);
  const [form, setForm] = useState({ courierName: '', trackingNumber: '', status: 'packed', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await listShipments());
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!target) return;
    setSaving(true);
    try {
      await staffUpdateShipment({
        orderId: target.order_id,
        courierName: form.courierName.trim(),
        trackingNumber: form.trackingNumber.trim(),
        status: form.status,
        notes: form.notes.trim()
      });
      pushToast({
        type: 'success',
        title: 'Shipment updated',
        message: `${target.orders?.order_number || 'Shipment'} updated to ${form.status}.`
      });
      setTarget(null);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const filtered = rows.filter((r) => {
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchTerm =
      !term ||
      r.orders?.order_number?.toLowerCase().includes(term) ||
      r.tracking_number?.toLowerCase().includes(term) ||
      r.courier_name?.toLowerCase().includes(term);
    return matchStatus && matchTerm;
  });

  const columns = [
    {
      key: 'order',
      header: 'Order & Destination',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.orders?.order_number || '—'}</p>
          <p className="text-xs text-stone-500">
            {[
              row.orders?.shipping_address_snapshot?.city,
              row.orders?.shipping_address_snapshot?.state,
              row.orders?.shipping_address_snapshot?.pincode
            ]
              .filter(Boolean)
              .join(', ') || 'No address snapshot'}
          </p>
        </div>
      )
    },
    {
      key: 'courier',
      header: 'Courier & Tracking Ref',
      render: (row) => (
        <div className="text-xs">
          <p className="font-semibold text-ink">{row.courier_name || 'Manual / Unassigned'}</p>
          <p className="text-stone-500">{row.tracking_number || 'No tracking number'}</p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Shipment Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'timestamps',
      header: 'Updated',
      render: (row) => (
        <span className="text-xs text-stone-600">
          {formatDateTime(row.delivered_at || row.dispatched_at || row.updated_at)}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        canUpdate ? (
          <button
            type="button"
            onClick={() => {
              setTarget(row);
              setForm({
                courierName: row.courier_name || '',
                trackingNumber: row.tracking_number || '',
                status: row.status || 'packed',
                notes: row.notes || ''
              });
            }}
            className="rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white hover:bg-ink-soft"
          >
            Update Handoff
          </button>
        ) : (
          <span className="text-xs text-stone-500">View only</span>
        )
    }
  ];

  const availableStatuses = SHIPMENT_STATUSES.filter((s) => s !== 'delivered' || canMarkDelivered);

  return (
    <div>
      <PageHeader
        title="Shipments & Dispatch Handoff"
        description="Record manual packing, courier handoff details, and tracking references. External courier API sync is not enabled."
      />

      <DataTable
        columns={columns}
        rows={filtered}
        loading={loading}
        error={error}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search order #, courier, or tracking #..."
        emptyIcon={Truck}
        emptyTitle="No Shipment Records"
        emptyDescription="Shipment records created for orders will appear here."
        filters={
          <select
            aria-label="Filter shipment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Statuses</option>
            {SHIPMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        }
      />

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Update Shipment: ${target?.orders?.order_number || ''}`}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField id="ship-courier" label="Courier Name">
            <input
              id="ship-courier"
              value={form.courierName}
              onChange={(e) => setForm((f) => ({ ...f, courierName: e.target.value }))}
              placeholder="e.g. Delhivery, Blue Dart, Local Dispatch"
              className={inputClassName}
            />
          </FormField>
          <FormField id="ship-track" label="Manual Tracking Reference">
            <input
              id="ship-track"
              value={form.trackingNumber}
              onChange={(e) => setForm((f) => ({ ...f, trackingNumber: e.target.value }))}
              placeholder="AWB or handoff slip reference..."
              className={inputClassName}
            />
          </FormField>
          <FormField id="ship-status" label="Shipment Status" required>
            <select
              id="ship-status"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className={inputClassName}
            >
              {availableStatuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </FormField>
          <FormField id="ship-notes" label="Dispatch Notes">
            <textarea
              id="ship-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setTarget(null)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">
              {saving ? 'Saving...' : 'Save Shipment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ============================================================================
// 6. STAFF NOTIFICATIONS PAGE (Recipient-scoped via RLS)
// ============================================================================
export function StaffNotificationsPage() {
  const { pushToast } = useToast();
  const [rows, setRows] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await listAdminNotifications({ unreadOnly }));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRead = async (row) => {
    try {
      await markNotificationRead(row.id, !row.is_read);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    }
  };

  return (
    <div>
      <PageHeader
        title="My Notifications"
        description="Recipient-scoped operational alerts for your assigned tasks, orders, and support work."
        actions={
          <button
            type="button"
            onClick={() => setUnreadOnly((v) => !v)}
            className={`rounded-full px-4 py-2 text-xs font-bold ${
              unreadOnly ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
            }`}
          >
            {unreadOnly ? 'Showing Unread Only' : 'Show Unread Only'}
          </button>
        }
      />

      {loading ? (
        <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-stone-500">
          Loading notifications...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-danger">{error}</div>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white p-10 text-center">
          <Bell className="mx-auto h-8 w-8 text-stone-400" />
          <p className="mt-2 font-bold text-ink">No Notifications</p>
          <p className="text-xs text-stone-500">You are caught up on operational alerts.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((item) => (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                item.is_read ? 'border-line bg-white' : 'border-accent/40 bg-amber-50/40'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-ink">{item.title}</span>
                  {!item.is_read && <StatusBadge status="pending" label="Unread" />}
                </div>
                <p className="mt-1 text-xs text-stone-700">{item.message}</p>
                <p className="mt-1 text-[11px] text-stone-500">{formatDateTime(item.created_at)}</p>
              </div>
              <button
                type="button"
                onClick={() => toggleRead(item)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink hover:bg-sand-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {item.is_read ? 'Mark Unread' : 'Mark Read'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 7. STAFF OWN ACTIVITY LOGS PAGE
// ============================================================================
export function StaffActivityPage() {
  const { profile } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!profile?.id) return;
    setLoading(true);
    listOwnActivityLogs(profile.id)
      .then(setRows)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [profile?.id]);

  const columns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'action_key',
      header: 'Action',
      render: (row) => <StatusBadge status="draft" label={row.action_key} />
    },
    {
      key: 'entity_type',
      header: 'Entity',
      render: (row) => <span className="text-xs font-semibold text-ink">{row.entity_type}</span>
    },
    {
      key: 'summary',
      header: 'Summary',
      render: (row) => <span className="text-xs text-stone-700">{row.summary}</span>
    }
  ];

  return (
    <div>
      <PageHeader
        title="My Activity Audit Trail"
        description="Immutable log of your own operational actions. System-wide activity remains Admin-only."
      />
      <DataTable
        columns={columns}
        rows={rows}
        loading={loading}
        error={error}
        emptyIcon={Activity}
        emptyTitle="No Activity Recorded Yet"
        emptyDescription="Your task updates, ticket replies, and operational actions are logged here automatically."
      />
    </div>
  );
}

// ============================================================================
// 8. STAFF OPERATIONAL REPORTS PAGE (Non-financial, no peer rankings)
// ============================================================================
export function StaffReportsPage() {
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetchStaffOperationalSummary(days)
      .then(setSummary)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [days]);

  const metrics = summary
    ? [
        { label: 'Assigned Open Tasks', value: summary.assigned_tasks_open ?? 0 },
        { label: `Tasks Completed (${days}d)`, value: summary.assigned_tasks_completed ?? 0 },
        { label: 'Assigned Open Orders', value: summary.assigned_orders_open ?? 0 },
        { label: `Order Transitions (${days}d)`, value: summary.orders_processed_period ?? 0 },
        { label: 'Open Support Queue', value: summary.open_support_tickets ?? 0 },
        { label: 'Low-Stock Variants', value: summary.low_stock_variants ?? 0 },
        { label: `Stock Movements (${days}d)`, value: summary.stock_adjustments_period ?? 0 },
        { label: 'Unread Notifications', value: summary.unread_notifications ?? 0 }
      ]
    : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operational Workload Summary"
        description="Permission-scoped operational counts for your queue. Financial revenue, margins, and staff rankings are intentionally excluded."
        actions={
          <div className="flex items-center gap-2">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  days === d ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
                }`}
              >
                Last {d} Days
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-danger">{error}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => (
            <div key={m.label} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex items-center justify-between text-stone-500">
                <span className="text-xs font-bold uppercase tracking-wider">{m.label}</span>
                <BarChart3 className="h-4 w-4 text-accent" />
              </div>
              <p className="mt-2 font-display text-3xl font-extrabold text-ink">{m.value}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
