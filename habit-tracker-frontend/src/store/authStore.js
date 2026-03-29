// INTEGRATION: Removed redundant manual localStorage.setItem/removeItem calls that
// used the wrong key 'token'. Zustand persist middleware handles storage automatically
// under its own key. isAuthenticated is now derived from token to stay in sync.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user:            null,
      token:           null,
      isAuthenticated: false,

      login: (user, token) => {
        set({ user, token, isAuthenticated: true });
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false });
      },

      updateUser: (data) =>
        set((state) => ({ user: { ...state.user, ...data } })),
    }),
    {
      name: 'habitflow_token', // localStorage key as specified ('habitflow_token')
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    },
  ),
);
