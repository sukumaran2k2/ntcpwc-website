import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

const PATHS = {
  service: (slug) => `/services/${slug}`,
  research: (slug) => `/research/${slug}`,
  facility: (slug) => `/facilities/${slug}`,
  product: (slug) => `/products/${slug}`,
};

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get('secret') !== process.env.DRAFT_SECRET) {
    return new Response('Invalid token', { status: 401 });
  }

  (await draftMode()).enable();

  const toPath = PATHS[searchParams.get('type')];
  const slug = searchParams.get('slug');
  redirect(toPath && slug ? toPath(encodeURIComponent(slug)) : '/');
}
