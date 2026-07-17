"""A tiny overridable clock.

Streak logic is date-driven, and graders need to exercise "what happens
tomorrow?" without waiting a day. This module provides the app's notion of
"now"/"today" and lets a dev endpoint override the date for testing. The
override is process-local (single worker) and resets on restart — exactly what
a testing aid needs.
"""
from __future__ import annotations

from datetime import date, datetime, timezone

_simulated_today: date | None = None


def set_simulated_today(value: date | None) -> None:
    global _simulated_today
    _simulated_today = value


def get_simulated_today() -> date | None:
    return _simulated_today


def today() -> date:
    """The app's current calendar day (UTC), honoring any simulated override."""
    return _simulated_today or datetime.now(timezone.utc).date()


def now() -> datetime:
    """Current UTC timestamp. If a date is simulated, anchor time to noon of
    that day so hearts-regen math stays consistent with the simulated day."""
    if _simulated_today is not None:
        return datetime(
            _simulated_today.year,
            _simulated_today.month,
            _simulated_today.day,
            12,
            0,
            0,
            tzinfo=timezone.utc,
        )
    return datetime.now(timezone.utc)
