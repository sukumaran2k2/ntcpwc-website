import geoip from 'geoip-lite';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python-requests|facebookexternalhit|preview|scrapy|httpclient/i;
const ID = /^[A-Za-z0-9._-]{1,64}$/;

const done = () => new Response(null, { status: 204 });
const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

// Flood protection per client IP. Requests without a forwarded address share one roomy bucket.
const buckets = new Map();
function overLimit(ip) {
  const now = Date.now();
  const limit = ip === 'unknown' ? 3000 : 240;
  let b = buckets.get(ip);
  if (!b || b.resetAt < now) {
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
    b = { count: 0, resetAt: now + 60000 };
    buckets.set(ip, b);
  }
  b.count += 1;
  return b.count > limit;
}

// Receives page views from the browser (only sent after analytics consent) and passes them to Strapi,
// which stores them for the admin dashboard. Fire-and-forget: it always answers 204.
export async function POST(request) {
  try {
    const { STRAPI_URL, ANALYTICS_SECRET } = process.env;
    if (!STRAPI_URL || !ANALYTICS_SECRET) return done();

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || '';
    if (overLimit(ip || 'unknown')) return done();

    const userAgent = request.headers.get('user-agent') || '';
    if (!userAgent || BOT.test(userAgent)) return done();
    if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return done();
    // Editors previewing drafts are not visitors.
    if (request.cookies.get('__prerender_bypass')) return done();

    const body = await request.json().catch(() => null);
    const path = text(body?.path, 300);
    if (!path.startsWith('/') || path.startsWith('//')) return done();
    const { visitorId, sessionId } = body;
    if (typeof visitorId !== 'string' || typeof sessionId !== 'string' || !ID.test(visitorId) || !ID.test(sessionId)) return done();

    // Cloudflare/Vercel supply the country at the edge; without either in front (e.g. a direct Caddy
    // deploy), fall back to a local GeoIP lookup. The IP itself is only ever used here, in memory, to
    // resolve a city/country — it is never forwarded or stored.
    const geo = ip ? geoip.lookup(ip) : null;
    const country = (request.headers.get('cf-ipcountry') || request.headers.get('x-vercel-ip-country') || geo?.country || '').toUpperCase();
    const city = text(geo?.city || '', 100);
    const screenWidth = Number(body.screenWidth);

    await fetch(`${STRAPI_URL}/api/analytics/collect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-analytics-secret': ANALYTICS_SECRET },
      body: JSON.stringify({
        path,
        title: text(body.title, 200),
        referrer: text(body.referrer, 300),
        visitorId,
        sessionId,
        language: text(body.language, 20),
        screenWidth: Number.isFinite(screenWidth) ? Math.round(screenWidth) : null,
        userAgent: userAgent.slice(0, 300),
        country: /^[A-Z]{2}$/.test(country) ? country : '',
        city,
      }),
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    }).catch(() => {});
  } catch {}
  return done();
}
