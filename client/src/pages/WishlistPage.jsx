import React from 'react';
import { useCartWishlist } from '../context/CartWishlistContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/format';

export default function WishlistPage({ navigate, onSelectProduct, onNotify }) {
  const { wishlist, toggleWishlist, addToCart } = useCartWishlist();

  const fallbackImage = FALLBACK_IMAGE;

  if (!wishlist || wishlist.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '600px', margin: '2rem auto' }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--text-light)" strokeWidth="1.5" style={{ margin: '0 auto 1.5rem' }}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
        </svg>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Your Wishlist is Empty</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          Save items you love by tapping the heart icon on any product.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('catalog')}>
          Discover Products
        </button>
      </div>
    );
  }

  const handleMoveToCart = async (product) => {
    try {
      await addToCart(product._id, 1);
      await toggleWishlist(product);
      if (onNotify) onNotify('Moved item from wishlist to cart!', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>My Saved Wishlist</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        {wishlist.length} item{wishlist.length === 1 ? '' : 's'} saved for later
      </p>

      <div className="products-grid">
        {wishlist.map((item) => {
          const img = (item.images && item.images[0]) || fallbackImage;
          const outOfStock = item.stock <= 0;

          return (
            <div key={item._id} className="product-card">
              <div className="product-image-wrap" onClick={() => onSelectProduct(item._id)} style={{ cursor: 'pointer' }}>
                <img src={img} alt={item.name} className="product-img" onError={(e) => { e.target.src = fallbackImage; }} />
              </div>

              <div className="product-info">
                <span className="product-category">{item.category}</span>
                <h3 className="product-title" onClick={() => onSelectProduct(item._id)}>
                  {item.name}
                </h3>
                <div className="product-price" style={{ margin: '0.5rem 0' }}>
                  {formatCurrency(item.price)}
                </div>

                <div style={{ display: 'flex', gap: '0.375rem', marginTop: 'auto', paddingTop: '0.625rem' }}>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1, minWidth: 0, padding: '0.4rem 0.5rem', fontSize: '0.75rem' }}
                    disabled={outOfStock}
                    onClick={() => handleMoveToCart(item)}
                  >
                    {outOfStock ? 'Sold Out' : 'Add to Cart'}
                  </button>
                  <button
                    className="btn-icon"
                    style={{ color: 'var(--danger)', border: '1px solid var(--border)' }}
                    onClick={() => toggleWishlist(item)}
                    title="Remove from wishlist"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
