const STRAPI_URL = process.env.STRAPI_URL || 'http://localhost:1337';
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN || '';

async function strapiGet(path, params = {}, tags = []) {
  const url = new URL(`${STRAPI_URL}/api${path}`);
  Object.entries(params).forEach(([k, v]) => {
    if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k, item));
    else url.searchParams.set(k, v);
  });
  const res = await fetch(url.toString(), {
    headers: {
      'Content-Type': 'application/json',
      ...(STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {}),
    },
    next: { tags: tags.length ? tags : ['strapi'], revalidate: 60 },
  });
  if (!res.ok) {
    if (res.status === 404) return null;
    throw new Error(`Strapi fetch failed: ${res.status} — ${url}`);
  }
  return res.json();
}

export function imgUrl(image) {
  if (!image?.url) return null;
  if (image.url.startsWith('http')) return image.url;
  return `${process.env.NEXT_PUBLIC_STRAPI_URL || STRAPI_URL}${image.url}`;
}

export async function getServices() {
  const d = await strapiGet('/services', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo', 'sort': 'order:asc', 'pagination[pageSize]': '100' }, ['services']);
  return d?.data ?? [];
}
export async function getService(slug) {
  const d = await strapiGet('/services', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo' }, ['services', `service-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getResearch(params = {}) {
  const d = await strapiGet('/researches', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,team,seo', 'sort': 'createdAt:desc', 'pagination[pageSize]': '100', ...params }, ['research']);
  return d?.data ?? [];
}
export async function getResearchItem(slug) {
  const d = await strapiGet('/researches', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,team,documents,seo' }, ['research', `research-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getFacilities() {
  const d = await strapiGet('/facilities', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo', 'sort': 'name:asc', 'pagination[pageSize]': '100' }, ['facilities']);
  return d?.data ?? [];
}
export async function getFacility(slug) {
  const d = await strapiGet('/facilities', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,images,specs,seo' }, ['facilities', `facility-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getTrainings() {
  const d = await strapiGet('/trainings', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,brochure,seo', 'sort': 'startDate:desc', 'pagination[pageSize]': '100' }, ['trainings']);
  return d?.data ?? [];
}
export async function getTraining(slug) {
  const d = await strapiGet('/trainings', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,brochure,seo' }, ['trainings', `training-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getPrograms() {
  const d = await strapiGet('/programs', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,brochure,seo', 'pagination[pageSize]': '100' }, ['programs']);
  return d?.data ?? [];
}

export async function getNews(params = {}) {
  const d = await strapiGet('/news-items', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo', 'sort': 'date:desc', 'pagination[pageSize]': '50', ...params }, ['news']);
  return d?.data ?? [];
}
export async function getNewsItem(slug) {
  const d = await strapiGet('/news-items', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo' }, ['news', `news-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getGalleryAlbums() {
  const d = await strapiGet('/gallery-albums', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,images', 'sort': 'date:desc', 'pagination[pageSize]': '100' }, ['gallery']);
  return d?.data ?? [];
}

export async function getJobOpenings() {
  const d = await strapiGet('/job-openings', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'seo', 'sort': 'deadline:asc', 'pagination[pageSize]': '100' }, ['careers']);
  return d?.data ?? [];
}

export async function getPeople() {
  const d = await strapiGet('/persons', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'photo', 'sort': 'order:asc,name:asc', 'pagination[pageSize]': '200' }, ['people']);
  return d?.data ?? [];
}

export async function getProducts() {
  const d = await strapiGet('/products', { 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,seo', 'sort': 'name:asc', 'pagination[pageSize]': '100' }, ['products']);
  return d?.data ?? [];
}
export async function getProduct(slug) {
  const d = await strapiGet('/products', { 'filters[slug][$eq]': slug, 'filters[publishedAt][$notNull]': 'true', 'populate': 'coverImage,images,specs,brochure,seo' }, ['products', `product-${slug}`]);
  return d?.data?.[0] ?? null;
}

export async function getHomePage() {
  const d = await strapiGet('/home-page', { 'populate': 'heroImage,stats,seo' }, ['home']);
  return d?.data ?? null;
}
export async function getAboutPage() {
  const d = await strapiGet('/about-page', { 'populate': 'coverImage,seo' }, ['about']);
  return d?.data ?? null;
}
export async function getSiteSettings() {
  const d = await strapiGet('/site-setting', { 'populate': 'logo,logoDark,favicon' }, ['settings']);
  return d?.data ?? null;
}

export async function getAllSlugs(type) {
  const d = await strapiGet(`/${type}`, { 'fields[0]': 'slug', 'filters[publishedAt][$notNull]': 'true', 'pagination[pageSize]': '1000' }, []);
  return (d?.data ?? []).map((item) => item.slug ?? item.attributes?.slug ?? '').filter(Boolean);
}
