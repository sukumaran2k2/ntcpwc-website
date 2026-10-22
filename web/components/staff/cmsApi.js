'use client';

// Calls Strapi's content APIs through the website's staff-only proxy (/api/staff/cms).
// Resolves to { ok, status, data }; a signed-out answer sends the browser to the login page.
export async function cms(path, { method = 'GET', body, form } = {}) {
  const res = await fetch(`/api/staff/cms/${path}`, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    cache: 'no-store',
  });
  if (res.status === 401) {
    window.location.assign('/login');
    return new Promise(() => {});
  }
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

// Turns Strapi's error answer into { message, fields: { 'specs.0.label': 'must not be empty' } }.
export function describeError(result) {
  const err = result.data?.error;
  if (result.status === 403) return { message: 'Your role is not allowed to do that.', fields: {} };
  if (result.status === 413) return { message: 'That file is too large.', fields: {} };
  const fields = {};
  for (const e of err?.details?.errors ?? []) {
    if (Array.isArray(e.path) && e.path.length) fields[e.path.join('.')] = e.message;
  }
  const first = Object.entries(fields)[0];
  const message =
    first
      ? `Some fields need attention: ${first[0].split('.').filter((p) => Number.isNaN(Number(p))).join(' › ')} — ${first[1]}`
      : err?.message && err.message !== 'Forbidden'
        ? err.message
        : 'Something went wrong. Please try again.';
  return { message, fields };
}
