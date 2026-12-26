import { SAMPLE_CATEGORIES, SAMPLE_PRODUCTS, SAMPLE_SETTINGS } from '../data/sampleData';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
// Sample products exist ONLY for local development without an API. A production build never shows them.
export const DEMO_MODE = !BASE && import.meta.env.DEV;
export const NOT_CONFIGURED = !BASE && !import.meta.env.DEV;
// Used until the real settings arrive. In production the WhatsApp number comes only from the API (or VITE_WHATSAPP_PHONE) - never a sample number.
export const INITIAL_SETTINGS = { ...SAMPLE_SETTINGS, whatsappPhone: import.meta.env.VITE_WHATSAPP_PHONE || '919257974258' };

// The free API server sleeps when idle and needs up to about a minute to wake, so we wait long.
async function get(path) {
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 90000);
  try {
    const res = await fetch(`${BASE}${path}`, { signal: ctl.signal });
    if (!res.ok) throw new Error(`API ${res.status}`);
    return await res.json();
  } finally { clearTimeout(timer); }
}

export async function loadCatalog() {
  if (NOT_CONFIGURED) throw new Error('This website is not connected to its catalogue yet.');
  if (DEMO_MODE) return { products: SAMPLE_PRODUCTS, categories: SAMPLE_CATEGORIES, banners: [], settings: INITIAL_SETTINGS };
  const [p, c, s, b] = await Promise.all([get('/products?limit=100&sort=featured'), get('/categories'), get('/settings/public'), get('/banners').catch(() => ({ data: [] }))]);
  const merged = { ...INITIAL_SETTINGS, ...s.data };
  if (merged.address === 'Bamda Colony, Subhash Chowk, Bayana') merged.address = INITIAL_SETTINGS.address;
  if (!merged.whatsappPhone || merged.whatsappPhone === '918107079020' || merged.whatsappPhone === '919876543210') merged.whatsappPhone = INITIAL_SETTINGS.whatsappPhone;
  return { products: p.data, categories: c.data, banners: b.data || [], settings: merged };
}
