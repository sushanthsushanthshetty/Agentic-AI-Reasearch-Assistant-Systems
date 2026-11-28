import { useState } from 'react';

export function Modal({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-none p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface border-[1.5px] border-ink rounded-card p-6 max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function Tooltip({ text, children }) {
  const [s, setS] = useState(false);
  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setS(true)}
      onMouseLeave={() => setS(false)}
      onFocus={() => setS(true)}
      onBlur={() => setS(false)}
    >
      {children}
      {s && (
        <span className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 text-[11px] font-medium bg-ink text-surface rounded px-2.5 py-1 whitespace-nowrap z-20 pointer-events-none">
          {text}
        </span>
      )}
    </span>
  );
}

export function ProgressRing({ value }) {
  const r = 18;
  const c = 2 * Math.PI * r;
  return (
    <svg width="48" height="48" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r={r} stroke="#DADADA" strokeWidth="3" fill="none" />
      <circle
        cx="24"
        cy="24"
        r={r}
        stroke="#111111"
        strokeWidth="3"
        fill="none"
        strokeDasharray={c}
        strokeDashoffset={c - (value / 100) * c}
        strokeLinecap="round"
      />
      <text x="24" y="28" textAnchor="middle" fill="#111111" fontSize="11" fontWeight="700">
        {value}
      </text>
    </svg>
  );
}
