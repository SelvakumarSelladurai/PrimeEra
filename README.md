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
