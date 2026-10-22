import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';
import { asStaff } from '@/lib/staff';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PATHS = {
  product: (slug) => `/products/${slug}`,
  service: (slug) => `/services/${slug}`,
  research: (slug) => `/research/${slug}`,
  facility: (slug) => `/facilities/${slug}`,
};

// "Preview" in the staff editor: shows the unpublished draft on the real page. Needs a staff sign-in
// (the public draft link needs a secret instead).
export async function GET(request) {
  let signedIn = false;
  try {
    const { res } = await asStaff(request, '/admin/users/me');
    signedIn = Boolean(res?.ok);
  } catch {}
  if (!signedIn) return new Response('Sign in to preview drafts.', { status: 401 });

  const { searchParams } = new URL(request.url);
  const toPath = PATHS[searchParams.get('type')];
  const slug = searchParams.get('slug');
  if (!toPath || !slug || !/^[A-Za-z0-9_-]+$/.test(slug)) return new Response('Not found', { status: 404 });

  (await draftMode()).enable();
  redirect(toPath(encodeURIComponent(slug)));
}
