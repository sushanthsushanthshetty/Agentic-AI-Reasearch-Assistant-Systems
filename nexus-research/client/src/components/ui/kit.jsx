export function Button({ children, variant = 'primary', className = '', disabled, ...p }) {
  const base =
    'inline-flex items-center justify-center font-semibold text-[13px] rounded-pill min-h-[44px] px-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 transition-all duration-150 active:scale-[0.98] active:duration-75 disabled:bg-rule disabled:text-muted disabled:border-transparent disabled:cursor-not-allowed disabled:opacity-100 disabled:active:scale-100';
  const styles = disabled
    ? 'bg-rule text-muted border-transparent'
    : variant === 'primary'
    ? 'bg-accent text-accent-on hover:bg-accent-text active:bg-accent-text'
    : variant === 'secondary' || variant === 'ghost'
    ? 'bg-transparent border-[1.5px] border-rule-strong text-ink hover:bg-accent-wash active:bg-accent-wash'
    : 'bg-rule text-ink hover:bg-accent-wash';

  return (
    <button className={`${base} ${styles} ${className}`} disabled={disabled} {...p}>
      {children}
    </button>
  );
}

export function Badge({ children, variant = 'outline', className = '' }) {
  const isSolid = variant === 'solid';
  const isRetracted = variant === 'retracted';
  const isMock = variant === 'mock';

  if (isRetracted) {
    return (
      <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-pill border border-danger-wash text-danger-text line-through ${className}`}>
        {children}
      </span>
    );
  }

  if (isSolid) {
    return (
      <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-pill bg-accent text-accent-on ${className}`}>
        {children}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-pill border border-rule-strong text-body bg-transparent ${className}`}>
      {isMock && <span className='font-bold'>[Simulated data] </span>}
      {children}
    </span>
  );
}

export function Card({ children, className = '', ...p }) {
  return (
    <div className={`bg-surface border border-rule rounded-card p-4 ${className}`} {...p}>
      {children}
    </div>
  );
}

export function Input({ label, error, className = '', ...p }) {
  return (
    <div className='w-full'>
      {label && <label className='text-[12px] font-medium text-muted mb-1.5 block'>{label}</label>}
      <input
        className={`w-full bg-surface border border-rule-strong rounded-input px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition ${error ? 'border-danger' : ''} ${className}`}
        aria-describedby={error ? 'err' : undefined}
        {...p}
      />
      {error && (
        <div id='err' className='mt-1.5 p-2 border border-danger-wash rounded-card text-xs font-medium text-danger-text bg-danger-wash'>
          <span className='font-bold'>Error</span> {error}
        </div>
      )}
    </div>
  );
}

export function Spinner({ size = 20 }) {
  return (
    <span
      className='inline-block animate-spin rounded-full border-2 border-accent border-t-transparent'
      style={{ width: size, height: size }}
      role='status'
      aria-label='Loading'
    />
  );
}

export function Skeleton({ className = 'h-4 w-full', ...p }) {
  return (
    <div
      className={`relative overflow-hidden rounded bg-wash shimmer motion-reduce:animate-none ${className}`}
      {...p}
    />
  );
}

export function MockBanner() {
  return (
    <div className='w-full bg-simulated-wash text-simulated-text text-[12px] font-medium py-1.5 px-4 text-center rounded-t-[18px] border-b border-simulated-wash/40'>
      Simulated data mode
    </div>
  );
}
