# theia-charms-frontend

Customer website for THEIA CHARMS — React 18 + Vite + Tailwind. **No cart, no checkout**: every enquiry goes to WhatsApp.

## Run locally
```bash
npm install
cp .env.example .env
npm run dev          # http://localhost:5173
```
If `VITE_API_URL` is empty (or the API is down) the site shows built-in sample products, so you can preview the design without a backend.

## Features
Homepage (hero carousel, trust strip, categories, festive banner, new arrivals, collections, story) · filterable catalogue page (search by name/`TC-001`, category, availability, sort; URL-shareable) · product quick-view modal with photo gallery · localStorage wishlist drawer · WhatsApp enquiry per product (sold-out items switch to a "notify me" message) · floating WhatsApp button · toasts.

The WhatsApp number is read from the API (editable in Admin → Settings); `VITE_WHATSAPP_PHONE` is only a fallback.

## Deploy (Cloudflare Pages, free)
Root directory `theia-charms-frontend`, build command `npm run build`, output `dist`, and set `VITE_API_URL=https://<your-api>.onrender.com/api` (baked in at build time - rebuild after changing it) and `VITE_SITE_URL=https://<this-site>`. `public/_redirects` handles page refreshes, `public/_headers` adds security headers (CSP starts in report-only mode). Add this site's address to the API's `CORS_ORIGIN`.

A production build never shows sample products: if the API is unreachable it shows a retry message, and the last catalogue a visitor saw is cached in their browser. The free API server needs up to a minute to wake after being idle - visitors see a friendly "waking up" notice.

## Pictures (public/images)
The site picks pictures up by name, with any extension (.png, .jpg, .webp): `logo`, `favicon` (emblem only, transparent), `hero-desktop`, `hero-mobile`, `cat-<category-slug>` (e.g. `cat-earrings`), `festive-banner`, `col-minimal|festive|gift|daily`, `our-story`, `floral-left`, `floral-right`, `og-share`.
- `npm run check-images` lists what is found / missing / too heavy (aim for under 300 KB each).
- **Restart `npm run dev` after adding or renaming pictures.** A missing picture just falls back to a plain gradient/emoji.
- Extra hero slides come from Admin → Banners (they need an image URL).
- Set `VITE_SITE_URL` so WhatsApp/Instagram link previews can show `og-share`.

## Scroll animations
Sections fade/slide in as you scroll (`src/components/common/Reveal.jsx`); the hero image zooms slowly. Everything is switched off automatically for visitors who set "reduce motion" in their device.
