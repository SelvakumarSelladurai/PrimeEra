import re
from typing import Protocol

OBJECT_KEY_PATTERN = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9/_.-]{1,250}$")


class StorageError(RuntimeError):
    """Raised when object storage operations fail."""


def validate_object_key(object_key: str) -> str:
    if (
        not object_key
        or object_key.startswith("/")
        or "\\" in object_key
        or "\x00" in object_key
        or ".." in object_key.split("/")
        or not OBJECT_KEY_PATTERN.match(object_key)
    ):
        raise ValueError("Invalid storage object key")
    return object_key


class StorageProvider(Protocol):
    def put_bytes(self, object_key: str, data: bytes, content_type: str) -> None: ...

    def get_bytes(self, object_key: str) -> bytes: ...

    def delete_object(self, object_key: str) -> None: ...

    def exists(self, object_key: str) -> bool: ...
