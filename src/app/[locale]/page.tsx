import { redirect } from 'next/navigation';
import { verifyServerSession } from '@/lib/server-auth';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

/**
 * Home page - Smart redirect based on authentication
 * 
 * Flow:
 * 1. Verify authentication by calling backend
 * 2. Authenticated users → Redirect to /chat
 * 3. Unauthenticated users → Redirect to /auth
 * 
 * IMPORTANT:
 * - Backend is source of truth
 * - This is a gateway to the actual app
 * - All verification happens server-side
 */
export default async function Home({ params }: HomePageProps) {
  const { locale } = await params;

  // Verify authentication by calling backend
  const session = await verifyServerSession();

  if (session) {
    // User is logged in - go to chat
    redirect(`/${locale}/chat`);
  } else {
    // User is not logged in - go to auth
    redirect(`/${locale}/auth`);
  }
}
