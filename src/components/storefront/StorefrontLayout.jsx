import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useWishlist } from '../../context/WishlistContext.jsx';
import { fetchPublicStoreInfo } from '../../services/storefrontService.js';

export function StorefrontLayout() {
  const { session, profile, isAdminOrStaff } = useAuth();
  const { itemCount } = useCart();
  const { items: wishlistItems } = useWishlist();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerQuery, setHeaderQuery] = useState('');
  const [storeInfo, setStoreInfo] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    fetchPublicStoreInfo()
      .then(setStoreInfo)
      .catch(() => setStoreInfo(null));
  }, []);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const handleHeaderSearch = (e) => {
    e.preventDefault();
    const q = headerQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/shop');
  };

  const navLinks = [
    { label: 'Shop All', to: '/shop' },
    { label: 'Footwear', to: '/shop?type=footwear' },
    { label: 'Clothing', to: '/shop?type=clothing' },
    { label: 'Offers', to: '/offers' },
    { label: 'Contact', to: '/contact' }
  ];

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="flex items-center gap-2.5">
              <img
                src="/assets/brand/getit-logo-original.png"
                alt="GetIT"
                className="h-9 w-auto object-contain"
              />
              <span className="text-base font-extrabold uppercase tracking-tight text-ink">
                {storeInfo?.store_name || 'GetIT'}
              </span>
            </Link>
          </div>

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `text-xs font-bold uppercase tracking-wider transition-colors ${
                    isActive ? 'text-ink underline underline-offset-4' : 'text-ink-soft hover:text-ink'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <form onSubmit={handleHeaderSearch} className="hidden md:block">
              <div className="relative">
                <label htmlFor="header-search" className="sr-only">
                  Search products
                </label>
                <input
                  id="header-search"
                  type="search"
                  value={headerQuery}
                  onChange={(e) => setHeaderQuery(e.target.value)}
                  placeholder="Search shoes, clothes..."
                  className="h-10 w-48 rounded-full border border-line bg-white pl-4 pr-9 text-xs text-ink placeholder:text-stone-500 focus:w-60 focus:border-ink focus:outline-none transition-[width]"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-ink hover:bg-sand-100"
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {isAdminOrStaff && (
              <Link
                to="/admin"
                className="hidden items-center gap-1 rounded-full border border-line bg-sand-100 px-3 py-2 text-xs font-bold text-ink hover:bg-sand-200 sm:inline-flex"
              >
                <Shield className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistItems.length})`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink hover:bg-sand-50"
            >
              <Heart className="h-4 w-4" />
              {wishlistItems.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-extrabold text-ink">
                  {wishlistItems.length}
                </span>
              )}
            </Link>

            <Link
              to={session && profile ? '/account' : '/login'}
              aria-label={session ? 'My Account' : 'Sign In'}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs font-bold text-ink hover:bg-sand-50"
            >
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">
                {session && profile ? profile.full_name?.split(' ')[0] || 'Account' : 'Sign In'}
              </span>
            </Link>

            <Link
              to="/cart"
              aria-label={`Shopping cart (${itemCount} items)`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-xs font-bold text-white hover:bg-ink-soft"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/20 px-1.5 text-[11px] font-extrabold">
                {itemCount}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Store navigation">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-line pb-4">
              <span className="text-base font-extrabold uppercase tracking-tight">GetIT Menu</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-1.5 hover:bg-sand-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleHeaderSearch} className="mt-4">
              <div className="relative">
                <input
                  type="search"
                  value={headerQuery}
                  onChange={(e) => setHeaderQuery(e.target.value)}
                  placeholder="Search catalogue..."
                  aria-label="Search catalogue"
                  className="w-full rounded-full border border-line bg-paper py-2.5 pl-4 pr-10 text-sm"
                />
                <button type="submit" aria-label="Search" className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5">
                  <Search className="h-4 w-4" />
                </button>
              </div>
            </form>

            <nav className="mt-5 flex-1 space-y-2">
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="block rounded-xl px-3 py-2.5 text-sm font-bold uppercase tracking-wide text-ink hover:bg-sand-100"
                >
                  {item.label}
                </Link>
              ))}
              <Link to="/wishlist" className="block rounded-xl px-3 py-2.5 text-sm font-bold text-ink-soft hover:bg-sand-100">
                Wishlist ({wishlistItems.length})
              </Link>
              <Link to={session ? '/account' : '/login'} className="block rounded-xl px-3 py-2.5 text-sm font-bold text-ink-soft hover:bg-sand-100">
                {session ? 'My Account & Orders' : 'Customer Sign In'}
              </Link>
              {isAdminOrStaff && (
                <Link to="/admin" className="block rounded-xl bg-sand-100 px-3 py-2.5 text-sm font-bold text-ink">
                  Open Admin Panel
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <Outlet />
      </main>

      <footer className="mt-12 border-t border-line bg-sand-50/80">
        <div className="mx-auto grid max-w-[1440px] gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-10">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/brand/getit-logo-original.png"
                alt="GetIT"
                className="h-9 w-auto object-contain"
              />
              <span className="text-base font-extrabold uppercase tracking-tight text-ink">
                {storeInfo?.store_name || 'GetIT'}
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-stone-700">
              Curated footwear and clothing storefront for India. Designed for movement, training,
              and everyday retail.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">Shop</h3>
            <ul className="mt-3 space-y-2 text-xs text-stone-700">
              <li><Link to="/shop" className="hover:underline">All Products</Link></li>
              <li><Link to="/shop?type=footwear" className="hover:underline">Footwear</Link></li>
              <li><Link to="/shop?type=clothing" className="hover:underline">Clothing</Link></li>
              <li><Link to="/offers" className="hover:underline">Offers & Coupons</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">Account & Help</h3>
            <ul className="mt-3 space-y-2 text-xs text-stone-700">
              <li><Link to="/account" className="hover:underline">My Account</Link></li>
              <li><Link to="/account/orders" className="hover:underline">Order History & Tracking</Link></li>
              <li><Link to="/wishlist" className="hover:underline">Saved Wishlist</Link></li>
              <li><Link to="/contact" className="hover:underline">Customer Support</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-ink">Support & Policies</h3>
            <div className="mt-3 space-y-1.5 text-xs text-stone-700">
              <p>
                Email:{' '}
                {storeInfo?.support_email ? (
                  <a href={`mailto:${storeInfo.support_email}`} className="font-semibold underline">
                    {storeInfo.support_email}
                  </a>
                ) : (
                  <span className="text-stone-500">Pending configuration</span>
                )}
              </p>
              <p>
                Phone:{' '}
                {storeInfo?.support_phone ? (
                  <span className="font-semibold">{storeInfo.support_phone}</span>
                ) : (
                  <span className="text-stone-500">Pending configuration</span>
                )}
              </p>
              <ul className="space-y-1.5 pt-2">
                <li><Link to="/shipping-policy" className="hover:underline">Shipping Policy</Link></li>
                <li><Link to="/returns-policy" className="hover:underline">Returns & Exchanges</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-line bg-paper">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-stone-500 sm:px-6 lg:px-10">
            <p>© {new Date().getFullYear()} {storeInfo?.store_name || 'GetIT'}. India.</p>
            <div className="flex flex-wrap gap-4">
              <Link to="/privacy-policy" className="hover:underline">Privacy Policy</Link>
              <Link to="/terms" className="hover:underline">Terms of Service</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
