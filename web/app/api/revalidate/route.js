import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

// Called by Strapi's "Website revalidation" webhook whenever an entry is created, updated,
// published, unpublished or deleted. Every CMS request is tagged 'strapi', so one publish
// refreshes all pages that might show it (listings, detail pages, navigation menus).
export async function POST(request) {
  if (request.headers.get('x-revalidate-secret') !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  revalidateTag('strapi', { expire: 0 });
  return NextResponse.json({ revalidated: true, model: body?.model ?? null });
}
