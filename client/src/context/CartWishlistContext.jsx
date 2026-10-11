import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';

const CartWishlistContext = createContext(null);

export function CartWishlistProvider({ children, onNotify }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], itemsTotal: 0, shippingFee: 0, tax: 0, total: 0 });
  const [wishlist, setWishlist] = useState([]);
  const [loadingCart, setLoadingCart] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], itemsTotal: 0, shippingFee: 0, tax: 0, total: 0 });
      return;
    }
    try {
      setLoadingCart(true);
      const data = await api.getCart();
      setCart(data);
    } catch (err) {
      console.error('Failed to fetch cart', err);
    } finally {
      setLoadingCart(false);
    }
  }, [isAuthenticated]);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }
    try {
      const data = await api.getWishlist();
      setWishlist(data);
    } catch (err) {
      console.error('Failed to fetch wishlist', err);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
    fetchWishlist();
  }, [fetchCart, fetchWishlist]);

  const addToCart = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to add items to your cart');
    }
    const data = await api.addToCart(productId, quantity);
    setCart(data);
    if (onNotify) onNotify('Item added to cart', 'success');
    return data;
  };

  const updateCartItem = async (productId, quantity) => {
    if (quantity <= 0) {
      return removeFromCart(productId);
    }
    const data = await api.updateCartItem(productId, quantity);
    setCart(data);
    return data;
  };

  const removeFromCart = async (productId) => {
    const data = await api.removeFromCart(productId);
    setCart(data);
    if (onNotify) onNotify('Item removed from cart', 'info');
    return data;
  };

  const clearCart = async () => {
    const data = await api.clearCart();
    setCart(data);
    return data;
  };

  const toggleWishlist = async (product) => {
    if (!isAuthenticated) {
      throw new Error('Please sign in to save items to your wishlist');
    }
    const productId = product._id || product;
    const exists = wishlist.some((p) => (p._id || p) === productId);
    if (exists) {
      const updated = await api.removeFromWishlist(productId);
      setWishlist(updated);
      if (onNotify) onNotify('Removed from wishlist', 'info');
    } else {
      const updated = await api.addToWishlist(productId);
      setWishlist(updated);
      if (onNotify) onNotify('Added to wishlist', 'success');
    }
  };

  const isWishlisted = (productId) => {
    return wishlist.some((p) => (p._id || p) === productId);
  };

  const cartCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlist.length;

  return (
    <CartWishlistContext.Provider
      value={{
        cart,
        cartCount,
        loadingCart,
        wishlist,
        wishlistCount,
        addToCart,
        updateCartItem,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isWishlisted,
        refreshCart: fetchCart,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  );
}

export function useCartWishlist() {
  const context = useContext(CartWishlistContext);
  if (!context) throw new Error('useCartWishlist must be used within a CartWishlistProvider');
  return context;
}
