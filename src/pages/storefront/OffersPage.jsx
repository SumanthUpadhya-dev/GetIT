import { useEffect, useState } from 'react';
import { Copy, TicketPercent } from 'lucide-react';
import { fetchActiveOffers } from '../../services/storefrontService.js';
import { formatINR } from '../../lib/money.js';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export function OffersPage() {
  const { pushToast } = useToast();
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchActiveOffers()
      .then(setOffers)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      pushToast({ type: 'success', title: 'Coupon copied', message: code });
    } catch {
      pushToast({ type: 'info', title: 'Coupon code', message: code });
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">
          Offers &amp; Coupons
        </h1>
        <p className="mt-1 text-sm text-stone-700">
          Active promotional codes validated server-side during cart and checkout.
        </p>
      </div>

      {error ? (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger">
          {error}
        </div>
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : offers.length === 0 ? (
        <EmptyState
          icon={TicketPercent}
          title="No Active Offers Right Now"
          description="Active promotional coupons configured in the Admin Panel will appear here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <div key={offer.id} className="flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-sand-100 px-3 py-1 text-xs font-extrabold tracking-wider text-ink">
                    {offer.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode(offer.code)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-ink hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
                <p className="mt-3 text-xl font-extrabold text-ink">
                  {offer.discount_type === 'percentage'
                    ? `${offer.discount_value}% OFF`
                    : `${formatINR(offer.discount_value)} OFF`}
                </p>
                {offer.description && (
                  <p className="mt-1 text-sm text-stone-700">{offer.description}</p>
                )}
              </div>
              <div className="mt-4 border-t border-line pt-3 text-xs text-stone-500">
                <p>
                  Min order: {offer.min_order_paise ? formatINR(offer.min_order_paise) : 'No minimum'}
                  {offer.max_discount_paise ? ` • Max discount: ${formatINR(offer.max_discount_paise)}` : ''}
                </p>
                {offer.ends_at && <p className="mt-0.5">Valid until {formatDate(offer.ends_at)}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
