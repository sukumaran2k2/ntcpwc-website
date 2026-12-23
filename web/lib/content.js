// Fetches CMS content and maps it to the data shapes the site's views were written against.
import { findMany, findBySlug, findSingle, mediaUrl } from './strapi';

const BY_ORDER = ['order:asc', 'id:asc'];
const NEWEST_FIRST = (dateField) => ['order:asc', `${dateField}:desc`, 'id:desc'];
const IMAGE = { populate: { image: true } };

const specs = (list) => (list ?? []).map(({ label, value, logo }) => ({ label, value, logo: mediaUrl(logo) }));
const photos = (list) => (list ?? []).map((p) => ({ src: mediaUrl(p.image), caption: p.caption ?? '' }));

function seoOf(entry, fallback) {
  return {
    title: entry.seo?.metaTitle || fallback.title,
    description: entry.seo?.metaDescription || fallback.description,
    image: mediaUrl(entry.seo?.shareImage) || fallback.image,
  };
}

const firstSentences = (text, max = 160) => {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
};

// Listing cards for products, services, research and facilities.
const card = (entry, titleField) => ({
  id: entry.slug,
  name: entry.listingCard?.title || entry[titleField],
  tag: entry.listingCard?.tag || entry.tag,
  tagline: entry.tagline ?? '',
  cover: mediaUrl(entry.coverImage),
  accent: entry.listingCard?.accent || entry.accent,
});
const CARD_POPULATE = { coverImage: true, listingCard: true };

const detailSeo = (entry, title) => seoOf(entry, {
  title,
  description: entry.tagline || firstSentences(entry.overview),
  image: mediaUrl(entry.coverImage) || mediaUrl(entry.photos?.[0]?.image),
});
const DETAIL_POPULATE = {
  coverImage: true,
  specs: true,
  photos: IMAGE,
  seo: { populate: { shareImage: true } },
};

/* ── Navigation menus ─────────────────────────────────────────────────────── */

export async function getNavMenus() {
  const [products, facilities] = await Promise.all([
    findMany('products', { sort: BY_ORDER, fields: ['name', 'slug', 'menuTitle'], populate: { coverImage: true } }),
    findMany('facilities', {
      sort: BY_ORDER,
      fields: ['name', 'slug', 'tag', 'menuTitle', 'menuSubtitle'],
      populate: { coverImage: true },
    }),
  ]);
  return {
    productsItems: products.map((p) => ({
      title: p.menuTitle || p.name,
      img: mediaUrl(p.coverImage),
      href: `/products/${p.slug}`,
    })),
    facilitiesItems: facilities.map((f) => ({
      img: mediaUrl(f.coverImage),
      title: f.menuTitle || f.name,
      sub: f.menuSubtitle || f.tag,
      href: `/facilities/${f.slug}`,
    })),
  };
}

/* ── Products ─────────────────────────────────────────────────────────────── */

export async function getProducts() {
  const items = await findMany('products', { sort: BY_ORDER, populate: { coverImage: true } });
  return items.map((p) => card(p, 'name'));
}

// Solution Area -> Subcategory (a plain label on the product) -> Products, for the category-based browsing views.
// Products not yet assigned a category simply don't appear here (they still show in the flat list above).
export async function getProductCategories() {
  const [areas, products] = await Promise.all([
    findMany('solution-areas', { sort: BY_ORDER }),
    findMany('products', {
      sort: BY_ORDER,
      populate: { coverImage: true, category: { fields: ['name'] } },
    }),
  ]);

  // Group by category name (populated field), then by subcategoryName, preserving each product's own sort order.
  const byCategoryName = new Map(areas.map((a) => [a.name, { area: a, subcats: new Map() }]));
  for (const p of products) {
    if (!p.category || !p.subcategoryName) continue;
    const entry = byCategoryName.get(p.category.name);
    if (!entry) continue;
    if (!entry.subcats.has(p.subcategoryName)) entry.subcats.set(p.subcategoryName, []);
    entry.subcats.get(p.subcategoryName).push(card(p, 'name'));
  }

  return areas.map((a) => {
    const entry = byCategoryName.get(a.name);
    const subcats = entry ? [...entry.subcats.entries()] : [];
    return {
      id: a.slug,
      name: a.name,
      description: a.description ?? '',
      subcategories: subcats.map(([name, prods]) => ({
        id: `${a.slug}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`,
        name,
        products: prods,
      })),
    };
  });
}

