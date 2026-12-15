# PrimeEra contributor guide

Phase 1 (frontend foundation), Phase 2 (editorial landing page), Phase 2.5 (searchable storefront and category and product routes), and Phase 3 (responsive UI, accessibility, SEO, and performance) are implemented. Phase 4 adds a FastAPI backend and PostgreSQL migrations. Wait for approval before Phase 5.

- Inspect existing changes before editing. Work in `frontend` with `npm` and keep `package-lock.json` synchronized.
- Keep feature-specific components and logic inside `src/features/<feature>/`. Share reusable primitives through `src/shared/ui`, pure helpers through `src/shared/utils`, and reuse Tailwind v4 tokens in `src/styles/global.css`.
- Keep all public copy, product metadata, chapters, FAQ items, SEO config, and minor-unit pricing typed and centralized in `src/config/` and `src/types/`. Never hardcode prices inside UI components or expose secrets, paid PDFs, or authoritative payment decisions in browser code.
- Preserve guest-only purchases of one book at a time. Use the route-selected ProductContext for previews, prices and purchase notices. Avoid user accounts, shopping carts, fabricated testimonials, unverified discounts, fake statistics, or unnecessary global state.
- Use `<LazyMotion features={domAnimation} strict>` with `m.*` instead of full `motion.*` imports, and keep heavy dialogs (`BookPreviewModal`, `PurchaseNoticeModal`) lazy-loaded.
- Keep `VITE_ALLOW_INDEXING=false` and `noindex, nofollow` active while `hasPlaceholders` is `true`, and never emit `Product`/`Book`/`Offer` JSON-LD for placeholder products.
- Preserve `StickyPurchaseBar` IntersectionObserver visibility rules, skip link, `Modal` background `inert` + focus restoration, WCAG AA contrast (`--color-ink-muted`), and `>= 44×44px` touch targets.
- Run `npm run check` (`format:check`, `lint`, `typecheck`, `test:unit`, `build`, `test:browser`, `test:a11y`) from `frontend` and update `README.md` before reporting results. Exclude `frontend/reports/` from Git.

- Run backend commands from `backend` with uv and Python 3.12. Use the dedicated PostgreSQL Compose service for tests. Run Ruff lint and format checks, Alembic check and Pytest after backend changes.
- Keep database credentials in ignored backend/.env. Use explicit public response schemas. Never expose private file keys or drafts. Review generated migrations and preserve existing purchase records when archiving books.
