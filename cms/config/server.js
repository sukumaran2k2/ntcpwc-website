'use strict';
module.exports = ({ env }) => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  // Baked into the admin panel's JS bundle at build time (`strapi build`), so it must be set when
  // the Docker image is built, not just at container runtime. Without it, Strapi defaults to
  // http://localhost:1337, which is wrong behind any reverse proxy or tunnel — the browser then
  // tries to log in against the visitor's own machine instead of the real CMS.
  url: env('STRAPI_ADMIN_URL'),
  app: {
    keys: env.array('APP_KEYS'),
  },
  webhooks: {
    populateRelations: env.bool('WEBHOOKS_POPULATE_RELATIONS', false),
  },
});
