import type { Metadata } from 'next';
import { Viewport } from 'next';
import "@/globals.css";

/**
 * Root layout - contains HTML structure and global metadata
 * Auth logic is handled by route group layouts: (public) and (private)
 * Internationalization is handled by [locale] layout
 */
export const metadata: Metadata = {
  title: 'LegalMind - Chat',
  description: 'AI-powered legal research and analysis platform with RTL support',
  keywords: 'LegalMind, Legal Research',
  authors: [{ name: 'LegalMind Team' }],
  openGraph: {
    title: 'LegalMind',
    description: 'AI-powered legal research and analysis platform',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html suppressHydrationWarning>
      <head />
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
