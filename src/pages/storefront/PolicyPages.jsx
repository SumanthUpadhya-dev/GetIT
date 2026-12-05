import { useEffect, useState } from 'react';
import { fetchPublicStoreInfo } from '../../services/storefrontService.js';
import { formatINR } from '../../lib/money.js';

export function PolicyPage({ type }) {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPublicStoreInfo()
      .then(setInfo)
      .catch(() => setInfo(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-48 animate-pulse rounded-2xl border border-line bg-white" />;

  const titles = {
    contact: 'Customer Support & Contact',
    shipping: 'Shipping & Delivery Policy',
    returns: 'Returns & Exchanges Policy',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service'
  };

  return (
    <div className="mx-auto max-w-3xl rounded-3xl border border-line bg-white p-6 sm:p-10 space-y-5">
      <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">
        {titles[type] || 'Policy'}
      </h1>

      {type === 'contact' && (
        <div className="space-y-3 text-sm text-ink-soft">
          <p>
            <strong>Store:</strong> {info?.store_name || 'GetIT'}
          </p>
          <p>
            <strong>Support Email:</strong>{' '}
            {info?.support_email || 'Configuration pending in Admin Settings'}
          </p>
          <p>
            <strong>Support Phone:</strong>{' '}
            {info?.support_phone || 'Configuration pending in Admin Settings'}
          </p>
          {(info?.city || info?.state) && (
            <p>
              <strong>Location:</strong> {[info.city, info.state].filter(Boolean).join(', ')}, India
            </p>
          )}
        </div>
      )}

      {type === 'shipping' && (
        <div className="space-y-3 text-sm text-ink-soft">
          <p>
            <strong>Configuration Status:</strong>{' '}
            {info?.shipping?.is_configured ? 'Approved & Active' : 'Pending owner confirmation'}
          </p>
          {info?.shipping?.standard_shipping_paise != null && (
            <p>
              <strong>Standard Shipping Fee:</strong> {formatINR(info.shipping.standard_shipping_paise)}
            </p>
          )}
          {info?.shipping?.free_shipping_threshold_paise != null && (
            <p>
              <strong>Free Shipping Threshold:</strong>{' '}
              {formatINR(info.shipping.free_shipping_threshold_paise)}
            </p>
          )}
          <p>
            {info?.shipping?.delivery_notes ||
              'Pan-India shipping rules and courier delivery estimates are pending final confirmation in Admin Shipping Settings.'}
          </p>
        </div>
      )}

      {type === 'returns' && (
        <p className="text-sm leading-relaxed text-ink-soft whitespace-pre-line">
          {info?.policy_content?.return_policy ||
            info?.shipping?.return_policy_summary ||
            'Return and exchange policy details are pending owner approval in Admin Website Settings.'}
        </p>
      )}

      {type === 'privacy' && (
        <p className="text-sm leading-relaxed text-ink-soft whitespace-pre-line">
          {info?.policy_content?.privacy_policy ||
            'Privacy policy text is pending owner approval in Admin Website Settings.'}
        </p>
      )}

      {type === 'terms' && (
        <p className="text-sm leading-relaxed text-ink-soft">
          Terms of Service for {info?.store_name || 'GetIT'} are pending final legal review prior to
          live commercial launch.
        </p>
      )}
    </div>
  );
}
