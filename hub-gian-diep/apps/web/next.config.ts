import type { NextConfig } from 'next';

const internalApiOrigin = process.env.INTERNAL_API_ORIGIN ?? 'http://127.0.0.1:4567';
const internalMaSoiOrigin = process.env.INTERNAL_MA_SOI_ORIGIN ?? 'http://127.0.0.1:3600';
const enableStandalone =
  process.env.NEXT_OUTPUT_STANDALONE === 'true' || process.platform !== 'win32';

const nextConfig: NextConfig = {
  ...(enableStandalone ? { output: 'standalone' } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ['@cafe-spy/shared'],
  async rewrites() {
    return [
      {
        source: '/api-proxy/:path*',
        destination: `${internalApiOrigin}/:path*`,
      },
      {
        source: '/ma-soi',
        destination: `${internalMaSoiOrigin}/ma-soi`,
      },
      {
        source: '/ma-soi/:path*',
        destination: `${internalMaSoiOrigin}/ma-soi/:path*`,
      },
    ];
  },
};

export default nextConfig;
