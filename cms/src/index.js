'use strict';

module.exports = {
  register({ strapi }) {},

  async bootstrap({ strapi }) {
    const reviewableTypes = [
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

    reviewableTypes.forEach((uid) => {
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
  },
};

async function notifyReviewers(strapi, entry, uid, action) {
  const reviewerEmails = (process.env.REVIEWER_EMAILS || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);

  if (!reviewerEmails.length) return;

  const typeName = uid.split('.').pop();
  const adminUrl = `${process.env.STRAPI_ADMIN_URL || 'http://localhost:1337'}/admin/content-manager/collection-types/${uid}/${entry.id}`;
  const entryTitle = entry.title || entry.name || `#${entry.id}`;

  try {
    // Strapi v5: email service via plugin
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
