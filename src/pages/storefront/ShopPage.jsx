import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Filter, Package, Search, X } from 'lucide-react';
import { fetchStorefrontFilters, listStorefrontProducts } from '../../services/storefrontService.js';
import { ProductCard } from '../../components/storefront/ProductCard.jsx';
import { EmptyState } from '../../components/common/EmptyState.jsx';
import { rupeesToPaise } from '../../lib/money.js';
import { getReadableErrorMessage } from '../../lib/errors.js';

export function ShopPage({ mode = 'shop' }) {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const productType = searchParams.get('type') || 'all';
  const categoryParam = mode === 'category' ? slug : searchParams.get('category') || '';
  const brandParam = mode === 'brand' ? slug : searchParams.get('brand') || '';
  const sortBy = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('min') || '';
  const maxPrice = searchParams.get('max') || '';
  const inStockOnly = searchParams.get('stock') === '1';
  const attrIdsParam = searchParams.get('attrs') || '';
  const selectedAttrIds = useMemo(
    () => (attrIdsParam ? attrIdsParam.split(',').filter(Boolean) : []),
    [attrIdsParam]
  );
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const [searchInput, setSearchInput] = useState(q);
  const [filtersMeta, setFiltersMeta] = useState({ brands: [], categories: [], attributes: [] });
  const [rows, setRows] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  useEffect(() => {
    fetchStorefrontFilters().then(setFiltersMeta).catch(() => {});
  }, []);

  const updateParam = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([k, v]) => {
        if (v === null || v === undefined || v === '' || v === 'all' || v === false) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      });
      if (!('page' in updates)) next.delete('page');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  // Debounce search input into URL param
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== q.trim()) {
        updateParam({ q: searchInput.trim() });
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, q, updateParam]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    let minPaise = null;
    let maxPaise = null;
    try {
      if (minPrice) minPaise = rupeesToPaise(minPrice);
      if (maxPrice) maxPaise = rupeesToPaise(maxPrice);
    } catch {
      // Ignore invalid URL price strings gracefully.
    }

    listStorefrontProducts({
      search: q,
      categorySlug: categoryParam,
      brandSlug: brandParam,
      productType,
      minPricePaise: minPaise,
      maxPricePaise: maxPaise,
      inStockOnly,
      attributeValueIds: selectedAttrIds,
      sortBy,
      page,
      pageSize: 12
    })
      .then((res) => {
        if (cancelled) return;
        setRows(res.rows);
        setCount(res.count);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(getReadableErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [q, categoryParam, brandParam, productType, minPrice, maxPrice, inStockOnly, selectedAttrIds, sortBy, page]);

  const activeCategory = filtersMeta.categories.find((c) => c.slug === categoryParam);
  const activeBrand = filtersMeta.brands.find((b) => b.slug === brandParam);

  const pageTitle =
    mode === 'category'
      ? activeCategory?.name || slug?.replace(/-/g, ' ')
      : mode === 'brand'
        ? activeBrand?.name || slug?.replace(/-/g, ' ')
        : mode === 'search'
          ? q
            ? `Search: "${q}"`
            : 'Search Catalogue'
          : productType === 'footwear'
            ? 'Footwear'
            : productType === 'clothing'
              ? 'Clothing'
              : 'All Products';

  const visibleAttributes = filtersMeta.attributes.filter(
    (attr) => productType === 'all' || attr.applies_to === 'all' || attr.applies_to === productType
  );

  const toggleAttrFilter = (id) => {
    const next = selectedAttrIds.includes(id)
      ? selectedAttrIds.filter((x) => x !== id)
      : [...selectedAttrIds, id];
    updateParam({ attrs: next.join(',') });
  };

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const renderFiltersPanel = () => (
    <div className="space-y-6 text-sm">
      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink">Product Type</h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: 'all', label: 'All' },
            { value: 'footwear', label: 'Footwear' },
            { value: 'clothing', label: 'Clothing' }
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => updateParam({ type: opt.value })}
              className={`rounded-full border px-3 py-1.5 text-xs font-bold ${
                productType === opt.value
                  ? 'border-ink bg-ink text-white'
                  : 'border-line bg-white text-ink-soft hover:bg-sand-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {mode !== 'category' && filtersMeta.categories.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink">Category</h3>
          <select
            aria-label="Filter by category"
            value={categoryParam}
            onChange={(e) => updateParam({ category: e.target.value })}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Categories</option>
            {filtersMeta.categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {mode !== 'brand' && filtersMeta.brands.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink">Brand</h3>
          <select
            aria-label="Filter by brand"
            value={brandParam}
            onChange={(e) => updateParam({ brand: e.target.value })}
            className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">All Brands</option>
            {filtersMeta.brands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink">Price Range (INR)</h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            aria-label="Minimum price INR"
            value={minPrice}
            onChange={(e) => updateParam({ min: e.target.value })}
            placeholder="Min ₹"
            className="rounded-xl border border-line bg-white px-3 py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            aria-label="Maximum price INR"
            value={maxPrice}
            onChange={(e) => updateParam({ max: e.target.value })}
            placeholder="Max ₹"
            className="rounded-xl border border-line bg-white px-3 py-2 text-xs"
          />
        </div>
      </div>

      {visibleAttributes.map((attr) => (
        <div key={attr.id}>
          <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-ink">
            {attr.name}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {(attr.attribute_values || []).map((val) => {
              const active = selectedAttrIds.includes(val.id);
              return (
                <button
                  key={val.id}
                  type="button"
                  onClick={() => toggleAttrFilter(val.id)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                    active
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-ink-soft hover:bg-sand-50'
                  }`}
                >
                  {val.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div>
        <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => updateParam({ stock: e.target.checked ? '1' : '' })}
          />
          In stock only
        </label>
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs font-bold text-ink hover:bg-sand-100"
      >
        Clear All Filters
      </button>
    </div>
  );

  const totalPages = Math.max(1, Math.ceil(count / 12));

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold uppercase tracking-tight text-ink">{pageTitle}</h1>
          <p className="mt-1 text-xs font-semibold text-stone-500">
            {loading ? 'Loading catalogue...' : `${rows.length} shown (${count} matching)`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-60 sm:flex-initial">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products or code..."
              aria-label="Search products"
              className="w-full rounded-full border border-line bg-white py-2 pl-9 pr-4 text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-xs font-bold lg:hidden"
          >
            <Filter className="h-3.5 w-3.5" />
            Filters
          </button>

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => updateParam({ sort: e.target.value })}
            className="rounded-full border border-line bg-white px-4 py-2 text-xs font-bold text-ink"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <aside className="hidden rounded-2xl border border-line bg-white p-5 lg:col-span-3 lg:block lg:self-start">
          {renderFiltersPanel()}
        </aside>

        <div className="lg:col-span-9">
          {error ? (
            <div role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft p-6 text-sm text-danger">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 animate-pulse rounded-[14px] border border-line bg-white" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No Matching Products"
              description="Try clearing filters or searching with a different keyword."
              action={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="rounded-full bg-ink px-5 py-2.5 text-xs font-bold text-white"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {rows.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateParam({ page: page - 1 })}
                    className="rounded-full border border-line bg-white px-4 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-bold text-stone-700">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateParam({ page: page + 1 })}
                    className="rounded-full border border-line bg-white px-4 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filters Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden" role="dialog" aria-modal="true" aria-label="Product filters">
          <div className="fixed inset-0 bg-ink/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 h-full w-80 max-w-[90vw] overflow-y-auto bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between border-b border-line pb-3">
              <h2 className="text-sm font-extrabold uppercase">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="rounded-lg p-1.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderFiltersPanel()}
          </div>
        </div>
      )}
    </div>
  );
}
