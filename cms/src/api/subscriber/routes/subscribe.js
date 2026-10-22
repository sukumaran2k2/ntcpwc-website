'use strict';

// POST /api/subscribers/subscribe — called by the website's server with a shared secret, never by browsers.
module.exports = {
  routes: [
    { method: 'POST', path: '/subscribers/subscribe', handler: 'subscriber.subscribe', config: { auth: false } },
  ],
};
