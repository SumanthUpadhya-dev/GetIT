import { useCallback, useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { StatusBadge } from '../../components/common/StatusBadge.jsx';
import { listAdminNotifications, markNotificationRead } from '../../services/operationsService.js';
import { formatDateTime } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useToast } from '../../context/ToastContext.jsx';

export function NotificationsPage() {
  const { pushToast } = useToast();
  const [items, setItems] = useState([]);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await listAdminNotifications({ unreadOnly }));
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [unreadOnly]);

  useEffect(() => {
    load();
  }, [load]);

  const handleToggle = async (item) => {
    try {
      await markNotificationRead(item.id, !item.is_read);
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Update failed', message: getReadableErrorMessage(err) });
    }
  };

  return (
    <div>
      <PageHeader
        title="Admin Notifications"
        description="Internal PostgreSQL alerts (such as automatic low-stock and out-of-stock notifications). External email/SMS/WhatsApp channels are not connected."
        actions={
          <label className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-ink">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
            />
            Unread only
          </label>
        }
      />

      {error && (
        <div role="alert" className="mb-4 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No Notifications"
          description="Internal admin notifications (such as low-stock triggers) will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                item.is_read ? 'border-line bg-white' : 'border-gold/50 bg-sand-50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={item.notification_type === 'out_of_stock' ? 'out_of_stock' : 'low_stock'} label={item.notification_type.replace(/_/g, ' ')} />
                  <span className="text-xs text-stone-500">{formatDateTime(item.created_at)}</span>
                </div>
                <p className="mt-1.5 font-bold text-ink">{item.title}</p>
                <p className="text-sm text-stone-700">{item.message}</p>
              </div>
              <button
                type="button"
                onClick={() => handleToggle(item)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold hover:bg-sand-100"
              >
                <Check className="h-3.5 w-3.5" />
                {item.is_read ? 'Mark Unread' : 'Mark Read'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
