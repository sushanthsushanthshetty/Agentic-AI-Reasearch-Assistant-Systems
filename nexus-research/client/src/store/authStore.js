import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { preferencesService } from '../services/preferences';

export const useAuthStore = create(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => {
        if (user && !preferencesService.getProfileName()) {
          preferencesService.setProfileName(user.name);
        }
        set({ user });
      },
      logout: () => {
        localStorage.removeItem('nexus_access');
        localStorage.removeItem('nexus_refresh');
        set({ user: null });
      },
    }),
    {
      name: 'nexus-auth',
      onRehydrateStorage: () => (state) => {
        if (state && state.user) {
          const localName = preferencesService.getProfileName();
          if (localName && localName !== state.user.name) {
            state.user.name = localName;
          }
        }
      },
    }
  )
);
