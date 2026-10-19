import { getServices, getResearch, getFacilities, getTrainings, getProducts, getNews } from '@/lib/cms';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

export default async function sitemap() {
  const staticRoutes = [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE_URL}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/services`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.9 },
    { url: `${BASE_URL}/research`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE_URL}/facilities`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/training`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${BASE_URL}/programs`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${BASE_URL}/media`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.7 },
    { url: `${BASE_URL}/gallery`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.5 },
    { url: `${BASE_URL}/careers`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE_URL}/people`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${BASE_URL}/products`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
  ];

  try {
    const [services, research, facilities, trainings, products, news] = await Promise.all([
      getServices().catch(() => []),
      getResearch().catch(() => []),
      getFacilities().catch(() => []),
      getTrainings().catch(() => []),
      getProducts().catch(() => []),
      getNews({ 'pagination[pageSize]': '200' }).catch(() => []),
    ]);

    const dynamicRoutes = [
      ...services.map(s => ({ url: `${BASE_URL}/services/${s.slug}`, changeFrequency: 'monthly', priority: 0.7 })),
      ...research.map(r => ({ url: `${BASE_URL}/research/${r.slug}`, changeFrequency: 'monthly', priority: 0.6 })),
      ...facilities.map(f => ({ url: `${BASE_URL}/facilities/${f.slug}`, changeFrequency: 'monthly', priority: 0.6 })),
      ...trainings.map(t => ({ url: `${BASE_URL}/training/${t.slug}`, changeFrequency: 'weekly', priority: 0.7 })),
      ...products.map(p => ({ url: `${BASE_URL}/products/${p.slug}`, changeFrequency: 'monthly', priority: 0.6 })),
      ...news.map(n => ({ url: `${BASE_URL}/media/${n.slug}`, changeFrequency: 'never', priority: 0.5 })),
    ];

    return [...staticRoutes, ...dynamicRoutes];
  } catch {
    return staticRoutes;
  }
}
