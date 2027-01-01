import React from 'react';

/** Large numbers with their labels underneath. */
export const Figures: React.FC<{ items: [value: string, label: string][]; className?: string }> = ({ items, className = '' }) => (
  <dl className={`flex flex-wrap gap-x-10 gap-y-6 max-sm:[&>div]:min-w-[40%] sm:gap-x-14 ${className}`}>
    {items.map(([value, label]) => (
      <div key={label} className="flex flex-col-reverse">
        <dt className="mt-2 text-[15px] text-[var(--sub-color)]">{label}</dt>
        <dd className="figure text-4xl sm:text-5xl">{value}</dd>
      </div>
    ))}
  </dl>
);
