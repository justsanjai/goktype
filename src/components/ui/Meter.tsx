import React from 'react';

/** A ring that fills up. The track is a lighter step of the same colour. */
export const Ring: React.FC<{ value: number; label: string; size?: number; children?: React.ReactNode }> = ({ value, label, size = 132, children }) => {
  const width = 11;
  const r = (size - width) / 2;
  const length = 2 * Math.PI * r;
  const part = Math.max(0, Math.min(1, value));
  return (
    <div role="img" aria-label={label} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={width} stroke="color-mix(in oklab, var(--main-color) 18%, var(--bg-color))" />
        {part > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={width}
            strokeLinecap="round"
            stroke="var(--main-color)"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - part)}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        )}
      </svg>
      {children}
    </div>
  );
};

/** A thin bar that fills up. */
export const Bar: React.FC<{ value: number; label: string; className?: string }> = ({ value, label, className = '' }) => (
  <div
    role="progressbar"
    aria-label={label}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={Math.round(value * 100)}
    className={`h-2 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--main-color)_18%,var(--bg-color))] ${className}`}
  >
    <div className="h-full rounded-full bg-[var(--main-color)] transition-[width] duration-500" style={{ width: `${value * 100}%` }} />
  </div>
);
