/**
 * Verification ledger row (2a)
 * Used for every list of sources or citations.
 * Layout: numbered index (fixed 24px column), title + metadata, status pill.
 * Rows separated by 1px rule lines. No card borders around individual rows.
 */
export function LedgerRow({ index, title, meta, status, className = '', clickable = false, onClick = () => {} }) {
  return (
    <div className={
      `group flex items-center gap-3 py-2.5 px-3 ${clickable ? 'cursor-pointer hover:bg-accent-wash' : ''} ${className}`
    } onClick={clickable ? onClick : undefined}>
      <div className="w-6 shrink-0 text-[13px] font-medium text-muted select-none">
        {index}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold text-ink leading-snug truncate" title={title}>
          {title}
        </div>
        {meta && (
          <div className="text-[13px] text-muted truncate">{meta}</div>
        )}
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        {typeof status === 'string' ? (
          <span className="text-[12px] font-medium text-muted">{status}</span>
        ) : (
          status
        )}
      </div>
    </div>
  );
}

export function LedgerSeparator() {
  return <div className="h-px bg-rule w-full" />;
}
