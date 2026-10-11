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
      <div className="catalog-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="catalog-title">
            {categoryFilter ? `${categoryFilter}` : searchQuery ? `Search: "${searchQuery}"` : 'Explore Marketplace'}
          </h1>
          <p className="catalog-subtitle">
            Showing {total} product{total === 1 ? '' : 's'} available from verified sellers
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <label style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>Sort By:</label>
          <select
            className="form-select"
            style={{ width: 'auto', minWidth: '160px' }}
            value={sort}
            onChange={(e) => { setSort(e.target.value); setPage(1); }}
          >
            <option value="newest">Newest Arrivals</option>
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="catalog-layout">
        {/* Filters Sidebar */}
        <aside className="filters-sidebar">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.9375rem' }}>Filters</span>
            <button
              onClick={handleResetFilters}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Reset All
            </button>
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
