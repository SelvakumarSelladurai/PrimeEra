# PrimeEra

Your Next Era Begins Here.

## Phase 2.5 — Multi-eBook storefront

PrimeEra is a digital bookstore for readers interested in personal growth, mental wellness and lifestyle. Readers can browse a featured title on the homepage, search the full collection, filter by category and open a dedicated page for each book. Each page includes a chapter outline, sample reader, audience guide and individual price.

The current frontend uses sample books and prices. Buy Now opens a notice for the selected title. Owner uploads, payments and protected downloads are pending. Existing Phase 3 UI and accessibility features remain in place.

- Open `/` for the storefront or `/books` for the collection. Try `/books?q=happy` and `/category/lifestyle`.
- Share `/books/happy-mind`, `/books/better-lifestyle` or `/books/the-next-era`. Verify the title and price in the purchase notice and open the preview to check the chapters.
- Maintain the typed product list in `frontend/src/config/product.ts`. Use unique book slugs and stable category slugs. The first featured book appears on the homepage. Search covers title, category, subtitle and description. Only public samples belong in this catalog.
- Direct links require an SPA fallback. Browser titles change per route. Static social tags remain site-wide until product-specific publishing is available.

## Technology Stack & Dependencies

- React 19, TypeScript 6, Vite 8, Tailwind CSS v4, React Router 7
- `motion` (`LazyMotion` + `domAnimation` + `m.*`) for reduced-motion-aware transitions
- `lucide-react` for UI iconography
- Vitest, React Testing Library, `jsdom`, `@vitest/coverage-v8`, Playwright, `@axe-core/playwright`, Lighthouse, ESLint, Prettier

## Local Development

Use Node.js 26 and npm 11. From the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Vite serves the app at `http://127.0.0.1:5180`. Visit `/missing` and use `Tab` (or `Option+Tab` in macOS Safari) then `Enter` to verify keyboard recovery back to `/`.

## Environment Variables & Indexing Readiness

Public environment variables are defined in [frontend/.env.example](frontend/.env.example):

```env
VITE_SITE_NAME=PrimeEra
VITE_SITE_URL=
VITE_ALLOW_INDEXING=false
```

- `VITE_SITE_URL` must be a valid public `https://` URL; `localhost`, `127.0.0.1`, `.local`, and plain `http://` URLs are rejected by `validatePublicSiteUrl` in `frontend/src/shared/utils/seo.ts`.
- Indexing stays disabled (`noindex, nofollow` and `robots.txt` `Disallow: /`) whenever `VITE_ALLOW_INDEXING` is not `'true'`, `VITE_SITE_URL` is missing/invalid, or `hasPlaceholders` is `true`.
- When `VITE_SITE_URL` is unset, `canonical`, `og:url`, `og:image`, and JSON-LD are omitted rather than emitting localhost URLs.

## Verification & Testing Commands

### Installing Playwright Browsers

```sh
cd frontend
npx playwright install chromium firefox webkit
```

*(Note: In this macOS environment, Playwright `1.66.0` bundled `firefox-1586` fails to launch with `Could not find profile folder`; Chromium and WebKit run by default, and Firefox can be opted in via `PLAYWRIGHT_FIREFOX=true`.)*

### Available Scripts (`frontend/`)

```sh
npm run format        # Apply Prettier formatting
npm run format:check  # Verify Prettier formatting
npm run lint          # Run ESLint (--max-warnings 0)
npm run typecheck     # Run TypeScript check (tsc -b)
npm run test:unit     # Run Vitest unit & component tests
npm run test:coverage # Run Vitest with V8 coverage report
npm run build         # Type-check, build dist/, inject HTML SEO tags, write robots.txt
npm run seo:generate  # Standalone dist/ robots.txt + sitemap.xml generator
npm run assets:brand  # Regenerate public/ favicons, site.webmanifest, and og-primeera.png
npm run test:browser  # Run Playwright E2E tests (routes, navigation, responsive, seo)
npm run test:a11y     # Run @axe-core/playwright WCAG 2.2 AA scans
npm run lighthouse    # Run 3x mobile + 3x desktop Lighthouse audits into reports/lighthouse/
npm run check         # Run format:check, lint, typecheck, test:unit, build, test:browser, test:a11y
```

