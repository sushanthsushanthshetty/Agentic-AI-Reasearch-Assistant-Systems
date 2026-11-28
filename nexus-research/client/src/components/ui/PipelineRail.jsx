import React from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';

export function PipelineRail({ steps, className = '' }) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className={`space-y-0.5 ${className}`} aria-live="polite">
      {steps.map((step, idx) => {
        const isCompleted = step.status === 'completed';
        const isActive = step.status === 'active';
        const isPending = !isCompleted && !isActive;
        const isLast = idx === steps.length - 1;

        return (
          <div key={step.label || idx} className="relative flex items-start gap-3 pb-3">
            {/* Vertical connector line */}
            {!isLast && (
              <div
                className={`absolute left-[11px] top-6 bottom-0 w-[1.5px] transition-colors duration-300 ${
                  isCompleted ? 'bg-accent' : 'bg-rule'
                }`}
              />
            )}

            {/* Step Icon / Dot */}
            <div className="relative z-10 shrink-0 mt-0.5">
              {isCompleted ? (
                <div className="w-[22px] h-[22px] rounded-full bg-accent text-accent-on flex items-center justify-center">
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <motion.path
                      d="M3 7.5L5.5 10L11 4.5"
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: prefersReduced ? 0 : 0.3, ease: 'easeOut' }}
                    />
                  </svg>
                </div>
              ) : isActive ? (
                <motion.div
                  className="w-[22px] h-[22px] rounded-full bg-accent-wash border-2 border-accent flex items-center justify-center"
                  animate={
                    prefersReduced
                      ? {}
                      : { scale: [1, 1.12, 1], opacity: [1, 0.85, 1] }
                  }
                  transition={{
                    repeat: Infinity,
                    duration: 1.8,
                    ease: 'easeInOut',
                  }}
                >
                  <span className="w-2 h-2 rounded-full bg-accent" />
                </motion.div>
              ) : (
                <div className="w-[22px] h-[22px] rounded-full bg-paper border border-rule-strong flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-rule-strong" />
                </div>
              )}
            </div>

            {/* Step Name & Details */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="min-w-0 flex-1 pt-0.5"
            >
              <div
                className={`text-[13px] leading-tight transition-colors duration-200 ${
                  isActive
                    ? 'font-semibold text-accent-text'
                    : isCompleted
                    ? 'font-medium text-ink'
                    : 'text-muted'
                }`}
              >
                {step.label}
              </div>
              {step.detail && (
                <div className="text-[11px] text-muted mt-0.5 leading-snug truncate">
                  {step.detail}
                </div>
              )}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}
