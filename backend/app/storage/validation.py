import hashlib
from io import BytesIO

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from pypdf import PdfReader
from pypdf.errors import PdfReadError

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}
MIN_COVER_DIMENSION = 200
MAX_COVER_DIMENSION = 8000
MAX_STORED_COVER_DIMENSION = 1600
CHUNK_SIZE = 64 * 1024


async def read_bounded_upload(upload: UploadFile, max_bytes: int) -> bytes:
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = await upload.read(CHUNK_SIZE)
        if not chunk:
            break
        total += len(chunk)
        if total > max_bytes:
            raise HTTPException(
                status_code=413,
                detail=f"File exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB",
            )
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(status_code=422, detail="Uploaded file is empty")
    return data


def validate_and_optimize_cover(data: bytes) -> tuple[bytes, str, str]:
    try:
        with Image.open(BytesIO(data)) as verified:
            verified.verify()
        with Image.open(BytesIO(data)) as image:
            if image.format not in ALLOWED_IMAGE_FORMATS:
                raise HTTPException(
                    status_code=422,
                    detail="Cover image must be JPEG, PNG, or WebP",
                )
            width, height = image.size
            if (
                width < MIN_COVER_DIMENSION
                or height < MIN_COVER_DIMENSION
                or width > MAX_COVER_DIMENSION
                or height > MAX_COVER_DIMENSION
            ):
                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"Cover dimensions must be between {MIN_COVER_DIMENSION}px "
                        f"and {MAX_COVER_DIMENSION}px"
                    ),
                )
            normalized = ImageOps.exif_transpose(image)
            if normalized.mode not in ("RGB", "RGBA"):
                normalized = normalized.convert("RGB")
            if max(normalized.size) > MAX_STORED_COVER_DIMENSION:
                normalized.thumbnail(
                    (MAX_STORED_COVER_DIMENSION, MAX_STORED_COVER_DIMENSION),
                    Image.Resampling.LANCZOS,
                )
            output = BytesIO()
            normalized.save(output, format="WEBP", quality=86, method=4)
            webp_bytes = output.getvalue()
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=422, detail="Invalid or corrupted image file"
        ) from exc

    checksum = hashlib.sha256(webp_bytes).hexdigest()
    return webp_bytes, "image/webp", checksum


def validate_pdf_document(data: bytes) -> tuple[str, int]:
    if not data.lstrip().startswith(b"%PDF-"):
        raise HTTPException(status_code=422, detail="File is not a valid PDF document")

    try:
        reader = PdfReader(BytesIO(data), strict=False)
        if reader.is_encrypted:
            raise HTTPException(
                status_code=422,
                detail="Encrypted or password-protected PDF files are not supported",
            )
        page_count = len(reader.pages)
        if page_count < 1:
            raise HTTPException(
                status_code=422, detail="PDF document must contain at least one page"
            )
        # Touch first page stream to ensure object structure is readable
        _ = reader.pages[0].extract_text()
    except HTTPException:
        raise
    except (PdfReadError, Exception) as exc:
        raise HTTPException(
            status_code=422, detail="Invalid or malformed PDF document"
        ) from exc

    checksum = hashlib.sha256(data).hexdigest()
    return checksum, page_count
