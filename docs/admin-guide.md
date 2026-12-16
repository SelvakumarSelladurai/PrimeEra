# PrimeEra Administrator Guide

This guide explains how the PrimeEra bookstore owner can sign in, upload eBooks, manage categories, and publish or unpublish digital editions without touching source code or redeploying the server.

## 1. Creating the Owner Administrator Account

Admin accounts cannot be created through a public sign-up page. Create the first owner account directly from the server CLI:

```bash
cd backend
uv run python -m app.cli create-admin
```

Follow the interactive prompts to enter your email address, full name, and a password of at least 12 characters.

If you are running the API inside Docker Compose:

```bash
docker compose exec api /opt/primeera/bin/python -m app.cli create-admin
```

## 2. Resetting the Administrator Password

If you forget your password or need to rotate credentials and sign out all active sessions:

```bash
cd backend
uv run python -m app.cli reset-admin-password --email owner@example.com
```

This updates the Argon2id password hash and revokes every existing admin session immediately.

## 3. Signing In

1. Open `/admin/login` in your browser (for example, `http://127.0.0.1:5180/admin/login` in local development).
2. Enter your administrator email address and password.
3. Click **Sign In**. Your session stays active using an `HttpOnly` cookie and expires automatically after inactivity or sign-out.

## 4. Managing Categories

1. In the left sidebar, click **Categories**.
2. Click **Add Category**.
3. Enter a **Title** (for example, `Mental Wellness`). A URL-friendly **URL Slug** is generated automatically (`mental-wellness`).
4. Add an optional description and display order, leave **Category active on storefront** checked, and click **Create Category**.
5. To hide a category later without deleting products, click **Deactivate**. Deactivating a category also hides its books from the public storefront until reactivated.

## 5. Adding and Publishing a New eBook

1. Click **eBooks** in the sidebar, then click **New eBook**.
2. Fill in **Basic Information**: Book Title, URL Slug, Subtitle, Category, Language, Short Description, and Full Description.
3. Under **Pricing**, enter the selling price in rupees (for example, `199`). PrimeEra stores prices in integer paise (`19900`) to avoid rounding errors.
4. Click **Save Draft** in the Publishing Controls panel. Saving the draft enables file uploads.
5. Upload **Cover Image**: Choose a clean portrait image (`JPEG`, `PNG`, or `WebP`, up to `5 MB`; recommended 2:3 ratio such as `800 × 1200 px`).
6. Upload **Complete Paid PDF**: Upload the full eBook PDF (`PDF` only, up to `100 MB`, unencrypted). This file is stored privately and is never publicly downloadable.
7. Optional — Upload **Free Preview PDF**: Upload a separate PDF containing sample pages only (`PDF` only, up to `20 MB`). PrimeEra checks file checksums and blocks accidental upload of the complete paid PDF into the sample preview slot.
8. Optional — Add **Chapters**, **What's Included**, **Learning Outcomes**, **Target Audience** cards, and **SEO** metadata.
9. Click **Save Changes**, then click **Draft Preview** to review the exact page privately before launch.
10. When every item in **Publishing Requirements** has a green check, click **Publish eBook** and confirm.

## 6. Sharing, Editing, Unpublishing, and Archiving

- **Copy Link**: On the **eBooks** table or editor bar for a published book, click **Copy Link** to copy its `/books/<slug>` URL for Instagram, WhatsApp, or newsletters.
- **Editing**: Open **Edit**, update details or replace files, and click **Save Changes**. Avoid changing the **URL Slug** of a published eBook if you have already shared its link.
- **Unpublishing**: Click **Unpublish** to remove the eBook from the public storefront immediately while keeping all files, chapters, and history intact.
- **Archiving**: Click **Archive** to retire a book cleanly without deleting historical records. Archived books can be restored to **Draft** later.

## 7. Troubleshooting Uploads

- **"Cover dimensions must be between 200px and 8000px"**: Export a portrait cover at least `200 px` wide and tall (recommended `800 × 1200 px`).
- **"Encrypted or password-protected PDF files are not supported"**: Remove PDF open/owner password restrictions before uploading.
- **"Free preview PDF cannot be identical to the paid eBook PDF"**: Export a separate sample PDF containing only the table of contents or opening chapters.
- **"File exceeds maximum allowed size"**: Compress large PDFs or stay within `MAX_COVER_SIZE_MB` (`5 MB`), `MAX_PREVIEW_PDF_SIZE_MB` (`20 MB`), and `MAX_PAID_PDF_SIZE_MB` (`100 MB`).
