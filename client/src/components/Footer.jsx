import React from 'react';

export default function Footer({ navigate }) {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <div className="nav-logo-icon" style={{ width: '28px', height: '28px' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <strong style={{ fontSize: '1.125rem' }}>E-Market</strong>
          </div>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', maxWidth: '280px' }}>
            Full-stack e-commerce marketplace empowering buyers and sellers with secure checkout, real-time inventory, and vendor analytics.
          </p>
        </div>

        <div>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '12px', color: 'var(--text-muted)' }}>
            Marketplace
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('catalog')}>All Products</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('catalog', { category: 'Electronics' })}>Electronics</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('catalog', { category: 'Fashion' })}>Fashion</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('catalog', { category: 'Sports' })}>Sports</button></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '12px', color: 'var(--text-muted)' }}>
            Account & Support
          </h4>
          <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.875rem' }}>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('orders')}>Track Orders</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('wishlist')}>Saved Wishlist</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('profile')}>Profile & Address</button></li>
            <li><button style={{ background: 'none', border: 'none', color: 'var(--text-main)', cursor: 'pointer', padding: 0 }} onClick={() => navigate('dashboard')}>Seller Portal</button></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: '0.875rem', fontWeight: 700, textTransform: 'uppercase', marginBottom: '12px', color: 'var(--text-muted)' }}>
            Academic Examination
          </h4>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <strong>Course:</strong> ICT 6112 - Advanced Web Programming
          </p>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)', marginBottom: '6px' }}>
            <strong>Instructor:</strong> Engr. Tanwi Nkiamboh
          </p>
          <p style={{ fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
            <strong>Term:</strong> Summer 2026 Examination
          </p>
        </div>
      </div>

      <div className="footer-bottom">
        <div>&copy; 2026 E-Market Multi-Vendor Web Platform. All rights reserved.</div>
        <div style={{ display: 'flex', gap: '8px 12px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <span>REST API</span>
          <span>&bull;</span>
          <span>MongoDB</span>
          <span>&bull;</span>
          <span>React SPA</span>
          <span>&bull;</span>
          <span>Stripe / COD</span>
        </div>
      </div>
    </footer>
  );
}
