import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCartWishlist } from '../context/CartWishlistContext';
import { formatCurrency } from '../utils/format';

export default function CheckoutPage({ navigate, onNotify }) {
  const { user } = useAuth();
  const { cart, refreshCart } = useCartWishlist();

  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Shipping address form fields
  const [fullName, setFullName] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('Cameroon');
  const [phone, setPhone] = useState('');

  // Pre-fill user profile info
  useEffect(() => {
    if (user) {
      setFullName(user.address?.fullName || user.name || '');
      setLine1(user.address?.line1 || '');
      setCity(user.address?.city || '');
      setState(user.address?.state || '');
      setPostalCode(user.address?.postalCode || '');
      setCountry(user.address?.country || 'Cameroon');
      setPhone(user.address?.phone || user.phone || '');
    }
  }, [user]);

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem', maxWidth: '500px', margin: '2rem auto' }}>
        <h2>Your Cart is Empty</h2>
        <p style={{ color: 'var(--text-muted)', margin: '1rem 0' }}>Add items to your cart before proceeding to checkout.</p>
        <button className="btn btn-primary" onClick={() => navigate('catalog')}>Back to Catalog</button>
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const orderPayload = {
        paymentMethod,
        shippingAddress: {
          fullName,
          line1,
          city,
          state: state || undefined,
          postalCode,
          country,
          phone,
        },
      };

      const result = await api.placeOrder(orderPayload);
      await refreshCart();

      if (onNotify) onNotify('Order placed successfully!', 'success');

      if (paymentMethod !== 'cod' && result.payment) {
        if (result.payment.type === 'redirect' && result.payment.url) {
          window.location.href = result.payment.url;
        } else if (result.payment.type === 'demo') {
          navigate('demo-payment', { orderId: result.order._id });
        } else {
          navigate('order-details', { orderId: result.order._id });
        }
      } else {
        navigate('order-details', { orderId: result.order._id });
      }
    } catch (err) {
      setError(err.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.875rem', fontWeight: 800, marginBottom: '0.5rem' }}>Checkout & Delivery</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Complete your shipping and payment information to place your order.</p>

      {error && (
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', fontWeight: 500 }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="cart-layout">
          {/* Shipping Form & Payment Selector */}
          <div>
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                1. Shipping Address
              </h2>

              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Recipient full name"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Street Address *</label>
                <input
                  className="form-input"
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Apartment, suite, unit, street address"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City / Town"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">State / Region</label>
                  <input
                    className="form-input"
                    type="text"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="State / Region"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Postal / ZIP Code *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="Postal code"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Country *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Country"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Contact Phone *</label>
                <input
                  className="form-input"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+237 600 000 000"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="card">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
                2. Payment Method
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '1rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: paymentMethod === 'cod' ? 'var(--primary-light)' : 'transparent',
                    borderColor: paymentMethod === 'cod' ? 'var(--primary)' : 'var(--border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="cod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Cash on Delivery (COD)</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      Pay safely in cash or mobile money upon receiving your order.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '1rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: paymentMethod === 'stripe' ? 'var(--primary-light)' : 'transparent',
                    borderColor: paymentMethod === 'stripe' ? 'var(--primary)' : 'var(--border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="stripe"
                    checked={paymentMethod === 'stripe'}
                    onChange={() => setPaymentMethod('stripe')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Credit / Debit Card (Stripe Gateway)</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      Pay securely online via encrypted card gateway (Stripe or Demo sandbox).
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '1rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: paymentMethod === 'paypal' ? 'var(--primary-light)' : 'transparent',
                    borderColor: paymentMethod === 'paypal' ? 'var(--primary)' : 'var(--border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="paypal"
                    checked={paymentMethod === 'paypal'}
                    onChange={() => setPaymentMethod('paypal')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>PayPal (Express Checkout & Wallet)</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      Fast, seamless payment with your PayPal balance, linked bank, or card.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '1rem',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--radius-md)',
                    cursor: 'pointer',
                    background: paymentMethod === 'razorpay' ? 'var(--primary-light)' : 'transparent',
                    borderColor: paymentMethod === 'razorpay' ? 'var(--primary)' : 'var(--border)',
                  }}
                >
                  <input
                    type="radio"
                    name="payment"
                    value="razorpay"
                    checked={paymentMethod === 'razorpay'}
                    onChange={() => setPaymentMethod('razorpay')}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Razorpay (UPI, NetBanking & Cards)</div>
                    <div style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                      Instant payment via UPI QR, mobile wallets, NetBanking, and credit/debit cards.
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Right Summary */}
          <aside className="order-summary-card">
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '1.25rem' }}>Review Items</h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.5rem', maxHeight: '200px', overflowY: 'auto' }}>
              {cart.items.map((i) => (
                <div key={i.product._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                  <span style={{ color: 'var(--text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '200px' }}>
                    {i.quantity}x {i.product.name}
                  </span>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(i.lineTotal)}</span>
                </div>
              ))}
            </div>

            <div className="summary-row">
              <span>Items Subtotal</span>
              <span style={{ fontWeight: 600 }}>{formatCurrency(cart.itemsTotal)}</span>
            </div>

            <div className="summary-row">
              <span>Shipping</span>
              <span style={{ fontWeight: 600 }}>
                {cart.shippingFee === 0 ? 'FREE' : formatCurrency(cart.shippingFee)}
              </span>
            </div>

            <div className="summary-row">
              <span>Tax (5%)</span>
              <span style={{ fontWeight: 600 }}>{formatCurrency(cart.tax)}</span>
            </div>

            <div className="summary-row total">
              <span>Total Due</span>
              <span>{formatCurrency(cart.total)}</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '1.5rem' }}
              disabled={submitting}
            >
              {submitting ? 'Placing Order...' : `Place Order (${formatCurrency(cart.total)})`}
            </button>
          </aside>
        </div>
      </form>
    </div>
  );
}
