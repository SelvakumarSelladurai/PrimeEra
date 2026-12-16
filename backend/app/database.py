from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from .core.config import Settings, get_settings

settings = get_settings()

engine = create_engine(
    settings.url,
    pool_pre_ping=True,
    pool_timeout=3,
    hide_parameters=True,
    connect_args={"connect_timeout": 3},
)
SessionLocal = sessionmaker(engine, expire_on_commit=False)


def get_session():
    with SessionLocal() as session:
        yield session


__all__ = ["SessionLocal", "Settings", "engine", "get_session"]
