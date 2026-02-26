import { ReactNode } from 'react';
import { verifyServerSession } from '@/lib/server-auth';
import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';

interface PrivateLayoutProps {
  children: ReactNode;
}

export default async function PrivateLayout({ children }: PrivateLayoutProps) {
  // Server-side verify session and account status
  const session = await verifyServerSession();

  // If no session, allow client wrapper to handle redirect (client will redirect to login)
  // But we still render children so client-side AuthProvider can initialize.
  if (!session) {
    return <>{children}</>;
  }

  // If account is blocked or pending, render a server-side blocking page
  const isBlocked = session.user.isBlocked ?? (session.user.status === 'blocked');
  const isApproved = session.user.isApproved ?? (session.user.status === 'approved' || session.user.status === 'active');

  if (isBlocked || !isApproved) {
    const title = isBlocked ? 'Account Blocked' : 'Pending Approval';
    const description = isBlocked ? 'Your account has been blocked. Contact the administrator to resolve this.' : 'Your account is pending administrator approval.';
    const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'admin@example.com';

    return (
      <html>
        <body className="antialiased">
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
            <div style={{ maxWidth: 720, padding: 24, borderRadius: 8, background: 'var(--background)', color: 'var(--foreground)' }}>
              <h1 style={{ fontSize: 28, marginBottom: 8 }}>{title}</h1>
              <p style={{ marginBottom: 12 }}>{description}</p>
              <p style={{ marginBottom: 12 }}>Contact admin: <a href={`mailto:${adminEmail}`}>{adminEmail}</a></p>
            </div>
          </div>
        </body>
      </html>
    );
  }

  // Account is fine - render children (client wrapper will perform client-side auth checks)
  return (
    <html>
      <body className="antialiased">
        <div className="flex h-screen">
          {/* global sidebar/navigation */}
          <Sidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header />
            {/* page content below header */}
            <main className="flex-1 overflow-auto">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
