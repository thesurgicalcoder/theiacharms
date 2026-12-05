# theia-charms-admin

Admin portal for THEIA CHARMS — React 18 + Vite + Tailwind. Talks to **theia-charms-api**.

## Run locally
```bash
npm install
cp .env.example .env     # VITE_API_BASE_URL=http://localhost:5000/api
npm run dev              # http://localhost:5174
```
Log in with the owner account created by `npm run seed` in the API repo.

## Pages
Login (+ forgot/reset password) · Dashboard (KPIs, recent products, status donut) · Products (search/filter/paginate, one-click Sold Out toggle, edit, duplicate, delete) · Add/Edit product (drag-and-drop photos up to 5 or paste URLs, reorder, collection flags) · Import from PDF (owner/admin/manager) · Categories · Banners · Admin Users (owner) · Activity Logs · Export Centre (.xlsx / .csv) · Settings (WhatsApp number, announcement, address — owner).

Menu items and buttons are hidden by role, but the **API enforces permissions** — hiding is cosmetic only.

## Deploy (Cloudflare Workers static assets, free)
Create a Workers project from the GitHub repo: Root directory `theia-charms-admin`, Build command `npm run build`, Deploy command `npx wrangler deploy`, project name **`theiacharms-admin`** (must match `name` in `wrangler.jsonc`). Under *Build variables and secrets* set `VITE_API_BASE_URL=https://<your-api>.onrender.com/api` and `NODE_VERSION=22` - build variables are baked in at build time, so redeploy after changing them. `wrangler.jsonc` makes every page address open the app (no blank page on refresh); `public/_headers` adds security headers (the CSP starts in report-only mode). Add this site's address to the API's `CORS_ORIGIN`.

## New in this version
- *Add Product*: add one picture that shows 2–6 styles of the item and split it into separate photos; **✨ Write name & description with AI** (free Gemini key on the API).
- *Import from PDF*: for a grid layout choose whether each part is a different product or a different style of ONE item.
- *Add Many Products*: add up to 50 products at once - drop many pictures (one row each, or one picture = several styles of one item), paste rows from Excel, set category/price for all, let AI write names, then save.
- *My Account*: change your own password (10+ characters).
