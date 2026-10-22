'use strict';

module.exports = ({ strapi }) => {
  const service = () => strapi.plugin('ops').service('tools');
  return {
    async reviewQueue(ctx) {
      ctx.body = { items: await service().reviewQueue() };
    },
    async contentHealth(ctx) {
      ctx.body = { types: await service().contentHealth() };
    },
    async refreshWebsite(ctx) {
      const result = await service().refreshWebsite();
      if (!result.ok) ctx.status = 502;
      ctx.body = result;
    },
    async subscribers(ctx) {
      ctx.body = { items: await service().subscribers() };
    },
  };
};
