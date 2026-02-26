'use client';

import React from 'react';
import { useToastStore, type ToastType } from '@/store/useToastStore';

// Exact color styles from auth page
const toastStyles: Record<ToastType, { bg: string; text: string; border: string }> = {
  success: {
    bg: '#d4edda',
    text: '#155724',
    border: '#c3e6cb',
  },
  error: {
    bg: '#f8d7da',
    text: '#721c24',
    border: '#f5c6cb',
  },
  info: {
    bg: '#d1ecf1',
    text: '#0c5460',
    border: '#bee5eb',
  },
  warning: {
    bg: '#fff3cd',
    text: '#856404',
    border: '#ffeeba',
  },
};

/**
 * Toast notification component - Queue Mode
 * Shows only ONE toast at a time in queue order
 * When current toast disappears, next one appears
 */
export function ToastContainer() {
  const { toasts, removeToast } = useToastStore();
  const [isExiting, setIsExiting] = React.useState(false);
  
  // Only show the first (current) toast
  const currentToast = toasts.length > 0 ? toasts[0] : null;

  const handleDismiss = () => {
    if (!currentToast) return;
    setIsExiting(true);
    setTimeout(() => {
      removeToast(currentToast.id);
      setIsExiting(false);
    }, 200);
  };

  if (!currentToast) return null;

  const style = toastStyles[currentToast.type];

  return (
    <div 
      className="fixed top-12 right-12 z-50 pointer-events-none"
      style={{ top: '2rem', right: '2rem' }}
    >
      <div
        style={{
          backgroundColor: style.bg,
          color: style.text,
          borderColor: style.border,
          border: `1px solid ${style.border}`,
          padding: '12px 16px',
          borderRadius: '6px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
          pointerEvents: 'auto',
          cursor: 'pointer',
          maxWidth: '400px',
          wordWrap: 'break-word',
          whiteSpace: 'normal',
          opacity: isExiting ? 0 : 1,
          transform: isExiting ? 'translateX(400px)' : 'translateX(0)',
          transition: 'all 0.2s ease-in-out',
        }}
        onClick={handleDismiss}
      >
        <div style={{ fontSize: '14px', fontWeight: '500' }}>
          {currentToast.message}
        </div>
      </div>
    </div>
  );
}
