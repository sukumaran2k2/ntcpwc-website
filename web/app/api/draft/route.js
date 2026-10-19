import { draftMode } from 'next/headers';
import { redirect } from 'next/navigation';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get('secret');
  const slug = searchParams.get('slug');
  const type = searchParams.get('type');

  if (secret !== process.env.DRAFT_SECRET) {
    return new Response('Invalid token', { status: 401 });
  }

  draftMode().enable();

  const redirectMap = {
    service: `/services/${slug}`,
    research: `/research/${slug}`,
    facility: `/facilities/${slug}`,
    training: `/training/${slug}`,
    product: `/products/${slug}`,
  };

  redirect(redirectMap[type] || '/');
}
