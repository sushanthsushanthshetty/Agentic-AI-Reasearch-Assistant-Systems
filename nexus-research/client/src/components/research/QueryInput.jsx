export function QueryInput({ value, onChange, onSubmit, busy }) {
  return (
    <div>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        maxLength={2000}
        placeholder="Ask a scientific, clinical, or technical question..."
        className="w-full bg-surface border border-rule-strong rounded-input p-3 text-sm text-ink placeholder:text-muted focus:border-accent focus-visible:ring-2 focus-visible:ring-accent focus:outline-none transition resize-none leading-relaxed"
      />
      <div className="text-[11px] font-mono text-muted mt-1 text-right">{value.length} / 2000</div>
    </div>
  );
}
export default QueryInput;
