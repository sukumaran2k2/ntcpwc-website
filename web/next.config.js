/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // required for Docker multi-stage build
  // Keep a lockfile in a parent folder from being picked as the workspace root.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  // CMS uploads are served from the site's own origin, so Strapi needn't be publicly reachable.
  async rewrites() {
    const strapi = process.env.STRAPI_URL || 'http://localhost:1337';
    return [{ source: '/uploads/:path*', destination: `${strapi}/uploads/:path*` }];
  },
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
};

module.exports = nextConfig;
