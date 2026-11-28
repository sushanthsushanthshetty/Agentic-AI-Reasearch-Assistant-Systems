import { create } from 'zustand';
export const useSessionStore = create((set) => ({ sessions: [], total: 0, setSessions: (sessions, total) => set({ sessions, total }) }));
