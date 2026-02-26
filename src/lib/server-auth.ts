/**
 * Server-side authentication helper
 * 
 * Purpose:
 * - Verify authentication on server components
 * - Call backend /auth/me to validate session
 * - Redirect unauthenticated users server-side
 * 
 * Usage in Server Components:
 * const session = await verifyServerSession();
 * if (!session) {
 *   redirect('/auth');
 * }
 * 
 * IMPORTANT:
 * - This calls the backend to verify cookies are valid
 * - Never rely on client-side auth state for protection
 * - Always verify server-side for protected routes
 */

import { env } from './env';

export interface VerifiedSession {
  user: {
    id: string;
    email: string;
    name?: string;
    // account status fields (optional, propagated from backend /auth/me)
    status?: string;
    isBlocked?: boolean;
    isApproved?: boolean;
  };
  authenticated: boolean;
}

/**
 * Verify authentication by calling backend /auth/me
 * 
 * This is the source of truth for server-side auth checks.
 * Uses HTTP-only cookies automatically (included in fetch).
 * 
 * Returns:
 * - VerifiedSession if authenticated
 * - null if not authenticated
 * 
 * Flow:
 * 1. Check if auth cookie exists
 * 2. Call backend /auth/me
 * 3. Backend validates token and returns user data
 * 4. If 401 returned, refresh cookie is invalid too
 */
export async function verifyServerSession(): Promise<VerifiedSession | null> {
  try {
    // Use the backend URL directly to avoid proxy loops when running server-side
    const authMeUrl = `${env.backendUrl}/api/v1/auth/me`;


    const response = await fetch(authMeUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // CRITICAL: Include credentials to send HTTP-only cookies
      // This is needed even on server-side for cross-origin requests
      credentials: 'include',
      cache: 'no-store', // Don't cache auth responses
    });

    // If not authenticated, return null
    if (!response.ok) {
      if (response.status === 401) {
        // Token invalid or expired (refresh also expired)
        return null;
      }
      throw new Error(`Auth verification failed: ${response.status}`);
    }

    const data = await response.json();

    if (data.authenticated && data.user) {
      // Pass through account status information if backend provides it
      const user = {
        ...data.user,
        status: data.user.status ?? data.status ?? undefined,
        isBlocked: data.user.isBlocked ?? data.isBlocked ?? undefined,
        isApproved: data.user.isApproved ?? data.isApproved ?? undefined,
      };

      return {
        user,
        authenticated: true,
      };
    }

    return null;
  } catch (error) {
    console.error('[Server Auth] Session verification error:', {
      error: error instanceof Error ? error.message : String(error),
      type: error instanceof Error ? error.constructor.name : typeof error,
    });
    return null;
  }
}

/**
 * Require authentication on server component
 * Throws if not authenticated
 * 
 * Usage:
 * const session = await requireServerAuth();
 * Guaranteed to have session here
 */
export async function requireServerAuth(): Promise<VerifiedSession> {
  const session = await verifyServerSession();
  
  if (!session) {
    throw new Error('Unauthorized: No valid session');
  }

  return session;
}

/**
 * Check if server has valid authentication
 * Non-throwing version
 */
export async function isServerAuthenticated(): Promise<boolean> {
  const session = await verifyServerSession();
  return session !== null;
}
