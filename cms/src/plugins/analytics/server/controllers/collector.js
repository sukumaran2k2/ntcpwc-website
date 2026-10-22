'use strict';

const crypto = require('crypto');

function sameSecret(given, expected) {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = ({ strapi }) => ({
  // Called by the website's server (never by browsers) with a shared secret.
  async collect(ctx) {
    const secret = process.env.ANALYTICS_SECRET;
    if (!secret) return ctx.serviceUnavailable('Analytics collection is not configured');
    if (!sameSecret(ctx.request.header['x-analytics-secret'], secret)) return ctx.forbidden();

    await strapi.plugin('analytics').service('analytics').record(ctx.request.body);
    ctx.status = 204;
  },
});
