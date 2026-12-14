# PrimeEra

Your Next Era Begins Here.

Phase 1 provides a React 19 single-page app with a temporary home screen and a fallback route. No sales or customer data collection are enabled.

## Local development

Use Node.js 26 and npm 11. From the repository root run

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints. Visit `/missing` and use Tab then Enter to return home.

To override the public brand name, copy `.env.example` to `.env.local`, edit `VITE_SITE_NAME` and restart Vite. Vite embeds public variables at build time. Never put secrets in this app.

## Verification

From `frontend`, install the Chromium shell once with `npx playwright install chromium --only-shell`. Run `npm run check` with port 4173 free. This checks formatting, lint, Vitest, strict TypeScript, the production bundle and Chromium navigation at mobile and desktop widths. Use `npm run format` to apply Prettier.

## Production build

Run `npm run build` in `frontend`. Use `npm run preview` to inspect `dist/` locally. Serve the generated files at the domain root with a fallback to `index.html` for client routes. Keep missing static assets as HTTP 404s.

## Source layout

Within `frontend/src`, `app` owns routing, `features` groups screens by purpose, `shared/ui` holds reusable elements, and `config` owns public settings. Tailwind theme tokens, local font imports and base styles live in `styles/global.css`.
