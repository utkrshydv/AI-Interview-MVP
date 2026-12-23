import time
from typing import Optional, Protocol

from models.interview import InterviewSession


class SessionStore(Protocol):
    """Storage interface for interview sessions."""

    def create(self, session: InterviewSession) -> InterviewSession:
        """Persist a newly created interview session."""
        ...

    def get(self, session_id: str) -> Optional[InterviewSession]:
        """Retrieve an interview session by ID, or None if not found."""
        ...

    def save(self, session: InterviewSession) -> None:
        """Persist updates to an existing interview session."""
        ...


class InMemorySessionStore:
    """In-memory dictionary-backed implementation with TTL and a session cap."""

    def __init__(self, ttl_seconds: int = 3_600, max_sessions: int = 100) -> None:
        self._ttl_seconds = ttl_seconds
        self._max_sessions = max(1, max_sessions)
        self._sessions: dict[str, InterviewSession] = {}
        self._created_at: dict[str, float] = {}

    def _prune_expired(self, now: float) -> None:
        if self._ttl_seconds <= 0:
            return
        expired = [
            session_id
            for session_id, created_at in self._created_at.items()
            if now - created_at > self._ttl_seconds
        ]
        for session_id in expired:
            self._sessions.pop(session_id, None)
            self._created_at.pop(session_id, None)

    def create(self, session: InterviewSession) -> InterviewSession:
        now = time.monotonic()
        self._prune_expired(now)

        if len(self._sessions) >= self._max_sessions:
            oldest_id = min(self._created_at, key=self._created_at.get)
            self._sessions.pop(oldest_id, None)
            self._created_at.pop(oldest_id, None)

        self._sessions[session.session_id] = session
        self._created_at[session.session_id] = now
        return session

    def get(self, session_id: str) -> Optional[InterviewSession]:
        self._prune_expired(time.monotonic())
        return self._sessions.get(session_id)

    def save(self, session: InterviewSession) -> None:
        if session.session_id in self._sessions:
            self._sessions[session.session_id] = session
        else:
            self.create(session)
