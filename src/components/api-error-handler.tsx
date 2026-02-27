'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useToastStore } from '@/store/useToastStore';
import { useAccountStatusStore } from '@/store/useAccountStatusStore';
import { useAuthStore } from '@/store/useAuthStore';

interface ApiErrorDetail {
  status: number;
  message: string;
  data?: any;
  endpoint?: string;
}

/**
 * Global API error handler
 * Listens for api:unauthorized and api:forbidden events from API client
 * Handles:
 * - 401 Unauthorized: Shows toast and clears auth, redirects to login
 * - 403 Forbidden: Shows toast, handles account blocking/pending approval
 * - Network errors: Handled by retry logic in API client
 * Non-blocking: uses Zustand store to display messages
 */
export function ApiErrorHandler() {
  const router = useRouter();
  const { addToast } = useToastStore();
  const { setBlocked, setPending } = useAccountStatusStore();
  const { logout } = useAuthStore();

  useEffect(() => {
    const handleUnauthorized = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { message = 'Your session has expired. Please log in again.', data } = customEvent.detail || {};

      console.warn('[ApiErrorHandler] 401 Unauthorized:', { message, data });

      // Clear auth state
      logout();

      // Show toast
      addToast(message, 'error');

      // Redirect to login (client-side auth check will redirect)
      try {
        router.push('/auth');
      } catch (err) {
        console.error('[ApiErrorHandler] Failed to redirect:', err);
      }
    };

    const handleForbidden = (event: Event) => {
      const customEvent = event as CustomEvent;
      const { message = 'Access denied', data } = customEvent.detail || {};

      console.warn('[ApiErrorHandler] 403 Forbidden:', { message, data });

      // If backend signals account blocked or pending, show blocking UI
      const code = data?.error?.code || data?.code || undefined;
      if (code === 'ACCOUNT_BLOCKED' || code === 'USER_BLOCKED') {
        const reason = data?.error?.details?.reason || data?.details?.reason || undefined;
        const adminEmail = data?.error?.details?.adminEmail || data?.details?.adminEmail || undefined;
        setBlocked(reason, adminEmail);
        return;
      }

      if (code === 'ACCOUNT_PENDING_APPROVAL' || code === 'USER_PENDING_APPROVAL') {
        const reason = data?.error?.details?.reason || data?.details?.reason || undefined;
        const adminEmail = data?.error?.details?.adminEmail || data?.details?.adminEmail || undefined;
        setPending(reason, adminEmail);
        return;
      }

      // Show error toast for regular 403s
      addToast(message, 'error');
    };

    // Listen for global unauthorized and forbidden events
    window.addEventListener('api:unauthorized', handleUnauthorized);
    window.addEventListener('api:forbidden', handleForbidden);

    return () => {
      window.removeEventListener('api:unauthorized', handleUnauthorized);
      window.removeEventListener('api:forbidden', handleForbidden);
    };
  }, [addToast, router, logout, setBlocked, setPending]);

  return null; // This component doesn't render anything
}
