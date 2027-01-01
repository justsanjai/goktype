import React from 'react';
import { Star } from 'lucide-react';

export const Stars: React.FC<{ count: number; size?: string; animate?: boolean }> = ({
  count,
  size = 'w-3.5 h-3.5',
  animate = false,
}) => (
  <span className="inline-flex gap-0.5" role="img" aria-label={`${count} of 3 stars`}>
    {[1, 2, 3].map((n) => (
      <Star
        key={n}
        className={`${size} ${animate && n <= count ? 'star-in' : ''}`}
        style={{
          animationDelay: animate ? `${n * 160}ms` : undefined,
          color: n <= count ? 'var(--text-color)' : 'var(--line-strong)',
          fill: n <= count ? 'var(--star, var(--brand))' : 'transparent',
        }}
      />
    ))}
  </span>
);
