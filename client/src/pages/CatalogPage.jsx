import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function CatalogPage({
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  onSelectProduct,
  onOpenAuth,
}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minRating, setMinRating] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const activeFilterCount =
    (categoryFilter ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (minRating ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileFiltersOpen]);

  // Load category counts
  useEffect(() => {
    async function loadCategories() {
      try {
        const cats = await api.getCategories();
        setCategories(cats);
      } catch (err) {
        console.error('Failed to load categories', err);
      }
    }
    loadCategories();
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getProducts({
        q: searchQuery || undefined,
        category: categoryFilter || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        minRating: minRating ? Number(minRating) : undefined,
        inStock: inStockOnly ? 'true' : undefined,
        sort,
        page,
        limit: 12,
      });
      setProducts(data.items);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, categoryFilter, minPrice, maxPrice, minRating, inStockOnly, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating('');
    setInStockOnly(false);
    setSort('newest');
    setPage(1);
  };

  return (
    <div>
      <div className="catalog-header">
        <div>
          <h1 className="catalog-title">
            {categoryFilter ? `${categoryFilter}` : searchQuery ? `Search: "${searchQuery}"` : 'Explore Marketplace'}
          </h1>
          <p className="catalog-subtitle">
            Showing {total} product{total === 1 ? '' : 's'} available from verified sellers
          </p>
        </div>

        <div className="catalog-toolbar">
          <button
            type="button"
            className={`btn btn-secondary btn-sm mobile-filter-trigger ${activeFilterCount > 0 ? 'has-filters' : ''}`}
            onClick={() => setMobileFiltersOpen(true)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filters</span>
            {activeFilterCount > 0 && <span className="filter-count-pill">{activeFilterCount}</span>}
          </button>

          <div className="catalog-sort-wrap">
            <label className="catalog-sort-label">Sort:</label>
            <select
              className="form-select catalog-sort-select"
              value={sort}
              onChange={(e) => { setSort(e.target.value); setPage(1); }}
              aria-label="Sort products"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Horizontal Category Quick-Filter Pills */}
      {categories.length > 0 && (
        <div className="mobile-category-pills" role="tablist" aria-label="Quick category filter">
          <button
            type="button"
            className={`mobile-cat-pill ${!categoryFilter ? 'active' : ''}`}
            onClick={() => { setCategoryFilter(''); setPage(1); }}
          >
            All ({categories.reduce((s, c) => s + c.count, 0)})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              className={`mobile-cat-pill ${categoryFilter === cat.name ? 'active' : ''}`}
              onClick={() => { setCategoryFilter(cat.name); setPage(1); }}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      )}

      {mobileFiltersOpen && (
        <div
          className="mobile-filters-backdrop"
          onClick={() => setMobileFiltersOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="catalog-layout">
        {/* Filters Sidebar (sticky sidebar on desktop, slide-up drawer on mobile) */}
        <aside className={`filters-sidebar ${mobileFiltersOpen ? 'open' : ''}`}>
          <div className="filters-header-row">
            <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Filters</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={handleResetFilters}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Reset All
              </button>
              <button
                type="button"
                className="btn-icon mobile-filters-close"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Categories */}
          <div className="filters-section">
            <h4 className="filters-title">Categories</h4>
            <div className="category-list">
              <button
                className={`category-item ${!categoryFilter ? 'active' : ''}`}
                onClick={() => { setCategoryFilter(''); setPage(1); }}
              >
                <span>All Departments</span>
                <span className="category-count">{categories.reduce((s, c) => s + c.count, 0)}</span>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  className={`category-item ${categoryFilter === cat.name ? 'active' : ''}`}
                  onClick={() => { setCategoryFilter(cat.name); setPage(1); }}
                >
                  <span>{cat.name}</span>
                  <span className="category-count">{cat.count}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Price Range */}
          <div className="filters-section">
            <h4 className="filters-title">Price Range (FCFA)</h4>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                className="form-input"
                type="number"
                placeholder="Min"
                min="0"
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
              />
              <span style={{ color: 'var(--text-muted)' }}>–</span>
              <input
                className="form-input"
                type="number"
                placeholder="Max"
                min="0"
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          {/* Minimum Rating */}
          <div className="filters-section">
            <h4 className="filters-title">Customer Rating</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              {[
                { label: '4 Stars & Above', val: '4' },
                { label: '3 Stars & Above', val: '3' },
                { label: '2 Stars & Above', val: '2' },
              ].map((r) => (
                <label key={r.val} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="rating-filter"
                    checked={minRating === r.val}
                    onChange={() => { setMinRating(minRating === r.val ? '' : r.val); setPage(1); }}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Stock Availability */}
          <div className="filters-section">
            <h4 className="filters-title">Availability</h4>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => { setInStockOnly(e.target.checked); setPage(1); }}
              />
              <span>In Stock Only</span>
            </label>
          </div>

          <div className="mobile-filters-apply">
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {total} Product{total === 1 ? '' : 's'}
            </button>
          </div>
        </aside>

        {/* Product Grid Area */}
        <main>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <div style={{ width: '36px', height: '36px', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 1rem' }} />
              <p>Loading products catalog...</p>
              <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-light)" strokeWidth="1.5" style={{ margin: '0 auto 1rem' }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>No products found</h3>
              <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
                Try adjusting your filters, clearing search criteria, or expanding the price range.
              </p>
              <button className="btn btn-secondary" onClick={handleResetFilters}>
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="products-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    onSelect={onSelectProduct}
                    onOpenAuth={onOpenAuth}
                  />
                ))}
              </div>

              {/* Pagination */}
              {pages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', marginTop: '2.5rem' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, margin: '0 0.5rem' }}>
                    Page {page} of {pages}
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={page >= pages}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
