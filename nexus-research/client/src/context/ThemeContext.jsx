import React, { createContext, useContext, useState, useEffect } from 'react';
import { preferencesService } from '../services/preferences';

const ThemeContext = createContext({
  theme: 'system',
  resolved: 'light',
  setTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => preferencesService.getTheme());

  const getSystemTheme = () => {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  };

  const [resolved, setResolved] = useState(() => {
    const saved = preferencesService.getTheme();
    return saved === 'system' ? getSystemTheme() : saved;
  });

  const applyTheme = (targetTheme) => {
    const nextResolved = targetTheme === 'system' ? getSystemTheme() : targetTheme;
    setResolved(nextResolved);
    try {
      document.documentElement.setAttribute('data-theme', nextResolved);
      document.documentElement.style.colorScheme = nextResolved;
    } catch {}
  };

  const setTheme = (newTheme) => {
    setThemeState(newTheme);
    preferencesService.setTheme(newTheme);
    applyTheme(newTheme);
  };

  useEffect(() => {
    applyTheme(theme);

    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e) => {
      const currentTheme = preferencesService.getTheme();
      if (currentTheme === 'system') {
        const nextResolved = e.matches ? 'dark' : 'light';
        setResolved(nextResolved);
        document.documentElement.setAttribute('data-theme', nextResolved);
        document.documentElement.style.colorScheme = nextResolved;
      }
    };

    mql.addEventListener('change', handleMediaChange);
    return () => mql.removeEventListener('change', handleMediaChange);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, resolved, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
}
