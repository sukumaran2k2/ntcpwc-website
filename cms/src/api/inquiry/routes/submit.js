'use strict';

// POST /api/inquiries/submit — called by the website's server with a shared secret, never by browsers.
module.exports = {
  routes: [
    { method: 'POST', path: '/inquiries/submit', handler: 'inquiry.submit', config: { auth: false } },
  ],
};
