const { run, get, all, now } = require('./index');
const slugify = require('../utils/slugify');

const id = (v) => { const n = Number(v); return Number.isInteger(n) ? n : -1; };
const map = (r) => r && ({ _id: String(r.id), name: r.name, slug: r.slug, imageUrl: r.image_url, icon: r.icon, displayOrder: r.display_order, isActive: !!r.is_active, createdAt: r.created_at, updatedAt: r.updated_at });

exports.listActive = async () => (await all('SELECT * FROM categories WHERE is_active = 1 ORDER BY display_order, name')).map(map);
exports.listAll = async () => (await all('SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count FROM categories c ORDER BY display_order, name'))
  .map((r) => ({ ...map(r), productCount: r.product_count }));
exports.byId = async (v) => map(await get('SELECT * FROM categories WHERE id = ?', [id(v)]));
exports.bySlugOrName = async (v) => map(await get('SELECT * FROM categories WHERE slug = ? OR name = ?', [String(v).toLowerCase(), String(v)]));
exports.count = async () => (await get('SELECT COUNT(*) n FROM categories')).n;
exports.productCount = async (v) => (await get('SELECT COUNT(*) n FROM products WHERE category_id = ?', [id(v)])).n;

exports.create = async (d) => {
  const t = now();
  await run('INSERT INTO categories (name, slug, image_url, icon, display_order, is_active, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)',
    [String(d.name).trim(), slugify(d.name), d.imageUrl || '', d.icon || '✨', Number(d.displayOrder) || 0, d.isActive === undefined ? true : d.isActive, t, t]);
  return exports.bySlugOrName(slugify(d.name));
};
exports.update = async (v, patch) => {
  const c = await exports.byId(v); if (!c) return null;
  const m = { ...c, ...Object.fromEntries(Object.entries(patch).filter(([, x]) => x !== undefined)) };
  await run('UPDATE categories SET name=?, slug=?, image_url=?, icon=?, display_order=?, is_active=?, updated_at=? WHERE id=?',
    [String(m.name).trim(), slugify(m.name), m.imageUrl || '', m.icon || '✨', Number(m.displayOrder) || 0, m.isActive, now(), id(v)]);
  await run('UPDATE products SET category_name = ? WHERE category_id = ?', [String(m.name).trim(), id(v)]);
  return exports.byId(v);
};
exports.remove = async (v) => { const c = await exports.byId(v); if (c) await run('DELETE FROM categories WHERE id = ?', [id(v)]); return c; };
