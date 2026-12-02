// Tiny in-memory cache for public GET responses (saves database reads and speeds up the catalogue). Cleared on every admin change.
const store = new Map();
const TTL = 30 * 1000;
exports.publicCache = (req, res, next) => {
  if (req.method !== 'GET') return next();
  const key = req.originalUrl;
  const hit = store.get(key);
  res.set('Cache-Control', 'public, max-age=30');
  if (hit && Date.now() - hit.t < TTL) return res.json(hit.body);
  const send = res.json.bind(res);
  res.json = (body) => { if (res.statusCode === 200) { if (store.size > 200) store.clear(); store.set(key, { t: Date.now(), body }); } return send(body); };
  return next();
};
exports.clearCache = () => store.clear();
exports.clearCacheOnWrite = (req, res, next) => { if (req.method !== 'GET') res.on('finish', exports.clearCache); next(); };
