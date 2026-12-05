import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  IndianRupee,
  Package,
  AlertTriangle,
  Users,
  CheckSquare,
  Info
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { fetchDashboardOverview } from '../../services/dashboardService.js';
import { formatINR } from '../../lib/money.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function DashboardPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDashboardOverview(days);
      setData(result);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = data?.stats;
  const dailySeries = stats?.daily_series || [];
  const maxGross = Math.max(1, ...dailySeries.map((d) => Number(d.gross_paise || 0)));

  const kpis = stats
    ? [
        {
          label: 'Total Orders (All Time)',
          value: stats.total_orders,
          sub: `${stats.period_orders} in last ${stats.period_days} days`,
          icon: ShoppingBag
        },
        {
          label: 'Awaiting Processing',
          value: stats.orders_awaiting_processing,
          sub: 'Pending, confirmed, processing, packed',
          icon: Clock
        },
        {
          label: `Gross Order Value (${stats.period_days}d)`,
          value: formatINR(stats.period_gross_order_value_paise),
          sub: 'Excludes cancelled orders; not net profit',
          icon: IndianRupee
        },
        {
          label: 'Active Products',
          value: stats.active_products,
          sub: `${stats.pending_product_approvals} pending approval`,
          icon: Package
        },
        {
          label: 'Low / Out-of-Stock Variants',
          value: `${stats.low_stock_variants} / ${stats.out_of_stock_variants}`,
          sub: 'Low stock vs zero on-hand',
          icon: AlertTriangle
        },
        {
          label: 'Registered Customers',
          value: stats.registered_customers,
          sub: `${stats.unread_notifications} unread admin alerts`,
          icon: Users
        }
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Dashboard Overview"
        description="Live PostgreSQL aggregate metrics. Phase 1 operates without synthetic sample numbers."
        actions={
          <div className="flex items-center gap-2">
            <label htmlFor="dash-period" className="text-xs font-bold uppercase text-stone-700">
              Period:
            </label>
            <select
              id="dash-period"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-ink"
            >
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
        }
      />

      <div className="mb-6 flex items-start gap-3 rounded-2xl border border-sand-200 bg-sand-100/70 p-4 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
        <div>
          <span className="font-bold text-ink">Metric & Profit Governance Notice:</span> Gross Order
          Value sums non-cancelled order totals over the selected period. Net revenue and profit
          reports remain intentionally blocked until COGS, GST, discounts, returns, commission, and
          expense definitions are approved by the owner.
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {kpis.map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-line bg-white p-5 shadow-[0_2px_10px_rgba(23,22,19,0.03)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {kpi.label}
                    </p>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sand-100 text-ink">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="mt-3 text-2xl font-extrabold tracking-tight text-ink">
                    {kpi.value}
                  </p>
                  <p className="mt-1 text-xs text-stone-500">{kpi.sub}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Daily Gross Order Value Chart */}
            <div className="rounded-2xl border border-line bg-white p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                    Order Value Trend ({days} Days)
                  </h2>
                  <p className="text-xs text-stone-500">UTC daily non-cancelled order totals</p>
                </div>
              </div>
              {dailySeries.length === 0 ? (
                <EmptyState
                  icon={ShoppingBag}
                  title="No Order History Yet"
                  description="Customer checkout and payment integration are out of Phase 1 scope. This chart will populate from real order records."
                />
              ) : (
                <div className="flex h-52 items-end gap-2 overflow-x-auto pt-4">
                  {dailySeries.map((point) => {
                    const heightPct = Math.max(8, Math.round((Number(point.gross_paise) / maxGross) * 100));
                    return (
                      <div key={point.day} className="flex min-w-[32px] flex-1 flex-col items-center gap-1.5">
                        <div className="flex h-40 w-full items-end">
                          <div
                            title={`${point.day}: ${point.orders} orders (${formatINR(point.gross_paise)})`}
                            style={{ height: `${heightPct}%` }}
                            className="w-full rounded-t-lg bg-ink transition-opacity hover:opacity-80"
                          />
                        </div>
                        <span className="text-[10px] font-medium text-stone-500">
                          {point.day.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Order Status Distribution */}
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                Order Status Mix
              </h2>
              <p className="mb-4 text-xs text-stone-500">Live counts by order workflow stage</p>
              {(stats?.orders_by_status || []).length === 0 ? (
                <EmptyState
                  icon={CheckSquare}
                  title="No Orders Recorded"
                  description="Status distribution appears here once orders exist."
                />
              ) : (
                <ul className="space-y-3">
                  {stats.orders_by_status.map((row) => (
                    <li key={row.status} className="flex items-center justify-between text-sm">
                      <StatusBadge status={row.status} />
                      <span className="font-bold text-ink">{row.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Recent Orders */}
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  Recent Orders
                </h2>
                <Link to="/admin/orders" className="text-xs font-bold text-ink underline">
                  View all
                </Link>
              </div>
              {(data?.recentOrders || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-stone-500">No orders in database yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentOrders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-bold text-ink">{order.order_number}</p>
                        <p className="text-xs text-stone-500">{formatDateTime(order.placed_at)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={order.status} />
                        <span className="font-bold text-ink">{formatINR(order.total_paise)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Recent Activity Logs */}
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  Recent Audit Activity
                </h2>
                <Link to="/admin/activity" className="text-xs font-bold text-ink underline">
                  Full log
                </Link>
              </div>
              {(data?.recentLogs || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-stone-500">
                  No administrative mutations logged yet.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {data.recentLogs.map((log) => (
                    <li key={log.id} className="py-3 text-sm">
                      <p className="font-semibold text-ink">{log.summary}</p>
                      <p className="mt-0.5 text-xs text-stone-500">
                        {log.profiles?.full_name || log.profiles?.email || 'System'} •{' '}
                        {formatDateTime(log.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
