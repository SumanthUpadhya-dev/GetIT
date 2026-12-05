import { Link } from 'react-router-dom';
import { Heart, Lock, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { formatINR } from '../../lib/money.js';
import { EmptyState } from '../../components/common/EmptyState.jsx';

export function WishlistPage() {
  const { session, profile } = useAuth();
  const { items, loading, toggleWishlist } = useWishlist();

  if (!session || !profile) {
    return (
      <EmptyState
        icon={Lock}
        title="Sign In to View Your Wishlist"
        description="Wishlists are private to your GetIT account. Public wishlist link sharing is pending owner privacy confirmation."
        action={
          <Link to="/login" state={{ from: '/wishlist' }} className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
            Sign In
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">
          Saved Wishlist
        </h1>
        <p className="mt-1 text-xs text-stone-700">
          Private to your account. Select a size on the product page to move items into your cart.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-64 animate-pulse rounded-2xl border border-line bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your Wishlist is Empty"
          description="Tap the heart icon on any shoe or clothing item to save it here."
          action={
            <Link to="/shop" className="rounded-full bg-ink px-6 py-2.5 text-xs font-bold text-white">
              Browse Catalogue
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {items.map((w) => {
            const p = w.products;
            if (!p) return null;
            const imgs = [...(p.product_images || [])].sort(
              (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
            );
            const imgUrl = imgs[0]
              ? getPublicStorageUrl(imgs[0].storage_bucket, imgs[0].storage_path)
              : null;
            const price = p.sale_price_paise ?? p.selling_price_paise;
            return (
              <div key={w.id} className="flex flex-col justify-between overflow-hidden rounded-2xl border border-line bg-white p-4">
                <div>
                  <Link to={`/products/${p.slug}`} className="block aspect-[4/3] overflow-hidden rounded-xl bg-sand-50 p-2">
                    {imgUrl && <img src={imgUrl} alt={p.name} className="h-full w-full object-contain" />}
                  </Link>
                  <p className="mt-3 text-[11px] font-bold uppercase text-stone-500">{p.brands?.name}</p>
                  <Link to={`/products/${p.slug}`} className="mt-0.5 block text-sm font-bold text-ink hover:underline">
                    {p.name}
                  </Link>
                  <p className="mt-1 text-sm font-extrabold text-ink">{formatINR(price)}</p>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <Link
                    to={`/products/${p.slug}`}
                    className="flex-1 rounded-full bg-ink px-3 py-2 text-center text-xs font-bold text-white"
                  >
                    Select Size
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(p.id)}
                    aria-label={`Remove ${p.name} from wishlist`}
                    className="rounded-full border border-line p-2 text-stone-500 hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
