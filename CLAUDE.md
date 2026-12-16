# PrimeEra contributor guide

Phase 1 (frontend foundation), Phase 2 (editorial landing page), Phase 2.5 (searchable storefront and category and product routes), Phase 3 (responsive UI, accessibility, SEO, and performance), Phase 4 (FastAPI backend and PostgreSQL migrations), and Phase 5 (secure admin dashboard, eBook/category management, local/R2 file storage abstraction, and live DB-backed public catalog) are implemented. Wait for approval before Phase 6.

- Inspect existing changes before editing. Work in `frontend` with `npm` and keep `package-lock.json` synchronized.
- Keep feature-specific components and logic inside `src/features/<feature>/`. Share reusable primitives through `src/shared/ui`, pure helpers through `src/shared/utils`, and reuse Tailwind v4 tokens in `src/styles/global.css`.
- Keep admin UI, layouts, and `adminApi.ts` inside `src/features/admin/` separate from public catalog queries in `src/features/storefront/api/catalog.ts`. Never place secrets, paid PDFs, or authoritative payment decisions in browser code or `VITE_` env variables.
- Keep public storefront pages consuming the live FastAPI catalog without fabricated sample fallback data; show the branded coming-soon empty state when zero published books exist. Keep `PurchaseNoticeModal` operational until Phase 6 guest checkout & Razorpay integration.
- Preserve guest-only purchases of one book at a time. Use the route-selected ProductContext for previews, prices and purchase notices. Avoid customer accounts, shopping carts, fabricated testimonials, unverified discounts, fake statistics, or unnecessary global state.
- Use `<LazyMotion features={domAnimation} strict>` with `m.*` instead of full `motion.*` imports, and keep heavy dialogs/viewers (`BookPreviewModal`, `PurchaseNoticeModal`, `PdfPreviewReader`) and `/admin/*` routes lazy-loaded.
- Keep `VITE_ALLOW_INDEXING=false` and `noindex, nofollow` active while placeholder/preview configuration applies, and never emit `Product`/`Book`/`Offer` JSON-LD for unvalidated/placeholder content.
- Preserve `StickyPurchaseBar` IntersectionObserver visibility rules, skip link, `Modal` background `inert` + focus restoration, WCAG AA contrast (`--color-ink-muted`), and `>= 44×44px` touch targets.
- Run `npm run check` (`format:check`, `lint`, `typecheck`, `test:unit`, `build`, `test:browser`, `test:a11y`) from `frontend` and update `README.md` before reporting results. Exclude `frontend/reports/` from Git.

- Run backend commands from `backend` with `uv` and Python 3.12. Use the dedicated PostgreSQL Compose service for tests (`backend/tests/`). Run `uv run ruff check .`, `uv run ruff format --check .`, `uv run alembic check`, and `uv run pytest -q` after backend changes.
- Keep database credentials, session cookies config, and R2 credentials in ignored `backend/.env`. Keep admin sessions in HttpOnly cookies with server-side session hashes, Argon2id password hashes, CSRF header validation, login rate limiting, and `admin_audit_logs`.
- Keep paid PDFs strictly in private storage (`STORAGE_PROVIDER=local` in `backend/private_storage` / Docker `primeera_storage` volume, or `STORAGE_PROVIDER=r2`), never expose private object keys publicly, and preserve existing purchase records when archiving books or replacing files.
