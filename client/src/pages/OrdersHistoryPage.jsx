import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { formatCurrency } from '../utils/format';

export default function OrdersHistoryPage({ navigate, onNotify }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadOrders() {
      try {
        const data = await api.getMyOrders();
        setOrders(data);
      } catch (err) {
        if (onNotify) onNotify(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    loadOrders();
  }, [onNotify]);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>Loading your orders...</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', maxWidth: '600px', margin: '2rem auto' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>No Orders Yet</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          When you place orders, you can track their status and delivery progress right here.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('catalog')}>
          Explore Products
        </button>
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>Order History</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
        View and track all your purchases across the marketplace.
      </p>

      <div className="table-responsive">
        <table className="data-table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Date</th>
              <th>Items</th>
              <th>Total</th>
              <th>Payment</th>
              <th>Fulfilment Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id}>
                <td style={{ fontFamily: 'monospace', fontWeight: 700 }}>
                  #{o._id.slice(-8).toUpperCase()}
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                  {new Date(o.createdAt).toLocaleDateString()}
                </td>
                <td>{o.items?.length || 0} product(s)</td>
                <td style={{ fontWeight: 800 }}>{formatCurrency(o.total)}</td>
                <td>
                  <span className={`badge ${o.paymentStatus === 'paid' ? 'badge-success' : 'badge-neutral'}`}>
                    {o.paymentStatus}
                  </span>
                </td>
                <td>
                  <span className={`badge ${o.status === 'delivered' ? 'badge-success' : o.status === 'cancelled' ? 'badge-danger' : 'badge-warning'}`}>
                    {o.status}
                  </span>
                </td>
                <td>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('order-details', { orderId: o._id })}
                  >
                    View Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