export async function getProduct(slug) {
  const p = await findBySlug('products', slug, {
    populate: {
      ...DETAIL_POPULATE,
      specs: { populate: { logo: true } },
      bannerImage: true,
      brochure: true,
      implementations: { populate: { logo: true } },
      features: true,
      faqs: true,
      featureCards: true,
      benefitCards: true,
      videos: { populate: { file: true } },
    },
  });
  if (!p) return null;
  return {
    slug: p.slug,
    name: p.name,
    tag: p.tag,
    tagline: p.tagline ?? '',
    accent: p.accent,
    layout: p.layout ?? 'standard',
    cover: mediaUrl(p.coverImage),
    bannerImage: mediaUrl(p.bannerImage),
    brochure: mediaUrl(p.brochure),
    overview: p.overview ?? '',
    specs: specs(p.specs),
    implementations: specs(p.implementations),
    features: (p.features ?? []).map((f) => f.text),
    faqs: (p.faqs ?? []).map((f) => ({ question: f.question, answer: f.answer })),
    featureCards: (p.featureCards ?? []).map((c) => ({ title: c.title, description: c.description ?? '', icon: c.icon ?? null })),
    benefitCards: (p.benefitCards ?? []).map((c) => ({ title: c.title, description: c.description ?? '', icon: c.icon ?? null })),
    photos: photos(p.photos),
    video: p.videos?.length ? p.videos.map((v) => ({ src: mediaUrl(v.file), caption: v.caption ?? '' })) : null,
    seo: detailSeo(p, p.name),
  };
}

/* ── Services & research ──────────────────────────────────────────────────── */

const highlights = (list) => (list ?? []).map((h) => ({ title: h.title, desc: h.description ?? '' }));

export async function getServices() {
  const items = await findMany('services', {
    sort: BY_ORDER,
    filters: { showInListing: { $eq: true } },
    populate: CARD_POPULATE,
  });
  return items.map((s) => card(s, 'name'));
}

export async function getService(slug) {
  const s = await findBySlug('services', slug, { populate: { ...DETAIL_POPULATE, highlights: true } });
  if (!s) return null;
  return {
    name: s.name,
    tag: s.tag,
    accent: s.accent,
    overview: s.overview ?? '',
    specs: specs(s.specs),
    items: highlights(s.highlights),
    photos: photos(s.photos),
    seo: detailSeo(s, s.name),
  };
}

export async function getResearchList() {
  const items = await findMany('researches', { sort: BY_ORDER, populate: CARD_POPULATE });
  return items.map((r) => card(r, 'title'));
}

export async function getResearch(slug) {
  const r = await findBySlug('researches', slug, { populate: { ...DETAIL_POPULATE, highlights: true } });
  if (!r) return null;
  return {
    name: r.title,
    tag: r.tag,
    accent: r.accent,
    overview: r.overview ?? '',
    specs: specs(r.specs),
    items: highlights(r.highlights),
    photos: photos(r.photos),
    seo: detailSeo(r, r.title),
  };
}

/* ── Facilities ───────────────────────────────────────────────────────────── */

export async function getFacilities() {
  const items = await findMany('facilities', { sort: BY_ORDER, populate: CARD_POPULATE });
  return items.map((f) => card(f, 'name'));
}

export async function getFacility(slug) {
  const f = await findBySlug('facilities', slug, {
    populate: { ...DETAIL_POPULATE, researchAreas: true, video: true },
  });
  if (!f) return null;
  return {
    name: f.name,
    tag: f.tag,
    accent: f.accent,
    layout: f.layout ?? 'standard',
    overview: f.overview ?? '',
    specs: specs(f.specs),
    research: (f.researchAreas ?? []).map((r) => r.text),
    photos: photos(f.photos),
    video: mediaUrl(f.video) ?? null,
    seo: detailSeo(f, f.name),
  };
}

/* ── Training & programmes (cards linking to a PDF or external page) ──────── */

const linkCard = (c) => ({
  id: c.slug,
  name: c.title,
  tag: c.tag,
  tagline: c.tagline ?? '',
  cover: mediaUrl(c.coverImage),
  accent: c.accent,
  path: mediaUrl(c.brochure) || c.link || '#',
});

