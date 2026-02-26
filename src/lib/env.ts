/**
 * Environment variable configuration (PROXY ALWAYS)
 *
 * This project uses a local proxy for all client API requests in every environment.
 * That means the browser always calls the PROXY URL (NEXT_PUBLIC_PROXY_URL) and
 * the proxy forwards requests to the real backend (NEXT_PUBLIC_BACKEND_URL).
 *
 * Flow (all environments):
 *  Browser -> NEXT_PUBLIC_PROXY_URL/api/* (Next.js proxy) -> NEXT_PUBLIC_BACKEND_URL/api/*
 *
 * Required Environment Variables (must be set in all environments):
 * - NEXT_PUBLIC_PROXY_URL   (e.g. http://localhost:3000)
 * - NEXT_PUBLIC_BACKEND_URL (e.g. http://45.13.59.75:8001)
 *
 * Notes:
 * - Client code uses `env.apiBaseUrl` which points to the proxy URL.
 * - Server-side proxy handlers and server-only code must use `env.backendUrl` to
 *   forward requests directly to the backend and avoid recursive proxy loops.
 */

// Load and validate environment variables (simplified)
function loadEnv() {
  const nodeEnv = process.env.NODE_ENV || "development";
  const isDevelopment = nodeEnv === "development";
  const isProduction = nodeEnv === "production";

  // Backend URL (required)
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
  if (!backendUrl) {
    throw new Error(
      "Missing required environment variable: NEXT_PUBLIC_BACKEND_URL\n" +
      "Example: NEXT_PUBLIC_BACKEND_URL=http://45.13.59.75:8001"
    );
  }

  // Proxy URL (required) - this is the single URL the client always talks to
  const proxyUrl = process.env.NEXT_PUBLIC_PROXY_URL;
  if (!proxyUrl) {
    throw new Error(
      "Missing required environment variable: NEXT_PUBLIC_PROXY_URL\n" +
      "Example: NEXT_PUBLIC_PROXY_URL=http://localhost:3000"
    );
  }

  return {
    nodeEnv,
    isDevelopment,
    isProduction,
    backendUrl,
    proxyUrl,
  };
}

const envVars = loadEnv();

export const env = {
  // Primary URLs (single proxy URL + single backend URL)
  proxyUrl: envVars.proxyUrl,      // Client-side base URL to call the proxy
  backendUrl: envVars.backendUrl,  // Server-side base URL to reach the backend directly

  // Backwards-compatible alias (optional, same as proxyUrl)
  apiBaseUrl: envVars.proxyUrl,

  // App
  appEnv: envVars.nodeEnv,
  appVersion: process.env.NEXT_PUBLIC_APP_VERSION || "unknown",

  // Feature flags
  enableDebug: process.env.NEXT_PUBLIC_DEBUG === "true",
  enableAnalytics: process.env.NEXT_PUBLIC_ANALYTICS === "true",
};

export const isDev = envVars.isDevelopment;
export const isProd = envVars.isProduction;
