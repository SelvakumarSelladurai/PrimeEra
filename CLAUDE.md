# PrimeEra contributor guide

Phase 1 (frontend foundation), Phase 2 (editorial landing page), and Phase 3 (responsive UI, accessibility, SEO, and performance) are implemented. Wait for explicit approval before starting Phase 4 or any subsequent phase.

- Inspect existing changes before editing. Work in `frontend` with `npm` and keep `package-lock.json` synchronized.
- Keep feature-specific components and logic inside `src/features/<feature>/`. Share reusable primitives through `src/shared/ui`, pure helpers through `src/shared/utils`, and reuse Tailwind v4 tokens in `src/styles/global.css`.
- Keep all public copy, product metadata, chapters, FAQ items, SEO config, and minor-unit pricing typed and centralized in `src/config/` and `src/types/`. Never hardcode prices inside UI components or expose secrets, paid PDFs, or authoritative payment decisions in browser code.
- Preserve guest-only single-edition purchasing scope. Avoid user accounts, shopping carts, fabricated testimonials, unverified discounts, fake statistics, or unnecessary global state.
- Use `<LazyMotion features={domAnimation} strict>` with `m.*` instead of full `motion.*` imports, and keep heavy dialogs (`BookPreviewModal`, `PurchaseNoticeModal`) lazy-loaded.
- Keep `VITE_ALLOW_INDEXING=false` and `noindex, nofollow` active while `primaryProduct.isPlaceholder` is `true`, and never emit `Product`/`Book`/`Offer` JSON-LD for placeholder products.
- Preserve `StickyPurchaseBar` IntersectionObserver visibility rules, skip link, `Modal` background `inert` + focus restoration, WCAG AA contrast (`--color-ink-muted`), and `>= 44×44px` touch targets.
- Run `npm run check` (`format:check`, `lint`, `typecheck`, `test:unit`, `build`, `test:browser`, `test:a11y`) from `frontend` and update `README.md` before reporting results. Exclude `frontend/reports/` from Git.
