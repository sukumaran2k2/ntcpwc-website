import { asStaff, clearAuthCookies, isSameOrigin, json, setAuthCookies } from '@/lib/staff';
import { ALL_UIDS } from '@/lib/staff-cms';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;

const U = ALL_UIDS.map((uid) => uid.replace(/\./g, '\\.')).join('|');
const ID = '[A-Za-z0-9]+';
const CM = 'content-manager';

// The only Strapi endpoints the staff editor may reach, and the methods allowed on each.
// Strapi still checks every person's role on each call, so this list is a second lock, not the only one.
const RULES = [
  [new RegExp(`^${CM}/content-types$`), ['GET'], 'types'],
  [new RegExp(`^${CM}/components$`), ['GET']],
  [new RegExp(`^${CM}/content-types/(${U})/configuration$`), ['GET']],
  [new RegExp(`^${CM}/collection-types/(${U})$`), ['GET', 'POST']],
  [new RegExp(`^${CM}/collection-types/(${U})/${ID}$`), ['GET', 'PUT', 'DELETE']],
  [new RegExp(`^${CM}/collection-types/(${U})/${ID}/actions/(publish|unpublish|discard)$`), ['POST']],
  [new RegExp(`^${CM}/single-types/(${U})$`), ['GET', 'PUT']],
  [new RegExp(`^${CM}/single-types/(${U})/actions/(publish|unpublish|discard)$`), ['POST']],
  [new RegExp(`^${CM}/uid/(generate|check-availability)$`), ['POST'], 'uid'],
  [/^upload\/files$/, ['GET']],
  [/^upload$/, ['POST'], 'upload'],
];

function match(path, method) {
  const hit = RULES.find(([re]) => re.test(path));
  if (!hit) return { error: 404 };
  return hit[1].includes(method) ? { kind: hit[2] ?? null } : { error: 405 };
}

async function handle(request, { params }) {
  const method = request.method;
  if (method !== 'GET' && !isSameOrigin(request)) return json({ error: 'Request not allowed.' }, 403);

  const segments = (await params).path.map((s) => decodeURIComponent(s));
  const path = segments.join('/');
  const rule = match(path, method);
  if (rule.error) return json({ error: rule.error === 405 ? 'method-not-allowed' : 'not-found' }, rule.error);

  const search = new URL(request.url).search;
  if (search.length > 2000) return json({ error: 'bad-request' }, 400);

  let body;
  if (method === 'POST' || method === 'PUT') {
    if (rule.kind === 'upload') {
      if (Number(request.headers.get('content-length')) > MAX_UPLOAD_BYTES) return json({ error: 'file-too-large' }, 413);
      body = await request.formData().catch(() => null);
      if (!body) return json({ error: 'bad-request' }, 400);
    } else {
      body = await request.text();
      if (rule.kind === 'uid') {
        let uid;
        try {
          uid = JSON.parse(body).contentTypeUID;
        } catch {}
        if (!ALL_UIDS.includes(uid)) return json({ error: 'not-found' }, 404);
      }
    }
  }

  let result;
  try {
    result = await asStaff(request, `/${path}${search}`, { method, body, timeoutMs: rule.kind === 'upload' ? 120000 : 15000 });
  } catch {
    return json({ error: 'failed' }, 502);
  }
  const { res, renewed } = result;

  if (!res || res.status === 401) {
    const response = json({ error: 'signed-out' }, 401);
    clearAuthCookies(response, request);
    return response;
  }

  const payload = await res.json().catch(() => null);
  if (payload === null && res.status !== 204) return json({ error: 'failed' }, res.ok ? 502 : res.status);

  // The editor only needs the content types it can manage.
  if (rule.kind === 'types' && Array.isArray(payload?.data)) {
    payload.data = payload.data.filter((c) => ALL_UIDS.includes(c.uid));
  }

  const response = json(payload ?? {}, res.status === 204 ? 200 : res.status);
  if (renewed) setAuthCookies(response, request, renewed);
  return response;
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
