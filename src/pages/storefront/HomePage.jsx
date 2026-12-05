import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, ShieldCheck, TicketPercent, Truck, RotateCcw } from 'lucide-react';
import { fetchHomepageData } from '../../services/storefrontService.js';
import { getPublicStorageUrl } from '../../services/storageService.js';
import { ProductCard } from '../../components/storefront/ProductCard.jsx';
import { getReadableErrorMessage } from '../../lib/errors.js';
import { formatINR } from '../../lib/money.js';

export function HomePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    fetchHomepageData()
      .then(setData)
      .catch((err) => setError(getReadableErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/shop');
  };

  const primaryBanner = data?.banners?.[0] || null;
  const heroImageUrl = primaryBanner?.storage_path
    ? getPublicStorageUrl(primaryBanner.storage_bucket, primaryBanner.storage_path)
    : null;

  const topCategories = (data?.categories || []).filter((c) => !c.parent_id).slice(0, 6);
  const brands = data?.brands || [];
  const featured = data?.featuredProducts || [];
  const newArrivals = data?.newArrivals || [];
  const activeOffers = data?.activeOffers || [];

  return (
    <div className="space-y-12">
      {/* Announcement strip only when active coupons exist */}
      {activeOffers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sand-200 bg-sand-50 px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-ink">
            <TicketPercent className="h-4 w-4 text-gold" aria-hidden="true" />
            <span>
              Active Offer: Use code <strong className="font-extrabold">{activeOffers[0].code}</strong> —{' '}
              {activeOffers[0].discount_type === 'percentage'
                ? `${activeOffers[0].discount_value}% off`
                : `${formatINR(activeOffers[0].discount_value)} off`}
            </span>
          </div>
          <Link to="/offers" className="font-bold text-ink underline">
            View all offers
          </Link>
        </div>
      )}

      {/* Hero Section */}
      <section className="overflow-hidden rounded-[28px] border border-sand-200 bg-sand-100 p-6 sm:p-10 lg:p-14">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-block rounded-full bg-white px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-ink">
              GetIT India Storefront
            </span>

            <h1 className="text-4xl font-extrabold uppercase leading-[0.96] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              {primaryBanner?.title || (
                <>
                  Footwear &amp; Clothing
                  <br />
                  For Movement
                  <br />
                  And Everyday Style
                </>
              )}
            </h1>

            <p className="max-w-lg text-sm leading-relaxed text-ink-soft sm:text-base">
              {primaryBanner?.subtitle ||
                'Discover sports shoes, sneakers, athletic trainers, formal footwear, and everyday clothing curated from trusted brands.'}
            </p>

            {/* Hero Pill Search */}
            <form onSubmit={handleHeroSearch} className="max-w-xl">
              <label htmlFor="hero-search" className="sr-only">
                Search by product, brand, or category
              </label>
              <div className="flex items-center rounded-full border border-sand-200 bg-white p-1.5 shadow-sm focus-within:border-ink">
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by shoe, brand, or clothing..."
                  className="w-full bg-transparent px-4 py-2 text-sm text-ink placeholder:text-stone-500 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Search catalogue"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink text-white hover:bg-ink-soft"
                >
                  <Search className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Real Category Shortcut Chips */}
            {topCategories.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {topCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/categories/${cat.slug}`}
                    className="rounded-full border border-sand-200 bg-white/85 px-4 py-2 text-xs font-bold text-ink transition-colors hover:bg-ink hover:text-white"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={primaryBanner?.cta_url || '/shop'}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm font-bold text-white hover:bg-ink-soft"
              >
                <span>{primaryBanner?.cta_label || 'Shop Catalogue'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/shop?type=footwear"
                className="inline-flex items-center rounded-full border border-ink/20 bg-white px-5 py-3 text-sm font-bold text-ink hover:bg-sand-50"
              >
                Explore Footwear
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            {heroImageUrl ? (
              <div className="overflow-hidden rounded-[20px] border border-sand-200 bg-white">
                <img
                  src={heroImageUrl}
                  alt={primaryBanner.alt_text || primaryBanner.title}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            ) : (
              <div className="flex aspect-[4/3] flex-col justify-between rounded-[20px] border border-sand-200 bg-white p-6">
                <img
                  src="/assets/brand/getit-logo-original.png"
                  alt="GetIT Emblem"
                  className="mx-auto my-auto h-36 w-auto object-contain"
                />
                <div className="grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-[11px] font-bold text-ink-soft">
                  <div>
                    <ShieldCheck className="mx-auto mb-1 h-4 w-4 text-gold" />
                    Verified Catalogue
                  </div>
                  <div>
                    <Truck className="mx-auto mb-1 h-4 w-4 text-gold" />
                    Pan-India Scope
                  </div>
                  <div>
                    <RotateCcw className="mx-auto mb-1 h-4 w-4 text-gold" />
                    Transparent Pricing
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {error && (
        <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-5 text-sm text-danger">
          <p className="font-bold">Storefront database policies pending setup</p>
          <p className="mt-1">
            {error} — Ensure <code>supabase_phase2_storefront.sql</code> has been executed in
            Supabase SQL Editor.
          </p>
        </div>
      )}

      {/* Featured Products (only shown if admin marked featured items) */}
      {featured.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
                Featured Picks
              </h2>
              <p className="text-sm text-stone-700">Highlighted selections from our active catalogue</p>
            </div>
            <Link to="/shop" className="text-xs font-bold uppercase tracking-wider text-ink underline">
              View All
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* New Arrivals (date-sorted query from active products) */}
      <section>
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
              New Arrivals
            </h2>
            <p className="text-sm text-stone-700">Latest footwear and clothing added to GetIT</p>
          </div>
          <Link to="/shop?sort=newest" className="text-xs font-bold uppercase tracking-wider text-ink underline">
            Browse All
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-[14px] border border-line bg-white" />
            ))}
          </div>
        ) : newArrivals.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-sand-200 bg-white p-8 text-center text-sm text-stone-700">
            No active products published yet. Publish products in the Admin Panel or run{' '}
            <code>supabase_phase2_storefront.sql</code> to enable public catalogue access.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Categories / Collections */}
      {topCategories.length > 0 && (
        <section>
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold uppercase tracking-tight text-ink">
                Collections
              </h2>
              <p className="text-sm text-stone-700">Explore by activity and wardrobe category</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {topCategories.slice(0, 4).map((cat) => {
              const catImg = cat.image_path
                ? getPublicStorageUrl(cat.image_bucket || 'category-images', cat.image_path)
                : null;
              return (
                <Link
                  key={cat.id}
                  to={`/categories/${cat.slug}`}
                  className="group overflow-hidden rounded-[20px] border border-line bg-white transition-shadow hover:shadow-md"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-sand-100">
                    {catImg ? (
                      <img
                        src={catImg}
                        alt={cat.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-2xl font-extrabold uppercase tracking-tight text-ink/30">
                        {cat.name}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-base font-extrabold uppercase tracking-tight text-ink">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-stone-700">{cat.description}</p>
                    )}
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-ink group-hover:underline">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Brand Discovery */}
      {brands.length > 0 && (
        <section className="rounded-[24px] border border-line bg-white p-6 sm:p-8">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold uppercase tracking-tight text-ink">
                Shop by Brand
              </h2>
              <p className="text-xs text-stone-700">Active footwear and clothing brands on GetIT</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {brands.map((brand) => {
              const logoUrl = brand.logo_path
                ? getPublicStorageUrl(brand.logo_bucket || 'brand-assets', brand.logo_path)
                : null;
              return (
                <Link
                  key={brand.id}
                  to={`/brands/${brand.slug}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper p-4 transition-colors hover:border-ink hover:bg-sand-50"
                >
                  <div className="flex items-center gap-3">
                    {logoUrl && (
                      <img src={logoUrl} alt={brand.name} className="h-8 w-8 object-contain" />
                    )}
                    <span className="text-sm font-extrabold uppercase tracking-tight text-ink">
                      {brand.name}
                    </span>
                  </div>
                  <ArrowRight className="h-4 w-4 text-stone-500" />
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
