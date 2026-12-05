import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProductCard } from '../components/storefront/ProductCard.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

vi.mock('../context/WishlistContext.jsx', () => ({
  useWishlist: () => ({
    isWishlisted: () => false,
    toggleWishlist: vi.fn().mockResolvedValue({ requiresAuth: true })
  })
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => ({ session: null, profile: null })
}));

vi.mock('../context/CartContext.jsx', () => ({
  useCart: () => ({ addItem: vi.fn() })
}));

vi.mock('../services/storefrontService.js', () => ({
  fetchProductBySlug: vi.fn().mockResolvedValue({
    id: 'p3',
    name: 'Puma Velocity Nitro 3',
    slug: 'puma-velocity-nitro-3',
    product_type: 'footwear',
    mrp_paise: 1299900,
    selling_price_paise: 1199900,
    sale_price_paise: null,
    in_stock: true,
    brands: { name: 'Puma', slug: 'puma' },
    categories: { name: 'Running', slug: 'running' },
    product_images: [],
    product_variants: [
      { id: 'v1', sku: 'PUMA-9', variant_label: 'UK 9', is_active: true, in_stock: true, available_quantity: 5 }
    ],
    reviews: [],
    relatedProducts: []
  }),
  submitProductReview: vi.fn()
}));

import { ProductDetailPage } from '../pages/storefront/ProductDetailPage.jsx';

describe('Storefront ProductCard', () => {
  it('displays authoritative INR MRP, selling price, discount badge, and brand', () => {
    const product = {
      id: 'p1',
      name: 'Nike Revolution 7',
      slug: 'nike-revolution-7',
      product_type: 'footwear',
      mrp_paise: 369500,
      selling_price_paise: 329500,
      sale_price_paise: 299500,
      in_stock: true,
      brands: { name: 'Nike', slug: 'nike' },
      categories: { name: 'Sports', slug: 'sports' },
      product_images: []
    };

    render(
      <MemoryRouter>
        <ToastProvider>
          <ProductCard product={product} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Nike Revolution 7')).toBeInTheDocument();
    expect(screen.getByText(/Nike • Sports/)).toBeInTheDocument();
    expect(screen.getByText(/2,995\.00/)).toBeInTheDocument();
    expect(screen.getByText(/19% Off/i)).toBeInTheDocument();
  });

  it('shows Out of Stock badge when variant inventory is zero', () => {
    const product = {
      id: 'p2',
      name: 'Adidas Samba OG',
      slug: 'adidas-samba-og',
      product_type: 'footwear',
      mrp_paise: 1099900,
      selling_price_paise: 1099900,
      sale_price_paise: null,
      in_stock: false,
      brands: { name: 'Adidas', slug: 'adidas' },
      categories: { name: 'Lifestyle', slug: 'lifestyle' },
      product_images: []
    };

    render(
      <MemoryRouter>
        <ToastProvider>
          <ProductCard product={product} />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(screen.getByText(/Out of Stock/i)).toBeInTheDocument();
  });

  it('links ProductCard directly to /products/:slug without any hash and ProductDetailPage scrolls to top', async () => {
    const scrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    const product = {
      id: 'p3',
      name: 'Puma Velocity Nitro 3',
      slug: 'puma-velocity-nitro-3',
      product_type: 'footwear',
      mrp_paise: 1299900,
      selling_price_paise: 1199900,
      sale_price_paise: null,
      in_stock: true,
      brands: { name: 'Puma', slug: 'puma' },
      categories: { name: 'Running', slug: 'running' },
      product_images: []
    };

    const card = render(
      <MemoryRouter>
        <ToastProvider>
          <ProductCard product={product} />
        </ToastProvider>
      </MemoryRouter>
    );
    const links = card.container.querySelectorAll('a');
    expect(links.length).toBeGreaterThan(0);
    links.forEach((a) => {
      expect(a.getAttribute('href')).toBe('/products/puma-velocity-nitro-3');
    });

    render(
      <MemoryRouter initialEntries={['/products/puma-velocity-nitro-3']}>
        <ToastProvider>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailPage />} />
          </Routes>
        </ToastProvider>
      </MemoryRouter>
    );

    expect(scrollSpy).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
    expect(await screen.findByText('Puma Velocity Nitro 3')).toBeInTheDocument();
    scrollSpy.mockRestore();
  });
});
