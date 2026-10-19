'use strict';

module.exports = {
  register({ strapi }) {},
  async bootstrap({ strapi }) {
    // Register lifecycle hooks for all content types that need review notifications
    const reviewableTypes = [
      'api::service.service',
      'api::research.research',
      'api::facility.facility',
      'api::training.training',
      'api::news.news',
      'api::gallery-album.gallery-album',
      'api::job-opening.job-opening',
      'api::person.person',
      'api::product.product',
      'api::program.program',
    ];

    reviewableTypes.forEach((uid) => {
      strapi.db.lifecycles.subscribe({
        models: [uid],
        async afterCreate(event) {
          await notifyReviewers(strapi, event.result, uid, 'created');
        },
        async afterUpdate(event) {
          const { publishedAt } = event.result;
          const prevPublishedAt = event.params?.data?.publishedAt;
          if (publishedAt && !prevPublishedAt) {
            await notifyPublished(strapi, event.result, uid);
          } else if (event.result.reviewStatus === 'pending') {
            await notifyReviewers(strapi, event.result, uid, 'updated');
          }
        },
      });
    });
  },
};

async function notifyReviewers(strapi, entry, uid, action) {
  const reviewerEmails = (process.env.REVIEWER_EMAILS || '').split(',').filter(Boolean);
  if (!reviewerEmails.length) return;

  const typeName = uid.split('.').pop();
  const adminUrl = `${process.env.STRAPI_ADMIN_URL || 'http://localhost:1337'}/admin/content-manager/collection-types/${uid}/${entry.id}`;

  try {
    await strapi.plugins['email'].services.email.send({
      to: reviewerEmails,
      subject: `[NTCPWC CMS] Review needed: ${typeName} "${entry.title || entry.name || entry.id}" ${action}`,
      html: `
        <h2>Content Review Required</h2>
        <p>A <strong>${typeName}</strong> entry has been ${action} and is awaiting your review.</p>
        <p><strong>Title:</strong> ${entry.title || entry.name || entry.id}</p>
        <p><strong>Status:</strong> ${entry.reviewStatus || 'pending'}</p>
        <p><a href="${adminUrl}" style="background:#0052CC;color:white;padding:10px 20px;text-decoration:none;border-radius:4px;">Review in CMS Admin →</a></p>
        <p style="color:#666;font-size:12px;">NTCPWC Content Management System</p>
      `,
    });
  } catch (err) {
    strapi.log.warn('Failed to send review notification email:', err.message);
  }
}

async function notifyPublished(strapi, entry, uid) {
  const typeName = uid.split('.').pop();
  strapi.log.info(`[CMS] ${typeName} "${entry.title || entry.name}" published.`);
}
