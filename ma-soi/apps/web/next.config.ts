import type { NextConfig } from 'next';

const internalApiOrigin = process.env.INTERNAL_API_ORIGIN ?? 'http://127.0.0.1:4667';
const enableStandalone =
  process.env.NEXT_OUTPUT_STANDALONE === 'true' || process.platform !== 'win32';

const nextConfig: NextConfig = {
  basePath: '/ma-soi',
  ...(enableStandalone ? { output: 'standalone' } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@ma-soi/shared'],
  async rewrites() {
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${internalApiOrigin}/:path*`,
      },
    ];
  },
};

export default nextConfig;
