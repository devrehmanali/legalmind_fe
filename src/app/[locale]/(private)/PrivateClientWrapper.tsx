"use client";

import { ReactNode, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';

interface PrivateWrapperProps {
  children: ReactNode;
}

export default function PrivateClientWrapper({ children }: PrivateWrapperProps) {
  const router = useRouter();
  const params = useParams();
  const locale = params.locale as string;
  const { isAuthenticated, initialized } = useAuthStore();

  useEffect(() => {
    if (!initialized) return;
    if (!isAuthenticated) {
      router.push(`/${locale}/auth`);
      return;
    }
  }, [isAuthenticated, initialized, router, locale]);

  if (!initialized || !isAuthenticated) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading...</p>
      </div>
    );
  }

  return <>{children}</>;
}
