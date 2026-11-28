import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAppReducedMotion } from '../../hooks/useAppReducedMotion';

/**
 * CountUp
 * Counts up tabular numbers over a specified duration (default 600ms).
 * Instant under prefers-reduced-motion.
 */
export function CountUp({ value = 0, duration = 0.6, suffix = '' }) {
  const prefersReduced = useAppReducedMotion();
  const [displayVal, setDisplayVal] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplayVal(value);
      return;
    }
    let startTime = null;
    const startVal = 0;
    const endVal = Number(value) || 0;
    let animId;

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / (duration * 1000), 1);
      // Linear smooth count without overshoot
      const current = Math.floor(startVal + (endVal - startVal) * progress);
      setDisplayVal(current);
      if (progress < 1) {
        animId = requestAnimationFrame(step);
      } else {
        setDisplayVal(endVal);
      }
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [value, duration, prefersReduced]);

  return <span className="tabular-nums">{displayVal}{suffix}</span>;
}

/**
 * AnimatedSparkline
 * SVG sparkline path that draws in via pathLength: 0 -> 1 over 500ms ease-out.
 */
export function AnimatedSparkline({
  data = [],
  stroke = 'var(--color-accent)',
  fill = 'var(--color-accent-wash)',
  width = 80,
  height = 28,
  className = '',
}) {
  const prefersReduced = useAppReducedMotion();
  const values = data.map((d) => (typeof d === 'number' ? d : d.val ?? 0));
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 1);
  const range = max - min || 1;
  const padding = 2;
  const w = width - padding * 2;
  const h = height - padding * 2;

  const points = values.map((v, i) => {
    const x = padding + (i / Math.max(values.length - 1, 1)) * w;
    const y = padding + h - ((v - min) / range) * h;
    return { x, y };
  });

  const linePath = points.reduce(
    (acc, p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`),
    ''
  );

  const areaPath = points.length
    ? `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`
    : '';

  return (
    <div className={`w-20 h-7 ${className}`}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        {/* Shaded Area */}
        <motion.path
          d={areaPath}
          fill={fill}
          initial={prefersReduced ? { opacity: 0.8 } : { opacity: 0 }}
          animate={{ opacity: 0.8 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
        {/* Stroke line with 500ms path draw-in */}
        <motion.path
          d={linePath}
          fill="none"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: prefersReduced ? 0 : 0.5, ease: 'easeOut' }}
        />
      </svg>
    </div>
  );
}

/**
 * AnimatedVerificationRing
 * Animates stroke-dashoffset over 700ms with synchronous CountUp in the center.
 */
export function AnimatedVerificationRing({
  percentage = 85,
  size = 144,
  strokeWidth = 7,
  label = 'Verified',
}) {
  const prefersReduced = useReducedMotion();
  const radius = 42;
  const circumference = 2 * Math.PI * radius; // ~263.89
  const targetOffset = circumference - (circumference * Math.min(Math.max(percentage, 0), 100)) / 100;

  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
        {/* Track */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#E4E1DA"
          strokeWidth={strokeWidth}
        />
        {/* Animated Progress Ring */}
        <motion.circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke="#1E7A4C"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={prefersReduced ? { strokeDashoffset: targetOffset } : { strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: targetOffset }}
          transition={{ duration: prefersReduced ? 0 : 0.7, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-ink tabular-nums">
          <CountUp value={percentage} duration={0.7} suffix="%" />
        </span>
        <span className="text-[11px] font-medium text-success-text">{label}</span>
      </div>
    </div>
  );
}
