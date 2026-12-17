import { NextResponse } from 'next/server';

const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;

const attempts = new Map(); // ip -> { count, resetAt }

function tooMany(ip) {
  const now = Date.now();
  let entry = attempts.get(ip);
  if (!entry || entry.resetAt < now) {
    if (attempts.size > 5000) for (const [k, v] of attempts) if (v.resetAt < now) attempts.delete(k);
    entry = { count: 0, resetAt: now + WINDOW_MS };
    attempts.set(ip, entry);
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

// Product page contact form: validates, rate-limits per IP, then stores the inquiry in Strapi.
export async function POST(request) {
  const body = await request.json().catch(() => ({}));

  // Bots fill the hidden "company" field. Answer as if it worked so they learn nothing.
  if (typeof body.company === 'string' && body.company.trim()) return NextResponse.json({ ok: true });

  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
  const email = typeof body.email === 'string' ? body.email.trim().slice(0, 254) : '';
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 2000) : '';
  if (!name || !EMAIL.test(email) || !message) {
    return NextResponse.json({ error: 'Please fill in your name, a valid email, and a message.' }, { status: 400 });
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
  if (tooMany(ip)) {
    return NextResponse.json({ error: 'Too many attempts. Please try again in a few minutes.' }, { status: 429 });
  }

  const secret = process.env.ANALYTICS_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'Inquiries are temporarily unavailable.' }, { status: 503 });
  }

  try {
    const res = await fetch(`${STRAPI_URL}/api/inquiries/submit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-analytics-secret': secret },
      body: JSON.stringify({
        name,
        email,
        message,
        productName: typeof body.productName === 'string' ? body.productName.slice(0, 120) : '',
        productSlug: typeof body.productSlug === 'string' ? body.productSlug.slice(0, 120) : '',
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) return NextResponse.json({ ok: true });
    if (res.status === 400) return NextResponse.json({ error: 'Please check your details and try again.' }, { status: 400 });
    if (res.status === 429) return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  } catch {
    // fall through to the generic error below
  }
  return NextResponse.json({ error: 'Something went wrong. Please try again later.' }, { status: 502 });
}
