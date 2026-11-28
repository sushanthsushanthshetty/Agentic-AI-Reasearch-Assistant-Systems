import React from 'react';

export function StatusPill({ status, label, className = '' }) {
  const configs = {
    verified: { wash: 'bg-success-wash', text: 'text-success-text' },
    unknown: { wash: 'bg-warning-wash', text: 'text-warning-text' },
    retracted: { wash: 'bg-danger-wash', text: 'text-danger-text', fontWeight: 'font-bold' },
    simulated: { wash: 'bg-simulated-wash', text: 'text-simulated-text' },
    neutral: { wash: 'bg-transparent', text: 'text-body', border: 'border-rule-strong' },
  };
  const config = configs[status] || configs.neutral;
  return (
    <span
      className={
        'inline-flex items-center gap-1 text-[12px] font-medium rounded-full px-2.5 py-0.5 ' +
        config.wash +
        ' ' +
        config.text +
        (config.border ? ' border ' + config.border : '') +
        (config.fontWeight ? ' ' + config.fontWeight : '') +
        ' ' +
        className
      }
    >
      {label}
    </span>
  );
}

export function VerificationBadge({ status, title, className = '' }) {
  const configs = {
    verified: { wash: 'bg-success-wash', text: 'text-success-text', dot: 'bg-success' },
    unknown: { wash: 'bg-warning-wash', text: 'text-warning-text', dot: 'bg-warning' },
    retracted: { wash: 'bg-danger-wash', text: 'text-danger-text', dot: 'bg-danger' },
    simulated: { wash: 'bg-simulated-wash', text: 'text-simulated-text', dot: 'bg-simulated' },
  };
  const config = configs[status] || configs.verified;
  return (
    <span className={'inline-flex items-center gap-1.5 text-[12px] font-medium px-3 py-1 rounded-full ' + config.wash + ' ' + config.text + ' ' + className}>
      <span className={'w-1.5 h-1.5 rounded-full ' + config.dot} />
      <span>{title}</span>
    </span>
  );
}