## Phase 3 Improvements

- **Responsive UI**: Verified across 13 viewports (`320×568` through `1920×1080`, including `844×390` mobile landscape) plus 200% text zoom with zero horizontal overflow.
- **Sticky Mobile Purchase CTA**: `StickyPurchaseBar.tsx` uses `IntersectionObserver` on `< 768px` viewports to appear only after the Hero CTA scrolls out of view, hides when Pricing, Final CTA, Footer, any modal, or the mobile drawer is active, respects `env(safe-area-inset-bottom)`, and unmounts hidden controls so keyboard focus never lands on invisible buttons.
- **Accessibility**: Added a skip-to-main-content link, replaced low-contrast muted ink with `--color-ink-muted` (`#475569`, >= 6.7:1 on Ivory/Surface), bumped dark-surface copy contrast, enforced `>= 44×44px` interactive touch targets, added `aria-describedby` + background `inert` management + scrollbar-width compensation in `Modal.tsx`, and verified `prefers-reduced-motion`.
- **Performance**: Replaced full `motion` runtime with `<LazyMotion features={domAnimation} strict>` + `m.*` and lazy-loaded `BookPreviewModal` and `PurchaseNoticeModal`, reducing initial JS from **153.98 kB gzipped** (`472.80 kB` total JS) to **134.37 kB gzipped** (`411.68 kB` initial / `421.26 kB` total JS across lazy chunks).
- **SEO, Social & Brand Assets**: Injects static metadata at build time via `vite.config.ts` (`primeeraSeoPlugin`), generates `robots.txt` (and `sitemap.xml` when production indexing is enabled), adds original `public/images/og-primeera.png` (`1200×630`), `favicon.svg`, `favicon.ico`, PNG icons (`16`, `32`, `180`, `192`, `512`), and `site.webmanifest`.

## Content, Assets & Structured Data Guide

- **Replace placeholder content & pricing**: Edit `frontend/src/config/product.ts` (`price.amountMinor` in integer minor units, `chapters`, `previewPages`) and `frontend/src/config/landing.ts`. Set `isPlaceholder: false` once genuine product details are ready.
- **Replace the social preview image**: Replace `frontend/public/images/og-primeera.png` (`1200×630`) or edit `frontend/scripts/generate-brand-assets.mjs` and run `npm run assets:brand`.
- **Regenerate favicons**: Edit `FAVICON_SVG` in `frontend/scripts/generate-brand-assets.mjs` and run `npm run assets:brand`.
- **Enable structured data**: `buildStructuredData` in `frontend/src/shared/utils/seo.ts` omits `Product`/`Book`/`Offer` JSON-LD while `product.isPlaceholder` is `true`. Once genuine details are configured, set `isPlaceholder: false` and pass `allowProductSchema: true` in `vite.config.ts`.
- **Enable genuine testimonials & contact/legal links**: Add verified entries to `testimonials` in `frontend/src/config/landing.ts`, and update `contactEmail`, `instagramUrl`, and `legalLinks` in `frontend/src/config/site.ts`.

## Remaining Frontend Limitations & Pre-Launch Checklist

- **Limitations**: Checkout (`PurchaseNoticeModal`), Razorpay integration, PDF delivery, backend APIs, and server-level HTTP 404 responses (Phase 8) are not implemented yet.
- **Pre-Launch Checklist**:
  1. Replace placeholder product title, subtitle, description, chapters, cover, and sample excerpts (`isPlaceholder: false`).
  2. Confirm genuine pricing, currency, and refund/privacy/terms policies and publish legal pages.
  3. Configure genuine `contactEmail` and `instagramUrl` in `src/config/site.ts`.
  4. Set `VITE_SITE_URL=https://<your-domain>` and `VITE_ALLOW_INDEXING=true` in production build environment variables.
  5. Rebuild (`npm run build`) and verify `dist/index.html`, `dist/robots.txt`, and `dist/sitemap.xml` before enabling live traffic and Phase 8 server 404 rules.

