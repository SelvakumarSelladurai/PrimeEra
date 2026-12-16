# PrimeEra eBook Publishing Workflow

Each eBook in PostgreSQL follows a strict lifecycle enforced by `backend/app/admin/service.py` and the database constraints on `products.status`.

```text
Draft  ──(publish, requires metadata + cover + paid PDF)──▶  Published
  ▲                                                             │
  │                                                      (unpublish)
  └────────────────────────(restore)──── Archived ◀────(archive)┘
```

## Status Definitions

| Status | Public Storefront & Search | Direct URL (`/books/:slug`) | Public Cover/Preview Endpoints | Admin Preview (`/admin/products/:id/preview`) |
|---|---|---|---|---|
| `draft` | Hidden | 404 | 404 | Accessible to signed-in admins |
| `published` | Visible (if category active) | 200 | 200 | Accessible to signed-in admins |
| `archived` | Hidden | 404 | 404 | Accessible to signed-in admins |

## Required Fields Before Publishing

Before transitioning a book from `draft` to `published`, `POST /api/v1/admin/products/{id}/publish` checks:

1. Non-empty **title** and unique URL-safe **slug**.
2. Assigned **category** (deactivating the category hides the published book publicly).
3. Editorial copy (**description** or **short_description**).
4. Valid positive **selling price** stored in integer minor units (`price_minor > 0`, INR paise).
5. **Language** specified.
6. Uploaded **cover image** (`ProductFile` with `kind = 'cover'`).
7. Uploaded **complete paid PDF** (`ProductFile` with `kind = 'paid_pdf'`).

Optional sections (`chapters`, `preview_pdf`, `inclusions`, `target_audience`) can be omitted cleanly—the public landing page automatically hides empty chapters or free-preview UI blocks.

## Safe File Replacement

When uploading a replacement cover image, paid PDF, or preview PDF:

1. The upload is bounded-read and validated in memory (Pillow image decode + WebP optimization, or `pypdf` PDF decode + SHA-256 cross-check).
2. The new file is written to a fresh UUID object key before committing the `product_files` row update.
3. Only after the database transaction succeeds is the previous object deleted cleanly; failed uploads preserve the prior working file and clean up any orphaned new object.
