import threading
import time
from collections import deque


class LoginRateLimiter:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._attempts: dict[str, deque[float]] = {}

    def _prune(self, bucket: deque[float], cutoff: float) -> None:
        while bucket and bucket[0] < cutoff:
            bucket.popleft()

    def is_limited(self, key: str, max_attempts: int, window_seconds: int) -> bool:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._attempts.get(key)
            if not bucket:
                return False
            self._prune(bucket, cutoff)
            if not bucket:
                self._attempts.pop(key, None)
                return False
            return len(bucket) >= max_attempts

    def record_failure(self, key: str, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._attempts.setdefault(key, deque())
            self._prune(bucket, cutoff)
            bucket.append(now)

    def reset(self, key: str) -> None:
        with self._lock:
            self._attempts.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._attempts.clear()


login_rate_limiter = LoginRateLimiter()
