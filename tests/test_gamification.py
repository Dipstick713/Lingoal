"""Unit tests for the pure gamification rules.

These need no database — they pin down the streak, hearts-regen, crown, and
level mechanics so refactors can't silently change the game feel.
"""
from datetime import date, datetime, timedelta, timezone

from app.core import gamification as g


UTC = timezone.utc


# --- Streak -----------------------------------------------------------------
def test_streak_first_activity():
    s = g.apply_streak(0, 0, None, date(2026, 7, 17))
    assert s.streak == 1 and s.longest == 1


def test_streak_same_day_no_change():
    s = g.apply_streak(4, 6, date(2026, 7, 17), date(2026, 7, 17))
    assert s.streak == 4 and s.longest == 6


def test_streak_next_day_increments():
    s = g.apply_streak(4, 6, date(2026, 7, 17), date(2026, 7, 18))
    assert s.streak == 5 and s.longest == 6


def test_streak_next_day_sets_new_longest():
    s = g.apply_streak(6, 6, date(2026, 7, 17), date(2026, 7, 18))
    assert s.streak == 7 and s.longest == 7


def test_streak_gap_resets_to_one():
    s = g.apply_streak(10, 10, date(2026, 7, 17), date(2026, 7, 25))
    assert s.streak == 1 and s.longest == 10


def test_is_streak_broken():
    assert g.is_streak_broken(date(2026, 7, 15), date(2026, 7, 17)) is True
    assert g.is_streak_broken(date(2026, 7, 16), date(2026, 7, 17)) is False
    assert g.is_streak_broken(None, date(2026, 7, 17)) is True


# --- Hearts -----------------------------------------------------------------
def test_hearts_regen_grants_whole_hearts():
    updated = datetime(2026, 7, 17, 12, 0, tzinfo=UTC)
    now = updated + timedelta(minutes=65)  # 2 * 30min = 2 hearts, 5 min remainder
    state = g.regenerate_hearts(1, updated, now, max_hearts=5, regen_minutes=30)
    assert state.hearts == 3
    # remainder preserved: clock advanced by exactly 60 minutes, not 65
    assert state.updated_at == updated + timedelta(minutes=60)


def test_hearts_regen_caps_at_max_and_resets_clock():
    updated = datetime(2026, 7, 17, 12, 0, tzinfo=UTC)
    now = updated + timedelta(hours=10)
    state = g.regenerate_hearts(4, updated, now, max_hearts=5, regen_minutes=30)
    assert state.hearts == 5
    assert state.updated_at == now


def test_hearts_no_regen_before_interval():
    updated = datetime(2026, 7, 17, 12, 0, tzinfo=UTC)
    now = updated + timedelta(minutes=10)
    state = g.regenerate_hearts(2, updated, now, max_hearts=5, regen_minutes=30)
    assert state.hearts == 2


def test_minutes_until_next_heart():
    updated = datetime(2026, 7, 17, 12, 0, tzinfo=UTC)
    now = updated + timedelta(minutes=10)
    assert g.minutes_until_next_heart(2, updated, now) == 20


# --- Crowns -----------------------------------------------------------------
def test_crowns_capped_by_lessons_and_ceiling():
    assert g.crowns_for_lessons(0, 2) == 0
    assert g.crowns_for_lessons(1, 2) == 1
    assert g.crowns_for_lessons(2, 2) == 2
    assert g.crowns_for_lessons(9, 2) == 2   # can't exceed lesson count
    assert g.crowns_for_lessons(9, 20) == 5  # can't exceed crown ceiling (5)


# --- Levels -----------------------------------------------------------------
def test_level_for_xp():
    level, into, needed = g.level_for_xp(0)
    assert level == 1 and into == 0 and needed == 60

    level, into, needed = g.level_for_xp(80)
    assert level == 2 and into == 20 and needed == 90  # 150 - 60


def test_level_beyond_ladder_flat_cost():
    level, into, needed = g.level_for_xp(5000)
    assert level == 11 and needed == 2000
