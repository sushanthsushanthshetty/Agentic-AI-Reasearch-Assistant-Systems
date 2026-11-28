/**
 * Metric strip (2d) - tinted cards for stats
 */
export function MetricCard({ label, value, color = 'accent', className = '' }) {
  const configs = {
    accent: { wash: 'bg-accent-wash', text: 'text-accent-text' },
    success: { wash: 'bg-success-wash', text: 'text-success-text' },
    warning: { wash: 'bg-warning-wash', text: 'text-warning-text' },
    danger: { wash: 'bg-danger-wash', text: 'text-danger-text' },
  };
  const config = configs[color] || configs.accent;

  return (
    <div className={`bg-${config.wash} border border-transparent rounded-card px-4 py-3 ${className}`}>
      <div className={`text-[13px] font-medium ${config.text}`}>{label}</div>
      <div className={`text-[24px] font-bold ${config.text} mt-0.5 tabular-nums`}>{value}</div>
    </div>
  );
}

export function MetricStrip({ metrics }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {metrics.map((m) => (
        <div key={m.label} className="bg-surface border border-rule rounded-card px-4 py-3">
          <div className="text-[13px] font-medium text-muted">{m.label}</div>
          <div className={`text-[24px] font-bold mt-0.5 tabular-nums ${m.color === 'verified' ? 'text-success-text' : m.color === 'flagged' ? 'text-warning-text' : m.color === 'retracted' ? 'text-danger-text' : 'text-accent-text'}`}>
            {m.value}
          </div>
        </div>
      ))}
    </div>
  );
}
