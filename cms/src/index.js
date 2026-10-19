'use strict';

const REVIEWABLE = [
  'api::service.service',
  'api::research.research',
  'api::facility.facility',
  'api::training.training',
  'api::program.program',
  'api::news.news',
  'api::gallery-album.gallery-album',
  'api::job-opening.job-opening',
  'api::person.person',
  'api::product.product',
];

// Everything the public website reads through the REST API.
const PUBLIC_READ = [...REVIEWABLE, 'api::home-page.home-page', 'api::gallery-page.gallery-page'];

module.exports = {
  register() {},

  async bootstrap({ strapi }) {
    REVIEWABLE.forEach((uid) => {
      strapi.db.lifecycles.subscribe({
        models: [uid],
        async afterCreate(event) {
          await notifyReviewers(strapi, event.result, uid, 'created');
        },
        async afterUpdate(event) {
          // Only notify if editor set reviewStatus to pending_review
          if (event.result?.reviewStatus === 'pending_review') {
            await notifyReviewers(strapi, event.result, uid, 'updated');
          }
        },
      });
    });

    await grantPublicRead(strapi);
    await ensureRevalidateWebhook(strapi);
  },
};

// The website fetches without credentials, so the Public role needs read access to published content.
async function grantPublicRead(strapi) {
  const role = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!role) return;

  const actions = PUBLIC_READ.flatMap((uid) =>
    strapi.contentType(uid).kind === 'singleType' ? [`${uid}.find`] : [`${uid}.find`, `${uid}.findOne`]
  );
  const permissions = strapi.db.query('plugin::users-permissions.permission');
  const existing = await permissions.findMany({
    where: { role: { id: role.id }, action: { $in: actions } },
  });
  const granted = new Set(existing.map((p) => p.action));
  for (const action of actions) {
    if (!granted.has(action)) await permissions.create({ data: { action, role: role.id } });
  }
}

// Tells the website to refresh affected pages as soon as an editor publishes (web/app/api/revalidate).
async function ensureRevalidateWebhook(strapi) {
  const url = process.env.WEBSITE_REVALIDATE_URL;
  const secret = process.env.STRAPI_REVALIDATE_SECRET;
  if (!url || !secret) return;

  const store = strapi.get('webhookStore');
  const runner = strapi.get('webhookRunner');
  const data = {
    name: 'Website revalidation',
    url,
    headers: { 'x-revalidate-secret': secret },
    events: ['entry.create', 'entry.update', 'entry.delete', 'entry.publish', 'entry.unpublish'],
    isEnabled: true,
  };

  const existing = (await store.findWebhooks()).find((w) => w.name === data.name);
  if (!existing) {
    runner.add(await store.createWebhook(data));
  } else if (existing.url !== url || existing.headers?.['x-revalidate-secret'] !== secret) {
    runner.update(await store.updateWebhook(existing.id, data));
  }
}

async function notifyReviewers(strapi, entry, uid, action) {
  const reviewerEmails = (process.env.REVIEWER_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  if (!reviewerEmails.length) return;

  const typeName = uid.split('.').pop();
  const adminUrl = `${process.env.STRAPI_ADMIN_URL || 'http://localhost:1337'}/admin/content-manager/collection-types/${uid}/${entry.documentId || entry.id}`;
  const entryTitle = entry.title || entry.name || `#${entry.id}`;

  try {
    await strapi.plugin('email').service('email').send({
      to: reviewerEmails,
      subject: `[NTCPWC CMS] Review needed: ${typeName} "${entryTitle}" ${action}`,
      html: `
        <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
          <h2 style="color:#1a5276">Content Review Required</h2>
          <p>A <strong>${typeName}</strong> entry has been ${action} and is awaiting review.</p>
          <table style="border-collapse:collapse;width:100%;margin:1rem 0">
            <tr><td style="padding:.5rem;border:1px solid #e5e7eb;font-weight:600;width:130px">Title</td><td style="padding:.5rem;border:1px solid #e5e7eb">${entryTitle}</td></tr>
            <tr><td style="padding:.5rem;border:1px solid #e5e7eb;font-weight:600">Type</td><td style="padding:.5rem;border:1px solid #e5e7eb">${typeName}</td></tr>
            <tr><td style="padding:.5rem;border:1px solid #e5e7eb;font-weight:600">Action</td><td style="padding:.5rem;border:1px solid #e5e7eb">${action}</td></tr>
            <tr><td style="padding:.5rem;border:1px solid #e5e7eb;font-weight:600">Review Status</td><td style="padding:.5rem;border:1px solid #e5e7eb">${entry.reviewStatus || 'pending_review'}</td></tr>
          </table>
          <a href="${adminUrl}" style="display:inline-block;background:#1a5276;color:white;padding:10px 24px;text-decoration:none;border-radius:6px;margin:1rem 0">
            Review in CMS Admin →
          </a>
          <p style="color:#6b7280;font-size:12px;margin-top:2rem">
            NTCPWC Content Management System · IIT Madras
          </p>
        </div>
      `,
    });
  } catch (err) {
    // Email failure should never crash content saves
    strapi.log.warn(`[CMS] Failed to send review notification: ${err.message}`);
  }
}
