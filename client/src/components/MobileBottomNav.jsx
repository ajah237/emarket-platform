import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useCartWishlist } from '../context/CartWishlistContext';

export default function MobileBottomNav({ currentRoute, navigate, onOpenAuth }) {
  const { isAuthenticated, isSeller, isAdmin } = useAuth();
  const { cartCount, wishlistCount } = useCartWishlist();

  const handleProtectedNav = (target) => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    navigate(target);
  };

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
      <button
        type="button"
        className={`mobile-nav-tab ${currentRoute === 'catalog' || currentRoute === 'product-detail' ? 'active' : ''}`}
        onClick={() => navigate('catalog')}
      >
        <span className="mobile-nav-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            <polyline points="9 22 9 12 15 12 15 22" />
          </svg>
        </span>
        <span className="mobile-nav-label">Shop</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-tab ${currentRoute === 'wishlist' ? 'active' : ''}`}
        onClick={() => handleProtectedNav('wishlist')}
      >
        <span className="mobile-nav-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
          {wishlistCount > 0 && <span className="mobile-nav-badge">{wishlistCount}</span>}
        </span>
        <span className="mobile-nav-label">Wishlist</span>
      </button>

      <button
        type="button"
        className={`mobile-nav-tab ${currentRoute === 'cart' || currentRoute === 'checkout' ? 'active' : ''}`}
        onClick={() => handleProtectedNav('cart')}
      >
        <span className="mobile-nav-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="8" cy="21" r="1" />
            <circle cx="19" cy="21" r="1" />
            <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
          </svg>
          {cartCount > 0 && <span className="mobile-nav-badge">{cartCount}</span>}
        </span>
        <span className="mobile-nav-label">Cart</span>
      </button>

      {isAuthenticated && (isSeller || isAdmin) ? (
        <button
          type="button"
          className={`mobile-nav-tab ${currentRoute === 'dashboard' ? 'active' : ''}`}
          onClick={() => navigate('dashboard')}
        >
          <span className="mobile-nav-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="9" />
              <rect x="14" y="3" width="7" height="5" />
              <rect x="14" y="12" width="7" height="9" />
              <rect x="3" y="16" width="7" height="5" />
            </svg>
          </span>
          <span className="mobile-nav-label">{isAdmin ? 'Admin' : 'Portal'}</span>
        </button>
      ) : (
        <button
          type="button"
          className={`mobile-nav-tab ${currentRoute === 'orders' || currentRoute === 'order-details' ? 'active' : ''}`}
          onClick={() => handleProtectedNav('orders')}
        >
          <span className="mobile-nav-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </span>
          <span className="mobile-nav-label">Orders</span>
        </button>
      )}

      <button
        type="button"
        className={`mobile-nav-tab ${currentRoute === 'profile' ? 'active' : ''}`}
        onClick={() => handleProtectedNav('profile')}
      >
        <span className="mobile-nav-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </span>
        <span className="mobile-nav-label">{isAuthenticated ? 'Account' : 'Sign In'}</span>
      </button>
    </nav>
  );
}
