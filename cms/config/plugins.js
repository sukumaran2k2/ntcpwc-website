'use strict';

module.exports = ({ env }) => ({
  // Email — uses nodemailer provider (built into Strapi v5 core, no plugin install needed)
  email: {
    config: {
      provider: 'nodemailer',
      providerOptions: {
        host: env('SMTP_HOST', 'smtp.mailtrap.io'),
        port: env.int('SMTP_PORT', 587),
        auth: {
          user: env('SMTP_USER', ''),
          pass: env('SMTP_PASSWORD', ''),
        },
      },
      settings: {
        defaultFrom: env('SMTP_FROM', 'cms@ntcpwc.iitm.ac.in'),
        defaultReplyTo: env('SMTP_REPLY_TO', 'cms@ntcpwc.iitm.ac.in'),
      },
    },
  },

  // First-party, consent-based visitor analytics (src/plugins/analytics).
  analytics: {
    enabled: true,
    resolve: './src/plugins/analytics',
  },

  // Review queue, content health and website refresh (src/plugins/ops).
  ops: {
    enabled: true,
    resolve: './src/plugins/ops',
  },

  'users-permissions': {
    config: {
      jwtSecret: env('JWT_SECRET'),
    },
  },
});
