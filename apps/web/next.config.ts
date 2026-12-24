import type { NextConfig } from 'next';

// The Upllyft platform API. Every `/api/*` request is rewritten there, so the
// browser only ever talks to this origin and auth cookies stay first-party.
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-XSS-Protection', value: '1; mode=block' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      ...(process.env.NODE_ENV !== 'production'
        ? [
            { protocol: 'http' as const, hostname: 'localhost' },
            { protocol: 'http' as const, hostname: '127.0.0.1' },
          ]
        : []),
    ],
    formats: ['image/avif', 'image/webp'],
  },
  transpilePackages: [
    '@upllyft-b2b/ui',
    '@upllyft-b2b/api-client',
    '@upllyft-b2b/types',
  ],
  experimental: {
    optimizePackageImports: ['lucide-react', '@upllyft-b2b/ui'],
  },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  async redirects() {
    return [
      // OAuth must hit the backend directly so its session cookie is set on the API origin.
      {
        source: '/api/auth/google',
        destination: `${API_URL}/api/auth/google`,
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${API_URL}/api/:path*` }];
  },
};

export default nextConfig;
