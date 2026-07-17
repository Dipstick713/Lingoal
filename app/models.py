"""SQLAlchemy ORM models — the full database schema.

Content hierarchy:      Course → Unit → Skill → Lesson → Exercise
Per-user progress:      UserLessonProgress, UserSkillProgress, DailyXp
Gamification catalog:   Achievement / UserAchievement

Design notes
------------
* Exercise content is polymorphic across five interaction types, so the
  variable parts (options, pairs, tokens, blanks) live in a JSON ``payload``
  while the gradable answer lives in a separate JSON ``answer`` column. This
  keeps the relational schema stable while supporting rich exercise shapes.
* Progress is stored (not purely derived) so the learning-path endpoint stays a
  couple of cheap queries instead of recomputing the whole tree every request.
"""
from __future__ import annotations

import enum
from datetime import date, datetime, timezone

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ExerciseType(str, enum.Enum):
    """The five required interactive exercise types (+ optional audio listen)."""

    multiple_choice = "multiple_choice"
    translate = "translate"          # tap-the-words / word bank
    match = "match"                  # match pairs
    fill_blank = "fill_blank"
    type_answer = "type_answer"
    listen = "listen"                # audio → type (bonus)


# ---------------------------------------------------------------------------
# Content hierarchy
# ---------------------------------------------------------------------------
class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String, unique=True)     # e.g. "es-from-en"
    title: Mapped[str] = mapped_column(String)                 # "Spanish"
    from_language: Mapped[str] = mapped_column(String)         # "English"
    to_language: Mapped[str] = mapped_column(String)           # "Spanish"
    flag_emoji: Mapped[str] = mapped_column(String, default="🇪🇸")

    units: Mapped[list["Unit"]] = relationship(
        back_populates="course", order_by="Unit.order_index", cascade="all, delete-orphan"
    )


