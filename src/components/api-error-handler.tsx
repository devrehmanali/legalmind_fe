'use client';

import React, { useEffect } from 'react';
import { useToastStore } from '@/store/useToastStore';
import { useAccountStatusStore } from '@/store/useAccountStatusStore';

/**
 * Global API error handler
 * Listens for api:forbidden events from API client and shows toasts
 * Non-blocking: uses Zustand store to display messages
 */
export function ApiErrorHandler() {
  const { addToast } = useToastStore();
  const { setBlocked, setPending } = useAccountStatusStore();

  useEffect(() => {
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

    // Listen for global 403 API errors
    window.addEventListener('api:forbidden', handleForbidden);

    return () => {
      window.removeEventListener('api:forbidden', handleForbidden);
    };
  }, [addToast]);

  return null; // This component doesn't render anything
}
