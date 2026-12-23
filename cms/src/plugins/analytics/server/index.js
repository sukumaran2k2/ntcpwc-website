'use strict';

const contentTypes = require('./content-types');
const controllers = require('./controllers');
const routes = require('./routes');
const services = require('./services');

const READ_ACTION = { section: 'plugins', displayName: 'View site analytics', uid: 'read', pluginName: 'analytics' };
// Not in any role's default grants (see plugins/ops), so only Super Admin has it until an
// admin explicitly grants it under Settings → Roles.
const RESET_ACTION = { section: 'plugins', displayName: 'Reset analytics data', uid: 'reset', pluginName: 'analytics' };

module.exports = {
  contentTypes,
  controllers,
  routes,
  services,

  async register({ strapi }) {
    // Shows up under Settings → Roles → Plugins → Site analytics, so admins can decide who sees the numbers.
    await strapi.service('admin::permission').actionProvider.registerMany([READ_ACTION, RESET_ACTION]);
  },

  async bootstrap({ strapi }) {
    await strapi.plugin('analytics').service('analytics').prepareStorage();
  },

  destroy({ strapi }) {
    strapi.plugin('analytics').service('analytics').stopRetention();
  },
};
