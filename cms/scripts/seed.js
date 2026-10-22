#!/usr/bin/env node
'use strict';

/**
 * Imports the original website's content into Strapi and publishes it.
 * Content comes from scripts/seed-data/*.json (the original website's content);
 * images are uploaded from the website's public folder (web/public by default).
 *
 *   npm run seed                          import everything; entries whose slug already exists are skipped
 *   npm run seed -- products people       import only these types
 *   npm run seed -- --reset               delete the entries this script imports, then import again
 *   npm run seed -- --assets=D:/assets    read images from another folder
 */

process.env.REVIEWER_EMAILS = ''; // no review e-mails for imported content

const fs = require('fs');
const path = require('path');
const slugify = require('slugify');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const args = process.argv.slice(2);
const RESET = args.includes('--reset');
const assetsArg = args.find((a) => a.startsWith('--assets='));
const ASSETS_DIR = path.resolve(assetsArg ? assetsArg.slice('--assets='.length) : path.join(__dirname, '../../web/public'));
const DATA_DIR = path.join(__dirname, 'seed-data');

const MIME = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.pdf': 'application/pdf',
};

const read = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, `${name}.json`), 'utf8'));
const isoDate = (d) => d.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/, (_, y, m, day) => `${y}-${m.padStart(2, '0')}-${day.padStart(2, '0')}`);
const enumKey = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '_'); // "Press Coverage" -> press_coverage
const isLocalFile = (href) => typeof href === 'string' && href.startsWith('/assets/');

function slugger() {
  const used = new Set();
  return (text) => {
    const base = slugify(text, { lower: true, strict: true }).slice(0, 80) || 'item';
    let slug = base;
    for (let n = 2; used.has(slug); n++) slug = `${base}-${n}`;
    used.add(slug);
    return slug;
  };
}

// Card values that differ from the detail page are kept as listing-card overrides.
function listingCard(card, detail) {
  if (!card) return null;
  const o = {};
  if (card.name !== detail.name) o.title = card.name;
  if (card.tag !== detail.tag) o.tag = card.tag;
  if (card.accent !== detail.accent) o.accent = card.accent;
  return Object.keys(o).length ? o : null;
}

function makeUploader(strapi) {
  const cache = new Map();
  const missing = new Set();
  async function upload(assetPath) {
    if (!assetPath) return null;
    if (cache.has(assetPath)) return cache.get(assetPath);
    const rel = decodeURI(assetPath).replace(/^\/+/, '');
    let id = null;
    const existing = await strapi.db.query('plugin::upload.file').findOne({ where: { name: rel } });
    if (existing) {
      id = existing.id;
    } else {
      const file = path.join(ASSETS_DIR, rel);
      if (fs.existsSync(file)) {
        const [uploaded] = await strapi.plugin('upload').service('upload').upload({
          data: { fileInfo: { name: rel } },
          files: {
            filepath: file,
            originalFilename: path.basename(file),
            mimetype: MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
            size: fs.statSync(file).size,
          },
        });
        id = uploaded.id;
      } else {
        missing.add(assetPath);
      }
    }
    cache.set(assetPath, id);
    return id;
  }
  return { upload, missing };
}

const mapAsync = async (list, fn) => {
  const out = [];
  for (const [i, item] of list.entries()) out.push(await fn(item, i));
  return out;
};

