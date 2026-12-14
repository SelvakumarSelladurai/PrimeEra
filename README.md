# PrimeEra

Your Next Era Begins Here.

Phase 2 delivers the PrimeEra digital bookstore landing page in React 19, TypeScript 6, Vite, and Tailwind CSS v4. All product copy, sample excerpts, cover artwork, and pricing (`₹199`) are placeholders until final launch assets and backend/checkout phases are implemented. No sales, customer accounts, or payment collection are active.

## Technology Stack & Dependencies

- React 19, TypeScript 6, Vite, Tailwind CSS v4, React Router
- `motion` (`motion/react`) for reduced-motion-aware UI transitions and section reveals
- `lucide-react` for consistent UI iconography
- ESLint, Prettier, Vitest, and Playwright for formatting, type-checking, unit tests, and browser tests

## Local Development

Use Node.js 26 and npm 11. From the repository root:

```sh
cd frontend
npm ci
npm run dev
```

Vite serves the app at `http://127.0.0.1:5180`. Visit `/missing` and press `Tab` then `Enter` to verify keyboard recovery back to `/`.

To override the public brand name, copy `.env.example` to `.env.local`, edit `VITE_SITE_NAME`, and restart Vite. Never place secrets or private files in frontend environment variables.

## Verification & Testing Commands

From `frontend`, install Chromium once if needed with `npx playwright install chromium --only-shell`. Ensure port `4173` is free for Playwright preview tests, then run:

```sh
npm run format        # Apply Prettier formatting
npm run format:check  # Verify Prettier formatting
npm run lint          # Run ESLint with --max-warnings 0
npm test              # Run Vitest unit tests
npm run build         # Type-check (tsc -b) and build dist/
npm run test:browser  # Run Playwright E2E and responsive tests
npm run check         # Run format:check, lint, test, build, and test:browser
```

## Architecture & Source Layout

```text
frontend/src/
├── app/App.tsx                         # MotionConfig + routes (/ and * 404 fallback)
├── config/
│   ├── site.ts                         # Brand name, tagline, contact/social/policy config
│   ├── product.ts                      # Typed product catalog, chapters, preview excerpts
│   └── landing.ts                      # Landing copy, benefits, audience, FAQ, testimonials
├── features/landing/
│   ├── LandingPage.tsx                 # Page composition and modal state
│   └── components/                     # Navbar, Hero, BookMockup, Benefits, ChapterOverview,
│                                       # TargetAudience, BookPreview, Pricing, Testimonials,
│                                       # FAQ, FinalCTA, Footer, PurchaseNoticeModal
├── shared/
│   ├── ui/                             # Button, Container, Icon, Modal, PurchaseButton,
│   │                                   # SectionHeading, Wordmark
│   └── utils/currency.ts               # Intl.NumberFormat minor-unit currency helper
├── styles/global.css                   # Tailwind v4 @theme tokens & locally hosted fonts
└── types/                              # Strict TypeScript product & landing interfaces
```

## Content & Configuration Guide

- **Replace placeholder content**: Edit `frontend/src/config/product.ts` (`primaryProduct` title, subtitle, description, inclusions, `chapters`, and `previewPages`) and `frontend/src/config/landing.ts` (`hero`, `benefits`, `audience`, `faq`, `finalCta`). Set `isPlaceholder: false` on the product once final manuscript details are ready.
- **Update pricing**: Monetary amounts are stored as integer minor units in `frontend/src/config/product.ts` (`price.amountMinor`, e.g., `19900` paise for `₹199`) and formatted via `formatMoney()` in `frontend/src/shared/utils/currency.ts` using `Intl.NumberFormat`.
- **Replace the e-book cover**: Update `frontend/src/features/landing/components/BookMockup.tsx` (which currently renders an original Navy & Champagne Gold SVG cover) or swap in a locally stored image asset under `frontend/src/assets/images/` while preserving responsive aspect ratio and alt text.
- **Enable genuine testimonials**: Add verified `Testimonial` entries to the `testimonials` array in `frontend/src/config/landing.ts`. When `testimonials` is empty (`[]`), `Testimonials.tsx` returns `null` so no empty section or spacing renders.
- **Configure contact, social links, and policies**: Update `contactEmail`, `instagramUrl`, and `legalLinks` in `frontend/src/config/site.ts`. Unset entries display as `Pending confirmation` rather than linking to fabricated addresses.
- **Temporary purchase button behaviour**: All `Buy Now` triggers use `frontend/src/shared/ui/PurchaseButton.tsx`, which currently opens `PurchaseNoticeModal` stating purchasing is unavailable in this Phase 2 preview. In Phase 5, replace the `onPurchaseClick` handler in `LandingPage.tsx` with checkout navigation.

## Production Build

Run `npm run build` in `frontend`, then `npm run preview` to inspect `dist/` locally. Serve `dist/` at the domain root with fallback to `index.html` for client routes while keeping missing static assets as HTTP 404s.
