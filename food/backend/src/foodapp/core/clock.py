from __future__ import annotations

from datetime import UTC, datetime

from fastapi import Request


class Clock:
    """Time provider used across the application."""

    def now_utc(self) -> datetime:
        """Return the current UTC time."""
        return datetime.now(UTC)

    def now_local(self) -> datetime:
        """Return the current local time with timezone information."""
        return datetime.now().astimezone()


async def get_clock(request: Request) -> Clock:
    """FastAPI dependency that returns the application clock."""
    return request.app.state.clock


__all__ = ["Clock", "get_clock"]
