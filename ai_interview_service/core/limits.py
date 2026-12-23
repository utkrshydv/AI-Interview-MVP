import threading
import time
from collections import defaultdict, deque
from typing import Callable


class SlidingWindowRateLimiter:
    """In-memory per-key sliding-window rate limiter (single process only)."""

    def __init__(self, limit: int, window_seconds: int = 60) -> None:
        self._limit = max(1, limit)
        self._window_seconds = max(1, window_seconds)
        self._events: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, key: str, now: float | None = None) -> bool:
        """Record an attempt for key if under the limit; return whether allowed."""
        timestamp = time.monotonic() if now is None else now
        with self._lock:
            events = self._events[key]
            cutoff = timestamp - self._window_seconds
            while events and events[0] <= cutoff:
                events.popleft()

            if len(events) >= self._limit:
                return False

            events.append(timestamp)
            if len(self._events) > 1000:
                self._prune_empty(timestamp)
            return True

    def _prune_empty(self, now: float) -> None:
        cutoff = now - self._window_seconds
        stale_keys = [
            key
            for key, events in self._events.items()
            if not events or events[-1] <= cutoff
        ]
        for key in stale_keys:
            self._events.pop(key, None)


class PeriodQuota:
    """In-memory total-call quota that resets every period (single process only)."""

    def __init__(
        self,
        limit: int,
        period_seconds: int = 86_400,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self._limit = max(0, limit)
        self._period_seconds = max(1, period_seconds)
        self._clock = clock
        self._period_start = clock()
        self._count = 0
        self._lock = threading.Lock()

    def consume(self) -> bool:
        """Consume one call from the current period quota if available."""
        now = self._clock()
        with self._lock:
            if now - self._period_start >= self._period_seconds:
                self._period_start = now
                self._count = 0
            if self._count >= self._limit:
                return False
            self._count += 1
            return True

    def reset(self) -> None:
        with self._lock:
            self._period_start = self._clock()
            self._count = 0
