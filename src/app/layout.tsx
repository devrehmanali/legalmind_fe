import type { Metadata } from 'next';
import { Viewport } from 'next';
import "@/globals.css";

/**
 * Root layout - contains HTML structure and global metadata
 * Auth logic is handled by route group layouts: (public) and (private)
 * Internationalization is handled by [locale] layout
 */
export const metadata: Metadata = {
  title: 'Islamic AI - Explore Quran & Hadith',
  description: 'AI-powered Islamic learning platform with RTL support',
  keywords: 'Islamic AI, Quran, Hadith, Learning',
  authors: [{ name: 'Islamic AI Team' }],
  openGraph: {
    title: 'Islamic AI',
    description: 'AI-powered Islamic learning platform',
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