export async function getTrainings() {
  const items = await findMany('trainings', { sort: BY_ORDER, populate: { coverImage: true, brochure: true } });
  return items.map(linkCard);
}

export async function getPrograms() {
  const items = await findMany('programs', { sort: BY_ORDER, populate: { coverImage: true, brochure: true } });
  return items.map(linkCard);
}

/* ── Media (press coverage) ───────────────────────────────────────────────── */

const NEWS_CATEGORY = {
  press_coverage: 'Press Coverage',
  press_release: 'Press Release',
  video: 'Video',
  award: 'Award',
};

export async function getArticles() {
  const items = await findMany('news-items', {
    sort: NEWEST_FIRST('date'),
    populate: { coverImage: true, attachment: true },
  });
  return items.map((a) => ({
    id: a.id,
    category: NEWS_CATEGORY[a.category],
    source: a.source ?? '',
    sourceLogo: null,
    date: a.date,
    title: a.title,
    excerpt: a.excerpt ?? '',
    image: mediaUrl(a.coverImage),
    featured: !!a.featured,
    href: mediaUrl(a.attachment) || a.link || '#',
  }));
}

/* ── Gallery ──────────────────────────────────────────────────────────────── */

const GALLERY_CATEGORY = {
  inauguration: 'Inauguration',
  open_house: 'Open House',
  visit: 'Visit',
  award: 'Award',
  launch: 'Launch',
  event: 'Event',
};

export async function getGalleryEvents() {
  const items = await findMany('gallery-albums', {
    sort: NEWEST_FIRST('date'),
    populate: { coverImage: true, photos: IMAGE },
  });
  // Position-based ids: the view picks placeholder colours from them.
  return items.map((e, i) => ({
    id: i + 1,
    title: e.title,
    date: e.date,
    category: GALLERY_CATEGORY[e.category],
    cover: mediaUrl(e.coverImage),
    photos: photos(e.photos).map((p, j) => ({ id: `${e.id}-${j}`, ...p })),
  }));
}

// Layout the Gallery page opens with: "mosaic" unless an editor picked "classic" in Strapi → Gallery Page.
export async function getGalleryLayout() {
  const page = await findSingle('gallery-page', { fields: ['layout'] });
  return page?.layout === 'classic' ? 'classic' : 'mosaic';
}

/* ── Careers ──────────────────────────────────────────────────────────────── */

const DEPARTMENT = { research: 'Research', technology: 'Technology', projects: 'Projects', internship: 'Internship' };
const JOB_TYPE = { full_time: 'Full-time', fellowship: 'Fellowship', contract: 'Contract', internship: 'Internship' };

export async function getJobs() {
  const items = await findMany('job-openings', { sort: NEWEST_FIRST('postedDate') });
  return items.map((j) => ({
    id: j.id,
    title: j.title,
    dept: DEPARTMENT[j.department],
    type: JOB_TYPE[j.type],
    location: j.location ?? '',
    posted: j.postedDate,
    desc: j.description ?? '',
    skills: (j.skills ?? '').split(',').map((s) => s.trim()).filter(Boolean),
  }));
}

/* ── People ───────────────────────────────────────────────────────────────── */

export async function getPeople() {
  const items = await findMany('persons', { sort: BY_ORDER, fields: ['name', 'designation'] });
  return items.map((p) => ({ name: p.name, role: p.designation ?? '' }));
}

/* ── Home page ────────────────────────────────────────────────────────────── */

export async function getHome() {
  const h = await findSingle('home-page', {
    populate: {
      slides: IMAGE,
      features: true,
      facilityTiles: IMAGE,
      clients: { populate: { logo: true } },
      faqs: true,
      seo: { populate: { shareImage: true } },
    },
  });
  return {
    slides: (h?.slides ?? []).map((s, i) => ({
      id: i + 1,
      label: s.label ?? '',
      heading: s.heading ?? '',
      desc: s.description ?? '',
      cta: s.ctaLabel ?? '',
      href: s.link || '#',
      image: mediaUrl(s.image),
      accent: s.accent,
    })),
    features: (h?.features ?? []).map((f) => ({ icon: f.icon, title: f.title, body: f.body ?? '' })),
    facilities: (h?.facilityTiles ?? []).map((t) => ({ name: t.name, tag: t.tag, img: mediaUrl(t.image), href: t.link })),
    clients: (h?.clients ?? []).map((c) => ({ name: c.name, logo: mediaUrl(c.logo) })),
    faqs: (h?.faqs ?? []).map((f) => ({ q: f.question, a: f.answer })),
    seo: h?.seo ? seoOf(h, {}) : null,
  };
}

