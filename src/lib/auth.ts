import { cookies } from 'next/headers';

/**
 * Server-side authentication utilities
 * Handles token management via HTTP-only cookies
 * Safe for use in Server Components, Route Handlers, and Middleware
 */

const AUTH_COOKIE_NAME = 'authToken';
const REFRESH_COOKIE_NAME = 'refreshToken';

export interface ServerAuthUser {
  id: string;
  email: string;
  name?: string;
}

export interface ServerAuthSession {
  token: string;
  user: ServerAuthUser;
  expiresAt?: number;
}

/**
 * Get the current authenticated session from cookies
 * Returns null if not authenticated
 * @returns {Promise<ServerAuthSession | null>}
 */
export async function getServerSession(): Promise<ServerAuthSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    if (!token) {
      return null;
    }

    // Parse token payload if needed (basic JWT parsing)
    // Note: We don't validate the signature here (backend does)
    // This is just for reading user info from the token if embedded
    let user: ServerAuthUser | null = null;
    
    try {
      // Try to extract user from JWT payload (exp: 3.userData)
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(
          Buffer.from(parts[1], 'base64').toString()
        );
        if (payload.user_id || payload.email) {
          user = {
            id: payload.user_id || payload.sub || 'unknown',
            email: payload.email || '',
            name: payload.name,
          };
        }
      }
    } catch {
      // Token parsing failed, continue without user data
      // Backend will validate the token
    }

    return {
      token,
      user: user || {
        id: 'unknown',
        email: '',
      },
    };
  } catch (error) {
    console.error('Error getting server session:', error);
    return null;
  }
}

/**
 * Get just the authentication token from cookies
 * @returns {Promise<string | null>}
 */
export async function getAuthToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(AUTH_COOKIE_NAME)?.value || null;
  } catch (error) {
    console.error('Error getting auth token:', error);
    return null;
  }
}

/**
 * Check if a user is authenticated
 * @returns {Promise<boolean>}
 */
export async function isAuthenticated(): Promise<boolean> {
  const session = await getServerSession();
  return session !== null;
}

/**
 * Require authentication - throws if not authenticated
 * Use in Server Components to enforce auth requirements
 * @throws Error if not authenticated
 * @returns {Promise<ServerAuthSession>}
 */
export async function requireAuth(): Promise<ServerAuthSession> {
  const session = await getServerSession();

  if (!session) {
    throw new Error('Unauthorized: No valid session found');
  }

  return session;
}

/**
 * Set auth cookies (called by login/auth endpoints)
 * @internal - Only call from Route Handlers or Server Actions
 */
export async function setAuthCookies(
  token: string,
  refreshToken?: string,
  maxAge?: number
): Promise<void> {
  const cookieStore = await cookies();
  const age = maxAge || 7 * 24 * 60 * 60; // 7 days default

  // Set access token cookie (HTTP-only, Secure)
  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: age,
    path: '/',
  });

  // Set refresh token if provided
  if (refreshToken) {
    cookieStore.set(REFRESH_COOKIE_NAME, refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: age * 2, // Refresh token lives longer
      path: '/',
    });
  }
}

/**
 * Clear auth cookies (called by logout endpoints)
 * @internal - Only call from Route Handlers or Server Actions
 */
export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.delete(AUTH_COOKIE_NAME);
  cookieStore.delete(REFRESH_COOKIE_NAME);
}

/**
 * Get refresh token (if present)
 * @internal - Only use in Route Handlers for token refresh
 */
export async function getRefreshToken(): Promise<string | null> {
  try {
    const cookieStore = await cookies();
    return cookieStore.get(REFRESH_COOKIE_NAME)?.value || null;
  } catch (error) {
    console.error('Error getting refresh token:', error);
    return null;
  }
}

