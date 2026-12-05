import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Trash2, TicketPercent, AlertTriangle } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { validateCouponForCart } from '../../services/storefrontService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { formatINR } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { ConfirmDialog } from '../../components/common/ConfirmDialog.jsx';

export function CartPage() {
  const { session } = useAuth();
  const { items, subtotalSellingPaise, subtotalMrpPaise, loading, updateQuantity, removeItem, clearCart } =
    useCart();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const hasUnavailable = items.some((i) => !i.available);
  const couponDiscount = appliedCoupon?.discount_paise || 0;
  const estimatedTotal = Math.max(0, subtotalSellingPaise - couponDiscount);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError(null);
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const payload = items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity }));
      const res = await validateCouponForCart(couponInput.trim(), payload);
      if (!res?.valid) {
        setAppliedCoupon(null);
        setCouponError(res?.reason || 'Coupon is not applicable.');
      } else {
        setAppliedCoupon(res);
        pushToast({ type: 'success', title: 'Coupon applied', message: res.code });
      }
    } catch (err) {
      setCouponError(getReadableErrorMessage(err));
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleProceedToCheckout = () => {
    const state = appliedCoupon ? { couponCode: appliedCoupon.code } : undefined;
    if (!session) {
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout', { state });
  };

  if (loading && items.length === 0) {
    return <div className="h-64 animate-pulse rounded-2xl border border-line bg-white" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
        <div>
          <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">Shopping Cart</h1>
          <p className="mt-1 text-xs text-stone-700">
            Prices and stock are revalidated live from Supabase.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="text-xs font-bold text-danger hover:underline"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title="Your Cart is Empty"
          description="Browse footwear and clothing in our catalogue to add items."
          action={
            <Link to="/shop" className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
              Continue Shopping
            </Link>
          }
        />
      ) : (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {items.map((item) => {
              const imgUrl = item.image
                ? getPublicStorageUrl(item.image.storage_bucket, item.image.storage_path)
                : null;
              return (
                <div
                  key={item.variantId}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-line bg-sand-50">
                      {imgUrl ? (
                        <img src={imgUrl} alt={item.productName} className="h-full w-full object-contain p-1" />
                      ) : (
                        <ShoppingBag className="h-6 w-6 text-stone-500" />
                      )}
                    </div>
                    <div>
                      <p className="text-[11px] font-bold uppercase text-stone-500">{item.brandName}</p>
                      <Link to={item.productSlug ? `/products/${item.productSlug}` : '/shop'} className="text-sm font-extrabold text-ink hover:underline">
                        {item.productName}
                      </Link>
                      <p className="text-xs text-stone-700">
                        {item.variantLabel} • SKU: {item.sku}
                      </p>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-sm font-extrabold text-ink">{formatINR(item.unitSellingPaise)}</span>
                        {item.unitMrpPaise > item.unitSellingPaise && (
                          <span className="text-xs text-stone-500 line-through">
                            {formatINR(item.unitMrpPaise)}
                          </span>
                        )}
                      </div>
                      {!item.available && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-danger">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {item.unavailableReason}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded-full border border-line bg-paper">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="h-9 w-9 font-bold disabled:opacity-30"
                      >
                        −
                      </button>
                      <span className="w-7 text-center text-xs font-extrabold">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={item.quantity >= Math.min(20, item.availableQuantity || 20)}
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        className="h-9 w-9 font-bold disabled:opacity-30"
                      >
                        +
                      </button>
                    </div>
                    <p className="w-24 text-right text-sm font-extrabold text-ink">
                      {formatINR(item.unitSellingPaise * item.quantity)}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={`Remove ${item.productName}`}
                      className="rounded-lg p-2 text-stone-500 hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-line bg-white p-5 space-y-4">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                Order Summary
              </h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label htmlFor="cart-coupon" className="flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                  <TicketPercent className="h-3.5 w-3.5 text-gold" />
                  Apply Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-coupon"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="flex-1 rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold uppercase"
                  />
                  <button
                    type="submit"
                    disabled={checkingCoupon}
                    className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white"
                  >
                    {checkingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                {couponError && <p role="alert" className="text-xs font-medium text-danger">{couponError}</p>}
                {appliedCoupon && (
                  <p className="text-xs font-bold text-success">
                    Applied {appliedCoupon.code}: -{formatINR(appliedCoupon.discount_paise)}
                  </p>
                )}
              </form>

              <div className="space-y-2 border-t border-line pt-4 text-sm">
                <div className="flex justify-between text-stone-700">
                  <span>Total MRP</span>
                  <span>{formatINR(subtotalMrpPaise)}</span>
                </div>
                <div className="flex justify-between text-stone-700">
                  <span>Selling Subtotal</span>
                  <span>{formatINR(subtotalSellingPaise)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between font-semibold text-success">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span>-{formatINR(couponDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-line pt-3 text-base font-extrabold text-ink">
                  <span>Estimated Total</span>
                  <span>{formatINR(estimatedTotal)}</span>
                </div>
                <p className="text-[11px] text-stone-500">
                  Final shipping and payment method eligibility are verified server-side at checkout.
                </p>
              </div>

              <button
                type="button"
                disabled={hasUnavailable}
                onClick={handleProceedToCheckout}
                className="w-full rounded-full bg-ink px-6 py-3 text-sm font-bold text-white hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-45"
              >
                {session ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              </button>
            </div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={async () => {
          await clearCart();
          setConfirmClear(false);
        }}
        title="Clear Cart"
        message="Remove all items from your shopping cart?"
        confirmLabel="Clear Cart"
        danger
      />
    </div>
  );
}
