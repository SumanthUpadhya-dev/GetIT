import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { useAuth } from './AuthContext.jsx';
import { isDatabaseSetupMissingError } from '../lib/errors.js';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { session, profile } = useAuth();
  const userId = session?.user?.id || null;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const ensureWishlistId = useCallback(async (uid) => {
    const { data: existing, error: selErr } = await supabase
      .from('wishlists')
      .select('id')
      .eq('customer_id', uid)
      .maybeSingle();
    if (selErr) throw selErr;
    if (existing) return existing.id;

    const { data: created, error: insErr } = await supabase
      .from('wishlists')
      .insert({ customer_id: uid })
      .select('id')
      .single();
    if (insErr) throw insErr;
    return created.id;
  }, []);

  const loadWishlist = useCallback(async () => {
    if (!supabase || !userId || !profile) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const wishlistId = await ensureWishlistId(userId);
      const { data, error } = await supabase
        .from('wishlist_items')
        .select(
          `
          id, product_id, variant_id, created_at,
          products (
            id, name, slug, status, mrp_paise, selling_price_paise, sale_price_paise,
            brands(name),
            product_images(storage_bucket, storage_path, is_primary, display_order),
            product_variants(id, variant_label, is_active)
          )
        `
        )
        .eq('wishlist_id', wishlistId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      if (!isDatabaseSetupMissingError(err)) {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, [userId, profile, ensureWishlistId]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const isWishlisted = useCallback(
    (productId) => items.some((i) => i.product_id === productId),
    [items]
  );

  const toggleWishlist = async (productId, variantId = null) => {
    if (!userId || !profile) {
      return { requiresAuth: true };
    }
    const wishlistId = await ensureWishlistId(userId);
    const existing = items.find((i) => i.product_id === productId);
    if (existing) {
      const { error } = await supabase.from('wishlist_items').delete().eq('id', existing.id);
      if (error) throw error;
      await loadWishlist();
      return { added: false };
    }
    const { error } = await supabase
      .from('wishlist_items')
      .insert({ wishlist_id: wishlistId, product_id: productId, variant_id: variantId });
    if (error) throw error;
    await loadWishlist();
    return { added: true };
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        loading,
        isWishlisted,
        toggleWishlist,
        refreshWishlist: loadWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used within WishlistProvider');
  return ctx;
}
