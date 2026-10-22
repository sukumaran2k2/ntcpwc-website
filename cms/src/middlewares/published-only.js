'use strict';

const crypto = require('crypto');

const sameSecret = (given, expected) => {
  const a = Buffer.from(String(given || ''));
  const b = Buffer.from(String(expected || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Anonymous REST requests may only read published content. Without this, anyone with the public
// "find" permission could request drafts (?status=draft) and see entries still awaiting review.
// The website's preview mode is the one exception: it proves itself with the shared preview secret.
module.exports = () => async (ctx, next) => {
  const query = ctx.query;
  const isPreview = Boolean(process.env.STRAPI_PREVIEW_SECRET) && sameSecret(ctx.request.header['x-preview-secret'], process.env.STRAPI_PREVIEW_SECRET);
  if (
    ctx.path.startsWith('/api/') &&
    !ctx.request.header.authorization &&
    !isPreview &&
    ('status' in query || 'publicationState' in query)
  ) {
    const { status, publicationState, ...rest } = query;
    ctx.query = rest;
  }
  await next();
};
