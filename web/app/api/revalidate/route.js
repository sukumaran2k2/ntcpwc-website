import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

const TAG_MAP = {
  service: 'services',
  research: 'research',
  facility: 'facilities',
  training: 'trainings',
  program: 'programs',
  news: 'news',
  'gallery-album': 'gallery',
  'job-opening': 'careers',
  person: 'people',
  product: 'products',
  'home-page': 'home',
  'about-page': 'about',
  'site-setting': 'settings',
};

export async function POST(request) {
  const secret = request.headers.get('x-revalidate-secret');
  if (secret !== process.env.REVALIDATE_SECRET) {
    return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const model = body?.model;
    if (!model) return NextResponse.json({ error: 'No model provided' }, { status: 400 });

    const tag = TAG_MAP[model];
    if (tag) {
      revalidateTag(tag);
      revalidateTag('strapi');
      console.log(`[Revalidate] Cleared tag: ${tag}`);
    }

    return NextResponse.json({ revalidated: true, model, tag });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
