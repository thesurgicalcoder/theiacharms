const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const env = require('./config/env');
const db = require('./db');
const bootstrap = require('./db/bootstrap');
const { publicLimiter, adminLimiter } = require('./middlewares/rateLimiter');
const { publicCache, clearCacheOnWrite } = require('./middlewares/cache');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
// Behind Render's proxy: how many proxy hops to trust when reading the visitor's real IP (needed for rate limiting). Verify with /api/health?whoami=1
const hops = process.env.TRUST_PROXY !== undefined && process.env.TRUST_PROXY !== '' && Number.isInteger(Number(process.env.TRUST_PROXY)) ? Number(process.env.TRUST_PROXY) : 1;
app.set('trust proxy', hops);
// photos are loaded from other origins (the websites), so allow cross-origin embedding
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (origin, cb) => (!origin || env.corsOrigins.includes(origin) ? cb(null, true) : cb(new Error('Not allowed by CORS'))),
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
}));
app.use(express.json({ limit: '1mb' }));
if (!env.isProd) app.use(morgan('dev'));

if (!env.isProd) app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d', index: false, dotfiles: 'ignore' })); // local photos (development only)
app.get('/api/health', async (req, res) => {
  const ok = await db.ping();
  const body = { status: ok ? 'ok' : 'degraded', timestamp: new Date().toISOString() };
  // /api/health?whoami=1 shows only YOUR OWN address as the server sees it - used once after deploying to check the proxy setting
  if (req.query.whoami === '1') body.client = { ip: req.ip, forwardedHops: String(req.headers['x-forwarded-for'] || '').split(',').filter(Boolean).length, trustProxy: hops };
  res.status(ok ? 200 : 503).json(body);
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/admin', adminLimiter, clearCacheOnWrite, require('./routes/adminRoutes'));
app.use('/api', publicLimiter, publicCache, require('./routes/publicRoutes'));

app.use(notFound);
app.use(errorHandler);

(async () => {
  await db.connect();
  await bootstrap();
  const server = app.listen(env.port, () => console.log(`[api] listening on :${env.port} (${env.nodeEnv})`));
  const shutdown = () => server.close(() => { db.close(); process.exit(0); });
  process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
})().catch((e) => { console.error('[api] failed to start:', e.message); process.exit(1); });
