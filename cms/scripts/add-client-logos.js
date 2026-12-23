#!/usr/bin/env node
'use strict';

/**
 * One-off: attaches a logo to each client in the Home page's "Trusted by" ticker,
 * uploading the existing port logo files from web/public/assets/Logo.
 */

const path = require('path');
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const ASSETS_DIR = path.join(__dirname, '../../web/public/assets/Logo');

const LOGO_BY_NAME = {
  'Chennai Port': 'chennai_port.png',
  'Cochin Port': 'cochin_port.png',
  'Deendayal Port': 'dheendayal_port.png',
  'IWAI': 'inland_waterways_authority.png',
  'Kamarajar Port': 'kamarajar_port_limited_logo.png',
  'Mumbai Port': 'mumbai_port.png',
  'NMPA': 'nmpa_port.png',
  'Paradip Port': 'PPA_port.png',
  'SMP Port': 'smp_port.png',
};

async function main() {
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';

  try {
    const docs = app.documents('api::home-page.home-page');
    const existing = await docs.findFirst({ status: 'draft', populate: { clients: true } });
    if (!existing) throw new Error('No home-page entry found');

    const uploadService = app.plugin('upload').service('upload');
    const cache = new Map();
    async function uploadLogo(filename) {
      if (cache.has(filename)) return cache.get(filename);
      const existingFile = await app.db.query('plugin::upload.file').findOne({ where: { name: filename } });
      let id;
      if (existingFile) {
        id = existingFile.id;
      } else {
        const fs = require('fs');
        const filepath = path.join(ASSETS_DIR, filename);
        const [uploaded] = await uploadService.upload({
          data: { fileInfo: { name: filename } },
          files: {
            filepath,
            originalFilename: filename,
            mimetype: 'image/png',
            size: fs.statSync(filepath).size,
          },
        });
        id = uploaded.id;
      }
      cache.set(filename, id);
      return id;
    }

    const clients = await Promise.all(existing.clients.map(async (c) => {
      const filename = LOGO_BY_NAME[c.name];
      if (!filename) {
        console.log(`  no logo mapping for "${c.name}", leaving as-is`);
        return { name: c.name };
      }
      const logoId = await uploadLogo(filename);
      return { name: c.name, logo: logoId };
    }));

    await docs.update({ documentId: existing.documentId, data: { clients } });
    await docs.publish({ documentId: existing.documentId });

    console.log(`Attached logos to ${clients.filter((c) => c.logo).length}/${clients.length} clients and published.`);
  } finally {
    await app.destroy().catch(() => {});
  }
}

main().then(
  () => process.exit(0),
  (err) => { console.error(err); process.exit(1); }
);