// Each importer returns [{ slug, build }] in display order; build() does the uploads and returns the data.
const importers = {
  products: ({ upload }) => {
    const list = read('Products').products;
    const detail = read('ProductDetail').productsData;
    const menu = read('Navbar').productsItems;
    return ['api::product.product', list.map((p, i) => ({
      slug: p.id,
      build: async () => {
        const d = detail[p.id];
        const layoutMap = { 'sagarmanthan': 'showcase', 'digital-twin': 'compact' };
        return {
          name: p.name,
          menuTitle: menu.find((m) => m.href === `/products/${p.id}`)?.title,
          tag: p.tag,
          tagline: p.tagline,
          accent: p.accent,
          layout: layoutMap[p.id] || 'standard',
          coverImage: await upload(p.cover),
          overview: d.overview,
          specs: d.specs.map(({ label, value }) => ({ label, value })),
          features: d.features.map((text) => ({ text })),
          photos: await mapAsync(d.photos, async (ph) => ({ image: await upload(ph.src), caption: ph.caption })),
          videos: await mapAsync(d.video || [], async (v) => ({ file: await upload(v.src), caption: v.caption })),
          order: i + 1,
        };
      },
    }))];
  },

  services: ({ upload }) => detailCollection('api::service.service', 'name', read('Services').services,
    read('ServiceDetail').servicesData, upload, { showInListing: true }),

  research: ({ upload }) => detailCollection('api::research.research', 'title', read('Research').services,
    read('ResearchDetail').servicesData, upload, {}),

  facilities: ({ upload }) => {
    const list = read('Facilities').facilities;
    const detail = read('FacilityDetail').facilitiesData;
    const menu = read('Navbar').facilitiesItems;
    return ['api::facility.facility', list.map((card, i) => ({
      slug: card.id,
      build: async () => {
        const d = detail[card.id];
        const m = menu.find((x) => x.href === `/facilities/${card.id}`);
        return {
          name: d.name,
          tag: d.tag,
          tagline: card.tagline,
          accent: d.accent,
          coverImage: await upload(card.cover),
          listingCard: listingCard(card, d),
          menuTitle: m?.title,
          menuSubtitle: m?.sub,
          overview: d.overview,
          specs: d.specs.map(({ label, value }) => ({ label, value })),
          researchAreas: d.research.map((text) => ({ text })),
          photos: await mapAsync(d.photos, async (ph) => ({ image: await upload(ph.src), caption: ph.caption })),
          video: d.video ? await upload(d.video) : null,
          order: i + 1,
        };
      },
    }))];
  },

  trainings: ({ upload }) => linkCards('api::training.training', read('Training').facilities, upload),
  programs: ({ upload }) => linkCards('api::program.program', read('Programs').facilities, upload),

  news: ({ upload }) => {
    const slug = slugger();
    return ['api::news.news', read('Media').articles.map((a, i) => ({
      slug: slug(a.title),
      build: async () => {
        const attachment = isLocalFile(a.href) ? await upload(a.href) : null;
        return {
          title: a.title,
          category: enumKey(a.category),
          source: a.source,
          date: isoDate(a.date),
          excerpt: a.excerpt,
          coverImage: await upload(a.image),
          featured: !!a.featured,
          attachment,
          link: attachment ? null : a.href,
          order: i + 1,
        };
      },
    }))];
  },

  gallery: ({ upload }) => {
    const slug = slugger();
    return ['api::gallery-album.gallery-album', read('Gallery').events.map((e, i) => ({
      slug: slug(e.title),
      build: async () => ({
        title: e.title,
        date: isoDate(e.date),
        category: enumKey(e.category),
        coverImage: await upload(e.cover),
        photos: await mapAsync(e.photos, async (p) => ({ image: await upload(p.src), caption: p.caption })),
        order: i + 1,
      }),
    }))];
  },

  jobs: () => {
    const slug = slugger();
    return ['api::job-opening.job-opening', read('Careers').jobs.map((j, i) => ({
      slug: slug(j.title),
      build: async () => ({
        title: j.title,
        department: enumKey(j.dept),
        type: enumKey(j.type),
        location: j.location,
        postedDate: isoDate(j.posted),
        description: j.desc,
        skills: j.skills.join(', '),
        order: i + 1,
      }),
    }))];
  },

  people: () => {
    const slug = slugger();
    return ['api::person.person', read('People').people.map((p, i) => ({
      slug: slug(p.name),
      build: async () => ({ name: p.name, designation: p.role, order: i + 1 }),
    }))];
  },

  home: ({ upload }) => {
    const h = read('Home');
    // Same order as the icons in web/views/Home.jsx
    const icons = ['product_development', 'smart_port', 'vessel_traffic', 'coastal_engineering',
      'research_facilities', 'digital_twin', 'capacity_building'];
    return ['api::home-page.home-page', [{
      slug: null,
      build: async () => ({
        slides: await mapAsync(h.slides, async (s) => ({
          label: s.label, heading: s.heading, description: s.desc, ctaLabel: s.cta,
          link: s.href, image: await upload(s.image), accent: s.accent,
        })),
        features: h.features.map((f, i) => ({ icon: icons[i], title: f.title, body: f.body })),
        facilityTiles: await mapAsync(h.facilities, async (f) => ({
          name: f.name, tag: f.tag, image: await upload(f.img), link: f.href,
        })),
        clients: h.clients.map((c) => ({ name: c.name })),
        faqs: h.faqs.map((f) => ({ question: f.q, answer: f.a })),
      }),
    }]];
  },

  'gallery-page': () => ['api::gallery-page.gallery-page', [{ slug: null, build: async () => ({ layout: 'mosaic' }) }]],

  'site-settings': () => ['api::site-setting.site-setting', [{
    slug: null,
    build: async () => ({ ...read('SiteSettings'), announcement: { enabled: false, tone: 'info' } }),
  }]],
};

