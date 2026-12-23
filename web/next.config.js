/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // required for Docker multi-stage build
  // Keep a lockfile in a parent folder from being picked as the workspace root.
  turbopack: { root: __dirname },
  outputFileTracingRoot: __dirname,
  // geoip-lite reads its data files from disk relative to its own __dirname at runtime; webpack-bundling
  // it (Next's default for route handlers) breaks that, since the bundled code no longer lives where the
  // data files are. Keeping it external leaves it a plain require() resolved from node_modules instead.
  serverExternalPackages: ['geoip-lite'],
  // `next dev` blocks cross-origin requests for its JS/HMR assets by default; without this,
  // visiting through a tunnel domain leaves the page stuck on the preloader because the
  // browser's bundle requests get rejected and React never hydrates.
  allowedDevOrigins: ['sukumaran.xyz', 'www.sukumaran.xyz'],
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
