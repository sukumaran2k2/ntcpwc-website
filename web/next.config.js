/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // required for Docker multi-stage build
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '1337',
        pathname: '/uploads/**',
      },
      {
        protocol: 'https',
        hostname: 'cms.ntcpwc.iitm.ac.in',
        pathname: '/uploads/**',
      },
    ],
  },
  async redirects() {
    return [
      { source: '/Programs', destination: '/programs', permanent: true },
      { source: '/Training', destination: '/training', permanent: true },
    ];
  },
  experimental: {
    serverActions: { allowedOrigins: ['localhost:3000'] },
  },
};

module.exports = nextConfig;
