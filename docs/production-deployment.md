# PrimeEra Production Deployment & Hardening Guide

## 1. Security Architecture

- **Single hardened container (`Dockerfile`)**: Multi-stage build compiles the React/Vite bundle and serves it from FastAPI (`SERVE_FRONTEND=true`) with non-root user `primeera`.
- **True HTTP `404` responses (`backend/app/web.py`)**: Known storefront routes, `/privacy`, `/terms`, `/refund-policy`, `/resend-download`, `/downloads/<token>`, `/admin/*`, active categories (`/category/<slug>`), and published books (`/books/<slug>`) return `200`; unknown paths, unpublished books, and inactive categories return HTTP `404` with `X-Robots-Tag: noindex, nofollow`.
- **Production guards (`backend/app/core/config.py`)**:
  - `ADMIN_COOKIE_SECURE=true` is enforced.
  - `PAYMENT_PROVIDER=stub` and `EMAIL_PROVIDER=console` are forbidden when `APP_ENV=production`.
  - Swagger UI (`/docs`, `/redoc`, `/openapi.json`) is disabled when `APP_ENV=production`.
- **Security response headers (`backend/app/main.py`)**:
  - `Content-Security-Policy` (allowing `'self'` plus Razorpay Checkout script/frame/connect origins)
  - `Strict-Transport-Security` (`max-age=31536000; includeSubDomains`)
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`
  - `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store` on `/admin*` and private endpoints.

## 2. Pre-Launch Checklist

1. Copy `deploy/.env.production.example` to `deploy/.env.production` (do not commit `.env.production`).
2. Set strong `POSTGRES_PASSWORD`, `CORS_ALLOWED_ORIGINS=["https://<domain>"]`, and `PUBLIC_BASE_URL=https://<domain>`.
3. Configure **Cloudflare R2** (`STORAGE_PROVIDER=r2`, `R2_*`) or persistent volume storage.
4. Configure **Razorpay Live Keys** (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) and register `https://<domain>/api/v1/webhooks/razorpay` for `payment.captured`, `order.paid`, `payment.failed`, and `refund.processed`.
5. Configure **Resend** (`RESEND_API_KEY`) or **SMTP** (`SMTP_*`) with verified SPF/DKIM records.
6. Build with production frontend env vars:
   - `VITE_SITE_URL=https://<domain>`
   - `VITE_ALLOW_INDEXING=true`
   - `VITE_CONTACT_EMAIL=support@<domain>`
   - `VITE_INSTAGRAM_URL=https://instagram.com/<handle>`
7. Start the stack (`docker compose -f compose.prod.yaml up -d --build`) and create the owner admin account:
   ```sh
   docker compose -f compose.prod.yaml exec app /opt/primeera/bin/python -m app.cli create-admin
   ```
8. Schedule periodic email retries via cron or systemd timer:
   ```sh
   docker compose -f compose.prod.yaml exec -T app /opt/primeera/bin/python -m app.cli retry-emails
   ```
