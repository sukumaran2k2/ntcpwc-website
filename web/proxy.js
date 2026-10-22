import { NextResponse } from 'next/server';

// The old React Router site matched routes case-insensitively (its Programs route was "/Programs").
// Next.js routes are case-sensitive, so send any mis-cased section name to the lowercase route.
const SECTIONS = new Set([
  'about', 'services', 'research', 'facilities', 'training', 'programs', 'media', 'gallery',
  'careers', 'people', 'products', 'privacy-policy', 'terms-of-use', 'login', 'staff',
]);

export function proxy(request) {
  const [, first = '', ...rest] = request.nextUrl.pathname.split('/');
  const lower = first.toLowerCase();
  if (first === lower || !SECTIONS.has(lower)) return;
  const url = request.nextUrl.clone();
  url.pathname = ['', lower, ...rest].join('/');
  return NextResponse.redirect(url, 308);
}

export const config = {
  matcher: ['/((?!_next/|api/|assets/|.*\\.).*)'],
};