class Unit(Base):
    __tablename__ = "units"

    id: Mapped[int] = mapped_column(primary_key=True)
    course_id: Mapped[int] = mapped_column(ForeignKey("courses.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String)                 # "Unit 1"
    description: Mapped[str] = mapped_column(String)           # "Order food, describe people"
    color: Mapped[str] = mapped_column(String, default="#58cc02")  # unit theme color

    course: Mapped[Course] = relationship(back_populates="units")
    skills: Mapped[list["Skill"]] = relationship(
        back_populates="unit", order_by="Skill.order_index", cascade="all, delete-orphan"
    )


class Skill(Base):
    __tablename__ = "skills"

    id: Mapped[int] = mapped_column(primary_key=True)
    unit_id: Mapped[int] = mapped_column(ForeignKey("units.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String)                 # "Basics"
    icon: Mapped[str] = mapped_column(String, default="⭐")     # emoji shown on the node
    description: Mapped[str] = mapped_column(String, default="")

    unit: Mapped[Unit] = relationship(back_populates="skills")
    lessons: Mapped[list["Lesson"]] = relationship(
        back_populates="skill", order_by="Lesson.order_index", cascade="all, delete-orphan"
    )


class Lesson(Base):
    __tablename__ = "lessons"

    id: Mapped[int] = mapped_column(primary_key=True)
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String, default="")
    xp_reward: Mapped[int] = mapped_column(Integer, default=10)

    skill: Mapped[Skill] = relationship(back_populates="lessons")
    exercises: Mapped[list["Exercise"]] = relationship(
        back_populates="lesson", order_by="Exercise.order_index", cascade="all, delete-orphan"
    )


class Exercise(Base):
    __tablename__ = "exercises"

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id"))
    order_index: Mapped[int] = mapped_column(Integer)
    type: Mapped[ExerciseType] = mapped_column(Enum(ExerciseType))
    prompt: Mapped[str] = mapped_column(String)               # instruction shown to the learner
    # Type-specific content the client renders (options, tokens, pairs, sentence…).
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    # Gradable answer, kept server-side and stripped from lesson responses.
    answer: Mapped[dict] = mapped_column(JSON, default=dict)
    hint: Mapped[str | None] = mapped_column(String, nullable=True)

    lesson: Mapped[Lesson] = relationship(back_populates="exercises")


# ---------------------------------------------------------------------------
# Learner + progress
# ---------------------------------------------------------------------------
class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    username: Mapped[str] = mapped_column(String, unique=True)
    display_name: Mapped[str] = mapped_column(String)
    avatar: Mapped[str] = mapped_column(String, default="🦉")   # emoji avatar

    total_xp: Mapped[int] = mapped_column(Integer, default=0)
    gems: Mapped[int] = mapped_column(Integer, default=500)

    hearts: Mapped[int] = mapped_column(Integer, default=5)
    max_hearts: Mapped[int] = mapped_column(Integer, default=5)
    # Timestamp the heart count was last authoritative; used for lazy regen.
    hearts_updated_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)

    streak_count: Mapped[int] = mapped_column(Integer, default=0)
    longest_streak: Mapped[int] = mapped_column(Integer, default=0)
    last_active_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    daily_goal_xp: Mapped[int] = mapped_column(Integer, default=50)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=_utcnow)

    # True only for the seeded competitors that populate the leaderboard.
    is_seeded_rival: Mapped[bool] = mapped_column(Boolean, default=False)

    lesson_progress: Mapped[list["UserLessonProgress"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    skill_progress: Mapped[list["UserSkillProgress"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    daily_xp: Mapped[list["DailyXp"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    achievements: Mapped[list["UserAchievement"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )


class UserLessonProgress(Base):
    __tablename__ = "user_lesson_progress"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_user_lesson"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id"))
    completed: Mapped[bool] = mapped_column(Boolean, default=False)
    best_score: Mapped[int] = mapped_column(Integer, default=0)   # % correct, 0-100
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    user: Mapped[User] = relationship(back_populates="lesson_progress")
    lesson: Mapped[Lesson] = relationship()


class UserSkillProgress(Base):
    __tablename__ = "user_skill_progress"
    __table_args__ = (UniqueConstraint("user_id", "skill_id", name="uq_user_skill"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    skill_id: Mapped[int] = mapped_column(ForeignKey("skills.id"))
    crowns: Mapped[int] = mapped_column(Integer, default=0)
    unlocked: Mapped[bool] = mapped_column(Boolean, default=False)

    user: Mapped[User] = relationship(back_populates="skill_progress")
    skill: Mapped[Skill] = relationship()


class DailyXp(Base):
    """One row per user per active day — powers streaks, the daily goal ring,
    and the weekly leaderboard."""

    __tablename__ = "daily_xp"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_user_day"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    day: Mapped[date] = mapped_column(Date)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0)

    user: Mapped[User] = relationship(back_populates="daily_xp")


# ---------------------------------------------------------------------------
# Achievements
# ---------------------------------------------------------------------------
class AchievementMetric(str, enum.Enum):
    xp = "xp"
    streak = "streak"
    lessons = "lessons"
    crowns = "crowns"


class Achievement(Base):
    __tablename__ = "achievements"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String, unique=True)
    title: Mapped[str] = mapped_column(String)
    description: Mapped[str] = mapped_column(String)
    icon: Mapped[str] = mapped_column(String, default="🏆")
    metric: Mapped[AchievementMetric] = mapped_column(Enum(AchievementMetric))
    threshold: Mapped[int] = mapped_column(Integer)              # value needed to unlock
    tier: Mapped[str] = mapped_column(String, default="bronze")  # bronze/silver/gold


class UserAchievement(Base):
    __tablename__ = "user_achievements"
    __table_args__ = (
        UniqueConstraint("user_id", "achievement_id", name="uq_user_achievement"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    achievement_id: Mapped[int] = mapped_column(ForeignKey("achievements.id"))
    progress: Mapped[int] = mapped_column(Integer, default=0)
    unlocked_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    user: Mapped[User] = relationship(back_populates="achievements")
    achievement: Mapped[Achievement] = relationship()
