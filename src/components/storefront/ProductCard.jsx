import { Link, useNavigate } from 'react-router-dom';
import { Heart, Package } from 'lucide-react';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { calcDiscountPercent, formatINR } from '../../lib/money.js';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { pushToast } = useToast();
  const navigate = useNavigate();

  const images = product.product_images || [];
  const primaryImage = images[0];
  const imageUrl = primaryImage
    ? getPublicStorageUrl(primaryImage.storage_bucket, primaryImage.storage_path)
    : null;

  const effectivePrice = product.sale_price_paise ?? product.selling_price_paise;
  const discountPct = calcDiscountPercent(product.mrp_paise, effectivePrice);
  const outOfStock = product.in_stock === false;
  const wishlisted = isWishlisted(product.id);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await toggleWishlist(product.id);
      if (res?.requiresAuth) {
        pushToast({
          type: 'info',
          title: 'Sign in required',
          message: 'Sign in to save items to your private wishlist.'
        });
        navigate('/login', { state: { from: `/products/${product.slug}` } });
        return;
      }
      pushToast({
        type: 'success',
        title: res.added ? 'Saved to wishlist' : 'Removed from wishlist',
        message: product.name
      });
    } catch (err) {
      pushToast({ type: 'error', title: 'Wishlist error', message: getReadableErrorMessage(err) });
    }
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[14px] border border-line bg-white transition-shadow hover:shadow-[0_6px_24px_rgba(23,22,19,0.06)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand-50 p-3">
        <Link
          to={`/products/${product.slug}`}
          className="flex h-full w-full items-center justify-center focus-visible:outline-none"
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={primaryImage.alt_text || product.name}
              loading="lazy"
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1.5 text-stone-500">
              <Package className="h-8 w-8" aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                {product.brands?.name || 'GetIT'}
              </span>
            </div>
          )}
        </Link>

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {outOfStock ? (
            <span className="rounded-full bg-danger-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-danger">
              Out of Stock
            </span>
          ) : discountPct > 0 ? (
            <span className="rounded-full bg-ink px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              {discountPct}% Off
            </span>
          ) : product.is_featured ? (
            <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">
              Featured
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
            wishlisted
              ? 'border-ink bg-ink text-white'
              : 'border-line bg-white/90 text-ink hover:bg-sand-100'
          }`}
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            {product.brands?.name || 'GetIT'} • {product.categories?.name || product.product_type}
          </p>
          <Link to={`/products/${product.slug}`} className="mt-1 block">
            <h3 className="line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:underline">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2 border-t border-line/70 pt-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-base font-extrabold text-ink">{formatINR(effectivePrice)}</span>
            {product.mrp_paise > effectivePrice && (
              <span className="text-xs text-stone-500 line-through">
                {formatINR(product.mrp_paise)}
              </span>
            )}
          </div>
          <Link
            to={`/products/${product.slug}`}
            className="rounded-full border border-line px-3 py-1 text-xs font-bold text-ink hover:bg-sand-100"
          >
            Select
          </Link>
        </div>
      </div>
    </article>
  );
}
