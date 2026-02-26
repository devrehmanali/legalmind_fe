import { redirect } from 'next/navigation';
import { getServerSession } from '@/lib/auth';

/**
 * Public route group layout
 * Protects public routes by redirecting authenticated users away
 */
export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();

  // If user is already authenticated, redirect to home
  if (session) {
    redirect('/');
  }

  return <>{children}</>;
}
