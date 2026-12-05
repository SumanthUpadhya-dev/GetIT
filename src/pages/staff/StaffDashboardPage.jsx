import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bell,
  ClipboardCheck,
  LifeBuoy,
  ShoppingBag,
  Info
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { fetchStaffOperationalSummary } from '../../services/staffService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function StaffDashboardPage() {
  const { profile, roles, hasPermission } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStaffOperationalSummary(30)
      .then(setSummary)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const widgets = summary
    ? [
        hasPermission('tasks.view_assigned') && {
          label: 'Open Assigned Tasks',
          value: summary.assigned_tasks_open,
          sub: `${summary.assigned_tasks_completed} completed in last 30d`,
          to: '/staff/tasks',
          icon: ClipboardCheck
        },
        hasPermission('orders.view') && {
          label: 'Assigned Open Orders',
          value: summary.assigned_orders_open,
          sub: `${summary.orders_processed_period} status transitions by you (30d)`,
          to: '/staff/orders',
          icon: ShoppingBag
        },
        hasPermission('support.view') && {
          label: 'Open Support Tickets',
          value: summary.open_support_tickets,
          sub: 'Assigned or unassigned in queue',
          to: '/staff/support',
          icon: LifeBuoy
        },
        hasPermission('inventory.view') && {
          label: 'Low-Stock Alerts',
          value: summary.low_stock_variants,
          sub: `${summary.stock_adjustments_period} stock movements logged by you`,
          to: '/staff/inventory',
          icon: AlertTriangle
        },
        {
          label: 'Unread Notifications',
          value: summary.unread_notifications,
          sub: 'Addressed to your account',
          to: '/staff/notifications',
          icon: Bell
        }
      ].filter(Boolean)
    : [];

  return (
    <div>
      <PageHeader
        title={`Welcome, ${profile?.full_name || 'Team Member'}`}
        description={`Assigned roles: ${roles.map((r) => r.name).join(', ') || 'None'}`}
      />

      <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-sand-200 bg-sand-100/70 p-4 text-xs text-ink-soft">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
        <span>
          Only widgets permitted by your roles and individual overrides appear here. Financial
          profit/revenue metrics and staff rankings are excluded from the Staff Workspace.
        </span>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-32 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {widgets.map((w) => {
            const Icon = w.icon;
            return (
              <Link
                key={w.label}
                to={w.to}
                className="rounded-2xl border border-line bg-white p-5 transition-colors hover:border-ink"
              >
                <div className="flex items-start justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    {w.label}
                  </p>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sand-100 text-ink">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-ink">{w.value}</p>
                <p className="mt-1 text-xs text-stone-500">{w.sub}</p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
