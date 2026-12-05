import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ProductCard } from '../components/storefront/ProductCard.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

vi.mock('../context/WishlistContext.jsx', () => ({
  useWishlist: () => ({
    isWishlisted: () => false,
    toggleWishlist: vi.fn().mockResolvedValue({ requiresAuth: true })
  })
}));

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
});
