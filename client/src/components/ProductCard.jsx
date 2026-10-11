import React, { useState } from 'react';
import RatingStars from './RatingStars';
import { useCartWishlist } from '../context/CartWishlistContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/format';

export default function ProductCard({ product, onSelect, onOpenAuth }) {
  const { addToCart, toggleWishlist, isWishlisted } = useCartWishlist();
  const { isAuthenticated } = useAuth();
  const [adding, setAdding] = useState(false);

  const isFavorited = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;
  const lowStock = product.stock > 0 && product.stock <= (product.lowStockThreshold || 5);

  const fallbackImage = FALLBACK_IMAGE;
  const image = (product.images && product.images[0]) || fallbackImage;

  const handleAddCart = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    try {
      setAdding(true);
      await addToCart(product._id, 1);
    } catch (err) {
      alert(err.message);
    } finally {
      setAdding(false);
    }
  };

  const handleWishlist = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      if (onOpenAuth) onOpenAuth();
      return;
    }
    try {
      await toggleWishlist(product);
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="product-card" onClick={() => onSelect(product._id)}>
      <div className="product-image-wrap">
        <img
          src={image}
          alt={product.name}
          className="product-img"
          loading="lazy"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = fallbackImage;
          }}
        />
        <button
          className={`product-wishlist-btn ${isFavorited ? 'active' : ''}`}
          onClick={handleWishlist}
          title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
          type="button"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {outOfStock ? (
          <span className="badge badge-danger" style={{ position: 'absolute', bottom: '8px', left: '8px' }}>
            Out of Stock
          </span>
        ) : lowStock ? (
          <span className="badge badge-warning" style={{ position: 'absolute', bottom: '8px', left: '8px' }}>
            Only {product.stock} Left
          </span>
        ) : null}
      </div>

      <div className="product-info">
        <span className="product-category">{product.category}</span>
        <h3 className="product-title" title={product.name}>
          {product.name}
        </h3>
        <p className="product-store">
          Sold by {product.seller?.storeName || product.seller?.name || 'Verified Seller'}
        </p>

        <RatingStars rating={product.rating} count={product.numReviews} />

        <div className="product-bottom">
          <div className="product-price">{formatCurrency(product.price)}</div>
          <button
            className="btn btn-primary btn-sm"
            onClick={handleAddCart}
            disabled={outOfStock || adding}
            type="button"
          >
            {adding ? (
              'Adding...'
            ) : outOfStock ? (
              'Sold Out'
            ) : (
              <>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="8" cy="21" r="1" />
                  <circle cx="19" cy="21" r="1" />
                  <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                </svg>
                Add
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
