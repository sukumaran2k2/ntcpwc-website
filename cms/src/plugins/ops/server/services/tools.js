'use strict';

const REVIEWABLE = require('../../../../review-types');

const titleOf = (entry) => entry.title || entry.name || entry.slug || entry.documentId;

module.exports = ({ strapi }) => ({
  // Entries whose latest draft is waiting for a reviewer, newest first.
  async reviewQueue() {
    const lists = await Promise.all(
      REVIEWABLE.map(async (uid) => {
        const entries = await strapi.documents(uid).findMany({
          filters: { reviewStatus: { $eq: 'pending_review' } },
          status: 'draft',
          sort: 'updatedAt:desc',
          limit: 20,
          populate: { updatedBy: { fields: ['firstname', 'lastname'] } },
        });
        const kind = strapi.contentType(uid).info.displayName;
        return entries.map((e) => ({
          uid,
          kind,
          documentId: e.documentId,
          title: titleOf(e),
          note: e.reviewNote || null,
          updatedAt: e.updatedAt,
          updatedBy: e.updatedBy ? [e.updatedBy.firstname, e.updatedBy.lastname].filter(Boolean).join(' ') : null,
        }));
      })
    );
    return lists.flat().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 30);
  },

  // One row per content type: how much is live, waiting for review, or missing a cover image.
  async contentHealth() {
    return Promise.all(
      REVIEWABLE.map(async (uid) => {
        const docs = strapi.documents(uid);
        const hasCover = Boolean(strapi.contentType(uid).attributes.coverImage);
        const [published, pendingReview, rejected, missingCover] = await Promise.all([
          docs.count({ status: 'published' }),
          docs.count({ status: 'draft', filters: { reviewStatus: { $eq: 'pending_review' } } }),
          docs.count({ status: 'draft', filters: { reviewStatus: { $eq: 'rejected' } } }),
          hasCover ? docs.count({ status: 'published', filters: { coverImage: { $null: true } } }) : Promise.resolve(null),
        ]);
        return { uid, label: strapi.contentType(uid).info.displayName, published, pendingReview, rejected, missingCover };
      })
    );
  },

  // Asks the website to drop its cache so the latest published content shows immediately.
  async refreshWebsite() {
    const url = process.env.WEBSITE_REVALIDATE_URL;
    const secret = process.env.STRAPI_REVALIDATE_SECRET;
    if (!url || !secret) return { ok: false, message: 'The website address or secret is not configured on the server.' };
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-revalidate-secret': secret },
        body: JSON.stringify({ model: 'manual-refresh' }),
        signal: AbortSignal.timeout(8000),
      });
      return res.ok
        ? { ok: true, message: 'The website will show the latest published content on the next page load.' }
        : { ok: false, message: `The website answered with status ${res.status}.` };
    } catch (error) {
      strapi.log.warn(`[ops] website refresh failed: ${error.message}`);
      return { ok: false, message: 'The website could not be reached.' };
    }
  },

  async subscribers() {
    const rows = await strapi.db.query('api::subscriber.subscriber').findMany({ orderBy: { createdAt: 'desc' }, limit: 50000 });
    return rows.map((r) => ({ email: r.email, status: r.status, source: r.source, subscribedAt: r.createdAt }));
  },
});
