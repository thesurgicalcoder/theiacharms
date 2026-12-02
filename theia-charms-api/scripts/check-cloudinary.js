#!/usr/bin/env node
// Run:  npm run check-cloudinary
// Checks your Cloudinary keys WITHOUT printing them: connects, uploads a 1-pixel test picture, then deletes it.
require('dotenv').config();
const { cloudinary, cloudinaryEnabled } = require('../src/config/cloudinary');
const env = require('../src/config/env');

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const why = (e) => {
  const code = e?.http_code || e?.error?.http_code; const m = e?.message || e?.error?.message || String(e);
  if (code === 401 || /invalid (api )?(key|signature)|unauthorized/i.test(m)) return 'The API key or secret is wrong (re-copy them from the Cloudinary dashboard).';
  if (code === 403 || /not allowed|permission|role/i.test(m)) return 'The key has no permission. In Cloudinary: Settings > API Keys > open the key > assign the role that allows uploads and deletes (or use the default key).';
  if (/cloud.?name|not found/i.test(m) || code === 404) return 'The Cloud name looks wrong.';
  return m;
};
(async () => {
  const bad = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter((k) => !process.env[k]);
  if (!cloudinaryEnabled || bad.length) { console.log(`✗ Missing in .env: ${bad.join(', ') || '(unknown)'}`); process.exit(1); }
  console.log(`Cloud name: ${env.cloudinary.cloudName}`);
  try { await cloudinary.api.ping(); console.log('✓ Connected - the keys are accepted'); } catch (e) { console.log(`✗ Could not connect: ${why(e)}`); process.exit(1); }
  let up;
  try { up = await cloudinary.uploader.upload(PNG, { folder: 'theia-charms/_check', public_id: `check-${Date.now()}`, resource_type: 'image' }); console.log(`✓ Test upload worked (${new URL(up.secure_url).host})`); }
  catch (e) { console.log(`✗ Upload failed: ${why(e)}`); process.exit(1); }
  try { await cloudinary.uploader.destroy(up.public_id); console.log('✓ Test picture deleted again - uploads and deletes both work'); } catch (e) { console.log(`✗ Delete failed: ${why(e)}`); process.exit(1); }
  console.log('\nAll good. Photos uploaded in the admin panel will be stored in your Cloudinary "theia-charms" folder.');
})();
