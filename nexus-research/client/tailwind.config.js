/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{jsx,js}"],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Neutrals
        paper: 'var(--color-paper)',
        surface: 'var(--color-surface)',
        wash: 'var(--color-wash)',
        ink: 'var(--color-ink)',
        body: 'var(--color-body)',
        muted: 'var(--color-muted)',
        rule: 'var(--color-rule)',
        'rule-strong': 'var(--color-rule-strong)',
        // Brand accent
        accent: 'var(--color-accent)',
        'accent-on': 'var(--color-accent-on)',
        'accent-text': 'var(--color-accent-text)',
        'accent-wash': 'var(--color-accent-wash)',
        // Status colors
        success: 'var(--color-success)',
        'success-on': 'var(--color-success-on)',
        'success-text': 'var(--color-success-text)',
        'success-wash': 'var(--color-success-wash)',
        warning: 'var(--color-warning)',
        'warning-on': 'var(--color-warning-on)',
        'warning-text': 'var(--color-warning-text)',
        'warning-wash': 'var(--color-warning-wash)',
        danger: 'var(--color-danger)',
        'danger-on': 'var(--color-danger-on)',
        'danger-text': 'var(--color-danger-text)',
        'danger-wash': 'var(--color-danger-wash)',
        simulated: 'var(--color-simulated)',
        'simulated-on': 'var(--color-simulated-on)',
        'simulated-text': 'var(--color-simulated-text)',
        'simulated-wash': 'var(--color-simulated-wash)',
        mono: 'var(--color-muted)',
      },
      borderRadius: {
        frame: '20px',
        card: '12px',
        input: '12px',
        pill: '999px',
      },
      borderWidth: {
        '1.5': '1.5px',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Newsreader', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        none: 'none',
      },
    },
  },
  plugins: [require('@tailwindcss/typography'), require('@tailwindcss/forms')],
};
