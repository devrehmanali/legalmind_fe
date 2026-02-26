'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';

interface PublicLayoutProps {
  children: ReactNode;
}

/**
 * Public route group layout (locale-based)
 * Client-side wrapper that protects public routes by redirecting authenticated users away
 * 
 * Flow:
 * 1. Check client-side auth state from Zustand store
 * 2. If authenticated → redirect to chat (user shouldn't be on auth page)
 * 3. If not authenticated → allow access to auth page
 * 4. During auth initialization, show nothing to prevent flashing
 * 
 * Routes in this group:
 * - /auth (login/signup page)
 * 
 * IMPORTANT:
 * - Uses client-side Zustand store (synced via AuthProvider)
 * - No server-side verification (cookies not available to server process)
 * - Prevents authenticated users from accessing login page
 */
export default function PublicLayout({ children }: PublicLayoutProps) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const { isAuthenticated, initialized } = useAuthStore();

  useEffect(() => {
    // Only redirect after auth state is initialized
    if (!initialized) {
      return;
    }

    // If user is already authenticated, redirect to chat
    if (isAuthenticated) {
      router.push(`/${locale}/chat`);
      return;
    }

  }, [isAuthenticated, initialized, router, locale]);

  // Don't render children until auth is initialized
  // This prevents flashing content while checking auth status
  if (!initialized) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading...</p>
      </div>
    );
  }

  // If already authenticated, don't render (will redirect)
  if (isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
