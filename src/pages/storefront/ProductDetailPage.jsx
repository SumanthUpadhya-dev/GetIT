import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, Package, ShoppingBag, Star, ShieldCheck, Info } from 'lucide-react';
import {
  fetchProductBySlug,
  submitProductReview
} from '../../services/storefrontService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { calcDiscountPercent, formatINR } from '../../lib/money.js';
import { formatDate } from '../../lib/formatters.js';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ProductCard } from '../../components/storefront/ProductCard.jsx';
import { FormField, inputClassName } from '../../components/common/FormField.jsx';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { session, profile } = useAuth();
  const { addItem } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { pushToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVariantId, setSelectedVariantId] = useState(null);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const scrolledSlugRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProductBySlug(slug);
      setProduct(data);
      if (data) {
        const firstInStock =
          data.product_variants.find((v) => v.in_stock) || data.product_variants[0] || null;
        setSelectedVariantId(firstInStock?.id || null);
        setSelectedImageId(data.product_images?.[0]?.id || null);
      }
    } catch (err) {
      setError(getReadableErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [slug]);

  useEffect(() => {
    if (!loading && product && scrolledSlugRef.current !== slug) {
      scrolledSlugRef.current = slug;
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
  }, [loading, product, slug]);

  useEffect(() => {
    load();
    setQuantity(1);
  }, [load]);

  const selectedVariant = useMemo(
    () => (product?.product_variants || []).find((v) => v.id === selectedVariantId) || null,
    [product, selectedVariantId]
  );

  // Switch gallery focus when a variant has specific imagery
  useEffect(() => {
    if (!product || !selectedVariantId) return;
    const variantImg = product.product_images?.find((img) => img.variant_id === selectedVariantId);
    if (variantImg) setSelectedImageId(variantImg.id);
  }, [product, selectedVariantId]);

  const activeImage = useMemo(() => {
    if (!product?.product_images?.length) return null;
    return (
      product.product_images.find((img) => img.id === selectedImageId) || product.product_images[0]
    );
  }, [product, selectedImageId]);

  const approvedReviews = useMemo(
    () => (product?.reviews || []).filter((r) => r.status === 'approved'),
    [product]
  );

  const avgRating = useMemo(() => {
    if (approvedReviews.length === 0) return null;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / approvedReviews.length).toFixed(1);
  }, [approvedReviews]);

  if (loading) {
    return (
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-3xl bg-sand-100" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 animate-pulse rounded-xl bg-sand-100" />
          <div className="h-24 animate-pulse rounded-xl bg-sand-100" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-6 text-sm text-danger">
        {error}
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h1 className="text-xl font-extrabold uppercase">Product Not Found</h1>
        <p className="mt-2 text-sm text-stone-700">This item may be archived or unpublished.</p>
        <Link to="/shop" className="mt-5 inline-block rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-white">
          Back to Shop
        </Link>
      </div>
    );
  }

  const mrpPaise = selectedVariant?.mrp_paise ?? product.mrp_paise;
  const sellingPaise =
    selectedVariant?.sale_price_paise ??
    selectedVariant?.selling_price_paise ??
    product.sale_price_paise ??
    product.selling_price_paise;
  const discountPct = calcDiscountPercent(mrpPaise, sellingPaise);
  const maxOrderQty = Math.min(10, selectedVariant?.available_quantity || 0);
  const wishlisted = isWishlisted(product.id);

  const handleAddToCart = async () => {
    if (!selectedVariant) {
      pushToast({ type: 'error', title: 'Select a variant', message: 'Choose a size/option first.' });
      return;
    }
    if (!selectedVariant.in_stock) {
      pushToast({ type: 'error', title: 'Out of stock', message: 'This variant is currently unavailable.' });
      return;
    }
    setAdding(true);
    try {
      await addItem(selectedVariant.id, quantity);
      pushToast({
        type: 'success',
        title: 'Added to cart',
        message: `${product.name} (${selectedVariant.variant_label})`
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Cart error', message: getReadableErrorMessage(err) });
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async () => {
    try {
      const res = await toggleWishlist(product.id, selectedVariant?.id || null);
      if (res?.requiresAuth) {
        pushToast({ type: 'info', title: 'Sign in required', message: 'Sign in to manage your wishlist.' });
        navigate('/login', { state: { from: `/products/${product.slug}` } });
        return;
      }
      pushToast({
        type: 'success',
        title: res.added ? 'Saved to wishlist' : 'Removed from wishlist'
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Wishlist error', message: getReadableErrorMessage(err) });
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!session || !profile) {
      navigate('/login', { state: { from: `/products/${product.slug}` } });
      return;
    }
    setSubmittingReview(true);
    try {
      await submitProductReview({
        productId: product.id,
        customerId: profile.id,
        rating: reviewRating,
        title: reviewTitle,
        body: reviewBody
      });
      pushToast({
        type: 'success',
        title: 'Review submitted',
        message: 'Your review is pending moderation before public display.'
      });
      setReviewTitle('');
      setReviewBody('');
      load();
    } catch (err) {
      pushToast({ type: 'error', title: 'Review failed', message: getReadableErrorMessage(err) });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-12">
      <nav aria-label="Breadcrumb" className="text-xs text-stone-500">
        <Link to="/" className="hover:underline">Home</Link> /{' '}
        <Link to="/shop" className="hover:underline">Shop</Link> /{' '}
        {product.categories && (
          <>
            <Link to={`/categories/${product.categories.slug}`} className="hover:underline">
              {product.categories.name}
            </Link>{' '}
            /{' '}
          </>
        )}
        <span className="font-semibold text-ink">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Left: Product Gallery */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[24px] border border-line bg-sand-50 p-6">
            {activeImage ? (
              <img
                src={getPublicStorageUrl(activeImage.storage_bucket, activeImage.storage_path)}
                alt={activeImage.alt_text || product.name}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-stone-500">
                <Package className="h-14 w-14" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  {product.brands?.name || 'GetIT'} Product Image Pending
                </span>
              </div>
            )}
          </div>

          {product.product_images?.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {product.product_images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageId(img.id)}
                  className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border bg-white p-1.5 ${
                    activeImage?.id === img.id ? 'border-ink ring-2 ring-ink/20' : 'border-line'
                  }`}
                >
                  <img
                    src={getPublicStorageUrl(img.storage_bucket, img.storage_path)}
                    alt={img.alt_text || product.name}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info, Variants & Purchase Action */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500">
              {product.brands && (
                <Link to={`/brands/${product.brands.slug}`} className="text-ink hover:underline">
                  {product.brands.name}
                </Link>
              )}
              <span>•</span>
              <span>{product.product_type}</span>
              {selectedVariant && (
                <>
                  <span>•</span>
                  <span>SKU: {selectedVariant.sku}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 text-3xl font-extrabold uppercase tracking-tight text-ink">
              {product.name}
            </h1>

            {avgRating && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                <Star className="h-4 w-4 fill-gold text-gold" />
                <span>{avgRating}</span>
                <span className="text-stone-500">({approvedReviews.length} reviews)</span>
              </div>
            )}
          </div>

          {/* Authoritative INR Price Block */}
          <div className="rounded-2xl border border-line bg-white p-4">
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-ink">{formatINR(sellingPaise)}</span>
              {mrpPaise > sellingPaise && (
                <>
                  <span className="text-sm text-stone-500 line-through">
                    MRP {formatINR(mrpPaise)}
                  </span>
                  <span className="rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold text-white">
                    {discountPct}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="mt-1.5 text-xs text-stone-500">
              Authoritative catalogue price in INR. Applicable GST invoice rules are configured in
              Admin Tax Settings.
            </p>
          </div>

          {/* Variant / Size Selection */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-ink">
                Select {product.product_type === 'footwear' ? 'Footwear Size / Option' : 'Size / Option'}
              </h2>
              {selectedVariant && (
                <span
                  className={`text-xs font-bold ${
                    selectedVariant.in_stock ? 'text-success' : 'text-danger'
                  }`}
                >
                  {selectedVariant.in_stock
                    ? `${selectedVariant.available_quantity} in stock`
                    : 'Out of stock'}
                </span>
              )}
            </div>

            {product.product_variants.length === 0 ? (
              <p className="text-xs text-danger">No active variants configured for this product.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {product.product_variants.map((v) => {
                  const selected = v.id === selectedVariantId;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={!v.in_stock}
                      onClick={() => {
                        setSelectedVariantId(v.id);
                        setQuantity(1);
                      }}
                      className={`min-h-[42px] rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-ink bg-ink text-white'
                          : v.in_stock
                            ? 'border-line bg-white text-ink hover:border-ink'
                            : 'cursor-not-allowed border-line bg-sand-50 text-stone-500 line-through opacity-60'
                      }`}
                    >
                      {v.variant_label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quantity + Add to Cart */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-line bg-white">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-11 w-11 text-base font-bold disabled:opacity-30"
              >
                −
              </button>
              <span className="w-8 text-center text-sm font-extrabold">{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={quantity >= maxOrderQty}
                onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                className="h-11 w-11 text-base font-bold disabled:opacity-30"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={adding || !selectedVariant?.in_stock}
              onClick={handleAddToCart}
              className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-6 text-sm font-bold text-white hover:bg-ink-soft disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {!selectedVariant?.in_stock
                  ? 'Unavailable'
                  : adding
                    ? 'Adding...'
                    : 'Add to Cart'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleWishlist}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`inline-flex h-12 w-12 items-center justify-center rounded-full border ${
                wishlisted ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-sand-50'
              }`}
            >
              <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {product.description && (
            <div className="rounded-2xl border border-line bg-white p-4 text-sm leading-relaxed text-ink-soft">
              <h2 className="mb-1 text-xs font-extrabold uppercase tracking-wider text-ink">
                Product Details
              </h2>
              <p>{product.description}</p>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-2xl border border-sand-200 bg-sand-50 p-3.5 text-xs text-stone-700">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
            <span>
              Stock and pricing are revalidated live from Supabase before checkout. 3D viewing and AI
              sizing guides are deferred until dedicated assets are approved.
            </span>
          </div>
        </div>
      </div>

      {/* Customer Reviews */}
      <section className="rounded-3xl border border-line bg-white p-6 sm:p-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="text-lg font-extrabold uppercase tracking-tight text-ink">
              Customer Reviews ({approvedReviews.length})
            </h2>
            {approvedReviews.length === 0 ? (
              <p className="mt-3 text-sm text-stone-500">
                No published reviews yet for this product.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {approvedReviews.map((rev) => (
                  <li key={rev.id} className="rounded-2xl border border-line bg-paper p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-gold">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-stone-500">{formatDate(rev.created_at)}</span>
                    </div>
                    {rev.title && <p className="mt-1.5 text-sm font-bold text-ink">{rev.title}</p>}
                    <p className="mt-1 text-sm text-ink-soft">{rev.body}</p>
                    <p className="mt-2 text-xs font-semibold text-stone-500">
                      — {rev.profiles?.full_name || 'Verified Customer'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5">
            <form onSubmit={handleReviewSubmit} className="space-y-4 rounded-2xl border border-line bg-sand-50/70 p-5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink">
                Write a Review
              </h3>
              <p className="flex items-center gap-1.5 text-xs text-stone-700">
                <Info className="h-3.5 w-3.5" />
                Reviews are saved as pending moderation before public display.
              </p>
              <FormField id="rev-rating" label="Rating">
                <select
                  id="rev-rating"
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className={inputClassName}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField id="rev-title" label="Headline" required>
                <input
                  id="rev-title"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summary of fit or comfort"
                  className={inputClassName}
                />
              </FormField>
              <FormField id="rev-body" label="Review" required>
                <textarea
                  id="rev-body"
                  required
                  rows={3}
                  value={reviewBody}
                  onChange={(e) => setReviewBody(e.target.value)}
                  className={inputClassName}
                />
              </FormField>
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-white hover:bg-ink-soft disabled:opacity-50"
              >
                {session ? (submittingReview ? 'Submitting...' : 'Submit Review') : 'Sign In to Review'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Deterministic Related Products */}
      {product.relatedProducts?.length > 0 && (
        <section>
          <h2 className="mb-5 text-xl font-extrabold uppercase tracking-tight text-ink">
            More from this Category &amp; Brand
          </h2>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {product.relatedProducts.map((rp) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
