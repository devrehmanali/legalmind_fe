import { create } from "zustand";
import { persist } from "zustand/middleware";

/**
 * User profile information
 * Synced from server during login/session checks
 */
export interface AuthUser {
  id: string;
  email: string;
  full_name?: string;
  locale?: "en" | "ar";
  theme?: "light" | "dark" | "system";
}

/**
 * Client-side authentication state store
 * 
 * IMPORTANT: This store does NOT hold tokens
 * Tokens are stored only in HTTP-only cookies
 * 
 * Responsibilities:
 * - Track authentication status
 * - Store user profile
 * - Provide auth state to client components
 */
export interface AuthStore {
  // State
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;

  // Actions
  setUser: (user: AuthUser | null) => void;
  setAuthenticated: (authenticated: boolean) => void;
  setLoading: (loading: boolean) => void;
  setInitialized: (initialized: boolean) => void;

  /**
   * Clear all auth state (called on logout or auth failure)
   */
  clearAuth: () => void;

  /**
   * Update user preferences (theme, locale)
   */
  updateUserPreferences: (locale?: "en" | "ar", theme?: "light" | "dark" | "system") => void;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // Initial state
      user: null,
      isAuthenticated: false,
      isLoading: false,
      initialized: false,

      // Setters
      setUser: (user) => set({
        user,
        isAuthenticated: !!user
      }),

      setAuthenticated: (authenticated) => set({
        isAuthenticated: authenticated
      }),

      setLoading: (loading) => set({
        isLoading: loading
      }),

      setInitialized: (initialized) => set({
        initialized
      }),

      /**
       * Clear authentication state
       * Called on:
       * - User logout
       * - Auth failure (401/403)
       * - Session expiration
       */
      clearAuth: () => {
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
        // Note: Token is cleared by the backend via cookie deletion
        // We don't need to clear localStorage for tokens
        // (they shouldn't be stored there)
      },

      /**
       * Update user preferences locally
       * In a real app, also sync to backend
       */
      updateUserPreferences: (locale, theme) => {
        const user = get().user;
        if (user) {
          set({
            user: {
              ...user,
              locale: locale ?? user.locale,
              theme: theme ?? user.theme,
            },
          });
        }
      },
    }),
    {
      name: "auth-store",
      // Only persist user profile and preferences
      // NOT the authentication state (it's transient)
      partialize: (state) => ({
        user: state.user,
      }),
    }
  )
);
