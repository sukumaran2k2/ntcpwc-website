import { asStaff, clearAuthCookies, isSameOrigin, json, setAuthCookies } from '@/lib/staff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Only these Strapi endpoints can be reached through the dashboard; Strapi still checks each person's permissions.
const READ = {
  summary: (url) => {
    const days = Math.min(Math.max(Number.parseInt(url.searchParams.get('days'), 10) || 30, 1), 365);
    return `/analytics/summary?days=${days}`;
  },
  'review-queue': () => '/ops/review-queue',
  'content-health': () => '/ops/content-health',
  subscribers: () => '/ops/subscribers',
};
const WRITE = {
  'refresh-website': () => '/ops/refresh-website',
  // Strapi itself only allows this for whoever holds "Reset analytics data" (Super Admin by default).
  'reset-analytics': () => '/analytics/reset',
};

async function forward(request, path, method) {
  let result;
  try {
    result = await asStaff(request, path, { method });
  } catch {
    return json({ error: 'failed' }, 502);
  }
  const { res, renewed } = result;

  let response;
  if (!res || res.status === 401) {
    response = json({ error: 'signed-out' }, 401);
    clearAuthCookies(response, request);
    return response;
  }
  if (res.status === 403) return json({ error: 'forbidden' }, 403);

  const body = await res.json().catch(() => null);
  response = body && (res.ok || typeof body.message === 'string') ? json(body, res.status) : json({ error: 'failed' }, 502);
  if (renewed) setAuthCookies(response, request, renewed);
  return response;
}

export async function GET(request, { params }) {
  const { name } = await params;
  const build = Object.hasOwn(READ, name) ? READ[name] : null;
  if (!build) return json({ error: 'not-found' }, 404);
  return forward(request, build(new URL(request.url)), 'GET');
}

export async function POST(request, { params }) {
  if (!isSameOrigin(request)) return json({ error: 'Request not allowed.' }, 403);
  const { name } = await params;
  const build = Object.hasOwn(WRITE, name) ? WRITE[name] : null;
  if (!build) return json({ error: 'not-found' }, 404);
  return forward(request, build(new URL(request.url)), 'POST');
}
