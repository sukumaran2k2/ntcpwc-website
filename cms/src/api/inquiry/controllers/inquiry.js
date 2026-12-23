'use strict';

const crypto = require('crypto');
const { createCoreController } = require('@strapi/strapi').factories;

const UID = 'api::inquiry.inquiry';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const attempts = new Map(); // email -> { count, resetAt }

const sameSecret = (given, expected) => {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

module.exports = createCoreController(UID, ({ strapi }) => ({
  async submit(ctx) {
    const secret = process.env.ANALYTICS_SECRET; // one shared website → Strapi secret
    if (!secret) return ctx.serviceUnavailable('Not configured');
    if (!sameSecret(ctx.request.header['x-analytics-secret'], secret)) return ctx.forbidden();

    const body = ctx.request.body || {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
    if (!name || !EMAIL.test(email) || !message) return ctx.badRequest('Please fill in your name, a valid email, and a message.');

    const now = Date.now();
    const entry = attempts.get(email);
    if (entry && entry.resetAt > now && entry.count >= 5) return ctx.tooManyRequests('Please try again later.');
    attempts.set(email, entry && entry.resetAt > now ? { ...entry, count: entry.count + 1 } : { count: 1, resetAt: now + 3600000 });
    if (attempts.size > 5000) for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);

    await strapi.db.query(UID).create({
      data: {
        name,
        email,
        message,
        productName: typeof body.productName === 'string' ? body.productName.slice(0, 120) : '',
        productSlug: typeof body.productSlug === 'string' ? body.productSlug.slice(0, 120) : '',
        status: 'new',
      },
    });
    ctx.body = { ok: true };
  },
}));
