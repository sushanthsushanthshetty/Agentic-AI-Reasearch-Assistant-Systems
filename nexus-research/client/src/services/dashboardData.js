/**
 * dashboardData.js
 * Client adapter for dashboard widgets that do not yet have dedicated backend endpoints:
 * - Saved papers shelf (W9)
 * - Export history ledger (W10b)
 * - User notes scratchpad (W12)
 *
 * Data is persisted per-user in localStorage so each user has an isolated scratchpad
 * and saved library. Records created via the simulated environment carry isMock: true.
 */

const STORAGE_KEYS = {
  PAPERS: 'nexus_saved_papers_',
  EXPORTS: 'nexus_export_history_',
  NOTES: 'nexus_user_notes_',
};

export const dashboardAdapter = {
  // --- W9: Saved Papers ---
  getSavedPapers(userId = 'default') {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEYS.PAPERS}${userId}`);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  savePaper(userId = 'default', paper) {
    try {
      const papers = this.getSavedPapers(userId);
      const exists = papers.find((p) => (p.doi && p.doi === paper.doi) || p.id === paper.id);
      if (!exists) {
        const updated = [
          {
            ...paper,
            id: paper.id || `paper-${Date.now()}`,
            savedAt: new Date().toISOString(),
            isMock: true,
          },
          ...papers,
        ];
        localStorage.setItem(`${STORAGE_KEYS.PAPERS}${userId}`, JSON.stringify(updated));
        return updated;
      }
      return papers;
    } catch {
      return [];
    }
  },

  removeSavedPaper(userId = 'default', paperId) {
    try {
      const papers = this.getSavedPapers(userId);
      const updated = papers.filter((p) => p.id !== paperId && p.doi !== paperId);
      localStorage.setItem(`${STORAGE_KEYS.PAPERS}${userId}`, JSON.stringify(updated));
      return updated;
    } catch {
      return [];
    }
  },

  // --- W10b: Export History ---
  getExportHistory(userId = 'default') {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEYS.EXPORTS}${userId}`);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  addExportRecord(userId = 'default', record) {
    try {
      const exportsList = this.getExportHistory(userId);
      const updated = [
        {
          id: `export-${Date.now()}`,
          fileName: record.fileName || 'research-export.md',
          format: record.format || 'Markdown',
          date: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          sessionQuery: record.sessionQuery || 'Literature synthesis',
          sessionId: record.sessionId,
          isMock: Boolean(record.isMock),
        },
        ...exportsList,
      ];
      localStorage.setItem(`${STORAGE_KEYS.EXPORTS}${userId}`, JSON.stringify(updated));
      return updated;
    } catch {
      return [];
    }
  },

  // --- W12: Notes Scratchpad ---
  getUserNotes(userId = 'default') {
    try {
      return localStorage.getItem(`${STORAGE_KEYS.NOTES}${userId}`) || '';
    } catch {
      return '';
    }
  },

  saveUserNotes(userId = 'default', text) {
    try {
      localStorage.setItem(`${STORAGE_KEYS.NOTES}${userId}`, text);
      return true;
    } catch {
      return false;
    }
  },
};
