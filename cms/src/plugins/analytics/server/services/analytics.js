'use strict';

const UID = 'plugin::analytics.pageview';
const DAY = 86400000;
const MAX_ROWS = 400000; // safety cap for one dashboard query
const DEFAULT_TZ = process.env.ANALYTICS_TIMEZONE || 'Asia/Kolkata';
const RETENTION_DAYS = Number.parseInt(process.env.ANALYTICS_RETENTION_DAYS, 10) || 400;
const RATE_LIMIT_PER_MINUTE = 120;

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget|python-requests|axios|node-fetch|go-http|java\//i;

const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

function cleanPath(raw) {
  let path = clip(raw, 300).split(/[?#]/)[0];
  if (!path.startsWith('/') || path.startsWith('//')) return null;
  if (path.length > 1) path = path.replace(/\/+$/, '') || '/';
  return path;
}

const hostnameOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
};

// Hosts that count as "this site", so internal navigation never shows up as a referrer.
const ownHosts = () =>
  new Set(
    [process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_URL, ...(process.env.ANALYTICS_OWN_HOSTS || '').split(',')]
      .map((v) => (v || '').trim())
      .filter(Boolean)
      .map((v) => (v.includes('://') ? hostnameOf(v) : v.replace(/^www\./, '').toLowerCase()))
      .concat('localhost')
  );

function parseUserAgent(ua) {
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(ua)
    ? 'Tablet'
    : /mobi|iphone|ipod|android.*mobile/i.test(ua)
      ? 'Mobile'
      : 'Desktop';
  const browser = /edg(e|a|ios)?\//i.test(ua) ? 'Edge'
    : /opr\/|opera/i.test(ua) ? 'Opera'
    : /samsungbrowser/i.test(ua) ? 'Samsung Internet'
    : /firefox|fxios/i.test(ua) ? 'Firefox'
    : /chrome|crios/i.test(ua) ? 'Chrome'
    : /safari/i.test(ua) ? 'Safari'
    : 'Other';
  const os = /windows/i.test(ua) ? 'Windows'
    : /android/i.test(ua) ? 'Android'
    : /iphone|ipad|ipod/i.test(ua) ? 'iOS'
    : /mac os x|macintosh/i.test(ua) ? 'macOS'
    : /cros/i.test(ua) ? 'ChromeOS'
    : /linux/i.test(ua) ? 'Linux'
    : 'Other';
  return { device, browser, os };
}

const formatters = new Map();
function dayKey(date, tz) {
  let fmt = formatters.get(tz);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatters.set(tz, fmt);
  }
  return fmt.format(date);
}

function validTimeZone(tz) {
  if (!tz) return DEFAULT_TZ;
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TZ;
  }
}

const emptyBucket = () => ({
  pageviews: 0,
  visitors: new Set(),
  sessions: new Map(),
  pages: new Map(),
  daily: new Map(),
});

function addRow(bucket, row, key) {
  bucket.pageviews += 1;
  bucket.visitors.add(row.visitor);

  const sid = row.session || `${row.visitor}:${key}`;
  let session = bucket.sessions.get(sid);
  if (!session) {
    const city = row.city ? (row.country ? `${row.city}, ${row.country}` : row.city) : '';
    session = { hits: 0, referrer: row.referrer || '', device: row.device, browser: row.browser, os: row.os, country: row.country, city };
    bucket.sessions.set(sid, session);
  }
  session.hits += 1;

  let page = bucket.pages.get(row.path);
  if (!page) bucket.pages.set(row.path, (page = { path: row.path, title: '', views: 0, visitors: new Set() }));
  page.views += 1;
  page.visitors.add(row.visitor);
  if (row.title) page.title = row.title;

  let day = bucket.daily.get(key);
  if (!day) bucket.daily.set(key, (day = { pageviews: 0, visitors: new Set(), sessions: new Set() }));
  day.pageviews += 1;
  day.visitors.add(row.visitor);
  day.sessions.add(sid);
}

function totalsOf(bucket) {
  const sessions = bucket.sessions.size;
  let bounced = 0;
  for (const s of bucket.sessions.values()) if (s.hits === 1) bounced += 1;
  return {
    pageviews: bucket.pageviews,
    visitors: bucket.visitors.size,
    sessions,
    pagesPerSession: sessions ? Math.round((bucket.pageviews / sessions) * 10) / 10 : 0,
    bounceRate: sessions ? Math.round((bounced / sessions) * 100) : 0,
  };
}

function tally(sessions, field, { top = 8, empty = 'Unknown' } = {}) {
  const counts = new Map();
  for (const s of sessions.values()) {
    const name = s[field] || empty;
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const total = sessions.size || 1;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, count]) => ({ name, count, share: Math.round((count / total) * 100) }));
}

