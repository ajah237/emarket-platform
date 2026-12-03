import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { formatCurrency } from '../utils/format';

export default function OrderDetailsPage({ orderId, navigate, onNotify }) {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    async function loadOrder() {
      try {
        const o = await api.getOrder(orderId);
        setOrder(o);
      } catch (err) {
        if (onNotify) onNotify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    if (orderId) loadOrder();
  }, [orderId, onNotify]);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>Loading order status...</div>;
  }

  if (!order) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
        <h2>Order Not Found</h2>
        <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => navigate('orders')}>
          View My Orders
        </button>
      </div>
    );
  }

  const steps = ['pending', 'processing', 'shipped', 'delivered'];
  const currentIndex = steps.indexOf(order.status);
  const isCancelled = order.status === 'cancelled';

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order? Inventory will be released back to the seller.')) return;
    try {
      setCancelling(true);
      const updated = await api.cancelOrder(order._id);
      setOrder(updated);
      if (onNotify) onNotify('Order has been cancelled.', 'info');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    } finally {
      setCancelling(false);
    }
  };

  const handlePayNow = async () => {
    try {
      const result = await api.payOrder(order._id);
      if (result.payment?.type === 'demo') {
        navigate('demo-payment', { orderId: order._id });
      } else if (result.payment?.url) {
        window.location.href = result.payment.url;
      }
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('orders')} style={{ marginBottom: '0.5rem' }}>
            &larr; Back to Orders
          </button>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Order #{order._id.slice(-8).toUpperCase()}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span className={`badge ${order.status === 'delivered' ? 'badge-success' : isCancelled ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '0.8125rem', padding: '0.35rem 0.75rem' }}>
            Status: {order.status}
          </span>
          <span className={`badge ${order.paymentStatus === 'paid' ? 'badge-success' : 'badge-neutral'}`} style={{ fontSize: '0.8125rem', padding: '0.35rem 0.75rem' }}>
            Payment: {order.paymentStatus}
          </span>
        </div>
      </div>

      {/* Progress Timeline */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.5rem' }}>Fulfilment Tracking</h3>
        {isCancelled ? (
          <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '1rem', borderRadius: 'var(--radius-md)', fontWeight: 600 }}>
            This order was cancelled. Restocked to inventory.
          </div>
        ) : (
          <div className="timeline">
            {steps.map((st, i) => {
              const completed = i < currentIndex;
              const current = i === currentIndex;
              return (
                <div key={st} className={`timeline-step ${completed ? 'completed' : ''} ${current ? 'current' : ''}`}>
                  <div className="timeline-dot" />
                  <span className="timeline-label">{st}</span>
                </div>
              );
            })}
          </div>
        )}

        {order.trackingNumber && (
          <div style={{ background: 'var(--bg-subtle)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Courier Tracking Number:</span>
            <strong style={{ fontFamily: 'monospace', fontSize: '0.9375rem', color: 'var(--primary)' }}>
              {order.trackingNumber}
            </strong>
          </div>
        )}
      </div>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem', marginBottom: '1.5rem' }}>
        {/* Shipping Address */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Delivery Address</h3>
          <p style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{order.shippingAddress?.fullName}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{order.shippingAddress?.line1}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}
          </p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{order.shippingAddress?.country}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '0.5rem' }}>
            Phone: {order.shippingAddress?.phone}
          </p>
        </div>

        {/* Payment Summary */}
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Payment Details</h3>
          <p style={{ fontSize: '0.875rem' }}>
            Method: <strong>{order.paymentMethod === 'stripe' ? 'Credit Card (Stripe)' : 'Cash on Delivery (COD)'}</strong>
          </p>
          <p style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
            Payment Status: <strong>{order.paymentStatus}</strong>
          </p>

          <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
            <div className="summary-row" style={{ marginBottom: '0.25rem' }}>
              <span>Items:</span>
              <span>{formatCurrency(order.itemsTotal)}</span>
            </div>
            <div className="summary-row" style={{ marginBottom: '0.25rem' }}>
              <span>Shipping:</span>
              <span>{formatCurrency(order.shippingFee)}</span>
            </div>
            <div className="summary-row" style={{ marginBottom: '0.25rem' }}>
              <span>Tax:</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <div className="summary-row total" style={{ marginTop: '0.5rem', paddingTop: '0.5rem' }}>
              <span>Total:</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Items Ordered Table */}
      <div className="table-responsive" style={{ marginBottom: '1.5rem' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Unit Price</th>
              <th>Quantity</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, idx) => (
              <tr key={idx}>
                <td style={{ fontWeight: 600 }}>{item.name}</td>
                <td>{formatCurrency(item.price)}</td>
                <td>{item.quantity}</td>
                <td style={{ fontWeight: 700 }}>{formatCurrency(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Status History */}
      {order.statusHistory && order.statusHistory.length > 0 && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.75rem' }}>Activity Log</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {order.statusHistory.map((hist, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.375rem', fontSize: '0.8125rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
                <div>
                  <span className="badge badge-neutral" style={{ marginRight: '8px' }}>{hist.status}</span>
                  <span>{hist.note}</span>
                </div>
                <span style={{ color: 'var(--text-muted)' }}>{new Date(hist.at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Controls */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
        {order.paymentMethod === 'stripe' && order.paymentStatus !== 'paid' && !isCancelled && (
          <button className="btn btn-primary" onClick={handlePayNow}>
            Pay Now ({formatCurrency(order.total)})
          </button>
        )}

        {['pending', 'processing'].includes(order.status) && (
          <button className="btn btn-outline-danger" disabled={cancelling} onClick={handleCancel}>
            {cancelling ? 'Cancelling...' : 'Cancel Order'}
          </button>
        )}
      </div>
    </div>
  );
}
