'use strict';

module.exports = ({ strapi }) => ({
  async summary(ctx) {
    const days = Number.parseInt(ctx.query.days, 10);
    const tz = typeof ctx.query.tz === 'string' ? ctx.query.tz : undefined;
    ctx.body = await strapi.plugin('analytics').service('analytics').summary({ days, tz });
  },
});
