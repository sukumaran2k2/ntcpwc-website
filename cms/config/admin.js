'use strict';

// Content types whose entries have their own page on the website; the value is the type name web/app/api/draft expects.
const PREVIEWABLE = {
  'api::product.product': 'product',
  'api::service.service': 'service',
  'api::research.research': 'research',
  'api::facility.facility': 'facility',
};

module.exports = ({ env }) => {
  const siteUrl = env('NEXT_PUBLIC_URL', 'http://localhost:3000');

  return {
    auth: { secret: env('ADMIN_JWT_SECRET') },
    apiToken: { salt: env('API_TOKEN_SALT') },
    transfer: { token: { salt: env('TRANSFER_TOKEN_SALT') } },
    flags: { nps: env.bool('FLAG_NPS', true), promoteEE: env.bool('FLAG_PROMOTE_EE', true) },
    watchIgnoreFiles: ['**/config/sync/**'],

    // "Open preview" button in the Content Manager: shows the unpublished draft on the real website.
    preview: {
      enabled: true,
      config: {
        allowedOrigins: [siteUrl],
        async handler(uid, { documentId, status }) {
          const type = PREVIEWABLE[uid];
          if (!type) return null;
          const entry = await strapi.documents(uid).findOne({ documentId, status: status === 'published' ? 'published' : 'draft', fields: ['slug'] });
          if (!entry?.slug) return null;
          const params = new URLSearchParams({ secret: env('STRAPI_PREVIEW_SECRET', ''), type, slug: entry.slug });
          return `${siteUrl}/api/draft?${params}`;
        },
      },
    },
  };
};
