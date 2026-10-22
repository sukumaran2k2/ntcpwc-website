'use strict';

const can = (action) => [{ name: 'admin::hasPermissions', config: { actions: [`plugin::ops.${action}`] } }];

module.exports = {
  admin: {
    type: 'admin',
    routes: [
      { method: 'GET', path: '/review-queue', handler: 'tools.reviewQueue', config: { policies: can('read') } },
      { method: 'GET', path: '/content-health', handler: 'tools.contentHealth', config: { policies: can('read') } },
      { method: 'POST', path: '/refresh-website', handler: 'tools.refreshWebsite', config: { policies: can('refresh') } },
      { method: 'GET', path: '/subscribers', handler: 'tools.subscribers', config: { policies: can('subscribers') } },
    ],
  },
};
