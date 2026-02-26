import type { NextConfig } from "next";
import path from 'path';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  // Enable standalone output for Docker deployment
  output: process.env.NODE_ENV === 'production' ? 'standalone' : undefined,

  async rewrites() {
    return [
      {
        source: '/en/health',
        destination: `${process.env.NEXT_PUBLIC_BACKEND_URL}/health`,
      },
    ];
  },

  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '45.13.59.75',
        port: '8001',
        pathname: '/**',
      },
    ],
  },

  // TypeScript configuration
  typescript: {
    ignoreBuildErrors: false,
  },

  // Restore Turbopack root and enable React compiler (as in your working config)
  reactCompiler: process.env.NODE_ENV === 'production',
  turbopack: {
    root: path.join(__dirname),
  },
};

export default withNextIntl(nextConfig);