/* ── Site settings (footer, contact details, announcement banner) ───────────── */

// What the site shows until an editor fills in Strapi → Site Settings (same as the original website).
const SITE_DEFAULTS = {
  footerDescription:
    'National Technology Centre for Ports, Waterways and Coasts — advancing maritime science under the Ministry of Ports, Shipping & Waterways, Government of India.',
  location: 'Chennai, Tamil Nadu · India',
  contactEmail: 'ntcpwc@iitm.ac.in',
  careersEmail: 'careers@ntcpwc.iitm.ac.in',
  govtLine: 'Ministry of Ports, Shipping & Waterways · Government of India',
  socials: [
    { platform: 'linkedin', url: 'https://www.linkedin.com/company/national-technology-centre-for-ports-waterways-and-coasts-ntcpwc/posts/?feedView=all' },
    { platform: 'x', url: 'https://x.com/Ntcpwc_offcl?s=20' },
    { platform: 'youtube', url: 'https://www.youtube.com/@adminntcpwc1606/videos' },
  ],
  footerGroups: [
    { title: 'Explore', links: [['About NTCPWC', '/about'], ['Facilities', '/facilities'], ['Services', '/services'], ['Products', '/products'], ['Research', '#']] },
    { title: 'Learn', links: [['Training & Education', '#'], ['Publications', '#'], ['Programs', '#'], ['Media', '/media'], ['Gallery', '/gallery']] },
    { title: 'Organisation', links: [['Leadership', '/about'], ['People Directory', '/people'], ['Careers', '/careers'], ['Tenders', '#'], ['RTI', '#']] },
    { title: 'Connect', links: [['Contact Us', 'mailto:ntcpwc@iitm.ac.in'], ['IIT Madras', 'https://www.iitm.ac.in'], ['Staff Login', '/login'], ['Privacy Policy', '/privacy-policy'], ['Terms of Use', '/terms-of-use']] },
  ].map((g) => ({ title: g.title, links: g.links.map(([label, href]) => ({ label, href })) })),
};

export async function getSiteSettings() {
  const s = await findSingle('site-setting', {
    populate: { socials: true, footerGroups: { populate: { links: true } }, announcement: true },
  });
  const groups = (s?.footerGroups ?? []).filter((g) => g.links?.length);
  const a = s?.announcement;
  return {
    footerDescription: s?.footerDescription || SITE_DEFAULTS.footerDescription,
    location: s?.location || SITE_DEFAULTS.location,
    contactEmail: s?.contactEmail || SITE_DEFAULTS.contactEmail,
    careersEmail: s?.careersEmail || SITE_DEFAULTS.careersEmail,
    govtLine: s?.govtLine || SITE_DEFAULTS.govtLine,
    socials: s?.socials?.length ? s.socials.map(({ platform, url }) => ({ platform, url })) : SITE_DEFAULTS.socials,
    footerGroups: groups.length
      ? groups.map((g) => ({ title: g.title, links: g.links.map((l) => ({ label: l.label, href: l.url })) }))
      : SITE_DEFAULTS.footerGroups,
    announcement:
      a?.enabled && a.message
        ? { message: a.message, linkLabel: a.linkLabel || null, linkUrl: a.linkUrl || null, tone: a.tone || 'info' }
        : null,
  };
}

/* ── Sitemap ──────────────────────────────────────────────────────────────── */

export async function getDetailSlugs() {
  const slugsOf = (type, query = {}) => findMany(type, { ...query, fields: ['slug', 'updatedAt'] });
  const [products, services, research, facilities] = await Promise.all([
    slugsOf('products'),
    slugsOf('services'),
    slugsOf('researches'),
    slugsOf('facilities'),
  ]);
  return { products, services, research, facilities };
}
