from fastapi import APIRouter, HTTPException, Request, Response

from .dependencies import DB, AppSettings, CurrentAdmin, VerifiedAdmin
from .rate_limit import login_rate_limiter
from .schemas import (
    AdminUserOut,
    AuthSessionResponse,
    ChangePasswordRequest,
    LoginRequest,
    MeResponse,
    MessageResponse,
)
from .service import (
    authenticate_admin,
    change_admin_password,
    normalize_email,
    revoke_session,
)

router = APIRouter(prefix="/api/v1/admin/auth", tags=["Admin Auth"])


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


@router.post("/login")
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: DB,
    settings: AppSettings,
) -> AuthSessionResponse:
    ip = _client_ip(request)
    email = normalize_email(payload.email)
    rate_key = f"{ip}:{email}"
    ip_key = f"ip:{ip}"
    max_attempts = settings.admin_login_rate_limit_attempts
    window = settings.admin_login_rate_limit_window_seconds

    if login_rate_limiter.is_limited(
        rate_key, max_attempts, window
    ) or login_rate_limiter.is_limited(ip_key, max_attempts * 4, window):
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Please wait and try again.",
        )

    try:
        admin, raw_session_token, raw_csrf_token = authenticate_admin(
            db,
            email=email,
            password=payload.password,
            settings=settings,
        )
    except HTTPException:
        login_rate_limiter.record_failure(rate_key, window)
        login_rate_limiter.record_failure(ip_key, window)
        raise

    login_rate_limiter.reset(rate_key)
    max_age = settings.admin_session_ttl_minutes * 60

    response.set_cookie(
        key=settings.admin_cookie_name,
        value=raw_session_token,
        max_age=max_age,
        httponly=True,
        secure=settings.admin_cookie_secure,
        samesite=settings.admin_cookie_samesite,
        path="/",
    )
    response.set_cookie(
        key=settings.admin_csrf_cookie_name,
        value=raw_csrf_token,
        max_age=max_age,
        httponly=False,
        secure=settings.admin_cookie_secure,
        samesite=settings.admin_cookie_samesite,
        path="/",
    )

    return AuthSessionResponse(
        admin=AdminUserOut.model_validate(admin),
        csrf_token=raw_csrf_token,
    )


@router.post("/logout")
def logout(
    response: Response,
    db: DB,
    settings: AppSettings,
    ctx: VerifiedAdmin,
) -> MessageResponse:
    revoke_session(db, ctx.user, ctx.session)
    response.delete_cookie(
        key=settings.admin_cookie_name,
        path="/",
        samesite=settings.admin_cookie_samesite,
        secure=settings.admin_cookie_secure,
    )
    response.delete_cookie(
        key=settings.admin_csrf_cookie_name,
        path="/",
        samesite=settings.admin_cookie_samesite,
        secure=settings.admin_cookie_secure,
    )
    return MessageResponse(message="Signed out")


@router.get("/me")
def me(ctx: CurrentAdmin) -> MeResponse:
    return MeResponse(admin=AdminUserOut.model_validate(ctx.user))


@router.post("/change-password")
def update_password(
    payload: ChangePasswordRequest,
    db: DB,
    ctx: VerifiedAdmin,
) -> MessageResponse:
    change_admin_password(
        db,
        admin=ctx.user,
        current_session=ctx.session,
        current_password=payload.current_password,
        new_password=payload.new_password,
        confirm_password=payload.confirm_password,
    )
    return MessageResponse(message="Password updated successfully")
