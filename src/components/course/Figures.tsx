import React from 'react';

/** Large numbers with their labels underneath. */
export const Figures: React.FC<{ items: [value: string, label: string][]; className?: string }> = ({ items, className = '' }) => (
  <dl className={`flex flex-wrap gap-x-10 gap-y-6 sm:gap-x-14 ${className}`}>
    {items.map(([value, label]) => (
      <div key={label} className="flex flex-col-reverse">
        <dt className="mt-1 font-semibold">{label}</dt>
        <dd className="text-5xl font-extrabold leading-none tracking-[-0.03em] tabular-nums sm:text-6xl">{value}</dd>
      </div>
    ))}
  </dl>
);
