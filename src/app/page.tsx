import { redirect } from 'next/navigation';

/**
 * Root app page - smart redirect based on auth state
 * 
 * This page handles the root path (/) and redirects based on authentication:
 * - Authenticated users: Redirect to /en/chat (chat page)
 * - Unauthenticated users: Redirect to /en/auth (login page)
 * 
 * The actual auth check happens in route group layouts:
 * - (public) layout: Redirects authenticated users away from /auth
 * - (private) layout: Redirects unauthenticated users away from private routes
 */
export default function RootPage() {
  // Redirect to English chat by default (handled by locale selection logic)
  redirect('/en/chat');
}
