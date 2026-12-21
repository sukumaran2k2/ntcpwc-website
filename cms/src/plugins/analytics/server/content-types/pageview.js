'use strict';

// One row per page view. No IP address is stored, only a random visitor id (cookie, set with consent).
module.exports = {
  schema: {
    kind: 'collectionType',
    collectionName: 'analytics_pageviews',
    info: { singularName: 'pageview', pluralName: 'pageviews', displayName: 'Page view' },
    options: { draftAndPublish: false },
    pluginOptions: {
      'content-manager': { visible: false },
      'content-type-builder': { visible: false },
    },
    attributes: {
      path: { type: 'string', required: true },
      title: { type: 'string' },
      referrerHost: { type: 'string' },
      visitorId: { type: 'string' },
      sessionId: { type: 'string' },
      device: { type: 'string' },
      browser: { type: 'string' },
      os: { type: 'string' },
      language: { type: 'string' },
      country: { type: 'string' },
      city: { type: 'string' },
      screenWidth: { type: 'integer' },
    },
  },
};
