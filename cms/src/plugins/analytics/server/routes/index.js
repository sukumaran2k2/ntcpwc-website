'use strict';

module.exports = {
  // POST /api/analytics/collect — written to by the website's server only (shared secret header).
  'content-api': {
    type: 'content-api',
    routes: [
      { method: 'POST', path: '/collect', handler: 'collector.collect', config: { auth: false } },
    ],
  },
  // GET /analytics/summary — used by the admin dashboard; needs the "View site analytics" permission.
  admin: {
    type: 'admin',
    routes: [
      {
        method: 'GET',
        path: '/summary',
        handler: 'dashboard.summary',
        config: {
          policies: [{ name: 'admin::hasPermissions', config: { actions: ['plugin::analytics.read'] } }],
        },
      },
      {
        method: 'POST',
        path: '/reset',
        handler: 'dashboard.reset',
        config: {
          policies: [{ name: 'admin::hasPermissions', config: { actions: ['plugin::analytics.reset'] } }],
        },
      },
    ],
  },
};
