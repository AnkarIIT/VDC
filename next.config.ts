import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Parity with the previous Express middleware: baseline security headers
  // on every response (API + pages + assets).
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
