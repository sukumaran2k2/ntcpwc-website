import { clientIp, isSameOrigin, json, readRefreshFrom, setAuthCookies, strapi, tooManyAttempts } from '@/lib/staff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Staff sign in with their Strapi account (the one used for the CMS admin).
export async function POST(request) {
  if (!isSameOrigin(request)) return json({ error: 'Request not allowed.' }, 403);
  if (tooManyAttempts(`login:${clientIp(request)}`, { max: 10, windowMs: 10 * 60 * 1000 })) {
    return json({ error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  const password = typeof body.password === 'string' ? body.password.slice(0, 200) : '';
  if (!email || !password) return json({ error: 'Enter your email and password.' }, 400);

  let res;
  try {
    res = await strapi('/admin/login', { method: 'POST', body: { email, password } });
  } catch {
    return json({ error: 'The server could not be reached. Please try again.' }, 502);
  }
  if (res.status === 429) return json({ error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }, 429);
  if (!res.ok) return json({ error: 'Incorrect email or password.' }, 401);

  const data = (await res.json().catch(() => null))?.data;
  const access = data?.token ?? data?.accessToken;
  if (!access) return json({ error: 'Sign-in failed. Please try again.' }, 502);

  const response = json({ user: { firstname: data.user?.firstname ?? '', lastname: data.user?.lastname ?? '', email } });
  setAuthCookies(response, request, { access, refresh: readRefreshFrom(res) });
  return response;
}
