import React from 'react';
import { preferencesService } from '../../services/preferences';

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function UserAvatar({
  name = '',
  style: styleProp,
  size = 'md', // 'sm' (32px) | 'md' (40px) | 'lg' (48px) | 'xl' (64px)
  className = '',
}) {
  const activeStyle = styleProp || preferencesService.getAvatarStyle();
  const initials = getInitials(name);

  const sizeClasses = {
    sm: 'w-8 h-8 text-[11px]',
    md: 'w-10 h-10 text-xs',
    lg: 'w-12 h-12 text-sm',
    xl: 'w-16 h-16 text-xl',
  };

  const containerSize = sizeClasses[size] || sizeClasses.md;

  if (activeStyle === 'graph') {
    return (
      <div
        className={`rounded-full shrink-0 flex items-center justify-center bg-surface border border-rule ${containerSize} ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-3/5 h-3/5" fill="none">
          <circle cx="6" cy="18" r="2.5" fill="var(--color-accent)" />
          <circle cx="18" cy="18" r="2.5" fill="var(--color-accent)" />
          <circle cx="12" cy="6" r="2.5" fill="var(--color-accent)" />
          <path
            d="M7.5 16.5 L10.5 8 M16.5 16.5 L13.5 8 M8.5 18 L15.5 18"
            stroke="var(--color-accent)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
    );
  }

  if (activeStyle === 'accent') {
    return (
      <div
        className={`rounded-full shrink-0 flex items-center justify-center font-medium bg-accent-wash text-accent-text border border-accent/20 ${containerSize} ${className}`}
        aria-hidden="true"
      >
        {initials}
      </div>
    );
  }

  if (activeStyle === 'ink') {
    return (
      <div
        className={`rounded-full shrink-0 flex items-center justify-center font-medium bg-ink text-surface ${containerSize} ${className}`}
        aria-hidden="true"
      >
        {initials}
      </div>
    );
  }

  if (activeStyle === 'outline') {
    return (
      <div
        className={`rounded-full shrink-0 flex items-center justify-center font-medium bg-surface text-ink border border-rule-strong ${containerSize} ${className}`}
        aria-hidden="true"
      >
        {initials}
      </div>
    );
  }

  // Default: 'initials'
  return (
    <div
      className={`rounded-full shrink-0 flex items-center justify-center font-medium bg-wash text-ink border border-rule ${containerSize} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