// Services and research share a layout: listing cards plus a richer detail page per id.
function detailCollection(uid, titleField, list, detail, upload, extra) {
  const ids = [...new Set([...list.map((c) => c.id), ...Object.keys(detail)])];
  return [uid, ids.map((id, i) => ({
    slug: id,
    build: async () => {
      const card = list.find((c) => c.id === id);
      const d = detail[id];
      return {
        [titleField]: d.name,
        tag: d.tag,
        tagline: card?.tagline ?? null,
        accent: d.accent,
        coverImage: await upload(card?.cover),
        listingCard: listingCard(card, d),
        ...('showInListing' in extra ? { showInListing: !!card } : {}),
        overview: d.overview,
        specs: d.specs.map(({ label, value }) => ({ label, value })),
        highlights: d.items.map(({ title, desc }) => ({ title, description: desc })),
        photos: await mapAsync(d.photos, async (ph) => ({ image: await upload(ph.src), caption: ph.caption })),
        order: i + 1,
      };
    },
  }))];
}

// Training and programme cards link to a PDF or an external page.
function linkCards(uid, list, upload) {
  const slug = slugger();
  return [uid, list.map((c, i) => ({
    slug: slug(c.name),
    build: async () => {
      const brochure = isLocalFile(c.path) ? await upload(c.path) : null;
      return {
        title: c.name,
        tag: c.tag,
        tagline: c.tagline,
        accent: c.accent,
        coverImage: await upload(c.cover),
        brochure,
        link: brochure ? null : c.path,
        order: i + 1,
      };
    },
  }))];
}

async function importType(strapi, name, uploader) {
  const [uid, items] = importers[name](uploader);
  const docs = strapi.documents(uid);
  const isSingle = strapi.contentType(uid).kind === 'singleType';
  let created = 0;
  let skipped = 0;
  for (const { slug, build } of items) {
    const existing = await docs.findFirst(isSingle ? { status: 'draft' } : { filters: { slug }, status: 'draft' });
    if (existing && !RESET) { skipped++; continue; }
    if (existing) await docs.delete({ documentId: existing.documentId });
    const data = await build();
    const reviewed = 'reviewStatus' in strapi.contentType(uid).attributes ? { reviewStatus: 'approved' } : {};
    await docs.create({ data: { ...(isSingle ? {} : { slug }), ...data, ...reviewed }, status: 'published' });
    created++;
  }
  console.log(`  ${name.padEnd(11)} ${created} imported, ${skipped} already present`);
}

async function main() {
  const selected = args.filter((a) => !a.startsWith('--'));
  const unknown = selected.filter((n) => !importers[n]);
  if (unknown.length) throw new Error(`Unknown type(s): ${unknown.join(', ')}. Choose from: ${Object.keys(importers).join(', ')}`);

  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';
  // Don't ping the website once per imported entry.
  for (const webhook of await app.get('webhookStore').findWebhooks()) app.get('webhookRunner').remove(webhook);

  console.log(`Importing content (images from ${ASSETS_DIR})${RESET ? ' — replacing previously imported entries' : ''}`);
  const uploader = makeUploader(app);
  for (const name of selected.length ? selected : Object.keys(importers)) await importType(app, name, uploader);

  if (uploader.missing.size) {
    console.log(`\n${uploader.missing.size} referenced files were not found, so those images/attachments are empty:`);
    for (const m of [...uploader.missing].sort()) console.log(`  ${m}`);
    console.log('Copy them into the public folder and run `npm run seed -- --reset` to import again with them.');
  }
  // Strapi's background jobs may still hold DB connections; aborting them at shutdown is harmless.
  await app.destroy().catch(() => {});
}

main().then(
  () => process.exit(0),
  (err) => { console.error(err); process.exit(1); }
);