module.exports = ({ strapi }) => {
  const hits = new Map(); // visitor id -> { count, resetAt } — basic flood protection
  let retentionTimer = null;

  const rateLimited = (visitorId) => {
    const now = Date.now();
    let entry = hits.get(visitorId);
    if (!entry || entry.resetAt < now) {
      if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt < now) hits.delete(k);
      entry = { count: 0, resetAt: now + 60000 };
      hits.set(visitorId, entry);
    }
    entry.count += 1;
    return entry.count > RATE_LIMIT_PER_MINUTE;
  };

  const columns = () => {
    const meta = strapi.db.metadata.get(UID);
    const col = (name, fallback) => meta.attributes[name]?.columnName || fallback;
    return {
      table: meta.tableName,
      at: col('createdAt', 'created_at'),
      path: col('path', 'path'),
      title: col('title', 'title'),
      referrer: col('referrerHost', 'referrer_host'),
      visitor: col('visitorId', 'visitor_id'),
      session: col('sessionId', 'session_id'),
      device: col('device', 'device'),
      browser: col('browser', 'browser'),
      os: col('os', 'os'),
      country: col('country', 'country'),
      city: col('city', 'city'),
    };
  };

  const purgeOld = async () => {
    try {
      const cutoff = new Date(Date.now() - RETENTION_DAYS * DAY);
      await strapi.db.query(UID).deleteMany({ where: { createdAt: { $lt: cutoff } } });
    } catch (error) {
      strapi.log.warn(`[analytics] could not purge old page views: ${error.message}`);
    }
  };

  // Deletes every recorded page view. Gated behind the "Reset analytics data" permission
  // (Super Admin only by default — see register() below).
  const reset = async () => {
    await strapi.db.query(UID).deleteMany({ where: { id: { $gt: 0 } } });
  };

  return {
    async prepareStorage() {
      const c = columns();
      try {
        await strapi.db.connection.raw('CREATE INDEX IF NOT EXISTS ?? ON ?? (??)', [`${c.table}_created_at_idx`, c.table, c.at]);
      } catch (error) {
        strapi.log.warn(`[analytics] could not create index: ${error.message}`);
      }
      await purgeOld();
      retentionTimer = setInterval(purgeOld, 6 * 3600 * 1000);
      retentionTimer.unref?.();
    },

    stopRetention() {
      if (retentionTimer) clearInterval(retentionTimer);
      retentionTimer = null;
    },

    reset,

    // Stores one page view. Silently ignores bots, floods and malformed input.
    async record(body) {
      const input = body && typeof body === 'object' ? body : {};
      const path = cleanPath(input.path);
      const visitorId = clip(input.visitorId, 64);
      const userAgent = clip(input.userAgent, 400);
      if (!path || !visitorId || !userAgent || BOT.test(userAgent)) return false;
      if (rateLimited(visitorId)) return false;

      let referrerHost = hostnameOf(clip(input.referrer, 300));
      if (referrerHost && ownHosts().has(referrerHost)) referrerHost = '';
      const country = clip(input.country, 2).toUpperCase();
      const screenWidth = Number.parseInt(input.screenWidth, 10);

      await strapi.db.query(UID).create({
        data: {
          path,
          title: clip(input.title, 200) || null,
          referrerHost: referrerHost || null,
          visitorId,
          sessionId: clip(input.sessionId, 64) || null,
          ...parseUserAgent(userAgent),
          language: clip(input.language, 16) || null,
          country: /^[A-Z]{2}$/.test(country) ? country : null,
          city: clip(input.city, 100) || null,
          screenWidth: Number.isFinite(screenWidth) && screenWidth > 0 && screenWidth < 20000 ? screenWidth : null,
        },
      });
      return true;
    },

    async summary({ days, tz } = {}) {
      const span = Math.min(Math.max(Number.isFinite(days) ? days : 30, 1), 365);
      const timeZone = validTimeZone(tz);
      const now = Date.now();

      const keysBack = (from, to) => {
        const keys = [];
        for (let i = from; i >= to; i -= 1) {
          const key = dayKey(new Date(now - i * DAY), timeZone);
          if (!keys.includes(key)) keys.push(key);
        }
        return keys;
      };
      const currentKeys = keysBack(span - 1, 0);
      const previousKeys = keysBack(2 * span - 1, span).filter((k) => !currentKeys.includes(k));
      const inCurrent = new Set(currentKeys);
      const inPrevious = new Set(previousKeys);

      const c = columns();
      const rows = await strapi.db
        .connection(c.table)
        .select({
          at: c.at, path: c.path, title: c.title, referrer: c.referrer, visitor: c.visitor,
          session: c.session, device: c.device, browser: c.browser, os: c.os, country: c.country, city: c.city,
        })
        .where(c.at, '>=', new Date(now - (2 * span + 1) * DAY))
        .orderBy(c.at, 'asc')
        .limit(MAX_ROWS);

      const current = emptyBucket();
      const previous = emptyBucket();
      const activeSince = now - 5 * 60000;
      const active = new Set();

      for (const row of rows) {
        const at = new Date(row.at);
        const key = dayKey(at, timeZone);
        if (inCurrent.has(key)) {
          addRow(current, row, key);
          if (at.getTime() >= activeSince) active.add(row.visitor);
        } else if (inPrevious.has(key)) {
          addRow(previous, row, key);
        }
      }

      const countries = tally(current.sessions, 'country', { empty: '' }).filter((x) => x.name);
      const cities = tally(current.sessions, 'city', { empty: '' }).filter((x) => x.name);

      return {
        range: { days: span, timeZone, from: currentKeys[0], to: currentKeys[currentKeys.length - 1], generatedAt: new Date(now).toISOString() },
        truncated: rows.length >= MAX_ROWS,
        totals: totalsOf(current),
        previous: totalsOf(previous),
        activeNow: active.size,
        daily: currentKeys.map((date) => {
          const d = current.daily.get(date);
          return { date, pageviews: d?.pageviews || 0, visitors: d?.visitors.size || 0, sessions: d?.sessions.size || 0 };
        }),
        topPages: [...current.pages.values()]
          .sort((a, b) => b.views - a.views)
          .slice(0, 15)
          .map((p) => ({ path: p.path, title: p.title, views: p.views, visitors: p.visitors.size })),
        referrers: tally(current.sessions, 'referrer', { empty: 'Direct / none' }),
        devices: tally(current.sessions, 'device', { top: 4 }),
        browsers: tally(current.sessions, 'browser', { top: 6 }),
        systems: tally(current.sessions, 'os', { top: 6 }),
        countries,
        cities,
      };
    },
  };
};
