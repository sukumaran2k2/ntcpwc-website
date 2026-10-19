'use strict';

// Anonymous REST requests may only read published content. Without this, anyone with the public
// "find" permission could request drafts (?status=draft) and see entries still awaiting review.
module.exports = () => async (ctx, next) => {
  const query = ctx.query;
  if (
    ctx.path.startsWith('/api/') &&
    !ctx.request.header.authorization &&
    ('status' in query || 'publicationState' in query)
  ) {
    const { status, publicationState, ...rest } = query;
    ctx.query = rest;
  }
  await next();
};
