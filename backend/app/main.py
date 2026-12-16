import json
import logging
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

from .admin.router import router as admin_router
from .auth.router import router as auth_router
from .catalog import DB
from .catalog import router as catalog_router
from .checkout.router import router as checkout_router
from .core.config import get_settings
from .web import router as web_router

settings = get_settings()
is_production = settings.app_env == "production"

CSP_POLICY = (
    "default-src 'self'; "
    "script-src 'self' https://checkout.razorpay.com; "
    "style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; "
    "font-src 'self' data:; "
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com; "
    "frame-src https://api.razorpay.com https://checkout.razorpay.com; "
    "object-src 'none'; "
    "base-uri 'self'; "
    "frame-ancestors 'none'"
)

app = FastAPI(
    title="PrimeEra API",
    version="0.4.0",
    docs_url=None if is_production else "/docs",
    redoc_url=None if is_production else "/redoc",
    openapi_url=None if is_production else "/openapi.json",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-CSRF-Token"],
)
app.include_router(catalog_router)
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(checkout_router)
logger = logging.getLogger("uvicorn.error")


@app.middleware("http")
async def request_context_and_security_headers(request: Request, call_next):
    request.state.request_id = uuid4().hex
    response = await call_next(request)
    active_settings = request.app.dependency_overrides.get(get_settings, get_settings)()

    response.headers["X-Request-ID"] = request.state.request_id
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault(
        "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
    )
    if active_settings.use_hsts:
        response.headers.setdefault(
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains"
        )
    content_type = response.headers.get("content-type", "")
    if content_type.startswith("text/html"):
        response.headers.setdefault("Content-Security-Policy", CSP_POLICY)

    path = request.url.path
    if path.startswith("/api/v1/admin") or path.startswith("/admin"):
        response.headers["Cache-Control"] = "no-store"
    if (
        path.startswith("/admin")
        or path.startswith("/downloads")
        or path == "/resend-download"
    ):
        response.headers.setdefault("X-Robots-Tag", "noindex, nofollow")

    logger.info(
        json.dumps(
            dict(
                request_id=request.state.request_id,
                method=request.method,
                route=getattr(request.scope.get("route"), "path", "unknown"),
                status=response.status_code,
            )
        )
    )
    return response


def error(request: Request, status: int, message: str):
    return JSONResponse(
        status_code=status,
        content={"error": message, "request_id": request.state.request_id},
    )


@app.exception_handler(HTTPException)
async def http_error(request: Request, exc: HTTPException):
    response = error(request, exc.status_code, str(exc.detail))
    response.headers.update(exc.headers or {})
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request: Request, exc: RequestValidationError):
    del exc
    return error(request, 422, "Invalid request")


@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc: SQLAlchemyError):
    logger.error(
        json.dumps(dict(request_id=request.state.request_id, error=type(exc).__name__))
    )
    return error(request, 503, "Database unavailable")


@app.exception_handler(Exception)
async def unexpected(request: Request, exc: Exception):
    logger.error(
        json.dumps(dict(request_id=request.state.request_id, error=type(exc).__name__))
    )
    return error(request, 500, "Internal server error")


class Status(BaseModel):
    status: Literal["ok", "ready"]


@app.get("/health", tags=["Operations"])
def health() -> Status:
    return Status(status="ok")


@app.get("/ready", tags=["Operations"])
def ready(db: DB) -> Status:
    db.execute(text("SELECT 1 FROM products LIMIT 0"))
    return Status(status="ready")


app.include_router(web_router)
