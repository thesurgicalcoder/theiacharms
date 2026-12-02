require('dotenv').config();
const fs = require('fs');
const path = require('path');

if (process.env.DNS_SERVERS) require('dns').setServers(process.env.DNS_SERVERS.split(',').map((x) => x.trim()).filter(Boolean));

const isProd = (process.env.NODE_ENV || 'development') === 'production';
// Database: Turso (libsql://...) in production. Local development uses a plain SQLite file.
const databaseUrl = process.env.TURSO_DATABASE_URL || 'file:./data/theia.db';
const localDir = databaseUrl.startsWith('file:') && !databaseUrl.includes(':memory:') ? path.dirname(databaseUrl.slice(5)) : './data';

// JWT secret: required in production; in development one is generated once and kept in ./data/jwt.secret
function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (isProd) return '';
  const file = path.resolve(localDir, 'jwt.secret');
  try { return fs.readFileSync(file, 'utf8').trim(); } catch { /* first run */ }
  const s = require('crypto').randomBytes(48).toString('hex');
  try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, s, { mode: 0o600 }); } catch { /* read-only fs */ }
  return s;
}
const origin = (s) => s.trim().replace(/\/$/, '');

const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  databaseUrl,
  databaseToken: process.env.TURSO_AUTH_TOKEN || undefined,
  uploadDir: path.resolve(process.env.UPLOAD_DIR || './uploads'),
  publicApiUrl: (process.env.PUBLIC_API_URL || '').replace(/\/$/, ''),
  corsOrigins: (process.env.CORS_ORIGIN || (isProd ? '' : 'http://localhost:5173,http://localhost:5174')).split(',').map(origin).filter(Boolean),
  jwtSecret: jwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  whatsappPhone: process.env.WHATSAPP_PHONE || '919876543210',
  adminUrl: origin(process.env.ADMIN_URL || (isProd ? '' : 'http://localhost:5174')),
  cloudinary: { cloudName: process.env.CLOUDINARY_CLOUD_NAME, apiKey: process.env.CLOUDINARY_API_KEY, apiSecret: process.env.CLOUDINARY_API_SECRET },
  gemini: { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite' },
  maxImages: 6,
};
env.aiProvider = env.gemini.key ? 'gemini' : 'none';

// Production safety: refuse to start with a setup that would lose data or expose the API.
if (isProd) {
  const problems = [];
  if (env.jwtSecret.length < 32) problems.push('JWT_SECRET must be set (32+ random characters).');
  if (databaseUrl.startsWith('file:') && process.env.ALLOW_LOCAL_DB !== '1') problems.push('TURSO_DATABASE_URL must be a libsql:// URL. A local file is erased on free hosting.');
  if (!databaseUrl.startsWith('file:') && !env.databaseToken) problems.push('TURSO_AUTH_TOKEN is required for the remote database.');
  if (!env.corsOrigins.length) problems.push('CORS_ORIGIN must list the website and admin URLs.');
  if (!env.adminUrl) problems.push('ADMIN_URL must be set (used in password-reset links).');
  const c = env.cloudinary;
  if (!(c.cloudName && c.apiKey && c.apiSecret) && process.env.ALLOW_LOCAL_UPLOADS !== '1') problems.push('CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET are required (local photo storage is erased on free hosting).');
  if (!process.env.WHATSAPP_PHONE || process.env.WHATSAPP_PHONE === '919876543210') problems.push("WHATSAPP_PHONE must be the shop's real number (digits only, with country code, e.g. 91XXXXXXXXXX). The sample number must not go live.");
  if (problems.length) { console.error(`\n[env] Cannot start in production:\n - ${problems.join('\n - ')}\n`); process.exit(1); }
}
module.exports = env;
