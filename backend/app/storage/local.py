import os
import tempfile
from pathlib import Path

from .base import StorageError, validate_object_key


class LocalStorageProvider:
    def __init__(self, base_dir: Path) -> None:
        self.base_dir = base_dir.resolve()
        self.base_dir.mkdir(parents=True, exist_ok=True)

    def _resolve_path(self, object_key: str) -> Path:
        key = validate_object_key(object_key)
        candidate = (self.base_dir / key).resolve()
        if not candidate.is_relative_to(self.base_dir):
            raise ValueError("Path escapes storage root")
        return candidate

    def put_bytes(self, object_key: str, data: bytes, content_type: str) -> None:
        del content_type
        target = self._resolve_path(object_key)
        target.parent.mkdir(parents=True, exist_ok=True)
        fd, tmp_name = tempfile.mkstemp(dir=target.parent, prefix=".tmp-")
        try:
            with os.fdopen(fd, "wb") as handle:
                handle.write(data)
            os.replace(tmp_name, target)
        except Exception as exc:
            if os.path.exists(tmp_name):
                os.unlink(tmp_name)
            raise StorageError("Failed to write object to local storage") from exc

    def get_bytes(self, object_key: str) -> bytes:
        target = self._resolve_path(object_key)
        if not target.is_file():
            raise FileNotFoundError(object_key)
        return target.read_bytes()

    def delete_object(self, object_key: str) -> None:
        target = self._resolve_path(object_key)
        if target.is_file():
            target.unlink()

    def exists(self, object_key: str) -> bool:
        target = self._resolve_path(object_key)
        return target.is_file()
