import React from 'react';
import { useCartWishlist } from '../context/CartWishlistContext';
import { formatCurrency, FALLBACK_IMAGE } from '../utils/format';

export default function CartPage({ navigate, onSelectProduct }) {
  const { cart, updateCartItem, removeFromCart, clearCart } = useCartWishlist();

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '4rem 1.5rem', maxWidth: '600px', margin: '2rem auto' }}>
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="var(--text-light)" strokeWidth="1.5" style={{ margin: '0 auto 1.5rem' }}>
          <circle cx="8" cy="21" r="1" />
          <circle cx="19" cy="21" r="1" />
          <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
        </svg>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>Your Shopping Cart is Empty</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          Explore our marketplace to find great products from top sellers.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('catalog')}>
          Start Shopping
        </button>
      </div>
    );
  }

  const fallbackImage = FALLBACK_IMAGE;

  return (
    <div>
      <div className="page-header-row">
        <div>
          <h1 className="page-title">Shopping Cart</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {cart.items.length} item{cart.items.length === 1 ? '' : 's'} in your bag
          </p>
        </div>
        <button className="btn btn-outline-danger btn-sm" onClick={clearCart}>
          Clear Cart
        </button>
      </div>

      <div className="cart-layout">
        {/* Mobile Cart Item Cards (< 768px) */}
        <div className="mobile-only-list">
          {cart.items.map((item) => {
            const prod = item.product;
            const img = (prod.images && prod.images[0]) || fallbackImage;
            const isOutOfStock = prod.stock < item.quantity;

            return (
              <div key={prod._id} className="mobile-item-card">
                <div className="mobile-item-card-top">
                  <img
                    src={img}
                    alt={prod.name}
                    className="mobile-item-thumb"
                    onClick={() => onSelectProduct(prod._id)}
                    onError={(e) => { e.target.src = fallbackImage; }}
                  />
                  <div className="mobile-item-meta">
                    <div className="mobile-item-title" onClick={() => onSelectProduct(prod._id)}>
                      {prod.name}
                    </div>
                    <div className="mobile-item-sub">{prod.category} &bull; {formatCurrency(prod.price)} each</div>
                    {isOutOfStock && (
                      <span className="badge badge-danger" style={{ marginTop: '4px' }}>
                        Only {prod.stock} in stock!
                      </span>
                    )}
                  </div>
                  <button
                    className="btn-icon"
                    onClick={() => removeFromCart(prod._id)}
                    title="Remove item"
                    aria-label="Remove item"
                    style={{ color: 'var(--danger)', flexShrink: 0 }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="3 6 5 6 21 6" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>

                <div className="mobile-item-card-bottom">
                  <div className="qty-stepper">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => updateCartItem(prod._id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                    >
                      &minus;
                    </button>
                    <span className="qty-value">{item.quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      disabled={item.quantity >= prod.stock}
                      onClick={() => updateCartItem(prod._id, item.quantity + 1)}
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                  <div className="mobile-item-total">{formatCurrency(item.lineTotal)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Cart Items Table (>= 768px) */}
        <div className="table-responsive desktop-only-table">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Price</th>
                <th>Quantity</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {cart.items.map((item) => {
                const prod = item.product;
                const img = (prod.images && prod.images[0]) || fallbackImage;
                const isOutOfStock = prod.stock < item.quantity;

                return (
                  <tr key={prod._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <img
                          src={img}
                          alt={prod.name}
                          style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }}
                          onError={(e) => { e.target.src = fallbackImage; }}
                        />
                        <div>
                          <div
                            style={{ fontWeight: 700, cursor: 'pointer', color: 'var(--text-main)' }}
                            onClick={() => onSelectProduct(prod._id)}
                          >
                            {prod.name}
                          </div>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Category: {prod.category}
                          </span>
                          {isOutOfStock && (
                            <span className="badge badge-danger" style={{ display: 'block', width: 'fit-content', marginTop: '4px' }}>
                              Only {prod.stock} in stock!
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(prod.price)}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                          className="btn-icon"
                          style={{ border: '1px solid var(--border)' }}
                          onClick={() => updateCartItem(prod._id, item.quantity - 1)}
                        >
                          -
                        </button>
                        <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 700 }}>
                          {item.quantity}
                        </span>
                        <button
                          className="btn-icon"
                          style={{ border: '1px solid var(--border)' }}
                          disabled={item.quantity >= prod.stock}
                          onClick={() => updateCartItem(prod._id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCurrency(item.lineTotal)}</td>
                    <td>
                      <button
                        className="btn-icon"
                        onClick={() => removeFromCart(prod._id)}
                        title="Remove item"
                        style={{ color: 'var(--danger)' }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Order Summary Panel */}
        <aside className="order-summary-card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>Order Summary</h2>

          <div className="summary-row">
            <span>Subtotal</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
              {formatCurrency(cart.itemsTotal || 0)}
            </span>
          </div>

          <div className="summary-row">
            <span>Estimated Shipping</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
              {cart.shippingFee === 0 ? (
                <span className="badge badge-success">Free</span>
              ) : (
                formatCurrency(cart.shippingFee)
              )}
            </span>
          </div>

          <div className="summary-row">
            <span>Estimated Tax (5%)</span>
            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
              {formatCurrency(cart.tax || 0)}
            </span>
          </div>

          <div className="summary-row total">
            <span>Total</span>
            <span>{formatCurrency(cart.total || 0)}</span>
          </div>

          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '1rem 0' }}>
            Free shipping on all orders over 50,000 FCFA. Taxes and duties calculated based on jurisdiction.
          </p>

          <button
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            onClick={() => navigate('checkout')}
          >
            Proceed to Checkout
          </button>
        </aside>
      </div>
    </div>
  );
}
