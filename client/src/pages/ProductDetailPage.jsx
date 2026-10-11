import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import RatingStars from '../components/RatingStars';
import { useCartWishlist } from '../context/CartWishlistContext';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/format';

export default function ProductDetailPage({
  productId,
  onBack,
  onOpenAuth,
  onNotify,
}) {
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  // Review submission form
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const { addToCart, toggleWishlist, isWishlisted } = useCartWishlist();
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    setActiveImageIndex(0);
    async function loadProductAndReviews() {
      setLoading(true);
      try {
        const [prodData, reviewsData] = await Promise.all([
          api.getProduct(productId),
          api.getReviews(productId),
        ]);
        setProduct(prodData);
        setReviews(reviewsData);
      } catch (err) {
        if (onNotify) onNotify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    if (productId) loadProductAndReviews();
  }, [productId, onNotify]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '5rem 1rem', color: 'var(--text-muted)' }}>
        <p>Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <h2>Product Not Found</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>This item may have been removed or discontinued.</p>
        <button className="btn btn-secondary" onClick={onBack}>Back to Catalog</button>
      </div>
    );
  }

  const isFavorited = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;
  const isOwner = user && String(product.seller?._id) === String(user._id);
  const fallbackImage = FALLBACK_IMAGE;
  const images = (product.images && product.images.length > 0) ? product.images : [fallbackImage];
  const currentImage = images[activeImageIndex] || images[0] || fallbackImage;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    try {
      setAddingToCart(true);
      await addToCart(product._id, quantity);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    try {
      await toggleWishlist(product);
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onOpenAuth();
      return;
    }
    try {
      setSubmittingReview(true);
      const created = await api.addReview(product._id, {
        rating: Number(newRating),
        comment: newComment,
      });
      // Refresh reviews & product rating
      const [updatedProd, updatedReviews] = await Promise.all([
        api.getProduct(productId),
        api.getReviews(productId),
      ]);
      setProduct(updatedProd);
      setReviews(updatedReviews);
      setNewComment('');
      if (onNotify) onNotify('Review published! Thank you.', 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await api.deleteReview(product._id, reviewId);
      const [updatedProd, updatedReviews] = await Promise.all([
        api.getProduct(productId),
        api.getReviews(productId),
      ]);
      setProduct(updatedProd);
      setReviews(updatedReviews);
      if (onNotify) onNotify('Review removed', 'info');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <div>
      <button
        onClick={onBack}
        className="btn btn-secondary btn-sm"
        style={{ marginBottom: '1.5rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        Back to Catalog
      </button>

      <div className="detail-grid">
        {/* Gallery / Image */}
        <div>
          <div className="detail-gallery">
            <img
              src={currentImage}
              alt={product.name}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = fallbackImage;
              }}
            />
          </div>
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', overflowX: 'auto', paddingBottom: '4px' }}>
              {images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  style={{
                    border: activeImageIndex === idx ? '2px solid var(--primary)' : '1px solid var(--border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '2px',
                    background: '#fff',
                    cursor: 'pointer',
                    width: '64px',
                    height: '64px',
                    flexShrink: 0,
                  }}
                >
                  <img
                    src={imgUrl}
                    alt=""
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = fallbackImage;
                    }}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Meta & Actions */}
        <div className="detail-specs">
          <span className="product-category" style={{ fontSize: '0.875rem' }}>
            {product.category} {product.brand && `• ${product.brand}`}
          </span>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, lineHeight: 1.25, margin: '0.5rem 0 0.75rem' }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.25rem' }}>
            <RatingStars rating={product.rating} count={product.numReviews} />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>• {product.sold} sold</span>
          </div>

          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--secondary)', marginBottom: '1.25rem' }}>
            {formatCurrency(product.price)}
          </div>

          {/* Seller Store Card */}
          <div
            style={{
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              marginBottom: '1.5rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.9375rem' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                <polyline points="9 22 9 12 15 12 15 22" />
              </svg>
              <span>{product.seller?.storeName || product.seller?.name || 'Marketplace Seller'}</span>
            </div>
            {product.seller?.storeDescription && (
              <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                {product.seller.storeDescription}
              </p>
            )}
          </div>

          {/* Description */}
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>About this item</h3>
            <p style={{ color: 'var(--text-main)', fontSize: '0.9375rem', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {product.description || 'No description provided.'}
            </p>
          </div>

          {/* Stock & Quantity */}
          <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div>
              {outOfStock ? (
                <span className="badge badge-danger">Out of Stock</span>
              ) : (
                <span className="badge badge-success">In Stock ({product.stock} available)</span>
              )}
            </div>

            {!outOfStock && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: 600 }}>Qty:</label>
                <select
                  className="form-select"
                  style={{ width: 'auto', padding: '0.375rem 0.75rem' }}
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                >
                  {Array.from({ length: Math.min(10, product.stock) }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button
              className="btn btn-primary btn-lg"
              style={{ flex: 1 }}
              disabled={outOfStock || addingToCart}
              onClick={handleAddToCart}
            >
              {addingToCart ? (
                'Adding to Cart...'
              ) : outOfStock ? (
                'Out of Stock'
              ) : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="8" cy="21" r="1" />
                    <circle cx="19" cy="21" r="1" />
                    <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
                  </svg>
                  Add to Cart
                </>
              )}
            </button>

            <button
              className={`btn btn-secondary btn-lg ${isFavorited ? 'text-danger' : ''}`}
              onClick={handleToggleWishlist}
              title={isFavorited ? 'Remove from Wishlist' : 'Add to Wishlist'}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <section className="reviews-section">
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Customer Reviews & Ratings</h2>

        <div className="reviews-grid">
          {/* Add Review Panel */}
          <div>
            <div className="card">
              <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '1rem' }}>Write a Review</h3>
              {isOwner ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                  You are the seller of this product. Sellers cannot review their own items.
                </p>
              ) : isAuthenticated ? (
                <form onSubmit={handleReviewSubmit}>
                  <div className="form-group">
                    <label className="form-label">Your Rating</label>
                    <select
                      className="form-select"
                      value={newRating}
                      onChange={(e) => setNewRating(e.target.value)}
                    >
                      <option value="5">★★★★★ 5 - Excellent</option>
                      <option value="4">★★★★☆ 4 - Good</option>
                      <option value="3">★★★☆☆ 3 - Average</option>
                      <option value="2">★★☆☆☆ 2 - Poor</option>
                      <option value="1">★☆☆☆☆ 1 - Terrible</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Review Comment</label>
                    <textarea
                      className="form-textarea"
                      required
                      rows={3}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Share your experience with this product..."
                    />
                  </div>

                  <button className="btn btn-primary btn-sm" style={{ width: '100%' }} disabled={submittingReview}>
                    {submittingReview ? 'Submitting...' : 'Submit Review'}
                  </button>
                </form>
              ) : (
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
                    Sign in to leave a verified rating and review for this product.
                  </p>
                  <button className="btn btn-primary btn-sm" onClick={onOpenAuth}>
                    Sign In to Review
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Reviews List */}
          <div>
            {reviews.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
                <p style={{ color: 'var(--text-muted)' }}>No customer reviews yet. Be the first to review this product!</p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="review-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <strong style={{ fontSize: '0.9375rem' }}>{rev.user?.name || 'Verified Customer'}</strong>
                        {rev.verifiedPurchase && (
                          <span className="badge badge-success" style={{ fontSize: '0.6875rem' }}>Verified Purchase</span>
                        )}
                      </div>
                      <div style={{ marginTop: '4px' }}>
                        <RatingStars rating={rev.rating} showCount={false} />
                      </div>
                    </div>

                    {(user?.role === 'admin' || (user && String(rev.user?._id) === String(user._id))) && (
                      <button
                        className="btn-icon"
                        onClick={() => handleDeleteReview(rev._id)}
                        title="Delete review"
                        style={{ color: 'var(--danger)' }}
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <p style={{ fontSize: '0.875rem', color: 'var(--text-main)', marginTop: '0.5rem' }}>
                    {rev.comment}
                  </p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '0.5rem' }}>
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
