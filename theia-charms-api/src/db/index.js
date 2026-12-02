// Database access layer on @libsql/client: Turso (libsql://...) in production, a local SQLite file (file:...) in development.
const fs = require('fs');
const path = require('path');
const { createClient } = require('@libsql/client');
const env = require('../config/env');

let client = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS counters (name TEXT PRIMARY KEY, seq INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE, slug TEXT NOT NULL UNIQUE,
  image_url TEXT NOT NULL DEFAULT '', icon TEXT NOT NULL DEFAULT '✨', display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT, product_id TEXT NOT NULL UNIQUE, name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES categories(id), category_name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '', price REAL NOT NULL, original_price REAL, stock INTEGER NOT NULL DEFAULT 1,
  is_sold_out INTEGER NOT NULL DEFAULT 0, images TEXT NOT NULL DEFAULT '[]',
  is_featured INTEGER NOT NULL DEFAULT 0, is_new_arrival INTEGER NOT NULL DEFAULT 1, is_festive INTEGER NOT NULL DEFAULT 0,
  is_budget INTEGER NOT NULL DEFAULT 0, is_minimal INTEGER NOT NULL DEFAULT 0, is_gift INTEGER NOT NULL DEFAULT 0,
  is_daily_wear INTEGER NOT NULL DEFAULT 0, emoji TEXT NOT NULL DEFAULT '✨', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sold ON products(is_sold_out);
CREATE TABLE IF NOT EXISTS banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL DEFAULT '', subtitle TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '', link_url TEXT NOT NULL DEFAULT '', display_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'viewer', is_active INTEGER NOT NULL DEFAULT 1,
  last_login TEXT, reset_token TEXT, reset_expires TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, user_name TEXT, user_role TEXT, action TEXT NOT NULL,
  target_type TEXT, target_id TEXT, details TEXT, timestamp TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_logs_time ON activity_logs(timestamp);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;
exports.SCHEMA = SCHEMA;

const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const rowsOf = (rs) => rs.rows.map((r) => Object.fromEntries(rs.columns.map((c, i) => [c, r[i]])));
const bind = (ex) => ({
  async run(sql, p = []) { const rs = await ex.execute({ sql, args: p.map(norm) }); return { changes: rs.rowsAffected, lastInsertRowid: rs.lastInsertRowid == null ? null : Number(rs.lastInsertRowid) }; },
  async get(sql, p = []) { return rowsOf(await ex.execute({ sql, args: p.map(norm) }))[0]; },
  async all(sql, p = []) { return rowsOf(await ex.execute({ sql, args: p.map(norm) })); },
});

exports.connect = async function connect() {
  if (client) return client;
  if (env.databaseUrl.startsWith('file:') && !env.databaseUrl.includes(':memory:')) fs.mkdirSync(path.dirname(path.resolve(env.databaseUrl.slice(5))), { recursive: true });
  client = createClient({ url: env.databaseUrl, authToken: env.databaseToken });
  await client.executeMultiple(SCHEMA);
  console.log(`[db] ready (${env.databaseUrl.startsWith('file:') ? env.databaseUrl : 'Turso'})`);
  return client;
};
exports.run = (sql, p) => bind(client).run(sql, p);
exports.get = (sql, p) => bind(client).get(sql, p);
exports.all = (sql, p) => bind(client).all(sql, p);
// many statements in ONE round trip, all or nothing: batch([{ sql, args }, ...])
exports.batch = (stmts) => client.batch(stmts.map(({ sql, args = [] }) => ({ sql, args: args.map(norm) })), 'write');
// tx(async (t) => { await t.run(...); ... }) - all or nothing
exports.tx = async function tx(fn) {
  const t = await client.transaction('write');
  try { const r = await fn(bind(t)); await t.commit(); return r; } catch (e) { try { await t.rollback(); } catch { /* already rolled back */ } throw e; } finally { t.close(); }
};
exports.ping = async () => { try { return (await exports.get('SELECT 1 AS ok')).ok === 1; } catch { return false; } };
exports.close = () => { if (client) { try { client.close(); } catch { /* ignore */ } client = null; } };
exports.now = () => new Date().toISOString();
