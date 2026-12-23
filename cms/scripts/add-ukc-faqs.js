#!/usr/bin/env node
'use strict';

/**
 * One-off: adds FAQ entries to the RT-UKC product (slug "keel-clearance") and publishes it.
 */

const { createStrapi, compileStrapi } = require('@strapi/strapi');

const SLUG = 'keel-clearance';

const FAQS = [
  {
    question: 'What is Real-Time Under Keel Clearance (RT-UKC)?',
    answer: 'RT-UKC is a scientific decision-support system that continuously calculates the safe clearance between a vessel’s keel and the seabed, factoring in tide, waves, currents, squat, trim and other vessel motion in real time.',
  },
  {
    question: 'How is RT-UKC different from traditional UKC management?',
    answer: 'Traditional practice relies on fixed, conservative safety margins that often under-use the available water depth. RT-UKC dynamically forecasts the maximum and minimum permissible clearance from live environmental and vessel data, so ports can safely use more of the depth that is actually available.',
  },
  {
    question: 'What data sources does RT-UKC integrate with?',
    answer: 'It can interface with tide gauges, wave and current sensors, hydrographic survey databases, vessel traffic systems and existing port decision-support platforms through an open, scalable architecture.',
  },
  {
    question: 'How does RT-UKC reduce dredging costs?',
    answer: 'By safely exploiting available water depth through dynamic clearance management, ports can defer or reduce capital and maintenance dredging, lowering costs and environmental impact while improving berth productivity.',
  },
  {
    question: 'Who uses RT-UKC at a port, and what do they gain?',
    answer: 'Marine pilots and port operators use RT-UKC for real-time visibility into safe sailing drafts, enabling informed decisions on vessel loading, sailing schedules and transit windows, so ships can carry more cargo per voyage without compromising safety.',
  },
];

async function main() {
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';

  try {
    const docs = app.documents('api::product.product');
    const existing = await docs.findFirst({ filters: { slug: SLUG }, status: 'draft' });
    if (!existing) throw new Error(`No product found with slug "${SLUG}"`);

    await docs.update({ documentId: existing.documentId, data: { faqs: FAQS } });
    await docs.publish({ documentId: existing.documentId });

    console.log(`Added ${FAQS.length} FAQs to "${SLUG}" and published.`);
  } finally {
    await app.destroy().catch(() => {});
  }
}

main().then(
  () => process.exit(0),
  (err) => { console.error(err); process.exit(1); }
);
