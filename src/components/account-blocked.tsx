"use client";

import React from 'react';
import { useTheme } from 'next-themes';
import { useAccountStatusStore } from '@/store/useAccountStatusStore';

export function AccountBlockedOverlay() {
  const { status, reason, adminEmail, clear } = useAccountStatusStore();
  const { theme } = useTheme();

  if (status === 'active' || status === 'unknown') return null;

  const title = status === 'blocked' ? 'Account Blocked' : 'Pending Approval';
  const description = reason || (status === 'blocked' ? 'Your account has been blocked.' : 'Your account is pending admin approval.');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div className="max-w-xl w-full rounded-lg shadow-lg border bg-white dark:bg-gray-900 dark:border-gray-700 p-8">
        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">{title}</h2>
        <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">{description}</p>

        {adminEmail && (
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
            Contact admin: <a className="underline" href={`mailto:${adminEmail}`}>{adminEmail}</a>
          </p>
        )}

        <div className="flex gap-3">
          <button
            className="px-4 py-2 rounded bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"
            onClick={() => {
              // Clear store to allow retrying (client-side only)
              clear();
              window.location.reload();
            }}
          >
            Refresh
          </button>
        </div>
      </div>
    </div>
  );
}

export default AccountBlockedOverlay;
