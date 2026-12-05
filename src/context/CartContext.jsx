import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { useAuth } from './AuthContext.jsx';
import { fetchPublicVariantStock } from '../services/storefrontService.js';
import { isDatabaseSetupMissingError } from '../lib/errors.js';

const GUEST_CART_KEY = 'getit_guest_cart_v1';
const CartContext = createContext(null);

function readGuestCart() {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x) => x && typeof x.variantId === 'string' && Number.isInteger(x.quantity) && x.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function writeGuestCart(items) {
  try {
    window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues.
  }
}

export function CartProvider({ children }) {
  const { session, profile } = useAuth();
  const userId = session?.user?.id || null;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const hydrateVariantLines = useCallback(async (rawLines) => {
    if (!supabase || rawLines.length === 0) return [];
    const variantIds = rawLines.map((l) => l.variantId);

    const [variantsRes, stockMap] = await Promise.all([
      supabase
        .from('product_variants')
        .select(
          `
          id, sku, variant_label, mrp_paise, selling_price_paise, sale_price_paise, is_active,
          products!inner (
            id, name, slug, status, approval_status, mrp_paise, selling_price_paise, sale_price_paise,
            brands(name),
            product_images(storage_bucket, storage_path, is_primary, display_order)
          )
        `
        )
        .in('id', variantIds),
      fetchPublicVariantStock(variantIds).catch(() => new Map())
    ]);

    if (variantsRes.error) throw variantsRes.error;
    const byId = new Map((variantsRes.data || []).map((v) => [v.id, v]));

    return rawLines.map((line) => {
      const v = byId.get(line.variantId);
      const stock = stockMap.get(line.variantId) || { available_quantity: 0, in_stock: false };
      if (!v || !v.is_active || v.products?.status !== 'active') {
        return {
          ...line,
          available: false,
          unavailableReason: 'Item is currently unavailable or archived.',
          unitMrpPaise: 0,
          unitSellingPaise: 0,
          productName: v?.products?.name || 'Unavailable Product',
          variantLabel: v?.variant_label || '',
          sku: v?.sku || '',
          productSlug: v?.products?.slug || '',
          brandName: v?.products?.brands?.name || '',
          image: null,
          availableQuantity: 0
        };
      }

      const unitMrpPaise = v.mrp_paise ?? v.products.mrp_paise;
      const unitSellingPaise =
        v.sale_price_paise ??
        v.selling_price_paise ??
        v.products.sale_price_paise ??
        v.products.selling_price_paise;

      const imgs = [...(v.products.product_images || [])].sort(
        (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.display_order - b.display_order
      );

      let unavailableReason = null;
      if (!stock.in_stock) unavailableReason = 'Out of stock';
      else if (line.quantity > stock.available_quantity) {
        unavailableReason = `Only ${stock.available_quantity} unit(s) available`;
      }

      return {
        ...line,
        available: stock.in_stock && line.quantity <= stock.available_quantity,
        unavailableReason,
        availableQuantity: stock.available_quantity,
        unitMrpPaise,
        unitSellingPaise,
        productId: v.products.id,
        productName: v.products.name,
        productSlug: v.products.slug,
        brandName: v.products.brands?.name || '',
        variantLabel: v.variant_label,
        sku: v.sku,
        image: imgs[0] || null
      };
    });
  }, []);

  const ensureCustomerCartId = useCallback(async (uid) => {
    const { data: existing, error: selErr } = await supabase
      .from('carts')
      .select('id')
      .eq('customer_id', uid)
      .maybeSingle();
    if (selErr) throw selErr;
    if (existing) return existing.id;

    const { data: created, error: insErr } = await supabase
      .from('carts')
      .insert({ customer_id: uid })
      .select('id')
      .single();
    if (insErr) throw insErr;
    return created.id;
  }, []);

  const loadCart = useCallback(async () => {
    if (!supabase) {
      setItems([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (!userId || !profile) {
        const guestLines = readGuestCart();
        setItems(await hydrateVariantLines(guestLines));
        return;
      }

      const cartId = await ensureCustomerCartId(userId);

      // Merge any guest cart lines on sign-in
      const guestLines = readGuestCart();
      if (guestLines.length > 0) {
        for (const g of guestLines) {
          const { data: existingItem } = await supabase
            .from('cart_items')
            .select('id, quantity')
            .eq('cart_id', cartId)
            .eq('variant_id', g.variantId)
            .maybeSingle();
          if (existingItem) {
            await supabase
              .from('cart_items')
              .update({ quantity: Math.min(20, existingItem.quantity + g.quantity) })
              .eq('id', existingItem.id);
          } else {
            await supabase
              .from('cart_items')
              .insert({ cart_id: cartId, variant_id: g.variantId, quantity: Math.min(20, g.quantity) });
          }
        }
        writeGuestCart([]);
      }

      const { data: dbRows, error: rowsErr } = await supabase
        .from('cart_items')
        .select('id, variant_id, quantity')
        .eq('cart_id', cartId)
        .order('created_at', { ascending: true });
      if (rowsErr) throw rowsErr;

      const raw = (dbRows || []).map((r) => ({ id: r.id, variantId: r.variant_id, quantity: r.quantity }));
      setItems(await hydrateVariantLines(raw));
    } catch (err) {
      if (!isDatabaseSetupMissingError(err)) {
        setError(err.message || 'Unable to load cart.');
      }
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [userId, profile, ensureCustomerCartId, hydrateVariantLines]);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const addItem = async (variantId, quantity = 1) => {
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
    if (!userId || !profile) {
      const current = readGuestCart();
      const idx = current.findIndex((x) => x.variantId === variantId);
      if (idx >= 0) current[idx].quantity = Math.min(20, current[idx].quantity + qty);
      else current.push({ variantId, quantity: qty });
      writeGuestCart(current);
      await loadCart();
      return;
    }

    const cartId = await ensureCustomerCartId(userId);
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('variant_id', variantId)
      .maybeSingle();

    if (existing) {
      const { error: upErr } = await supabase
        .from('cart_items')
        .update({ quantity: Math.min(20, existing.quantity + qty) })
        .eq('id', existing.id);
      if (upErr) throw upErr;
    } else {
      const { error: insErr } = await supabase
        .from('cart_items')
        .insert({ cart_id: cartId, variant_id: variantId, quantity: qty });
      if (insErr) throw insErr;
    }
    await loadCart();
  };

  const updateQuantity = async (variantId, quantity) => {
    const qty = Math.max(1, Math.min(20, Number(quantity) || 1));
    if (!userId || !profile) {
      const current = readGuestCart().map((x) =>
        x.variantId === variantId ? { ...x, quantity: qty } : x
      );
      writeGuestCart(current);
      await loadCart();
      return;
    }
    const cartId = await ensureCustomerCartId(userId);
    const { error: upErr } = await supabase
      .from('cart_items')
      .update({ quantity: qty })
      .eq('cart_id', cartId)
      .eq('variant_id', variantId);
    if (upErr) throw upErr;
    await loadCart();
  };

  const removeItem = async (variantId) => {
    if (!userId || !profile) {
      writeGuestCart(readGuestCart().filter((x) => x.variantId !== variantId));
      await loadCart();
      return;
    }
    const cartId = await ensureCustomerCartId(userId);
    const { error: delErr } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId)
      .eq('variant_id', variantId);
    if (delErr) throw delErr;
    await loadCart();
  };

  const clearCart = async () => {
    if (!userId || !profile) {
      writeGuestCart([]);
      setItems([]);
      return;
    }
    const cartId = await ensureCustomerCartId(userId);
    const { error: delErr } = await supabase.from('cart_items').delete().eq('cart_id', cartId);
    if (delErr) throw delErr;
    setItems([]);
  };

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotalSellingPaise = items.reduce((sum, i) => sum + i.unitSellingPaise * i.quantity, 0);
  const subtotalMrpPaise = items.reduce((sum, i) => sum + i.unitMrpPaise * i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotalSellingPaise,
        subtotalMrpPaise,
        loading,
        error,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        refreshCart: loadCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
