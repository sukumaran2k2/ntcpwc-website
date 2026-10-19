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

  'users-permissions': {
    config: {
      jwtSecret: env('JWT_SECRET'),
    },
  },
});
