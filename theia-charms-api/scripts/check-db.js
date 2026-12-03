#!/usr/bin/env node
// Run:  npm run check-db                       (uses .env)
//       npm run check-db -- --env .env.production   (uses another file with your Turso values)
// Tests the database connection WITHOUT printing the token: connects, creates the tables, writes + reads + deletes a test row.
const i = process.argv.indexOf('--env');
require('dotenv').config(i > -1 ? { path: process.argv[i + 1] } : {});
const db = require('../src/db');
const env = require('../src/config/env');

const why = (e) => {
  const m = String(e?.message || e);
  if (/401|unauthor|invalid.*token|jwt|auth/i.test(m)) return 'The token was rejected. Create a new token for THIS database and copy it again (no spaces, no quotes).';
  if (/ENOTFOUND|getaddrinfo|fetch failed|ECONNREFUSED|network/i.test(m)) return 'Cannot reach the database address. Check TURSO_DATABASE_URL (it must start with libsql:// and be copied fully) and your internet.';
  if (/404|not found/i.test(m)) return 'The database was not found. Check the URL - it must belong to the database you created.';
  return m;
};
(async () => {
  const remote = !env.databaseUrl.startsWith('file:') && env.databaseUrl !== ':memory:';
  if (remote) {
    let host = env.databaseUrl; try { host = new URL(env.databaseUrl.replace(/^libsql:/, 'https:')).host; } catch { /* keep as is */ }
    console.log(`Database: Turso (${host})`);
    if (!/^(libsql|https?|wss?):\/\//.test(env.databaseUrl)) { console.log('✗ TURSO_DATABASE_URL must start with libsql://'); process.exit(1); }
    if (!env.databaseToken) { console.log('✗ TURSO_AUTH_TOKEN is missing'); process.exit(1); }
  } else console.log(`Database: LOCAL file (${env.databaseUrl}) - this is NOT the live database`);
  let t = Date.now();
  try { await db.connect(); } catch (e) { console.log(`✗ Could not connect: ${why(e)}`); process.exit(1); }
  console.log(`✓ Connected and tables are ready (${Date.now() - t} ms)`);
  try {
    t = Date.now();
    await db.tx(async (x) => { await x.run("INSERT OR REPLACE INTO counters (name, seq) VALUES ('_check', 42)"); });
    const row = await db.get("SELECT seq FROM counters WHERE name = '_check'");
    await db.run("DELETE FROM counters WHERE name = '_check'");
    if (row?.seq !== 42) throw new Error('read-back did not match');
    console.log(`✓ Write, read and delete work (${Date.now() - t} ms)`);
  } catch (e) { console.log(`✗ Test write failed: ${why(e)}`); process.exit(1); }
  const n = async (tbl) => (await db.get(`SELECT COUNT(*) n FROM ${tbl}`)).n;
  console.log(`  Contents now: ${await n('products')} products, ${await n('categories')} categories, ${await n('users')} users`);
  console.log(remote ? '\nAll good - the live database is ready.' : '\nLocal database works. To test the live one, point TURSO_* at your Turso database.');
})().catch((e) => { console.log(`✗ ${why(e)}`); process.exit(1); }).finally(() => db.close());
