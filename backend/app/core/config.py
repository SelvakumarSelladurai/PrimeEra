from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

BACKEND_ROOT = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=BACKEND_ROOT / ".env",
        extra="ignore",
    )

    app_env: Literal["development", "test", "staging", "production"] = "development"

    postgres_user: str
    postgres_db: str
    postgres_password: Annotated[SecretStr, Field(min_length=16)]
    postgres_host: str
    postgres_port: int = Field(ge=1, le=65535)

    admin_session_ttl_minutes: int = Field(default=480, ge=5, le=10080)
    admin_cookie_name: str = "primeera_admin_session"
    admin_csrf_cookie_name: str = "primeera_admin_csrf"
    admin_cookie_secure: bool = False
    admin_cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    admin_login_rate_limit_attempts: int = Field(default=5, ge=1, le=100)
    admin_login_rate_limit_window_seconds: int = Field(default=900, ge=10, le=86400)

    cors_allowed_origins: list[str] = Field(
        default_factory=lambda: ["http://127.0.0.1:5180", "http://127.0.0.1:4173"]
    )

    storage_provider: Literal["local", "r2"] = "local"
    local_storage_path: Path = BACKEND_ROOT / "private_storage"

    r2_account_id: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: SecretStr = SecretStr("")
    r2_bucket_name: str = ""
    r2_endpoint_url: str = ""

    max_cover_size_mb: int = Field(default=5, ge=1, le=25)
    max_preview_pdf_size_mb: int = Field(default=20, ge=1, le=100)
    max_paid_pdf_size_mb: int = Field(default=100, ge=1, le=500)

    payment_provider: Literal["auto", "razorpay", "stub"] = "auto"
    razorpay_key_id: str = ""
    razorpay_key_secret: SecretStr = SecretStr("")
    razorpay_webhook_secret: SecretStr = SecretStr("")
    download_token_ttl_hours: int = Field(default=72, ge=1, le=8760)
    download_max_attempts: int = Field(default=10, ge=1, le=100)
    public_base_url: str = "http://127.0.0.1:5180"

    @model_validator(mode="after")
    def validate_environment_security(self) -> "Settings":
        if self.app_env == "production" and not self.admin_cookie_secure:
            raise ValueError("ADMIN_COOKIE_SECURE must be true in production")
        if self.admin_cookie_samesite == "none" and not self.admin_cookie_secure:
            raise ValueError("ADMIN_COOKIE_SECURE must be true when SameSite=none")
        if self.app_env == "production" and self.payment_provider == "stub":
            raise ValueError("PAYMENT_PROVIDER=stub is forbidden in production")
        if self.resolved_payment_provider == "razorpay":
            if not (
                self.razorpay_key_id.strip()
                and self.razorpay_key_secret.get_secret_value().strip()
            ):
                raise ValueError(
                    "RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be set for razorpay"
                )
            if (
                self.app_env == "production"
                and not self.razorpay_webhook_secret.get_secret_value().strip()
            ):
                raise ValueError("RAZORPAY_WEBHOOK_SECRET must be set in production")
        if self.storage_provider == "r2":
            has_endpoint = bool(
                self.r2_endpoint_url.strip() or self.r2_account_id.strip()
            )
            if not (
                has_endpoint
                and self.r2_access_key_id.strip()
                and self.r2_secret_access_key.get_secret_value().strip()
                and self.r2_bucket_name.strip()
            ):
                raise ValueError(
                    "R2 credentials and bucket must be set when STORAGE_PROVIDER=r2"
                )
        return self

    @property
    def resolved_payment_provider(self) -> Literal["razorpay", "stub"]:
        if self.payment_provider == "razorpay":
            return "razorpay"
        if self.payment_provider == "stub":
            return "stub"
        has_razorpay_keys = bool(
            self.razorpay_key_id.strip()
            and self.razorpay_key_secret.get_secret_value().strip()
        )
        if has_razorpay_keys:
            return "razorpay"
        if self.app_env == "production":
            raise ValueError("Razorpay credentials must be configured in production")
        return "stub"

    @property
    def resolved_r2_endpoint(self) -> str:
        if self.r2_endpoint_url.strip():
            return self.r2_endpoint_url.strip().rstrip("/")
        return f"https://{self.r2_account_id.strip()}.r2.cloudflarestorage.com"

    @property
    def url(self) -> URL:
        return URL.create(
            "postgresql+psycopg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host=self.postgres_host,
            port=self.postgres_port,
            database=self.postgres_db,
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
