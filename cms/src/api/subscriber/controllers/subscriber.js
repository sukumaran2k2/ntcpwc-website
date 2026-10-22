'use strict';

const crypto = require('crypto');
const { createCoreController } = require('@strapi/strapi').factories;

const UID = 'api::subscriber.subscriber';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const attempts = new Map(); // email -> { count, resetAt }

const sameSecret = (given, expected) => {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

module.exports = createCoreController(UID, ({ strapi }) => ({
  async subscribe(ctx) {
    const secret = process.env.ANALYTICS_SECRET; // one shared website → Strapi secret
    if (!secret) return ctx.serviceUnavailable('Not configured');
    if (!sameSecret(ctx.request.header['x-analytics-secret'], secret)) return ctx.forbidden();

    const body = ctx.request.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    if (!EMAIL.test(email)) return ctx.badRequest('Please enter a valid email address.');

    const now = Date.now();
    const entry = attempts.get(email);
    if (entry && entry.resetAt > now && entry.count >= 5) return ctx.tooManyRequests('Please try again later.');
    attempts.set(email, entry && entry.resetAt > now ? { ...entry, count: entry.count + 1 } : { count: 1, resetAt: now + 3600000 });
    if (attempts.size > 5000) for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);

    // Same answer whether or not the address was already known, so the form can't be used to probe the list.
    const existing = await strapi.db.query(UID).findOne({ where: { email } });
    if (!existing) {
      await strapi.db.query(UID).create({
        data: { email, status: 'active', source: typeof body.source === 'string' ? body.source.slice(0, 80) : 'website' },
      });
    }
    ctx.body = { ok: true };
  },
}));
