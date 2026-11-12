import type { NextConfig } from "next";
 
if (!process.env.DATABASE_URL && process.env.ms_POSTGRES_PRISMA_URL) {
  process.env.DATABASE_URL = process.env.ms_POSTGRES_PRISMA_URL;
}
if (!process.env.DIRECT_URL && process.env.ms_POSTGRES_URL_NON_POOLING) {
  process.env.DIRECT_URL = process.env.ms_POSTGRES_URL_NON_POOLING;
}

const nextConfig: NextConfig = {
  output: process.env.DOCKER_BUILD === '1' ? 'standalone' : undefined,
  compress: true,
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-slot',
      'date-fns',
      'sonner',
    ],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [75, 85, 95],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "utfs.io",
        port: '',
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        port: '',
      },
      {
        protocol: "https",
        hostname: "placehold.co",
        port: '',
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
        port: '',
      },
      ...(process.env.R2_PUBLIC_URL
        ? [
            {
              protocol: "https" as const,
              hostname: new URL(process.env.R2_PUBLIC_URL).hostname,
              port: '',
            },
          ]
        : [])
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/images/:all*(svg|jpg|jpeg|png|webp|avif|ico)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
