import { clientIp, isSameOrigin, json, strapi, tooManyAttempts } from '@/lib/staff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// "Forgot password?": Strapi emails a reset link if the address belongs to an account (it needs working SMTP).
// The answer is the same either way, so this can't be used to find out who has an account.
export async function POST(request) {
  if (!isSameOrigin(request)) return json({ error: 'Request not allowed.' }, 403);
  if (tooManyAttempts(`forgot:${clientIp(request)}`, { max: 5, windowMs: 10 * 60 * 1000 })) {
    return json({ error: 'Too many requests. Please wait a few minutes and try again.' }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
  if (!EMAIL.test(email)) return json({ error: 'Enter a valid email address.' }, 400);

  await strapi('/admin/forgot-password', { method: 'POST', body: { email } }).catch(() => {});
  return json({ ok: true });
}
