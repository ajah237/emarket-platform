import React from 'react';

export default function RatingStars({ rating = 0, count, showCount = true }) {
  const rounded = Math.round(rating * 10) / 10;
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className="product-rating" title={`${rounded} out of 5 stars`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: '#f59e0b' }}>
        {stars.map((star) => {
          const filled = rating >= star;
          const half = !filled && rating >= star - 0.5;
          return (
            <svg
              key={star}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill={filled ? '#f59e0b' : half ? 'url(#half-star)' : 'none'}
              stroke="#f59e0b"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {half && (
                <defs>
                  <linearGradient id="half-star">
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="50%" stopColor="transparent" stopOpacity="1" />
                  </linearGradient>
                </defs>
              )}
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          );
        })}
      </div>
      <span style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '0.8125rem' }}>
        {rounded > 0 ? rounded.toFixed(1) : 'New'}
      </span>
      {showCount && count !== undefined && (
        <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>({count})</span>
      )}
    </div>
  );
}
