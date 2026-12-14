# PrimeEra contributor guide

Phase 1 (frontend foundation) and Phase 2 (editorial landing page) are implemented. Wait for explicit approval before starting Phase 3 or any subsequent phase.

- Inspect existing changes before editing. Work in `frontend` with `npm` and keep `package-lock.json` synchronized.
- Keep feature-specific components and logic inside `src/features/<feature>/`. Share reusable primitives through `src/shared/ui`, pure helpers through `src/shared/utils`, and reuse Tailwind v4 tokens in `src/styles/global.css`.
- Keep all public copy, product metadata, chapters, FAQ items, and minor-unit pricing typed and centralized in `src/config/` (`site.ts`, `product.ts`, `landing.ts`) and `src/types/`. Never hardcode prices inside UI components or expose secrets, paid PDFs, or authoritative payment decisions in browser code.
- Preserve guest-only single-edition purchasing scope. Avoid user accounts, shopping carts, fabricated testimonials, unverified discounts, fake statistics, or unnecessary global state.
- Route all purchase CTAs through `src/shared/ui/PurchaseButton.tsx`. Until checkout is built in Phase 5, `PurchaseNoticeModal` informs users that purchasing is unavailable in preview mode.
- Keep `testimonials` empty (`[]`) until genuine reader reviews are available; `Testimonials.tsx` must return `null` when empty. Mark unresolved contact, social, delivery, payment, and legal policies as pending confirmation.
- Respect `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`), maintain keyboard accessibility (focus trapping and focus restoration in `Modal.tsx`, `aria-expanded` in `FAQ.tsx` and `Navbar.tsx`), and verify zero horizontal overflow across `320px`–`1920px`.
- Run `npm run check` (`format:check`, `lint`, `test`, `build`, and `test:browser`) from `frontend` and update `README.md` before reporting results. Document limitations and manual verification steps.
