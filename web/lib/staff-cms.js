// What the staff content editor can manage. The editor itself is driven by Strapi's own field definitions;
// this list only decides which content types appear, how they are grouped and what the list shows.
// Safe to import from both server and browser code.

export const TYPES = {
  products: { uid: 'api::product.product', kind: 'collection', label: 'Products', singular: 'product', preview: 'product', columns: ['tag', 'order'] },
  'solution-areas': { uid: 'api::solution-area.solution-area', kind: 'collection', label: 'Solution areas', singular: 'solution area', columns: ['order'] },
  services: { uid: 'api::service.service', kind: 'collection', label: 'Services', singular: 'service', preview: 'service', columns: ['tag', 'order'] },
  research: { uid: 'api::research.research', kind: 'collection', label: 'Research', singular: 'research topic', preview: 'research', columns: ['tag', 'order'] },
  facilities: { uid: 'api::facility.facility', kind: 'collection', label: 'Facilities', singular: 'facility', preview: 'facility', columns: ['tag', 'order'] },
  training: { uid: 'api::training.training', kind: 'collection', label: 'Training', singular: 'training', columns: ['tag', 'order'] },
  programs: { uid: 'api::program.program', kind: 'collection', label: 'Programs', singular: 'program', columns: ['tag', 'order'] },
  news: { uid: 'api::news.news', kind: 'collection', label: 'Media & news', singular: 'news item', columns: ['category', 'date'] },
  'gallery-albums': { uid: 'api::gallery-album.gallery-album', kind: 'collection', label: 'Gallery albums', singular: 'gallery album', columns: ['category', 'date'] },
  jobs: { uid: 'api::job-opening.job-opening', kind: 'collection', label: 'Job openings', singular: 'job opening', columns: ['department', 'type'] },
  people: { uid: 'api::person.person', kind: 'collection', label: 'People', singular: 'person', columns: ['designation', 'order'] },
  subscribers: { uid: 'api::subscriber.subscriber', kind: 'collection', label: 'Newsletter subscribers', singular: 'subscriber', columns: ['status', 'source'], noCreate: true },
  'home-page': { uid: 'api::home-page.home-page', kind: 'single', label: 'Home page', singular: 'home page' },
  'gallery-page': { uid: 'api::gallery-page.gallery-page', kind: 'single', label: 'Gallery page layout', singular: 'gallery page' },
  'site-settings': { uid: 'api::site-setting.site-setting', kind: 'single', label: 'Site settings', singular: 'site settings' },
};

export const GROUPS = [
  { title: 'Website content', keys: ['products', 'solution-areas', 'services', 'research', 'facilities', 'training', 'programs'] },
  { title: 'Media & people', keys: ['news', 'gallery-albums', 'people', 'jobs'] },
  { title: 'Site', keys: ['home-page', 'gallery-page', 'site-settings'] },
  { title: 'Audience', keys: ['subscribers'] },
];

export const ALL_UIDS = Object.values(TYPES).map((t) => t.uid);

export const typeKeyOfUid = (uid) => Object.keys(TYPES).find((k) => TYPES[k].uid === uid) ?? null;

const REVIEW_LABELS = { draft: 'Draft', pending_review: 'Pending review', approved: 'Approved', rejected: 'Rejected' };

const ACRONYMS = { seo: 'SEO', faq: 'FAQ', faqs: 'FAQs', cta: 'CTA', url: 'URL', id: 'ID', cms: 'CMS' };

// "pending_review" -> "Pending review", "menuTitle" -> "Menu title", "seo" -> "SEO"
export function humanize(text) {
  if (REVIEW_LABELS[text]) return REVIEW_LABELS[text];
  const words = String(text).replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').trim().toLowerCase().split(' ');
  const out = words.map((w) => ACRONYMS[w] ?? w);
  if (!ACRONYMS[words[0]]) out[0] = out[0].charAt(0).toUpperCase() + out[0].slice(1);
  return out.join(' ');
}
