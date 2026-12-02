# theia-charms-api

Shared REST API for THEIA CHARMS — used by **theia-charms-frontend** (public catalogue) and **theia-charms-admin** (management portal).
Node 20+ · Express · **SQLite** (no database server to install) · JWT + bcrypt · ExcelJS · optional Cloudinary / Gemini.

## Run locally
```bash
npm install
cp .env.example .env        # set INITIAL_OWNER_EMAIL / INITIAL_OWNER_PASSWORD (10+ chars)
npm run dev                 # http://localhost:5000/api/health
npm run seed                # optional: 8 sample products
```
Locally the database is a plain file (`./data/theia.db`) and photos go to `./uploads`. In **production** the API refuses to start unless a Turso database, a Cloudinary account, a JWT secret and CORS origins are configured (free hosting erases local files). See `.env.example`.

## Data & photos
- Database: `@libsql/client` -> Turso in production (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), a local SQLite file in development.
- Photos: Cloudinary. Replacing or removing a photo, or deleting a product, also deletes the photos from Cloudinary. Up to 6 photos per product.
- Move existing local data to production once: `TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... CLOUDINARY_*=... npm run migrate -- --from ./data/theia.db --uploads ./uploads` (add `--dry-run` first).
- Public GET responses are cached in memory for 30 s and cleared on every admin change.

## Roles (RBAC)
| Action | owner | admin | manager | viewer |
|---|:-:|:-:|:-:|:-:|
| View dashboard / products / categories / banners | ✅ | ✅ | ✅ | ✅ |
| Change stock & Sold-Out status | ✅ | ✅ | ✅ | ❌ |
| **Import products from PDF/photos** and upload images | ✅ | ✅ | ✅ | ❌ |
| Create / edit / duplicate / delete products | ✅ | ✅ | ❌ | ❌ |
| Manage categories & banners | ✅ | ✅ | ❌ | ❌ |
| Activity logs, Excel/CSV export | ✅ | ✅ | ❌ | ❌ |
| Manage admin users, public settings | ✅ | ❌ | ❌ | ❌ |

No public registration: only the owner creates accounts.

## Endpoints
**Auth** also has `POST /api/auth/change-password` (own account).

**Public** — `GET /api/products` (`q, category, collection, availability, minPrice, maxPrice, sort, page, limit`), `/products/highlights`, `/products/:TC-001|slug`, `/categories`, `/banners`, `/settings/public`, `/health`

**Auth** — `POST /api/auth/login` (5 tries / 15 min), `GET /me`, `POST /forgot-password`, `POST /reset-password`

**Admin** (Bearer token) — `GET /api/admin/dashboard`, `/products` (GET/POST/PUT/DELETE, `PATCH /:id/status`, `POST /:id/duplicate`), `POST /upload`, `GET /import/status`, `POST /ai/describe` and `/ai/describe-files` (name + description from photos; manager+), `POST /import/analyze`, `POST /import/confirm`, `/categories`, `/banners`, `/users` (owner), `GET /logs`, `GET /export?format=xlsx|csv&filter=all|in_stock|sold_out`, `PUT /settings` (owner)

## AI import (PDF -> products) — free
Set `GEMINI_API_KEY` (free key from https://aistudio.google.com, no card) and optionally `GEMINI_MODEL`. The admin portal renders PDF pages in the browser and sends page images to `/import/analyze`; Gemini returns name, description, category (only from your existing categories), any printed price and a photo box. **Nothing is saved until the user reviews and presses Confirm & Add.**
- Without a key the admin Import page still works in *manual layout* mode (page cut into a grid; you choose name/category/price).
- Selling price is never guessed — blank until typed. Duplicate names are flagged.
- The free tier has rate limits and Google may use free-tier requests to improve its products; do not upload private documents.

## Notes
- **Forgot password:** no email service is wired in; the reset link is printed in the server log. The owner can also reset any password in Admin Users.
- `stock <= 0` automatically marks a product Sold Out.

## Deploy (free)
Render free web service: Root Directory `theia-charms-api`, Build `npm install`, Start `npm start`, Health check `/api/health`. Environment variables: see `.env.example` (production needs Turso + Cloudinary + JWT_SECRET + CORS_ORIGIN + ADMIN_URL). A free Render service sleeps after 15 minutes without traffic and takes about a minute to wake.
