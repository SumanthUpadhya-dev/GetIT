import { useCallback, useEffect, useState } from 'react';
import { History, Eye } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { listActivityLogs } from '../../services/operationsService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function ActivityLogsPage() {
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [entityType, setEntityType] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inspecting, setInspecting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listActivityLogs({ search, entityType, page, pageSize: 25 });
      setRows(res.rows);
      setCount(res.count);
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, entityType, page]);

  useEffect(() => {
    load();
  }, [load]);

  const columns = [
    {
      key: 'created_at',
      header: 'Timestamp',
      render: (row) => <span className="text-xs text-stone-700">{formatDateTime(row.created_at)}</span>
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (row) => (
        <div className="text-xs">
          <p className="font-bold text-ink">{row.profiles?.full_name || 'Admin'}</p>
          <p className="text-stone-500">{row.profiles?.email || '—'}</p>
        </div>
      )
    },
    {
      key: 'action_key',
      header: 'Action',
      render: (row) => (
        <code className="rounded bg-sand-100 px-2 py-0.5 text-xs font-semibold text-ink">
          {row.action_key}
        </code>
      )
    },
    {
      key: 'summary',
      header: 'Summary',
      render: (row) => <span className="text-xs font-medium text-ink-soft">{row.summary}</span>
    },
    {
      key: 'details',
      header: 'Diff',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) =>
        row.before_data || row.after_data ? (
          <button
            type="button"
            onClick={() => setInspecting(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold hover:bg-sand-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Payload
          </button>
        ) : (
          <span className="text-xs text-stone-500">—</span>
        )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Activity & Audit Logs"
        description="Append-only audit trail recording product, stock, category, partner, coupon, order, tax, settings, and role mutations."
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
        searchPlaceholder="Search action key or summary..."
        page={page}
        pageSize={25}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={History}
        emptyTitle="No Activity Logged Yet"
        emptyDescription="Administrative mutations will automatically appear in this immutable log."
        filters={
          <select
            aria-label="Filter logs by entity"
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Entities</option>
            <option value="product">Products</option>
            <option value="product_variant">Stock / Variants</option>
            <option value="category">Categories</option>
            <option value="brand">Brands</option>
            <option value="business_partner">Partners</option>
            <option value="order">Orders</option>
            <option value="coupon">Coupons</option>
            <option value="tax_code">Tax Codes</option>
            <option value="tax_rate">Tax Rates</option>
            <option value="store_settings">Settings</option>
            <option value="profile">Staff / Customers</option>
            <option value="role">Roles</option>
          </select>
        }
      />

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={`Audit Payload — ${inspecting?.action_key || ''}`}
      >
        {inspecting && (
          <div className="space-y-4 text-xs">
            <p className="font-semibold text-ink">{inspecting.summary}</p>
            {inspecting.before_data && (
              <div>
                <p className="mb-1 font-bold uppercase text-stone-500">Before</p>
                <pre className="overflow-x-auto rounded-xl border border-line bg-paper p-3">
                  {JSON.stringify(inspecting.before_data, null, 2)}
                </pre>
              </div>
            )}
            {inspecting.after_data && (
              <div>
                <p className="mb-1 font-bold uppercase text-stone-500">After</p>
                <pre className="overflow-x-auto rounded-xl border border-line bg-paper p-3">
                  {JSON.stringify(inspecting.after_data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
