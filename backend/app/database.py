from pathlib import Path
from typing import Annotated

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import sessionmaker


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).resolve().parents[1] / ".env", extra="ignore"
    )
    postgres_user: str
    postgres_db: str
    postgres_password: Annotated[SecretStr, Field(min_length=16)]
    postgres_host: str
    postgres_port: int = Field(ge=1, le=65535)

    @property
    def url(self):
        return URL.create(
            "postgresql+psycopg",
            username=self.postgres_user,
            password=self.postgres_password.get_secret_value(),
            host=self.postgres_host,
            port=self.postgres_port,
            database=self.postgres_db,
        )


engine = create_engine(
    Settings().url,
    pool_pre_ping=True,
    pool_timeout=3,
    hide_parameters=True,
    connect_args={"connect_timeout": 3},
)
SessionLocal = sessionmaker(engine)


def get_session():
    with SessionLocal() as session:
        yield session
