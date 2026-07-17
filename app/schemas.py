"""Pydantic v2 request/response schemas — the API contract.

These are deliberately separate from the ORM models so the wire format is
explicit and gradable answers never leak to the client.
"""
from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models import ExerciseType

# ---------------------------------------------------------------------------
# User / stats
# ---------------------------------------------------------------------------
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    display_name: str
    avatar: str
    total_xp: int
    gems: int
    hearts: int
    max_hearts: int
    streak_count: int
    longest_streak: int
    daily_goal_xp: int
    last_active_date: date | None

    # Derived / computed fields added by the router.
    level: int
    xp_into_level: int
    xp_for_next_level: int
    today_xp: int
    minutes_to_next_heart: int
    streak_active_today: bool


class UpdateSettings(BaseModel):
    display_name: str | None = None
    daily_goal_xp: int | None = None
    avatar: str | None = None


# ---------------------------------------------------------------------------
# Learning path
# ---------------------------------------------------------------------------
SkillState = Literal["locked", "available", "started", "completed", "legendary"]


class LessonNode(BaseModel):
    id: int
    order_index: int
    title: str
    xp_reward: int
    completed: bool


class SkillNode(BaseModel):
    id: int
    order_index: int
    title: str
    icon: str
    description: str
    state: SkillState
    crowns: int
    max_crowns: int
    total_lessons: int
    completed_lessons: int
    lessons: list[LessonNode]


class UnitNode(BaseModel):
    id: int
    order_index: int
    title: str
    description: str
    color: str
    skills: list[SkillNode]


class CourseHeader(BaseModel):
    id: int
    title: str
    from_language: str
    to_language: str
    flag_emoji: str


class PathOut(BaseModel):
    course: CourseHeader
    units: list[UnitNode]


# ---------------------------------------------------------------------------
# Lesson player
# ---------------------------------------------------------------------------
class ExerciseOut(BaseModel):
    """Exercise as sent to the client — the ``answer`` column is never included."""

    id: int
    order_index: int
    type: ExerciseType
    prompt: str
    payload: dict[str, Any]
    hint: str | None


class LessonOut(BaseModel):
    id: int
    skill_id: int
    title: str
    xp_reward: int
    exercises: list[ExerciseOut]


class CheckRequest(BaseModel):
    answer: Any  # shape depends on exercise type; validated server-side


class CheckResponse(BaseModel):
    correct: bool
    correct_answer: Any
    hearts: int
    out_of_hearts: bool


class CompleteRequest(BaseModel):
    correct_count: int
    total_count: int


class RewardOut(BaseModel):
    xp_earned: int
    total_xp: int
    crowns_earned: int
    lesson_first_completion: bool
    skill_completed: bool
    unlocked_skill_ids: list[int]
    new_achievements: list["AchievementOut"]


class CompleteResponse(BaseModel):
    reward: RewardOut
    user: UserOut


# ---------------------------------------------------------------------------
# Leaderboard / achievements
# ---------------------------------------------------------------------------
class LeaderboardEntry(BaseModel):
    rank: int
    user_id: int
    display_name: str
    avatar: str
    weekly_xp: int
    is_current_user: bool


class LeaderboardOut(BaseModel):
    league: str
    entries: list[LeaderboardEntry]


class AchievementOut(BaseModel):
    code: str
    title: str
    description: str
    icon: str
    tier: str
    metric: str
    threshold: int
    progress: int
    unlocked: bool
    unlocked_at: datetime | None


class HeartsRefillResponse(BaseModel):
    hearts: int
    gems: int


class SetDateRequest(BaseModel):
    """Dev helper for testable day/streak logic."""

    model_config = ConfigDict(populate_by_name=True)

    # Named ``simulated_date`` to avoid shadowing the ``date`` type in the
    # annotation (a Python 3.14 evaluation gotcha); accepts JSON key "date".
    simulated_date: date | None = Field(default=None, alias="date")
