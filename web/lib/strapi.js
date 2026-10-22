import { connection } from 'next/server';
import { draftMode } from 'next/headers';

const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const TOKEN = process.env.STRAPI_API_TOKEN;
const PAGE_SIZE = 100; // Strapi's default maximum page size

// { populate: { photos: { populate: { image: true } } } } -> populate[photos][populate][image]=true
function toSearchParams(query, prefix = '', params = new URLSearchParams()) {
  for (const [key, value] of Object.entries(query)) {
    const name = prefix ? `${prefix}[${key}]` : key;
    if (value !== null && typeof value === 'object') toSearchParams(value, name, params);
    else if (value !== undefined) params.append(name, String(value));
  }
  return params;
}

async function request(path, query) {
  // Render at request time so `next build` never needs the CMS; the responses themselves stay
  // cached and are refreshed by Strapi's webhook (app/api/revalidate) or after 60 seconds.
  await connection();
  const preview = (await draftMode()).isEnabled;
  const params = toSearchParams(preview ? { ...query, status: 'draft' } : query);
  // Preview mode reads drafts: Strapi accepts either an API token or the shared preview secret.
  const headers = {
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    ...(preview && process.env.DRAFT_SECRET ? { 'x-preview-secret': process.env.DRAFT_SECRET } : {}),
  };
  const res = await fetch(`${STRAPI_URL}/api${path}?${params}`, {
    headers,
    ...(preview ? { cache: 'no-store' } : { next: { revalidate: 60, tags: ['strapi'] } }),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Strapi responded ${res.status} for ${path}`);
  return res.json();
}

export async function findMany(type, query = {}) {
  const items = [];
  for (let page = 1; ; page++) {
    const body = await request(`/${type}`, { ...query, pagination: { page, pageSize: PAGE_SIZE } });
    items.push(...(body?.data ?? []));
    if (!body || page >= (body.meta?.pagination?.pageCount ?? 1)) return items;
  }
}

export async function findBySlug(type, slug, query = {}) {
  const body = await request(`/${type}`, { ...query, filters: { slug: { $eq: slug } } });
  return body?.data?.[0] ?? null;
}

export async function findSingle(type, query = {}) {
  const body = await request(`/${type}`, query);
  return body?.data ?? null;
}

// Strapi returns "/uploads/..." paths; next.config.js proxies /uploads to Strapi.
export const mediaUrl = (media) => media?.url ?? undefined;
