import { ACCESS_COOKIE, clearAuthCookies, isSameOrigin, json, strapi } from '@/lib/staff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request) {
  if (!isSameOrigin(request)) return json({ error: 'Request not allowed.' }, 403);

  // Ends the session in Strapi too; failing to reach it must never keep someone signed in here.
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (token) await strapi('/admin/logout', { method: 'POST', token, body: {} }).catch(() => {});

  const response = json({ ok: true });
  clearAuthCookies(response, request);
  return response;
}
