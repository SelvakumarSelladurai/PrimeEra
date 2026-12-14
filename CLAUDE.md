# PrimeEra contributor guide

Phase 1 covers the frontend foundation. Wait for explicit approval before starting each subsequent phase.

- Inspect existing changes before editing. Work in frontend with npm and keep package-lock.json synchronized.
- Keep feature-specific components and logic together. Share UI through src/shared/ui and reuse Tailwind tokens in src/styles/global.css.
- Keep public content typed and centralized. Never include secrets, paid files or authoritative payment decisions in browser code.
- Preserve guest-only purchasing scope. Avoid accounts, carts, fabricated testimonials and unnecessary global state.
- Run npm run check from frontend and update README.md before reporting results. Document limitations and manual verification steps.
