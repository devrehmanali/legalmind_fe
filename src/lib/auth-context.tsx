'use client';

import React, { createContext, useContext, useEffect } from 'react';
import { useAuthStore, type AuthUser } from '@/store/useAuthStore';
import { authService } from './api';

/**
 * Client-side auth context
 * Bridges server authentication (via cookies) to client state (Zustand)
 * 
 * Architecture:
 * - Frontend is NOT source of truth (backend is)
 * - Client state mirrors server authentication state
 * - Cookies drive authentication (HTTP-only, secure)
 * - API client handles token refresh automatically on 401
 * - This context syncs client state with server
 * 
 * Responsibilities:
 * - Initialize auth state on app load
 * - Provide login/logout functions
 * - Sync with server session
 * - Handle auth state changes globally
 */

export interface AuthContextType {
  // State
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  initialized: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Auth provider component
 * Should be placed high in the component tree (e.g., in layout)
 * Handles session initialization and provides auth context
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const {
    user,
    isAuthenticated,
    isLoading,
    initialized,
    setUser,
    setAuthenticated,
    setLoading,
    setInitialized,
    clearAuth,
  } = useAuthStore();

  /**
   * Initialize auth state on app load
   * Calls /auth/me to check if user has valid session
   * If 401 received, apiClient automatically attempts refresh
   * This ensures client state matches server state
   */
  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true);
      try {
        // Check current session with server
        const session = await authService.getMe();

        // Backend returns user data directly
        if (session && session.email) {
          setUser({
            id: String(session.id),
            email: session.email,
            full_name: session.full_name,
          });
          setAuthenticated(true);
        } else {
          setAuthenticated(false);
        }
      } catch (error) {
        // Not authenticated or session check failed
        // Likely due to expired refresh token or no auth
        // This is expected if user hasn't logged in
        setAuthenticated(false);
        console.log(error, "[AuthProvider] Initialization error");
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    // Only initialize once
    if (!initialized) {
      initializeAuth();
    }
  }, [initialized, setUser, setAuthenticated, setLoading, setInitialized]);

  /**
   * Handle login flow
   * 
   * Flow:
   * 1. Call login endpoint (backend sets access_token + refresh_token cookies)
   * 2. Call /auth/me to sync client state with server
   * 3. Update Zustand store with user data
   */
  const handleLogin = async (email: string, password: string): Promise<void> => {
    setLoading(true);
    try {
      // Call login endpoint
      // Backend sets HTTP-only cookies: access_token, refresh_token
      const response = await authService.login({ email, password });

      // Backend returns user data directly
      if (response && response.email) {
        setUser({
          id: String(response.id),
          email: response.email,
          full_name: response.full_name,
        });
        setAuthenticated(true);
      } else {
        throw new Error('Login successful but session not established');
      }
    } catch (error) {
      clearAuth();
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle registration flow
   * 
   * Flow:
   * 1. Call register endpoint (backend creates user + sets auth cookies)
   * 2. Call /auth/me to sync client state with server
   * 3. Update Zustand store with user data
   */
  const handleRegister = async (
    email: string,
    password: string,
    fullName: string
  ): Promise<void> => {
    setLoading(true);
    try {
      // Call register endpoint
      // Backend creates user + sets auth cookies
      const response = await authService.register({
        email,
        password,
        full_name: fullName,
      });

      //Always set immidiate state untill cookies are persisted before making authenticated request
      // HTTP-only cookies need time to sync across browser processes
      // Backend returns user data directly (not wrapped in user object)
      if (response && response.email) {
        setUser({
          id: String(response.id),
          email: response.email,
          full_name: response.full_name,
        });
        setAuthenticated(true);
      } else {
        throw new Error('Registration successful but session not established');
      }
    } catch (error) {
      clearAuth();
      throw error;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle logout flow
   * 
   * Flow:
   * 1. Call logout endpoint (backend clears cookies)
   * 2. Clear client state unconditionally
   * 
   * Note: We clear state even if logout request fails
   * because cookies are the source of truth
   */
  const handleLogout = async (): Promise<void> => {
    setLoading(true);
    try {
      // Call logout endpoint to clear server-side cookies
      await authService.logout();
    } catch (error) {
      // Even if logout request fails, clear client state
      // Cookies are cleared by server, but if request fails
      // we still need to sync client state
      clearAuth();
      setAuthenticated(false);
      console.log(error, "[AuthProvider] Logout error");
    } finally {
      // Clear client auth state unconditionally
      // This ensures client state matches server (cookies cleared)
      clearAuth();
      setLoading(false);

      // Invalidate all cached queries
      // (TanStack Query cache should be cleared)
      if (typeof window !== 'undefined') {
        // If using React Query, invalidate all queries here
        // queryClient.clear();
      }
    }
  };

  /**
   * Refresh/validate current session with server
   */
  const handleRefreshSession = async (): Promise<void> => {
    try {
      const session = await authService.getMe();

      // Backend returns user data directly (not wrapped in user object)
      if (session && session.email) {
        setUser({
          id: String(session.id),
          email: session.email,
          full_name: session.full_name,
        });
        setAuthenticated(true);
      } else {
        clearAuth();
      }
    } catch (error) {
      clearAuth();
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    initialized,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    refreshSession: handleRefreshSession,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook to use auth context in Client Components
 * 
 * Example:
 * const { user, isAuthenticated, login, logout } = useAuth();
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
