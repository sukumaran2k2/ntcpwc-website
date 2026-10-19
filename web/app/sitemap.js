import { getDetailSlugs } from '@/lib/content';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const PAGES = [
  ['', 1, 'weekly'], ['/about', 0.8, 'monthly'], ['/services', 0.9, 'monthly'], ['/research', 0.8, 'monthly'],
  ['/facilities', 0.8, 'monthly'], ['/products', 0.9, 'monthly'], ['/training', 0.7, 'monthly'],
  ['/programs', 0.7, 'monthly'], ['/media', 0.7, 'weekly'], ['/gallery', 0.5, 'weekly'],
  ['/careers', 0.8, 'weekly'], ['/people', 0.6, 'monthly'], ['/privacy-policy', 0.2, 'yearly'],
  ['/terms-of-use', 0.2, 'yearly'],
];

export default async function sitemap() {
  const pages = PAGES.map(([path, priority, changeFrequency]) => ({ url: BASE_URL + path, priority, changeFrequency }));
  const { products, services, research, facilities } = await getDetailSlugs();
  const details = [
    ...products.map((e) => ['products', e]),
    ...services.map((e) => ['services', e]),
    ...research.map((e) => ['research', e]),
    ...facilities.map((e) => ['facilities', e]),
  ].map(([section, e]) => ({
    url: `${BASE_URL}/${section}/${e.slug}`,
    lastModified: e.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));
  return [...pages, ...details];
}
