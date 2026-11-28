import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { preferencesService } from '../services/preferences';

export function useAppReducedMotion() {
  const systemReduced = useReducedMotion();
  const [pref, setPref] = useState(() => preferencesService.getMotion());

  useEffect(() => {
    const handleStorage = () => {
      setPref(preferencesService.getMotion());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (pref === 'reduce') return true;
  if (pref === 'no-preference') return false;
  return Boolean(systemReduced);
}
