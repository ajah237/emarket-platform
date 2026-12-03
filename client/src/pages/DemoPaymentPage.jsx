import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { formatCurrency } from '../utils/format';

export default function DemoPaymentPage({ orderId, navigate, onNotify }) {
  const [order, setOrder] = useState(null);
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadOrder() {
      try {
        const o = await api.getOrder(orderId);
        setOrder(o);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    if (orderId) loadOrder();
  }, [orderId]);

  const handlePay = async (simulateDecline = false) => {
    setPaying(true);
    setError('');
    try {
      const result = await api.confirmDemoPayment(orderId, {
        cardNumber: simulateDecline ? '4000 0000 0000 0002' : cardNumber,
        outcome: simulateDecline ? 'failure' : 'success',
      });
      if (result.paid) {
        if (onNotify) onNotify('Payment confirmed!', 'success');
        navigate('order-details', { orderId });
      }
    } catch (err) {
      setError(err.message || 'Payment simulation failed');
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>Loading payment sandbox...</div>;
  }

  return (
    <div style={{ maxWidth: '540px', margin: '2rem auto' }}>
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '1.25rem' }}>
          <div className="nav-logo-icon" style={{ width: '28px', height: '28px' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
          </div>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800 }}>
            {order?.paymentMethod === 'paypal'
              ? 'PayPal Sandbox Gateway'
              : order?.paymentMethod === 'razorpay'
                ? 'Razorpay Sandbox Gateway'
                : 'Demo Stripe Gateway'}
          </h2>
        </div>

        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          {order?.paymentMethod === 'paypal'
            ? 'Simulating PayPal Express Checkout authentication and transaction capture.'
            : order?.paymentMethod === 'razorpay'
              ? 'Simulating Razorpay UPI, NetBanking, and card processing sandbox.'
              : 'This sandbox simulates Stripe credit card processing for testing and academic examination.'}
        </p>

        {error && (
          <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1.25rem', fontSize: '0.875rem' }}>
            {error}
          </div>
        )}

        {order && (
          <div style={{ background: 'var(--bg-subtle)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
              <span>Order Reference:</span>
              <strong style={{ fontFamily: 'monospace' }}>#{order._id.slice(-8)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
              <span>Payment Gateway:</span>
              <span className="badge badge-primary" style={{ textTransform: 'uppercase', fontWeight: 700 }}>
                {order.paymentMethod}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.125rem' }}>
              <span style={{ fontWeight: 700 }}>Total Amount:</span>
              <strong style={{ color: 'var(--primary)', fontWeight: 800 }}>{formatCurrency(order.total)}</strong>
            </div>
          </div>
        )}

        {order?.paymentMethod === 'paypal' && (
          <div style={{ marginBottom: '1.5rem', background: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, marginBottom: '0.5rem', color: '#003087', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.125rem', fontWeight: 900, fontStyle: 'italic' }}>PayPal</span> Sandbox Wallet
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Connected account: <strong>buyer-sandbox@emarket.test</strong>
            </p>
          </div>
        )}

        {order?.paymentMethod === 'razorpay' && (
          <div style={{ marginBottom: '1.5rem', background: '#f8fafc', padding: '1.25rem', borderRadius: 'var(--radius-md)', border: '1px solid #e2e8f0' }}>
            <div style={{ fontWeight: 700, marginBottom: '0.5rem', color: '#0c2340', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.125rem', fontWeight: 900 }}>Razorpay</span> UPI & Card Portal
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
              Simulated UPI ID: <strong>buyer@oksbi</strong>
            </p>
          </div>
        )}

        {(!order || order.paymentMethod === 'stripe') && (
          <div className="form-group">
            <label className="form-label">Simulated Card Number</label>
            <input
              className="form-input"
              type="text"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              placeholder="4242 4242 4242 4242"
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCardNumber('4242 4242 4242 4242')}
              >
                Test Success Card (4242)
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCardNumber('4000 0000 0000 0002')}
              >
                Test Decline Card
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
          <button
            className="btn btn-primary btn-lg"
            style={{ flex: 1 }}
            disabled={paying}
            onClick={() => handlePay(false)}
          >
            {paying
              ? 'Processing Payment...'
              : order?.paymentMethod === 'paypal'
                ? `Approve PayPal & Pay ${formatCurrency(order?.total)}`
                : order?.paymentMethod === 'razorpay'
                  ? `Authorize Razorpay & Pay ${formatCurrency(order?.total)}`
                  : `Authorize & Pay ${formatCurrency(order?.total)}`}
          </button>
        </div>

        <div style={{ textAlign: 'center', marginTop: '1rem' }}>
          <button
            className="btn btn-outline-danger btn-sm"
            disabled={paying}
            onClick={() => handlePay(true)}
          >
            Simulate Gateway Failure / Decline
          </button>
        </div>
      </div>
    </div>
  );
}
