import json
import logging
from typing import Literal
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

from .catalog import DB, router

app = FastAPI(title="PrimeEra API", version="0.1.0")
app.include_router(router)
logger = logging.getLogger("uvicorn.error")


@app.middleware("http")
async def log_requests(request: Request, call_next):
    request.state.request_id = uuid4().hex
    response = await call_next(request)
    response.headers["X-Request-ID"] = request.state.request_id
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
