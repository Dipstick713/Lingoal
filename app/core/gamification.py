"""Pure gamification rules.

Everything here is a side-effect-free function of its inputs so the mechanics
(hearts regen, streak transitions, crowns, levels) can be unit-tested in
isolation without a database. The routers/services call these and persist the
results.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, timezone

from app.core.config import settings


# ---------------------------------------------------------------------------
# Hearts
# ---------------------------------------------------------------------------
@dataclass
class HeartState:
    hearts: int
    updated_at: datetime


def regenerate_hearts(
    current: int,
    updated_at: datetime,
    now: datetime,
    *,
    max_hearts: int | None = None,
    regen_minutes: int | None = None,
) -> HeartState:
    """Lazily top up hearts based on elapsed time.

    Hearts refill one at a time every ``regen_minutes``. We advance
    ``updated_at`` only by the whole hearts actually granted so the leftover
    fraction of time keeps counting toward the next heart. When already full,
    the clock is reset to ``now``.
    """
    max_hearts = max_hearts or settings.max_hearts
    regen_minutes = regen_minutes or settings.heart_regen_minutes

    if current >= max_hearts:
        return HeartState(hearts=min(current, max_hearts), updated_at=now)

    updated_at = _as_utc(updated_at)
    now = _as_utc(now)
    elapsed_minutes = (now - updated_at).total_seconds() / 60
    regened = int(elapsed_minutes // regen_minutes)
    if regened <= 0:
        return HeartState(hearts=current, updated_at=updated_at)

    new_hearts = min(max_hearts, current + regened)
    granted = new_hearts - current
    if new_hearts >= max_hearts:
        new_updated = now
    else:
        # Preserve the remainder toward the next heart.
        new_updated = updated_at + _minutes(granted * regen_minutes)
    return HeartState(hearts=new_hearts, updated_at=new_updated)


def minutes_until_next_heart(
    hearts: int, updated_at: datetime, now: datetime
) -> int:
    """Whole minutes until the next heart regenerates (0 when full)."""
    if hearts >= settings.max_hearts:
        return 0
    updated_at = _as_utc(updated_at)
    now = _as_utc(now)
    elapsed = (now - updated_at).total_seconds() / 60
    remaining = settings.heart_regen_minutes - (elapsed % settings.heart_regen_minutes)
    return max(0, int(remaining + 0.999))


# ---------------------------------------------------------------------------
# Streak
# ---------------------------------------------------------------------------
@dataclass
class StreakState:
    streak: int
    longest: int
    last_active: date


def apply_streak(
    streak: int,
    longest: int,
    last_active: date | None,
    today: date,
) -> StreakState:
    """Return the streak after activity happens on ``today``.

    * Same day as ``last_active``  → no change (already counted today).
    * Exactly the next day         → +1.
    * A gap of two or more days    → streak resets to 1 (today restarts it).
    * No prior activity            → streak becomes 1.
    """
    if last_active is None:
        new_streak = 1
    elif today == last_active:
        new_streak = max(streak, 1)
    elif (today - last_active).days == 1:
        new_streak = streak + 1
    else:
        new_streak = 1
    return StreakState(
        streak=new_streak,
        longest=max(longest, new_streak),
        last_active=today,
    )


def is_streak_broken(last_active: date | None, today: date) -> bool:
    """True if the visible streak should read as 0 because a day was missed
    (used for display without mutating stored data)."""
    if last_active is None:
        return True
    return (today - last_active).days > 1


# ---------------------------------------------------------------------------
# Crowns / skill gilding
# ---------------------------------------------------------------------------
def crowns_for_lessons(completed_lessons: int, total_lessons: int) -> int:
    """One crown per completed lesson, capped at the skill's crown ceiling."""
    return min(completed_lessons, min(total_lessons, settings.crowns_per_skill))


# ---------------------------------------------------------------------------
# Levels (cosmetic progression from total XP)
# ---------------------------------------------------------------------------
# XP required to reach each level index (level = position in this ladder).
_LEVEL_THRESHOLDS = [0, 60, 150, 300, 500, 800, 1200, 1800, 2600, 3600, 5000]


def level_for_xp(total_xp: int) -> tuple[int, int, int]:
    """Return ``(level, xp_into_level, xp_needed_for_next)``.

    Levels are 1-indexed. Past the defined ladder each new level costs a flat
    2000 XP so progression never stalls.
    """
    level = 1
    for i, threshold in enumerate(_LEVEL_THRESHOLDS):
        if total_xp >= threshold:
            level = i + 1
        else:
            break

    if level < len(_LEVEL_THRESHOLDS):
        current_floor = _LEVEL_THRESHOLDS[level - 1]
        next_floor = _LEVEL_THRESHOLDS[level]
    else:
        extra_levels = level - len(_LEVEL_THRESHOLDS)
        current_floor = _LEVEL_THRESHOLDS[-1] + extra_levels * 2000
        next_floor = current_floor + 2000

    return level, total_xp - current_floor, next_floor - current_floor


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------
def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _minutes(n: float):
    from datetime import timedelta

    return timedelta(minutes=n)
