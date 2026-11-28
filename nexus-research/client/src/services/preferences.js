/**
 * preferences.js
 * Safe localStorage wrapper for nexus.* configuration keys.
 * Resilient against blocked storage or JSON parsing issues.
 */

const STORAGE_PREFIX = 'nexus.';

function getSafeItem(key, fallback = null) {
  try {
    const val = localStorage.getItem(STORAGE_PREFIX + key);
    if (val === null || val === undefined) return fallback;
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  } catch {
    return fallback;
  }
}

function setSafeItem(key, value) {
  try {
    const serialized = typeof value === 'string' ? value : JSON.stringify(value);
    localStorage.setItem(STORAGE_PREFIX + key, serialized);
    return true;
  } catch {
    return false;
  }
}

export const preferencesService = {
  // Theme: 'light' | 'dark' | 'system'
  getTheme() {
    return getSafeItem('theme', 'system');
  },
  setTheme(theme) {
    setSafeItem('theme', theme);
  },

  // Density: 'comfortable' | 'compact'
  getDensity() {
    return getSafeItem('density', 'comfortable');
  },
  setDensity(density) {
    setSafeItem('density', density);
    try {
      document.documentElement.setAttribute('data-density', density);
    } catch {}
  },

  // Motion: 'system' | 'reduce' | 'no-preference'
  getMotion() {
    return getSafeItem('motion', 'system');
  },
  setMotion(motion) {
    setSafeItem('motion', motion);
    try {
      document.documentElement.setAttribute('data-motion', motion);
    } catch {}
  },

  // Font size: 'small' (14px) | 'default' (16px) | 'large' (18px)
  getFontSize() {
    return getSafeItem('fontSize', 'default');
  },
  setFontSize(fontSize) {
    setSafeItem('fontSize', fontSize);
    try {
      if (fontSize === 'small') document.documentElement.style.fontSize = '14px';
      else if (fontSize === 'large') document.documentElement.style.fontSize = '18px';
      else document.documentElement.style.fontSize = '16px';
    } catch {}
  },

  // Research Defaults
  getResearchDefaults() {
    return (
      getSafeItem('research_defaults', {
        perspective: 'student',
        exportFormat: 'markdown',
        includeSimulatedInExports: false,
        sources: {
          arxiv: true,
          semanticscholar: true,
          crossref: true,
        },
        showVerificationDetails: true,
      })
    );
  },
  setResearchDefaults(defs) {
    setSafeItem('research_defaults', defs);
  },

  // Export Defaults
  getExportDefaults() {
    return (
      getSafeItem('export_defaults', {
        format: 'markdown',
        filenamePattern: '{year}-{first-author}-{topic}',
        includeVerificationColumn: true,
      })
    );
  },
  setExportDefaults(defs) {
    setSafeItem('export_defaults', defs);
  },

  // Notification Settings
  getNotifications() {
    return (
      getSafeItem('notifications', {
        emailOnComplete: false,
        alertOnRetraction: true,
      })
    );
  },
  setNotifications(n) {
    setSafeItem('notifications', n);
  },

  // Profile preferences
  getProfileName() {
    return getSafeItem('profile_name', '');
  },
  setProfileName(name) {
    setSafeItem('profile_name', name);
  },

  getAvatarStyle() {
    return getSafeItem('avatar_style', 'initials');
  },
  setAvatarStyle(style) {
    setSafeItem('avatar_style', style);
  },

  // Clear all local preferences
  clearAll() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));

      // Re-apply defaults
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.style.colorScheme = 'light';
      document.documentElement.setAttribute('data-density', 'comfortable');
      document.documentElement.setAttribute('data-motion', 'system');
      document.documentElement.style.fontSize = '16px';
      return true;
    } catch {
      return false;
    }
  },
};
