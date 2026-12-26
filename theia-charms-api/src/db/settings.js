const { all, tx } = require('./index');
const env = require('../config/env');

const defaults = () => ({
  whatsappPhone: env.whatsappPhone, brandName: 'THEIA CHARMS', tagline: 'Little Charms, Big Smiles',
  announcement: '★ New Arrivals Every Week | 📷 Follow Us on Instagram | 💬 Enquire on WhatsApp',
  instagramUrl: 'https://www.instagram.com/twinklecollection.bayana', address: 'Vijay Colony, Station Road, Bajariya, Bayana', email: '',
});
exports.getPublic = async () => { const s = defaults(); for (const r of await all('SELECT key, value FROM settings')) if (r.key in s) s[r.key] = r.value; return s; };
exports.update = async (patch) => {
  const keys = Object.keys(defaults());
  await tx(async (t) => { for (const k of keys) if (patch[k] !== undefined) await t.run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [k, String(patch[k])]); });
  return exports.getPublic();
};
