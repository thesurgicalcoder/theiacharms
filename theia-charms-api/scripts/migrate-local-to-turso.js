#!/usr/bin/env node
// One-time copy of your LOCAL data (SQLite file + ./uploads photos) into the production database (Turso) and Cloudinary.
//   npm run migrate -- --env .env.production --from ./data/theia.db --uploads ./uploads --dry-run
//   (.env.production = a file on YOUR computer holding TURSO_DATABASE_URL, TURSO_AUTH_TOKEN and CLOUDINARY_* - never commit it)
// Add --dry-run to only report. Add --force to import even if the target already has products.
{ const k = process.argv.indexOf('--env'); require('dotenv').config(k > -1 ? { path: process.argv[k + 1] } : {}); } // --env .env.production
const path = require('path');
const fs = require('fs');
const { createClient } = require('@libsql/client');
const db = require('../src/db');
const env = require('../src/config/env');
const { cloudinary, cloudinaryEnabled } = require('../src/config/cloudinary');

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : d; };
const has = (n) => process.argv.includes(`--${n}`);
const TABLES = ['categories', 'products', 'banners', 'users', 'settings', 'counters', 'activity_logs'];

(async () => {
  const from = path.resolve(arg('from', './data/theia.db')); const uploads = path.resolve(arg('uploads', './uploads'));
  if (!fs.existsSync(from)) throw new Error(`Local database not found: ${from}`);
  if (env.databaseUrl.startsWith('file:') && !has('allow-file-target')) throw new Error('Set TURSO_DATABASE_URL (and TURSO_AUTH_TOKEN) to the production database first.');
  const src = createClient({ url: `file:${from}` });
  await db.connect();
  if ((await db.get('SELECT COUNT(*) n FROM products')).n > 0 && !has('force')) throw new Error('The target database already has products. Use --force only if you are sure.');

  const read = async (t) => { const rs = await src.execute(`SELECT * FROM ${t}`); return rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]]))); };
  const data = {}; for (const t of TABLES) { try { data[t] = await read(t); } catch { data[t] = []; } }
  console.log(Object.entries(data).map(([t, r]) => `${t}: ${r.length}`).join('   '));

  // photos that only exist on this computer -> Cloudinary
  let moved = 0; let missing = 0;
  for (const p of data.products) {
    let imgs; try { imgs = JSON.parse(p.images || '[]'); } catch { imgs = []; }
    for (const im of imgs) {
      if (!(im.publicId || '').startsWith('local:') && !/\/uploads\//.test(im.url || '')) continue;
      const file = path.join(uploads, path.basename(new URL(im.url, 'http://x').pathname));
      if (!fs.existsSync(file)) { missing += 1; im.drop = true; console.warn(`  missing photo file (link will be removed): ${file} (${p.product_id})`); continue; }
      if (has('dry-run')) { moved += 1; continue; }
      if (!cloudinaryEnabled) throw new Error('Cloudinary is not configured (CLOUDINARY_* variables) but some photos are stored locally.');
      const r = await cloudinary.uploader.upload(file, { folder: 'theia-charms', transformation: [{ width: 1400, crop: 'limit' }] });
      im.url = r.secure_url; im.publicId = r.public_id; moved += 1;
    }
    p.images = JSON.stringify(imgs.filter((im) => !im.drop));
  }
  console.log(`photos moved to Cloudinary: ${moved}, missing files: ${missing}`);
  if (has('dry-run')) { console.log('Dry run finished - nothing was written.'); return; }

  for (const t of TABLES) {
    const rows = data[t]; if (!rows.length) continue;
    const cols = Object.keys(rows[0]);
    for (let i = 0; i < rows.length; i += 50) {
      await db.batch(rows.slice(i, i + 50).map((r) => ({ sql: `INSERT OR REPLACE INTO ${t} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, args: cols.map((c) => r[c]) })));
    }
    console.log(`copied ${t}`);
  }
  console.log('\nDone. Log in to the admin panel and check the products.');
})().catch((e) => { console.error(`\nMigration stopped: ${e.message}`); process.exitCode = 1; }).finally(() => db.close());
