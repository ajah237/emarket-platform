import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider } from './context/AuthContext';
import { CartWishlistProvider } from './context/CartWishlistContext';

import DemoLoginBar from './components/DemoLoginBar';
import Navbar from './components/Navbar';
import MobileBottomNav from './components/MobileBottomNav';
import Footer from './components/Footer';
import Toast from './components/Toast';

import CatalogPage from './pages/CatalogPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import DemoPaymentPage from './pages/DemoPaymentPage';
import OrderDetailsPage from './pages/OrderDetailsPage';
import OrdersHistoryPage from './pages/OrdersHistoryPage';
import WishlistPage from './pages/WishlistPage';
import ProfilePage from './pages/ProfilePage';
import DashboardPage from './pages/DashboardPage';
import AuthModal from './pages/AuthModal';

function AppContent() {
  const [route, setRoute] = useState('catalog');
  const [routeParams, setRouteParams] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Toast notification system
  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Browser navigation sync
  const navigate = useCallback((targetRoute, params = {}) => {
    setRoute(targetRoute);
    setRouteParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Handle query params or route history
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('view', targetRoute);
      if (params.productId) url.searchParams.set('product', params.productId);
      else url.searchParams.delete('product');
      if (params.orderId) url.searchParams.set('order', params.orderId);
      else url.searchParams.delete('order');
      if (params.category) url.searchParams.set('category', params.category);
      window.history.pushState({ route: targetRoute, params }, '', url.toString());
    } catch (e) {
      // safe fallback
    }
  }, []);

  useEffect(() => {
    // Read initial URL params
    try {
      const url = new URL(window.location.href);
      const view = url.searchParams.get('view');
      const product = url.searchParams.get('product');
      const order = url.searchParams.get('order');
      const category = url.searchParams.get('category');

      if (category) setCategoryFilter(category);
      if (view === 'product-detail' && product) {
        setRoute('product-detail');
        setRouteParams({ productId: product });
      } else if (view === 'order-details' && order) {
        setRoute('order-details');
        setRouteParams({ orderId: order });
      } else if (view === 'demo-payment' && order) {
        setRoute('demo-payment');
        setRouteParams({ orderId: order });
      } else if (view) {
        setRoute(view);
      }
    } catch (e) {
      // safe fallback
    }

    const handlePopState = (e) => {
      if (e.state && e.state.route) {
        setRoute(e.state.route);
        setRouteParams(e.state.params || {});
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const renderActiveRoute = () => {
    switch (route) {
      case 'catalog':
        return (
          <CatalogPage
            key="catalog"
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            onSelectProduct={(id) => navigate('product-detail', { productId: id })}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        );

      case 'product-detail':
        return (
          <ProductDetailPage
            key={routeParams.productId ? `product-${routeParams.productId}` : 'product-detail'}
            productId={routeParams.productId}
            onBack={() => navigate('catalog')}
            onOpenAuth={() => setAuthModalOpen(true)}
            onNotify={addToast}
          />
        );

      case 'cart':
        return (
          <CartPage
            key="cart"
            navigate={navigate}
            onSelectProduct={(id) => navigate('product-detail', { productId: id })}
          />
        );

      case 'checkout':
        return (
          <CheckoutPage
            key="checkout"
            navigate={navigate}
            onNotify={addToast}
          />
        );

      case 'demo-payment':
        return (
          <DemoPaymentPage
            key={routeParams.orderId ? `demo-payment-${routeParams.orderId}` : 'demo-payment'}
            orderId={routeParams.orderId}
            navigate={navigate}
            onNotify={addToast}
          />
        );

      case 'order-details':
        return (
          <OrderDetailsPage
            key={routeParams.orderId ? `order-${routeParams.orderId}` : 'order-details'}
            orderId={routeParams.orderId}
            navigate={navigate}
            onNotify={addToast}
          />
        );

      case 'orders':
        return (
          <OrdersHistoryPage
            key="orders"
            navigate={navigate}
            onNotify={addToast}
          />
        );

      case 'wishlist':
        return (
          <WishlistPage
            key="wishlist"
            navigate={navigate}
            onSelectProduct={(id) => navigate('product-detail', { productId: id })}
            onNotify={addToast}
          />
        );

      case 'profile':
        return (
          <ProfilePage
            key="profile"
            onNotify={addToast}
          />
        );

      case 'dashboard':
        return (
          <DashboardPage
            key="dashboard"
            onNotify={addToast}
          />
        );

      default:
        return (
          <CatalogPage
            key="catalog"
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            onSelectProduct={(id) => navigate('product-detail', { productId: id })}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        );
    }
  };

  return (
    <div className="app-container">
      {/* Top Academic Testing Bar */}
      <DemoLoginBar onNotify={addToast} />

      {/* Main Navbar */}
      <Navbar
        currentRoute={route}
        navigate={navigate}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Main View Router */}
      <main className="main-content">
        {renderActiveRoute()}
      </main>

      {/* Site Footer */}
      <Footer navigate={navigate} />

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav
        currentRoute={route}
        navigate={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {/* Sign In & Sign Up Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onNotify={addToast}
      />

      {/* Toast Notifications */}
      <Toast toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <CartWishlistProvider>
        <AppContent />
      </CartWishlistProvider>
    </AuthProvider>
  );
}
