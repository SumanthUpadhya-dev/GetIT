import { useCallback, useEffect, useState } from 'react';
import { Users, Eye } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { DataTable } from '../../components/common/DataTable.jsx';
import { Modal } from '../../components/common/Modal.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import {
  getCustomerDetail,
  listCustomers,
  toggleCustomerActive
} from '../../services/salesService.js';
import { formatDate, formatDateTime } from '../../lib/formatters.js';
import { formatINR } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function CustomersPage() {
  const { hasPermission } = useAuth();
  const { pushToast } = useToast();
  const canManage = hasPermission('customers.manage');

  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listCustomers({ search, status, page, pageSize: 20 });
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

  const openCustomer = async (customer) => {
    setSelected(customer);
    setDetail(null);
    try {
      setDetail(await getCustomerDetail(customer.id));
    } catch (err) {
      pushToast({ type: 'error', title: 'Load failed', message: getReadableErrorMessage(err) });
    }
  };

  const handleToggleActive = async (customer) => {
    try {
      await toggleCustomerActive(customer.id, !customer.is_active);
      pushToast({
        type: 'success',
        title: customer.is_active ? 'Customer deactivated' : 'Customer activated'
      });
      load();
      if (selected?.id === customer.id) {
        setSelected({ ...customer, is_active: !customer.is_active });
      }
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Customer',
      render: (row) => (
        <div>
          <p className="font-bold text-ink">{row.full_name || 'Unnamed Customer'}</p>
          <p className="text-xs text-stone-500">{row.email}</p>
        </div>
      )
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => <span className="text-xs text-stone-700">{row.phone || '—'}</span>
    },
    {
      key: 'created_at',
      header: 'Registered',
      render: (row) => <span className="text-xs text-stone-500">{formatDate(row.created_at)}</span>
    },
    {
      key: 'is_active',
      header: 'Status',
      render: (row) => <StatusBadge status={row.is_active ? 'active' : 'inactive'} />
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openCustomer(row)}
            className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => handleToggleActive(row)}
              className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:bg-sand-50"
            >
              {row.is_active ? 'Deactivate' : 'Activate'}
            </button>
          )}
        </div>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Inspect registered customer profiles, permitted delivery addresses, and order history. Auth credentials and passwords are never exposed."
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
        searchPlaceholder="Search customer name, email, or phone..."
        page={page}
        totalCount={count}
        onPageChange={setPage}
        emptyIcon={Users}
        emptyTitle="No Customer Profiles Yet"
        emptyDescription="Customer storefront registration is out of Phase 1 scope. Registered customer records will appear here."
        filters={
          <select
            aria-label="Filter customers by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-line bg-paper px-3.5 py-2 text-xs font-bold text-ink"
          >
            <option value="all">All Customers</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        }
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.full_name || selected?.email || 'Customer Profile'}
        subtitle={selected ? `Joined ${formatDateTime(selected.created_at)}` : ''}
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="rounded-xl border border-line bg-paper p-4">
              <p className="font-bold text-ink">{selected.email}</p>
              <p className="text-xs text-stone-700">Phone: {selected.phone || 'Not supplied'}</p>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                Permitted Delivery Addresses
              </h3>
              {!detail ? (
                <p className="text-xs text-stone-500">Loading...</p>
              ) : detail.addresses.length === 0 ? (
                <p className="text-xs text-stone-500">No saved delivery addresses.</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {detail.addresses.map((addr) => (
                    <div key={addr.id} className="rounded-xl border border-line p-3 text-xs">
                      <p className="font-bold text-ink">
                        {addr.label} {addr.is_default ? '(Default)' : ''}
                      </p>
                      <p>{addr.recipient_name} • {addr.phone}</p>
                      <p className="text-stone-700">{addr.address_line_1}</p>
                      <p className="text-stone-500">
                        {addr.city}, {addr.state} — {addr.pincode}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">
                Order History
              </h3>
              {!detail ? (
                <p className="text-xs text-stone-500">Loading...</p>
              ) : detail.orders.length === 0 ? (
                <p className="text-xs text-stone-500">No orders placed yet.</p>
              ) : (
                <ul className="divide-y divide-line rounded-xl border border-line">
                  {detail.orders.map((o) => (
                    <li key={o.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
                      <div>
                        <p className="font-bold text-ink">{o.order_number}</p>
                        <p className="text-stone-500">{formatDateTime(o.placed_at)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={o.status} />
                        <span className="font-bold text-ink">{formatINR(o.total_paise)}</span>
                      </div>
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
