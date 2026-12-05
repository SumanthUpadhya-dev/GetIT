import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Package, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { getMyOrderDetail, listMyOrders } from '../../services/customerAccountService.js';
import { formatINR } from '../../lib/money.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function CustomerOrdersPage() {
  const { profile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!profile?.id) return;
    listMyOrders(profile.id)
      .then(setOrders)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [profile?.id]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-white p-6">
        <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">Order History</h1>
        <p className="text-xs text-stone-500">
          Orders display purchase-time item, price, and address snapshots.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger">
          {error}
        </div>
      ) : loading ? (
        <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No Orders Placed Yet"
          description="Your placed orders and shipment updates will appear here."
          action={
            <Link to="/shop" className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-white">
              Start Shopping
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/account/orders/${order.id}`}
              className="block rounded-2xl border border-line bg-white p-5 transition-colors hover:border-ink"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-extrabold text-ink">{order.order_number}</p>
                  <p className="text-xs text-stone-500">{formatDateTime(order.placed_at)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={order.status} />
                  <StatusBadge status={order.payment_status} />
                  <span className="text-sm font-extrabold text-ink">
                    {formatINR(order.total_paise)}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs text-stone-700">
                {(order.order_items || []).length} item(s):{' '}
                {(order.order_items || []).map((i) => i.product_name_snapshot).join(', ')}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function CustomerOrderDetailPage({ confirmationMode = false }) {
  const { id } = useParams();
  const { profile } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!profile?.id || !id) return;
    getMyOrderDetail(profile.id, id)
      .then(setOrder)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [profile?.id, id]);

  if (loading) return <div className="h-56 animate-pulse rounded-2xl border border-line bg-white" />;
  if (error) return <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-6 text-sm text-danger">{error}</div>;
  if (!order) {
    return (
      <div className="rounded-2xl border border-line bg-white p-8 text-center">
        <h1 className="text-lg font-extrabold uppercase">Order Not Found</h1>
        <p className="mt-1 text-sm text-stone-700">You can only view orders belonging to your account.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {confirmationMode && (
        <div className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success-soft p-5">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" />
          <div>
            <h1 className="text-xl font-extrabold uppercase tracking-tight text-ink">
              Order Placed ({order.order_number})
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              Recorded with status <strong>{order.status}</strong> and payment status{' '}
              <strong>{order.payment_status.replace(/_/g, ' ')}</strong>.
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
          <div>
            <p className="text-xs font-bold uppercase text-stone-500">Order Reference</p>
            <h2 className="text-2xl font-extrabold text-ink">{order.order_number}</h2>
            <p className="text-xs text-stone-500">Placed {formatDateTime(order.placed_at)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-paper p-4 text-xs">
            <p className="font-bold uppercase text-stone-500">Delivery Snapshot</p>
            <p className="mt-1 font-bold text-ink">{order.shipping_address_snapshot?.recipient_name}</p>
            <p>{order.shipping_address_snapshot?.address_line_1}</p>
            <p className="text-stone-700">
              {order.shipping_address_snapshot?.city}, {order.shipping_address_snapshot?.state} —{' '}
              {order.shipping_address_snapshot?.pincode}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-paper p-4 text-xs space-y-1">
            <p className="font-bold uppercase text-stone-500">Payment Summary ({order.payment_method_label || 'Pending'})</p>
            <p>Selling Subtotal: {formatINR(order.subtotal_selling_paise)}</p>
            {order.discount_paise > 0 && <p className="text-success">Coupon Discount: -{formatINR(order.discount_paise)}</p>}
            <p>Shipping &amp; COD: {formatINR(order.shipping_paise)}</p>
            <p className="pt-1 text-sm font-extrabold text-ink">Total: {formatINR(order.total_paise)}</p>
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-stone-700">Items</h3>
          <ul className="divide-y divide-line rounded-xl border border-line text-xs">
            {(order.order_items || []).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 p-3.5">
                <div>
                  <p className="font-bold text-ink">{item.product_name_snapshot}</p>
                  <p className="text-stone-500">
                    {item.brand_name_snapshot} • {item.variant_display_snapshot} • SKU: {item.sku_snapshot} • Qty: {item.quantity}
                  </p>
                </div>
                <span className="font-extrabold text-ink">{formatINR(item.line_total_paise)}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-700">
            <Truck className="h-4 w-4 text-gold" />
            Tracking &amp; Status Updates
          </h3>
          {(order.shipments || []).length === 0 ? (
            <p className="text-xs text-stone-500">
              No shipment tracking record yet (updates appear when recorded by GetIT operations).
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {order.shipments.map((s) => (
                <div key={s.id} className="rounded-xl border border-line p-3">
                  <p className="font-bold text-ink">
                    {s.courier_name || 'Manual Dispatch'} — Tracking: {s.tracking_number || 'Pending'}
                  </p>
                  <p className="text-stone-500">Status: {s.status} (Updated by GetIT operations)</p>
                </div>
              ))}
            </div>
          )}

          {(order.order_status_history || []).length > 0 && (
            <ul className="mt-3 space-y-1.5 text-xs">
              {order.order_status_history.map((h) => (
                <li key={h.id} className="rounded-lg bg-sand-50 px-3 py-2">
                  <strong>{h.to_status}</strong> — {formatDateTime(h.created_at)}
                  {h.reason ? ` (${h.reason})` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
