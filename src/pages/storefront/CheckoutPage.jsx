import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, MapPin, ShieldAlert, ShoppingBag, TicketPercent, Truck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { listMyAddresses, placeCustomerOrder } from '../../services/customerAccountService.js';
import { fetchPublicStoreInfo, validateCouponForCart } from '../../services/storefrontService.js';
import { formatINR } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function CheckoutPage() {
  const { profile } = useAuth();
  const { items, subtotalSellingPaise, refreshCart } = useCart();
  const { pushToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [storeInfo, setStoreInfo] = useState(null);
  const [couponCode, setCouponCode] = useState(location.state?.couponCode || '');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() =>
    crypto.randomUUID ? crypto.randomUUID() : `ck-${Date.now()}-${Math.random()}`
  );

  const load = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    try {
      const [addrs, info] = await Promise.all([
        listMyAddresses(profile.id),
        fetchPublicStoreInfo()
      ]);
      setAddresses(addrs);
      const def = addrs.find((a) => a.is_default) || addrs[0];
      if (def) setSelectedAddressId(def.id);
      setStoreInfo(info);

      if (location.state?.couponCode && items.length > 0) {
        const res = await validateCouponForCart(
          location.state.couponCode,
          items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity }))
        );
        if (res?.valid) setAppliedCoupon(res);
      }
    } catch (err) {
      pushToast({ type: 'error', title: 'Checkout load error', message: getReadableErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [profile?.id, location.state?.couponCode, items, pushToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponMsg(null);
    if (!couponCode.trim()) return;
    try {
      const res = await validateCouponForCart(
        couponCode.trim(),
        items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity }))
      );
      if (res?.valid) {
        setAppliedCoupon(res);
        setCouponMsg({ ok: true, text: `Applied ${res.code} (-${formatINR(res.discount_paise)})` });
      } else {
        setAppliedCoupon(null);
        setCouponMsg({ ok: false, text: res?.reason || 'Coupon invalid.' });
      }
    } catch (err) {
      setCouponMsg({ ok: false, text: getReadableErrorMessage(err) });
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-2xl border border-line bg-white" />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingBag}
        title="Your Cart is Empty"
        description="Add products to your cart before proceeding to checkout."
        action={
          <Link to="/shop" className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
            Browse Products
          </Link>
        }
      />
    );
  }

  const shippingCfg = storeInfo?.shipping || {};
  const codEnabled = Boolean(shippingCfg.cod_enabled);
  const hasUnavailable = items.some((i) => !i.available);
  const discountPaise = appliedCoupon?.discount_paise || 0;
  const netSubtotal = Math.max(0, subtotalSellingPaise - discountPaise);

  let estimatedShippingPaise = 0;
  if (shippingCfg.is_configured && shippingCfg.standard_shipping_paise != null) {
    const freeAt = shippingCfg.free_shipping_threshold_paise;
    estimatedShippingPaise =
      freeAt != null && netSubtotal >= freeAt ? 0 : shippingCfg.standard_shipping_paise;
  }
  if (codEnabled && shippingCfg.cod_fee_paise) {
    estimatedShippingPaise += shippingCfg.cod_fee_paise;
  }
  const estimatedTotal = netSubtotal + estimatedShippingPaise;

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      pushToast({ type: 'error', title: 'Select address', message: 'Choose or add a delivery address first.' });
      return;
    }
    if (!codEnabled || hasUnavailable) return;

    setSubmitting(true);
    try {
      const order = await placeCustomerOrder({
        addressId: selectedAddressId,
        couponCode: appliedCoupon?.code || null,
        paymentMode: 'cod',
        idempotencyKey
      });
      await refreshCart();
      pushToast({ type: 'success', title: 'Order placed', message: order.order_number });
      navigate(`/order-confirmation/${order.id}`, { replace: true });
    } catch (err) {
      pushToast({ type: 'error', title: 'Checkout failed', message: getReadableErrorMessage(err) });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">Checkout</h1>
        <p className="mt-1 text-xs text-stone-700">
          All prices, coupon rules, stock availability, and totals are calculated authoritatively on
          the server.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Step 1: Delivery Address */}
          <section className="rounded-2xl border border-line bg-white p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gold" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                  1. Delivery Address
                </h2>
              </div>
              <Link to="/account/addresses" className="text-xs font-bold text-ink underline">
                Manage Addresses
              </Link>
            </div>

            {addresses.length === 0 ? (
              <div className="rounded-xl border border-dashed border-sand-200 p-5 text-sm">
                <p className="text-stone-700">You have no saved delivery addresses.</p>
                <Link
                  to="/account/addresses"
                  className="mt-3 inline-block rounded-full bg-ink px-4 py-2 text-xs font-bold text-white"
                >
                  Add Delivery Address
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`cursor-pointer rounded-xl border p-4 text-xs transition-colors ${
                      selectedAddressId === addr.id
                        ? 'border-ink bg-sand-50 ring-1 ring-ink'
                        : 'border-line bg-white hover:bg-paper'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold uppercase text-ink">{addr.label}</span>
                      <input
                        type="radio"
                        name="deliveryAddress"
                        checked={selectedAddressId === addr.id}
                        onChange={() => setSelectedAddressId(addr.id)}
                      />
                    </div>
                    <p className="mt-1.5 font-bold text-ink">{addr.recipient_name}</p>
                    <p className="text-stone-700">{addr.phone}</p>
                    <p className="mt-1 text-stone-700">{addr.address_line_1}</p>
                    <p className="text-stone-500">
                      {addr.city}, {addr.state} — {addr.pincode}
                    </p>
                  </label>
                ))}
              </div>
            )}
          </section>

          {/* Step 2: Shipping & Payment Status */}
          <section className="rounded-2xl border border-line bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-gold" />
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                2. Shipping &amp; Payment Method
              </h2>
            </div>

            {!shippingCfg.is_configured && (
              <div className="rounded-xl border border-sand-200 bg-sand-50 p-3.5 text-xs text-ink-soft">
                Shipping fee rules are currently unconfigured in Admin Shipping Settings (courier
                integration is scheduled for Phase 5).
              </div>
            )}

            <div className="rounded-xl border border-line bg-paper p-4 text-xs space-y-2">
              <p className="font-bold text-ink">Online Payment Gateway (Phase 5)</p>
              <p className="text-stone-700">
                UPI, credit/debit cards, net banking, and wallets are deferred to Phase 5 payment
                gateway integration.
              </p>
            </div>

            {codEnabled ? (
              <div className="rounded-xl border border-ink bg-sand-50 p-4 text-xs">
                <p className="font-extrabold uppercase text-ink">
                  Cash on Delivery (COD) — Available
                </p>
                <p className="mt-1 text-stone-700">
                  Order will be recorded as pending COD fulfilment.
                  {shippingCfg.cod_fee_paise
                    ? ` COD handling fee: ${formatINR(shippingCfg.cod_fee_paise)}.`
                    : ''}
                </p>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-soft p-4 text-xs text-ink">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                <div>
                  <p className="font-bold">Payment Setup Pending</p>
                  <p className="mt-1 text-ink-soft">
                    Order submission is currently disabled because no online payment gateway is
                    connected in Phase 2 and Cash on Delivery (COD) is disabled in Admin Shipping
                    Settings.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-line bg-white p-5 space-y-4">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
              Checkout Summary ({items.length} item{items.length > 1 ? 's' : ''})
            </h2>

            <ul className="divide-y divide-line text-xs">
              {items.map((item) => (
                <li key={item.variantId} className="flex justify-between gap-2 py-2.5">
                  <div>
                    <p className="font-bold text-ink">{item.productName}</p>
                    <p className="text-stone-500">
                      {item.variantLabel} × {item.quantity}
                    </p>
                    {!item.available && (
                      <p className="font-bold text-danger">{item.unavailableReason}</p>
                    )}
                  </div>
                  <span className="font-bold text-ink">
                    {formatINR(item.unitSellingPaise * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <form onSubmit={handleApplyCoupon} className="space-y-2 border-t border-line pt-3">
              <label htmlFor="ck-coupon" className="flex items-center gap-1 text-xs font-bold text-ink-soft">
                <TicketPercent className="h-3.5 w-3.5 text-gold" />
                Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  id="ck-coupon"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold uppercase"
                />
                <button type="submit" className="rounded-xl bg-ink px-3.5 py-2 text-xs font-bold text-white">
                  Apply
                </button>
              </div>
              {couponMsg && (
                <p className={`text-xs font-semibold ${couponMsg.ok ? 'text-success' : 'text-danger'}`}>
                  {couponMsg.text}
                </p>
              )}
            </form>

            <div className="space-y-2 border-t border-line pt-3 text-sm">
              <div className="flex justify-between text-stone-700">
                <span>Items Subtotal</span>
                <span>{formatINR(subtotalSellingPaise)}</span>
              </div>
              {discountPaise > 0 && (
                <div className="flex justify-between text-success font-semibold">
                  <span>Coupon Discount</span>
                  <span>-{formatINR(discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-700">
                <span>Shipping &amp; COD</span>
                <span>
                  {shippingCfg.is_configured || codEnabled
                    ? formatINR(estimatedShippingPaise)
                    : 'Pending Config'}
                </span>
              </div>
              <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold text-ink">
                <span>Payable Total</span>
                <span>{formatINR(estimatedTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={!codEnabled || !selectedAddressId || hasUnavailable || submitting}
              onClick={handlePlaceOrder}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-white hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Lock className="h-4 w-4" />
              <span>
                {!codEnabled
                  ? 'Payment Setup Pending'
                  : submitting
                    ? 'Placing Order...'
                    : 'Place COD Order'}
              </span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