## Phase 4 — Backend development

FastAPI runs on Python 3.12 with SQLAlchemy, psycopg and PostgreSQL 17. The storefront still uses sample data. The database starts empty and only published titles appear in the read-only API. There are no admin, checkout, upload or download routes yet.

From the repository root, install Docker Compose and uv. On a new checkout only, create a private environment file and start the development stack.

```sh
cd backend
test -f .env || (umask 077; sed "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$(openssl rand -hex 24)/" .env.example > .env)
uv sync --locked
docker compose up -d
docker compose logs -f api
```

Compose binds PostgreSQL to 127.0.0.1:55432 and the API to 127.0.0.1:8180. Keep the generated password with its database volume. The default PostgreSQL user owns the local database. Use separate restricted credentials for deployment. The API installs pinned uv, syncs the lockfile, migrates and starts Uvicorn with reload. First startup requires package downloads. An optional ignored backend/.cache/wheels directory supplies a local uv wheel for pip on slow connections. Use `docker compose down` to stop the stack while retaining the volumes.

- [Interactive docs](http://127.0.0.1:8180/docs) and [OpenAPI](http://127.0.0.1:8180/openapi.json)
- GET /health checks process availability. GET /ready queries the product table and returns 503 on database failures.
- GET /api/v1/products supports category slug, title search via q, limit (1–100) and offset. GET /api/v1/products/{slug} includes ordered chapters. Unknown and unpublished books return 404.
- Request logs record the route template, status and request ID. Public responses exclude paid object keys. Prices are integer paise. Order amounts are snapshots for future guest checkout.
- For PyCharm select `backend/.venv/bin/python`. Run these checks from backend against an isolated local development database. Tests use transactions and roll back fixtures.

```sh
uv run ruff check .
uv run ruff format --check .
uv run alembic upgrade head
uv run alembic check
uv run pytest -q
```

When editing models, generate a revision with `uv run alembic revision --autogenerate -m "describe change"`, review both directions and test on a disposable database before applying. Downgrading the initial revision drops the tables and their data.

## Phase 5 — Secure Admin Dashboard, eBook Publishing & Storage

Phase 5 connects the public React storefront to PostgreSQL via FastAPI and adds an authenticated owner dashboard (`/admin`) for independent eBook creation, file uploads, and publishing without code edits or redeployments. Checkout, Razorpay payments, and customer PDF download delivery belong to Phases 6–7 (`PurchaseNoticeModal` remains active).

### Guides & Architecture Docs

- [Owner Admin Guide](docs/admin-guide.md) — non-technical guide for login, categories, cover/PDF uploads, drafts, publishing, link sharing, and troubleshooting
- [Storage Configuration (Local & Cloudflare R2)](docs/storage-configuration.md) — private vs public object layout, `.env` settings, and R2 setup instructions
- [Publishing Workflow](docs/publishing-workflow.md) — `draft` / `published` / `archived` lifecycle rules and safe file replacement

### Backend Installation & Environment Variables

```sh
cd backend
uv sync --locked
```

Configure `backend/.env` based on [backend/.env.example](backend/.env.example):

```env
APP_ENV=development
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=55432
ADMIN_SESSION_TTL_MINUTES=480
ADMIN_COOKIE_SECURE=false
ADMIN_COOKIE_SAMESITE=lax
CORS_ALLOWED_ORIGINS=["http://127.0.0.1:5180","http://127.0.0.1:4173"]
STORAGE_PROVIDER=local
LOCAL_STORAGE_PATH=./private_storage
MAX_COVER_SIZE_MB=5
MAX_PREVIEW_PDF_SIZE_MB=20
MAX_PAID_PDF_SIZE_MB=100
```

To use Cloudflare R2 instead of local filesystem storage, set `STORAGE_PROVIDER=r2` along with backend-only `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and optional `R2_ENDPOINT_URL`. Never put R2 secrets in `frontend/.env`.

### Database Migrations & Administrator CLI

```sh
cd backend
uv run alembic upgrade head
uv run alembic check

# Create the initial owner administrator account (no public signup exists):
uv run python -m app.cli create-admin

# Or inside the running Docker Compose API container:
docker compose exec api /opt/primeera/bin/python -m app.cli create-admin

# Reset an administrator password and revoke all existing sessions:
uv run python -m app.cli reset-admin-password --email owner@example.com
```

### Local Development URLs

- **Public Storefront**: `http://127.0.0.1:5180/` (proxies `/api/*`, `/health`, and `/ready` to `http://127.0.0.1:8180`)
- **Admin Login**: `http://127.0.0.1:5180/admin/login`
- **Admin Dashboard**: `http://127.0.0.1:5180/admin`

### Owner Publishing Summary

1. Sign in at `/admin/login` (Argon2id verification, `HttpOnly` server session cookie, CSRF token protection, rate limiting, and `admin_audit_logs`).
2. Create active categories under `/admin/categories`.
3. Create a draft under `/admin/products/new` (auto-slug, rupee-to-paise pricing via `parseRupeesToPaise`, chapters, inclusions, target audience, SEO fields) and click **Save Draft**.
4. Upload a **Cover Image** (validated with Pillow & converted to WebP), **Complete Paid PDF** (validated unencrypted PDF saved privately), and optional **Free Preview PDF** (validated separately with checksum cross-check against the paid PDF).
5. Inspect `/admin/products/:id/preview` privately, then publish once all **Publishing Requirements** pass.
6. Share `/books/:slug` on social media, update prices or replace files safely, or unpublish/archive without deleting historical records.

## Phase 6 — Guest Checkout, Razorpay Payments & Protected PDF Delivery

Phase 6 replaces the preview purchase notice with single-book guest checkout (`CheckoutModal`), server-authoritative order creation, Razorpay checkout + webhook signature verification, protected expiring PDF download links (`/downloads/:token`), and an owner orders console (`/admin/orders`). Email receipt delivery (Phase 7) and production server hardening (Phase 8) remain pending.

### Payment & Download Environment Variables (`backend/.env`)

```env
PAYMENT_PROVIDER=auto
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
DOWNLOAD_TOKEN_TTL_HOURS=72
DOWNLOAD_MAX_ATTEMPTS=10
PUBLIC_BASE_URL=http://127.0.0.1:5180
```

- **`PAYMENT_PROVIDER=auto`** (default): uses **Razorpay** when `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are configured, and falls back to a local **test stub mode** in non-production environments (`APP_ENV != production`) so checkout and protected PDF delivery can be tested end-to-end without live gateway keys. `stub` mode is rejected when `APP_ENV=production`.
- **Checkout & Webhook Endpoints**:
  - `POST /api/v1/checkout/orders` — creates a `pending` order using the book's authoritative DB `price_minor` (`INR`) and verifies `paid_pdf` availability.
  - `POST /api/v1/checkout/verify` — verifies Razorpay HMAC-SHA256 `order_id|payment_id` signature, captures the payment (`uq_captured_per_order`), marks the order `paid`, and issues a SHA-256-hashed `DownloadToken`.
  - `POST /api/v1/checkout/orders/{order_id}/simulate` — enabled only in local `stub` mode (`403` in Razorpay or production mode).
  - `POST /api/v1/webhooks/razorpay` — verifies `X-Razorpay-Signature`, deduplicates via `webhook_events`, handles `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed` (which marks the order `refunded` and revokes active download tokens).
  - `GET /api/v1/downloads/{token}` & `GET /api/v1/downloads/{token}/file` — validates expiry, revocation, order status, and `DOWNLOAD_MAX_ATTEMPTS`, logs attempts to `download_logs`, and streams the private PDF with `Cache-Control: no-store`.
- **Admin Orders (`/admin/orders`)**: Lists guest orders with search/status filtering, payment references, download usage counts, email delivery status, and CSRF-protected **Resend Email** and **Reissue Link** actions (`POST /api/v1/admin/orders/{order_id}/resend-email` and `reissue-download`) logged to `admin_audit_logs`.

## Phase 7 — Automated Email Delivery & Link Recovery

Phase 7 wires transactional receipt and protected download emails into checkout capture, webhook capture, admin resend, and self-service buyer link recovery. Production server hardening (Phase 8) remains pending.

### Email Environment Variables (`backend/.env`)

```env
EMAIL_PROVIDER=auto
EMAIL_FROM=PrimeEra <noreply@primeera.in>
EMAIL_REPLY_TO=
RESEND_API_KEY=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_USE_TLS=true
SMTP_USE_SSL=false
EMAIL_MAX_RETRIES=5
EMAIL_RETRY_BASE_SECONDS=60
```

- **`EMAIL_PROVIDER=auto`**: selects **Resend** (`RESEND_API_KEY`) or **SMTP** (`SMTP_HOST`) when configured, and falls back to the non-production **console/outbox** adapter (`backend/private_storage/email_outbox`) in development/test (`console` is rejected when `APP_ENV=production`).
- **Checkout & Webhook Email Delivery**: Automatically sends `purchase_receipt` emails upon first payment capture without ever rolling back a confirmed payment if email transport fails (`email_deliveries` tracks `pending` / `sent` / `failed`, attempt counts, and `next_attempt_at`).
- **Retry CLI**: Run `uv run python -m app.cli retry-emails` (or `docker compose exec api /opt/primeera/bin/python -m app.cli retry-emails`) to process due pending/failed deliveries with exponential backoff and freshly minted download tokens.
- **Buyer Self-Service Recovery (`/resend-download`)**: `POST /api/v1/checkout/resend-download` is rate-limited and enumeration-safe, returning an identical `200` confirmation message whether or not an email matches a paid order.

## Phase 8 — Production Server Hardening & Launch Readiness

Phase 8 packages PrimeEra for production with server-level HTTP `404` responses, security headers, container/Nginx configs, and operational legal pages (`/privacy`, `/terms`, `/refund-policy`).

- **Server-Level HTTP 404 & SPA Serving ([backend/app/web.py](backend/app/web.py))**: When `SERVE_FRONTEND=true`, FastAPI serves static assets from `FRONTEND_DIST_DIR`, returns HTTP `200` for known routes, active `/category/<slug>` pages, and published `/books/<slug>` pages, and returns true HTTP `404` responses (with `X-Robots-Tag: noindex, nofollow`) for unknown routes, draft/archived books, and inactive categories.
- **Security Headers & Production Guards ([backend/app/main.py](backend/app/main.py))**: Enforces `Content-Security-Policy`, `Strict-Transport-Security` (when `APP_ENV=production` or `ENABLE_HSTS=true`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and disables `/docs` / `/openapi.json` in production.
- **Container & Reverse Proxy Deployment**: See [Dockerfile](Dockerfile), [compose.prod.yaml](compose.prod.yaml), [deploy/nginx.conf](deploy/nginx.conf), [deploy/.env.production.example](deploy/.env.production.example), and [Production Deployment Guide](docs/production-deployment.md).
- **Legal & Contact Config ([frontend/src/config/site.ts](frontend/src/config/site.ts))**: Exposes `/privacy`, `/terms`, and `/refund-policy` routes and env-driven `VITE_CONTACT_EMAIL` / `VITE_INSTAGRAM_URL` without fabricating contact details when unset.




