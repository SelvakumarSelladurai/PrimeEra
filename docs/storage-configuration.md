# File Storage Configuration (Local & Cloudflare R2)

PrimeEra separates public storefront media (cover images and free sample PDFs) from private paid eBooks at the storage and API layers.

## Storage Key Layout

Uploaded files are stored under deterministic UUID-based object keys—never administrator-supplied filenames:

```text
products/
└── {product_uuid}/
    ├── covers/
    │   └── {file_uuid}.webp
    ├── previews/
    │   └── {file_uuid}.pdf
    └── private/
        └── {file_uuid}.pdf
```

## Public vs Private Access Rules

- **Covers (`cover`)**: Validated via Pillow, converted/normalized to WebP, and served only when the parent book and category are active/published (or to an authenticated admin).
- **Free Previews (`preview`)**: Validated via `pypdf` (unencrypted, readable PDF structure), verified against the paid PDF's SHA-256 checksum to prevent accidental leak of the full book, and served only for published books (or authenticated admins).
- **Complete Paid PDFs (`paid_pdf`)**: Stored under `private/` in object storage. No anonymous endpoint, public API payload, or `VITE_` bundle exposes the private key or file bytes in Phase 5.

## Option 1: Local Private Storage (Development Default)

Works out of the box with no external cloud account:

```env
STORAGE_PROVIDER=local
LOCAL_STORAGE_PATH=./private_storage
```

In Docker Compose (`compose.yaml`), `/data/private_storage` is backed by the named volume `primeera_storage` so uploaded covers and PDFs persist across container restarts. `backend/private_storage/` is excluded from Git in `.gitignore`.

## Option 2: Cloudflare R2 Object Storage

To use an S3-compatible Cloudflare R2 bucket:

1. Create a **private** R2 bucket in the Cloudflare dashboard (do not turn on public bucket listing or public `r2.dev` URLs if storing paid PDFs in the same bucket).
2. Create an R2 API Token with **Object Read & Write** scoped to that bucket.
3. Configure **backend environment variables only** (never add secrets to `frontend/.env` or `VITE_*`):

```env
STORAGE_PROVIDER=r2
R2_ACCOUNT_ID=<your-cloudflare-account-id>
R2_ACCESS_KEY_ID=<your-r2-access-key-id>
R2_SECRET_ACCESS_KEY=<your-r2-secret-access-key>
R2_BUCKET_NAME=<your-private-r2-bucket-name>
# Optional override; defaults to https://<R2_ACCOUNT_ID>.r2.cloudflarestorage.com
R2_ENDPOINT_URL=
```

4. Restart the API service so Pydantic validates the R2 configuration on startup.

> **Verification status**: Local filesystem storage and `R2StorageProvider` unit behavior (mocked `boto3` S3 calls) are verified by automated tests. Live uploads against an external Cloudflare R2 account require genuine account credentials and have not been executed against a live bucket yet.
