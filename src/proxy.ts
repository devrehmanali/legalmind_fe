import createMiddleware from 'next-intl/middleware';

/**
 * Middleware - Handles internationalization only
 * 
 * Auth protection is handled by route group layouts:
 * - (public) layout: For public routes like /auth
 * - (private) layout: For protected routes like /chat, /quran, /hadith
 * 
 * This middleware only:
 * 1. Detects locale from URL, cookies, or Accept-Language header
 * 2. Redirects to localized path if locale is missing
 * 3. Manages i18n context for the app
 */
export default createMiddleware({
  locales: ['en', 'ar'],
  defaultLocale: 'en',
  localeDetection: true,
});

export const config = {
  // matcher: ['/', '/(en|ar)/:path*'],
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
