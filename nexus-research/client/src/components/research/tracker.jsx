import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

function rowClass(status) {
  if (status === 'completed') return 'border-success-wash bg-success-wash/40 text-success-text';
  if (status === 'active') return 'border-accent-wash bg-accent-wash/60 text-accent-text';
  return 'border-rule bg-surface text-muted';
}

export function AgentStepTracker({ steps }) {
  return (
    <div className="space-y-2" aria-live="polite">
      {steps.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          className={'flex items-center gap-3 px-3 py-2 rounded-card border text-xs font-medium ' + rowClass(s.status)}
        >
          {s.status === 'completed' ? (
            <span className="w-4 h-4 rounded-full bg-success text-success-on flex items-center justify-center shrink-0">
              <Check size={11} strokeWidth={3} />
            </span>
          ) : s.status === 'active' ? (
            <span className="w-4 h-4 rounded-full border-2 border-accent flex items-center justify-center shrink-0">
              <Loader2 size={11} className="animate-spin text-accent" />
            </span>
          ) : (
            <span className="w-4 h-4 rounded-full border border-rule-strong bg-paper inline-block shrink-0" />
          )}
          <span className={s.status === 'pending' ? 'text-muted' : 'text-ink'}>
            {i + 1}. {s.label}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

export function PlanVisualizer({ plan }) {
  if (!plan || !plan.length) return null;
  return (
    <div className="mt-3 space-y-1.5">
      {plan.map((p) => (
        <details
          key={p.stepId}
          className="bg-paper border border-rule rounded-card px-3 py-2 text-xs text-body"
        >
          <summary className="cursor-pointer font-medium text-ink flex items-center justify-between">
            <span>
              {p.stepId}. {p.description}
            </span>
            <span className="text-[10px] font-mono text-muted bg-surface px-1.5 py-0.5 rounded border border-rule">
              {p.tool}
            </span>
          </summary>
        </details>
      ))}
    </div>
  );
}

export function ProfileSelector({ value, onChange }) {
  const opts = [
    { id: 'student', label: 'Student' },
    { id: 'academic', label: 'Academic' },
    { id: 'industry', label: 'Industry' },
  ];
  return (
    <div className="flex bg-wash border border-rule rounded-pill p-1 gap-1">
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`relative flex-1 px-3 py-1.5 rounded-pill text-xs font-medium transition ${
            value === o.id
              ? 'bg-surface text-ink shadow-sm'
              : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
