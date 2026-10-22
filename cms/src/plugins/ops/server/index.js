'use strict';

const { errors } = require('@strapi/utils');
const REVIEWABLE = require('../../../review-types');

const ACTIONS = [
  { section: 'plugins', displayName: 'View review queue and content health', uid: 'read', pluginName: 'ops' },
  { section: 'plugins', displayName: 'Refresh the website', uid: 'refresh', pluginName: 'ops' },
  { section: 'plugins', displayName: 'Export newsletter subscribers', uid: 'subscribers', pluginName: 'ops' },
];

// Given once, the first time Strapi starts with this plugin, so reviewers and authors can use the staff dashboard.
// Afterwards roles are yours to change under Settings → Roles; nothing here re-applies them.
const DEFAULT_GRANTS = {
  'strapi-editor': ['plugin::analytics.read', 'plugin::ops.read', 'plugin::ops.refresh'],
  'strapi-author': ['plugin::ops.read'],
};

const roleCodes = (user) => (user?.roles ?? []).map((r) => r.code);
// Authors write content; Editors and Super Admins review and publish it.
const isAuthorOnly = (user) => {
  const codes = roleCodes(user);
  return codes.includes('strapi-author') && !codes.includes('strapi-editor') && !codes.includes('strapi-super-admin');
};

async function grantDefaultPermissions(strapi) {
  const store = strapi.store({ type: 'plugin', name: 'ops' });
  if (await store.get({ key: 'default-grants-v1' })) return;

  const roles = strapi.service('admin::role');
  for (const [code, actions] of Object.entries(DEFAULT_GRANTS)) {
    const role = await roles.findOne({ code });
    if (!role) continue;
    await roles.addPermissions(
      role.id,
      actions.map((action) => ({ action, subject: null, conditions: [], properties: {} }))
    );
  }
  await store.set({ key: 'default-grants-v1', value: true });
}

module.exports = {
  controllers: require('./controllers'),
  routes: require('./routes'),
  services: require('./services'),

  async register({ strapi }) {
    await strapi.service('admin::permission').actionProvider.registerMany(ACTIONS);

    strapi.documents.use(async (context, next) => {
      if (!REVIEWABLE.includes(context.uid)) return next();
      const user = strapi.requestContext.get()?.state?.user;
      if (!isAuthorOnly(user)) return next();

      if (context.action === 'publish' || context.action === 'unpublish') {
        throw new errors.ApplicationError(
          'Authors cannot publish or unpublish. Set Review status to "Pending review" and a reviewer will publish it.'
        );
      }
      if ((context.action === 'create' || context.action === 'update') && context.params?.data?.reviewStatus === 'approved') {
        throw new errors.ApplicationError('Only a reviewer can mark content as approved. Use "Pending review" instead.');
      }
      return next();
    });
  },

  async bootstrap({ strapi }) {
    try {
      await grantDefaultPermissions(strapi);
    } catch (error) {
      strapi.log.warn(`[ops] could not set default role permissions: ${error.message}`);
    }
  },
};
