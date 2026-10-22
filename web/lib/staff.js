// Server-side helpers for the staff dashboard. Staff sign in with their Strapi admin account; the website keeps
// the resulting tokens in httpOnly cookies that only /api/staff/* can read, and calls Strapi on their behalf.
import { NextResponse } from 'next/server';

const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
export const ACCESS_COOKIE = 'ntcpwc_staff'; // short-lived access token
export const REFRESH_COOKIE = 'ntcpwc_staff_rt'; // "<refresh>|<signature>", renews the access token
const ACCESS_MAX_AGE = 25 * 60; // Strapi's access tokens last 30 minutes
const REFRESH_MAX_AGE = 12 * 60 * 60; // a working day; Strapi enforces its own idle limit too
const REFRESH_NAME = 'strapi_admin_refresh';

const json = (body, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export { json };

/* ── request checks ───────────────────────────────────────────────────────── */

// State-changing requests must come from this site's own pages (the cookies are SameSite=Strict as well).
export function isSameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).host;
    return [request.headers.get('host'), request.headers.get('x-forwarded-host')].filter(Boolean).includes(host);
  } catch {
    return false;
  }
}

export const clientIp = (request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

const buckets = new Map();
export function tooManyAttempts(key, { max, windowMs }) {
  const now = Date.now();
  let b = buckets.get(key);
  if (!b || b.resetAt < now) {
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count += 1;
  return b.count > max;
}

/* ── cookies ──────────────────────────────────────────────────────────────── */

const isHttps = (request) => request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

function setCookie(response, request, name, value, maxAge) {
  response.cookies.set(name, value, {
    httpOnly: true,
    sameSite: 'strict',
    secure: isHttps(request),
    path: '/api/staff',
    maxAge,
  });
}

export function setAuthCookies(response, request, { access, refresh }) {
  if (access) setCookie(response, request, ACCESS_COOKIE, access, ACCESS_MAX_AGE);
  if (refresh) setCookie(response, request, REFRESH_COOKIE, refresh, REFRESH_MAX_AGE);
}

export function clearAuthCookies(response, request) {
  setCookie(response, request, ACCESS_COOKIE, '', 0);
  setCookie(response, request, REFRESH_COOKIE, '', 0);
}

// Pulls Strapi's rotating refresh cookie (value + signature) out of a response.
export function readRefreshFrom(res) {
  const jar = res.headers.getSetCookie?.() ?? [];
  const pick = (name) => {
    const hit = jar.find((c) => c.startsWith(`${name}=`));
    return hit ? hit.slice(name.length + 1).split(';')[0] : null;
  };
  const value = pick(REFRESH_NAME);
  const sig = pick(`${REFRESH_NAME}.sig`);
  return value && sig ? `${value}|${sig}` : null;
}

/* ── talking to Strapi ────────────────────────────────────────────────────── */

// `body` may be an object (sent as JSON), a ready-made JSON string, or FormData (file uploads).
export function strapi(path, { token, method = 'GET', body, cookie, timeoutMs = 10000 } = {}) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const isText = typeof body === 'string';
  return fetch(`${STRAPI_URL}${path}`, {
    method,
    headers: {
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? (isForm || isText ? body : JSON.stringify(body)) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(timeoutMs),
  });
}

const refreshCookieHeader = (stored) => {
  const [value, sig] = (stored || '').split('|');
  return value && sig ? `${REFRESH_NAME}=${value}; ${REFRESH_NAME}.sig=${sig}` : null;
};

async function renew(stored) {
  const cookie = refreshCookieHeader(stored);
  if (!cookie) return null;
  const res = await strapi('/admin/access-token', { method: 'POST', cookie }).catch(() => null);
  if (!res?.ok) return null;
  const body = await res.json().catch(() => null);
  const access = body?.data?.token ?? body?.data?.accessToken;
  return access ? { access, refresh: readRefreshFrom(res) } : null;
}

// Calls Strapi as the signed-in staff member, renewing the access token once if it has expired.
// Returns { res, renewed } where `renewed` is non-null when new cookies must be sent back, or
// { res: null } when nobody is signed in.
export async function asStaff(request, path, options = {}) {
  let access = request.cookies.get(ACCESS_COOKIE)?.value;
  const stored = request.cookies.get(REFRESH_COOKIE)?.value;
  let renewed = null;

  if (!access && stored) {
    renewed = await renew(stored);
    access = renewed?.access;
  }
  if (!access) return { res: null, renewed: null };

  let res = await strapi(path, { ...options, token: access });
  if (res.status === 401 && stored && !renewed) {
    renewed = await renew(stored);
    if (renewed) res = await strapi(path, { ...options, token: renewed.access });
  }
  return { res, renewed };
}
