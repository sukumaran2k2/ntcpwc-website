import { ACCESS_COOKIE, asStaff, clearAuthCookies, json, setAuthCookies, strapi } from '@/lib/staff';
import { ALL_UIDS } from '@/lib/staff-cms';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VERBS = ['create', 'read', 'update', 'delete', 'publish'];

// { 'api::product.product': { create: true, read: true, ... } } for the content types the editor manages.
function contentPermissions(list) {
  const can = Object.fromEntries(ALL_UIDS.map((uid) => [uid, {}]));
  for (const { action, subject } of list ?? []) {
    const verb = action?.replace('plugin::content-manager.explorer.', '');
    if (can[subject] && VERBS.includes(verb) && action.startsWith('plugin::content-manager.explorer.')) can[subject][verb] = true;
  }
  return can;
}

// Who is signed in, and what they may do. Also how the dashboard and login pages decide where to send people.
export async function GET(request) {
  let result;
  try {
    result = await asStaff(request, '/admin/users/me');
  } catch {
    return json({ error: 'unavailable' }, 502);
  }
  const { res, renewed } = result;

  if (!res || !res.ok) {
    const response = json({ error: 'signed-out' }, 401);
    if (res) clearAuthCookies(response, request);
    return response;
  }

  const user = (await res.json().catch(() => null))?.data;
  const token = renewed?.access ?? request.cookies.get(ACCESS_COOKIE)?.value;
  const permissions = await strapi('/admin/users/me/permissions', { token })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);

  const response = json({
    user: {
      firstname: user?.firstname ?? '',
      lastname: user?.lastname ?? '',
      email: user?.email ?? '',
      roles: (user?.roles ?? []).map((r) => r.name),
    },
    can: contentPermissions(permissions?.data),
    cmsUrl: process.env.CMS_PUBLIC_URL || null,
  });
  if (renewed) setAuthCookies(response, request, renewed);
  return response;
}
