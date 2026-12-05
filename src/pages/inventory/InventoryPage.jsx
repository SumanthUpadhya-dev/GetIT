import { useCallback, useEffect, useState } from 'react';
import { Boxes, ArrowLeftRight, Settings2, ClipboardCheck } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';
import {
  adjustInventoryStock,
  listInventoryBalances,
  listInventoryMovements,
  updateLowStockThreshold
} from '../../services/inventoryService.js';
import { listActivePartners } from '../../services/partnersService.js';
import {
  listStockAdjustmentRequests,
  reviewStockAdjustmentRequest
} from '../../services/staffService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function InventoryPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canAdjust = hasPermission('inventory.adjust');

  const [tab, setTab] = useState('balances');
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [movements, setMovements] = useState([]);
  const [requests, setRequests] = useState([]);
  const [partners, setPartners] = useState([]);
  const [search, setSearch] = useState('');
  const [stockStatus, setStockStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({
    movementType: 'manual_adjustment',
    quantityDelta: '',
    reason: '',
    partnerId: ''
  });
  const [thresholdTarget, setThresholdTarget] = useState(null);
  const [thresholdValue, setThresholdValue] = useState(5);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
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

  const loadMovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setMovements(await listInventoryMovements({ limit: 80 }));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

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

  useEffect(() => {
    if (tab === 'balances') loadBalances();
    else if (tab === 'movements') loadMovements();
    else loadRequests();
  }, [tab, loadBalances, loadMovements, loadRequests]);

  useEffect(() => {
    listActivePartners().then(setPartners).catch(() => setPartners([]));
  }, []);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = Number(adjustForm.quantityDelta);
    if (!Number.isInteger(delta) || delta === 0) {
      pushToast({ type: 'error', title: 'Invalid quantity', message: 'Enter a non-zero integer delta (e.g. 10 or -2).' });
      return;
    }
    if (adjustForm.reason.trim().length < 3) {
      pushToast({ type: 'error', title: 'Reason required', message: 'Provide a reason (at least 3 characters).' });
      return;
    }

    setSaving(true);
    try {
      await adjustInventoryStock({
        variantId: adjustTarget.variant_id,
        quantityDelta: delta,
        movementType: adjustForm.movementType,
        reason: adjustForm.reason.trim(),
        partnerId: adjustForm.partnerId || null
      });
      pushToast({ type: 'success', title: 'Stock updated atomically' });
      setAdjustTarget(null);
      loadBalances();
    } catch (err) {
      pushToast({ type: 'error', title: 'Adjustment rejected', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveThreshold = async (e) => {
    e.preventDefault();
    if (!thresholdTarget) return;
    setSaving(true);
    try {
      await updateLowStockThreshold(thresholdTarget.id, thresholdValue);
      pushToast({ type: 'success', title: 'Low-stock threshold updated' });
      setThresholdTarget(null);
      loadBalances();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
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
          <p className="font-bold text-ink">{row.product_variants?.sku}</p>
          <p className="text-xs text-stone-500">
            {row.product_variants?.products?.name} — {row.product_variants?.variant_label}
          </p>
        </div>
      )
    },
    {
      key: 'quantity_on_hand',
      header: 'On Hand',
      render: (row) => <span className="text-base font-extrabold text-ink">{row.quantity_on_hand}</span>
    },
    {
      key: 'low_stock_threshold',
      header: 'Alert Threshold',
      render: (row) => <span className="text-xs font-semibold text-stone-700">{row.low_stock_threshold} units</span>
    },
    {
      key: 'stock_status',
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
      render: (row) =>
        canAdjust ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAdjustTarget(row);
                setAdjustForm({
                  movementType: 'purchase_receipt',
                  quantityDelta: '',
                  reason: '',
                  partnerId: ''
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white hover:bg-ink-soft"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Adjust
            </button>
            <button
              type="button"
              onClick={() => {
                setThresholdTarget(row);
                setThresholdValue(row.low_stock_threshold);
              }}
              aria-label="Edit threshold"
              className="rounded-lg border border-line p-1.5 text-stone-700 hover:bg-sand-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <span className="text-xs text-stone-500">Read-only</span>
        )
    }
  ];

  const movementColumns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'sku',
      header: 'SKU',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.product_variants?.sku}</p>
          <p className="text-xs text-stone-500">{row.product_variants?.products?.name}</p>
        </div>
      )
    },
    {
      key: 'movement_type',
      header: 'Type',
      render: (row) => <StatusBadge status="draft" label={row.movement_type.replace(/_/g, ' ')} />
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
      header: 'Reason & Actor',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink">{row.reason}</p>
          <p className="text-stone-500">
            {row.profiles?.full_name || row.profiles?.email || 'Admin'}
            {row.business_partners?.display_name ? ` • Partner: ${row.business_partners.display_name}` : ''}
          </p>
        </div>
      )
    }
  ];

  const handleReviewRequest = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSaving(true);
    try {
      await reviewStockAdjustmentRequest({
        requestId: reviewTarget.request.id,
        approve: reviewTarget.approve,
        reviewNote: reviewNote.trim()
      });
      pushToast({
        type: 'success',
        title: reviewTarget.approve ? 'Adjustment approved' : 'Adjustment rejected',
        message: `${reviewTarget.request.product_variants?.sku || 'SKU'} request processed.`
      });
      setReviewTarget(null);
      setReviewNote('');
      loadRequests();
    } catch (err) {
      pushToast({ type: 'error', title: 'Review failed', message: getReadableErrorMessage(err) });
    } finally {
      setSaving(false);
    }
  };

  const requestColumns = [
    {
      key: 'created_at',
      header: 'Requested',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'sku',
      header: 'SKU / Product',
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
      key: 'delta',
      header: 'Requested Delta',
      render: (row) => (
        <div className="space-y-1">
          <span className={`font-extrabold ${row.quantity_delta > 0 ? 'text-success' : 'text-danger'}`}>
            {row.quantity_delta > 0 ? `+${row.quantity_delta}` : row.quantity_delta}
          </span>
          <div>
            <StatusBadge status="draft" label={String(row.movement_type || '').replace(/_/g, ' ')} />
          </div>
        </div>
      )
    },
    {
      key: 'reason',
      header: 'Reason & Staff',
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-ink">{row.reason}</p>
          <p className="text-stone-500">
            By {row.requester?.full_name || row.requester?.email || 'Staff'}
            {row.review_note ? ` • Note: ${row.review_note}` : ''}
          </p>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <div>
          <StatusBadge status={row.status === 'approved' ? 'active' : row.status === 'rejected' ? 'inactive' : 'pending'} label={row.status} />
          {row.reviewer?.full_name || row.reviewer?.email ? (
            <p className="mt-1 text-[11px] text-stone-500">
              {row.reviewer?.full_name || row.reviewer?.email}
            </p>
          ) : null}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        row.status === 'pending' && canAdjust ? (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setReviewTarget({ request: row, approve: true });
                setReviewNote('');
              }}
              className="rounded-lg bg-ink px-2.5 py-1.5 text-xs font-bold text-white hover:bg-ink-soft"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => {
                setReviewTarget({ request: row, approve: false });
                setReviewNote('');
              }}
              className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-sand-50"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-xs text-stone-500">{row.reviewed_at ? formatDateTime(row.reviewed_at) : '—'}</span>
        )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Inventory & Stock Alerts"
        description="Atomic SKU-level stock balances, immutable movement ledger, and staff stock adjustment approvals."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('balances')}
              className={`rounded-full px-4 py-2 text-xs font-bold ${
                tab === 'balances' ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
              }`}
            >
              Stock Balances
            </button>
            <button
              type="button"
              onClick={() => setTab('movements')}
              className={`rounded-full px-4 py-2 text-xs font-bold ${
                tab === 'movements' ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
              }`}
            >
              Movement Ledger
            </button>
            <button
              type="button"
              onClick={() => setTab('requests')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold ${
                tab === 'requests' ? 'bg-ink text-white' : 'border border-line bg-white text-ink'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Adjustment Requests
            </button>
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
          emptyTitle="No Inventory Variants Yet"
          emptyDescription="Inventory balance rows are automatically created when product variants are added."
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
      ) : tab === 'movements' ? (
        <DataTable
          columns={movementColumns}
          rows={movements}
          loading={loading}
          error={error}
          emptyIcon={ArrowLeftRight}
          emptyTitle="No Stock Movements Yet"
          emptyDescription="Every stock adjustment records an immutable movement entry with delta, actor, and reason."
        />
      ) : (
        <DataTable
          columns={requestColumns}
          rows={requests}
          loading={loading}
          error={error}
          emptyIcon={ClipboardCheck}
          emptyTitle="No Stock Adjustment Requests"
          emptyDescription="Staff-submitted stock adjustment proposals appear here for maker-checker approval."
        />
      )}

      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock: ${adjustTarget?.product_variants?.sku || ''}`}
        subtitle={`Current on-hand balance: ${adjustTarget?.quantity_on_hand ?? 0} units`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAdjust} className="space-y-4">
          <FormField id="inv-type" label="Movement Type" required>
            <select
              id="inv-type"
              value={adjustForm.movementType}
              onChange={(e) => setAdjustForm((f) => ({ ...f, movementType: e.target.value }))}
              className={inputClassName}
            >
              <option value="opening_stock">Opening Stock</option>
              <option value="purchase_receipt">Purchase Receipt (Dealer / Supplier)</option>
              <option value="manual_adjustment">Manual Adjustment</option>
              <option value="damage_writeoff">Damage / Write-off</option>
              <option value="return_restock">Return Restock</option>
              <option value="correction">Audit Correction</option>
            </select>
          </FormField>

          <FormField id="inv-delta" label="Quantity Change (+/-)" required hint="Use positive to add stock, negative to deduct">
            <input
              id="inv-delta"
              type="number"
              required
              value={adjustForm.quantityDelta}
              onChange={(e) => setAdjustForm((f) => ({ ...f, quantityDelta: e.target.value }))}
              placeholder="e.g. 25 or -3"
              className={inputClassName}
            />
          </FormField>

          <FormField id="inv-partner" label="Source Partner (Optional)">
            <select
              id="inv-partner"
              value={adjustForm.partnerId}
              onChange={(e) => setAdjustForm((f) => ({ ...f, partnerId: e.target.value }))}
              className={inputClassName}
            >
              <option value="">None</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name} ({p.partner_code})
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="inv-reason" label="Mandatory Reason" required>
            <textarea
              id="inv-reason"
              required
              rows={2}
              value={adjustForm.reason}
              onChange={(e) => setAdjustForm((f) => ({ ...f, reason: e.target.value }))}
              placeholder="Invoice # / stocktake note..."
              className={inputClassName}
            />
          </FormField>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAdjustTarget(null)} className="rounded-xl border border-line px-4 py-2.5 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2.5 text-sm font-bold text-white">
              {saving ? 'Applying...' : 'Confirm Adjustment'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(thresholdTarget)}
        onClose={() => setThresholdTarget(null)}
        title="Configure Low-Stock Threshold"
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleSaveThreshold} className="space-y-4">
          <FormField id="inv-thresh" label="Alert Threshold (Units)" required>
            <input
              id="inv-thresh"
              type="number"
              min="0"
              required
              value={thresholdValue}
              onChange={(e) => setThresholdValue(e.target.value)}
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setThresholdTarget(null)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="rounded-xl bg-ink px-5 py-2 text-sm font-bold text-white">
              Save
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.approve ? 'Approve Stock Adjustment' : 'Reject Stock Adjustment'}
        subtitle={
          reviewTarget
            ? `${reviewTarget.request.product_variants?.sku || ''} (${
                reviewTarget.request.quantity_delta > 0
                  ? `+${reviewTarget.request.quantity_delta}`
                  : reviewTarget.request.quantity_delta
              } units)`
            : ''
        }
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReviewRequest} className="space-y-4">
          <div className="rounded-xl border border-line bg-sand-50/70 p-3 text-xs text-stone-700">
            <p className="font-semibold text-ink">Requester Reason:</p>
            <p className="mt-1">{reviewTarget?.request?.reason}</p>
          </div>
          <FormField id="inv-review-note" label="Reviewer Audit Note">
            <textarea
              id="inv-review-note"
              rows={3}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Optional approval/rejection justification..."
              className={inputClassName}
            />
          </FormField>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setReviewTarget(null)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`rounded-xl px-5 py-2 text-sm font-bold text-white ${
                reviewTarget?.approve ? 'bg-ink hover:bg-ink-soft' : 'bg-danger hover:opacity-90'
              }`}
            >
              {saving ? 'Processing...' : reviewTarget?.approve ? 'Approve & Apply Stock' : 'Reject Request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
