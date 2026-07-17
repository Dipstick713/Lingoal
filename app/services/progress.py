"""Progress, gamification, and leaderboard orchestration.

This layer sits between the routers and the database. It applies the pure rules
from ``app.core.gamification`` to persisted state inside transactions so the
API stays thin and the mechanics stay testable.
"""
from __future__ import annotations

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core import clock, gamification
from app.core.config import settings
from app.models import (
    Achievement,
    Course,
    DailyXp,
    Exercise,
    Lesson,
    Skill,
    Unit,
    User,
    UserAchievement,
    UserLessonProgress,
    UserSkillProgress,
)


# ---------------------------------------------------------------------------
# User loading + derived stats
# ---------------------------------------------------------------------------
def get_current_user(db: Session) -> User:
    """Load the single default learner (assignment allows a fixed learner)."""
    user = db.scalar(
        select(User).where(User.username == settings.default_username)
    )
    if user is None:  # pragma: no cover - seed guarantees existence
        raise RuntimeError("Default learner missing — run the seed script.")
    return sync_hearts(db, user)


def sync_hearts(db: Session, user: User) -> User:
    """Apply lazy heart regeneration and persist if anything changed."""
    state = gamification.regenerate_hearts(
        user.hearts, user.hearts_updated_at, clock.now(), max_hearts=user.max_hearts
    )
    # Persist only when a whole heart was actually regenerated. (When full, the
    # rule harmlessly returns `now`, which we don't need to write every read.)
    if state.hearts != user.hearts:
        user.hearts = state.hearts
        user.hearts_updated_at = state.updated_at
        db.commit()
        db.refresh(user)
    return user


def today_xp(db: Session, user: User) -> int:
    row = db.scalar(
        select(DailyXp).where(
            DailyXp.user_id == user.id, DailyXp.day == clock.today()
        )
    )
    return row.xp_earned if row else 0


def serialize_user(db: Session, user: User) -> dict:
    """Build the UserOut payload including all computed fields."""
    level, into, needed = gamification.level_for_xp(user.total_xp)
    return {
        "id": user.id,
        "username": user.username,
        "display_name": user.display_name,
        "avatar": user.avatar,
        "total_xp": user.total_xp,
        "gems": user.gems,
        "hearts": user.hearts,
        "max_hearts": user.max_hearts,
        "streak_count": user.streak_count,
        "longest_streak": user.longest_streak,
        "daily_goal_xp": user.daily_goal_xp,
        "last_active_date": user.last_active_date,
        "level": level,
        "xp_into_level": into,
        "xp_for_next_level": needed,
        "today_xp": today_xp(db, user),
        "minutes_to_next_heart": gamification.minutes_until_next_heart(
            user.hearts, user.hearts_updated_at, clock.now()
        ),
        "streak_active_today": user.last_active_date == clock.today(),
    }


# ---------------------------------------------------------------------------
# Learning path
# ---------------------------------------------------------------------------
def build_path(db: Session, user: User) -> dict:
    """Assemble the full unit → skill → lesson tree with per-user state."""
    course = db.scalar(
        select(Course).options(
            selectinload(Course.units)
            .selectinload(Unit.skills)
            .selectinload(Skill.lessons)
        )
    )
    if course is None:  # pragma: no cover
        raise RuntimeError("No course seeded.")

    completed_lesson_ids = set(
        db.scalars(
            select(UserLessonProgress.lesson_id).where(
                UserLessonProgress.user_id == user.id,
                UserLessonProgress.completed.is_(True),
            )
        )
    )

    # Skills unlock strictly in order across the whole course. The first skill
    # is always open; each subsequent skill opens once the previous one has all
    # its lessons completed.
    units_out = []
    previous_completed = True  # first skill is always available
    for unit in course.units:
        skills_out = []
        for skill in unit.skills:
            total = len(skill.lessons)
            done = sum(1 for l in skill.lessons if l.id in completed_lesson_ids)
            unlocked = previous_completed
            skill_complete = total > 0 and done >= total
            crowns = gamification.crowns_for_lessons(done, total)

            if not unlocked:
                state = "locked"
            elif skill_complete:
                state = "legendary" if crowns >= settings.crowns_per_skill else "completed"
            elif done > 0:
                state = "started"
            else:
                state = "available"

            skills_out.append(
                {
                    "id": skill.id,
                    "order_index": skill.order_index,
                    "title": skill.title,
                    "icon": skill.icon,
                    "description": skill.description,
                    "state": state,
                    "crowns": crowns,
                    "max_crowns": min(total, settings.crowns_per_skill),
                    "total_lessons": total,
                    "completed_lessons": done,
                    "lessons": [
                        {
                            "id": l.id,
                            "order_index": l.order_index,
                            "title": l.title,
                            "xp_reward": l.xp_reward,
                            "completed": l.id in completed_lesson_ids,
                        }
                        for l in skill.lessons
                    ],
                }
            )
            previous_completed = skill_complete

        units_out.append(
            {
                "id": unit.id,
                "order_index": unit.order_index,
                "title": unit.title,
                "description": unit.description,
                "color": unit.color,
                "skills": skills_out,
            }
        )

    return {
        "course": {
            "id": course.id,
            "title": course.title,
            "from_language": course.from_language,
            "to_language": course.to_language,
            "flag_emoji": course.flag_emoji,
        },
        "units": units_out,
    }


def lesson_is_unlocked(db: Session, user: User, lesson: Lesson) -> bool:
    """A lesson is playable only if its owning skill is unlocked."""
    path = build_path(db, user)
    for unit in path["units"]:
        for skill in unit["skills"]:
            if skill["id"] == lesson.skill_id:
                return skill["state"] != "locked"
    return False


# ---------------------------------------------------------------------------
# Hearts
# ---------------------------------------------------------------------------
def spend_heart(db: Session, user: User) -> User:
    """Deduct one heart on a wrong answer (never below zero)."""
    if user.hearts > 0:
        # If we were at full hearts, start the regen clock now.
        if user.hearts == user.max_hearts:
            user.hearts_updated_at = clock.now()
        user.hearts -= 1
        db.commit()
        db.refresh(user)
    return user


def refill_hearts(db: Session, user: User, *, cost_gems: int = 0) -> User:
    user.hearts = user.max_hearts
    user.hearts_updated_at = clock.now()
    if cost_gems:
        user.gems = max(0, user.gems - cost_gems)
    db.commit()
    db.refresh(user)
    return user


# ---------------------------------------------------------------------------
# Lesson completion (the money transaction)
# ---------------------------------------------------------------------------
def complete_lesson(
    db: Session, user: User, lesson: Lesson, correct_count: int, total_count: int
) -> dict:
    """Award XP, update crowns/unlocks/streak/daily-xp/achievements atomically."""
    score = int(round(100 * correct_count / total_count)) if total_count else 0

    progress = db.scalar(
        select(UserLessonProgress).where(
            UserLessonProgress.user_id == user.id,
            UserLessonProgress.lesson_id == lesson.id,
        )
    )
    first_completion = progress is None or not progress.completed

    # XP: full reward on first completion, a reduced practice reward on replays.
    xp_earned = lesson.xp_reward if first_completion else max(5, lesson.xp_reward // 2)

    if progress is None:
        progress = UserLessonProgress(
            user_id=user.id, lesson_id=lesson.id, best_score=0
        )
        db.add(progress)
    progress.completed = True
    progress.best_score = max(progress.best_score or 0, score)
    progress.completed_at = clock.now()

    user.total_xp += xp_earned
    _add_daily_xp(db, user, xp_earned)
    _apply_streak(user)

    # Flush so the just-completed lesson is visible to the count queries below
    # (the session uses autoflush=False).
    db.flush()

    crowns_earned, skill_completed, unlocked_ids = _recompute_skill(db, user, lesson)
    new_achievements = _evaluate_achievements(db, user)

    db.commit()
    db.refresh(user)

    return {
        "xp_earned": xp_earned,
        "total_xp": user.total_xp,
        "crowns_earned": crowns_earned,
        "lesson_first_completion": first_completion,
        "skill_completed": skill_completed,
        "unlocked_skill_ids": unlocked_ids,
        "new_achievements": new_achievements,
    }


def _add_daily_xp(db: Session, user: User, xp: int) -> None:
    day = clock.today()
    row = db.scalar(
        select(DailyXp).where(DailyXp.user_id == user.id, DailyXp.day == day)
    )
    if row is None:
        row = DailyXp(user_id=user.id, day=day, xp_earned=0)
        db.add(row)
    row.xp_earned += xp


def _apply_streak(user: User) -> None:
    state = gamification.apply_streak(
        user.streak_count, user.longest_streak, user.last_active_date, clock.today()
    )
    user.streak_count = state.streak
    user.longest_streak = state.longest
    user.last_active_date = state.last_active


def _recompute_skill(
    db: Session, user: User, lesson: Lesson
) -> tuple[int, bool, list[int]]:
    """Update the crown count for the lesson's skill and re-derive which skills
    are unlocked. Returns (crowns_now, skill_completed, newly_unlocked_ids)."""
    skill = db.get(Skill, lesson.skill_id)
    total = len(skill.lessons)
    done_count = (
        db.query(UserLessonProgress)
        .join(Lesson, Lesson.id == UserLessonProgress.lesson_id)
        .filter(
            UserLessonProgress.user_id == user.id,
            UserLessonProgress.completed.is_(True),
            Lesson.skill_id == skill.id,
        )
        .count()
    )

    crowns = gamification.crowns_for_lessons(done_count, total)
    sp = _get_or_create_skill_progress(db, user, skill.id)
    sp.crowns = crowns
    sp.unlocked = True
    skill_completed = total > 0 and done_count >= total

    unlocked_ids = _relock_unlock_all(db, user)
    return crowns, skill_completed, unlocked_ids


def _get_or_create_skill_progress(
    db: Session, user: User, skill_id: int
) -> UserSkillProgress:
    sp = db.scalar(
        select(UserSkillProgress).where(
            UserSkillProgress.user_id == user.id,
            UserSkillProgress.skill_id == skill_id,
        )
    )
    if sp is None:
        sp = UserSkillProgress(user_id=user.id, skill_id=skill_id)
        db.add(sp)
        db.flush()
    return sp


def _relock_unlock_all(db: Session, user: User) -> list[int]:
    """Walk skills in course order, mark unlock state, and return skills that
    transitioned from locked → unlocked in this pass."""
    skills = list(
        db.scalars(
            select(Skill).join(Unit, Unit.id == Skill.unit_id).order_by(
                Unit.order_index, Skill.order_index
            )
        )
    )
    completed_lesson_ids = set(
        db.scalars(
            select(UserLessonProgress.lesson_id).where(
                UserLessonProgress.user_id == user.id,
                UserLessonProgress.completed.is_(True),
            )
        )
    )

    newly_unlocked: list[int] = []
    previous_completed = True
    for skill in skills:
        sp = _get_or_create_skill_progress(db, user, skill.id)
        was_unlocked = sp.unlocked
        sp.unlocked = previous_completed
        if sp.unlocked and not was_unlocked:
            newly_unlocked.append(skill.id)
        total = len(skill.lessons)
        done = sum(1 for l in skill.lessons if l.id in completed_lesson_ids)
        sp.crowns = gamification.crowns_for_lessons(done, total)
        previous_completed = total > 0 and done >= total
    return newly_unlocked


# ---------------------------------------------------------------------------
# Achievements
# ---------------------------------------------------------------------------
def _metric_value(db: Session, user: User, metric: str) -> int:
    if metric == "xp":
        return user.total_xp
    if metric == "streak":
        return user.longest_streak
    if metric == "lessons":
        return db.query(UserLessonProgress).filter(
            UserLessonProgress.user_id == user.id,
            UserLessonProgress.completed.is_(True),
        ).count()
    if metric == "crowns":
        return sum(
            sp.crowns
            for sp in db.scalars(
                select(UserSkillProgress).where(UserSkillProgress.user_id == user.id)
            )
        )
    return 0


def _evaluate_achievements(db: Session, user: User) -> list[dict]:
    """Update progress on every achievement and return any newly unlocked."""
    achievements = list(db.scalars(select(Achievement)))
    existing = {
        ua.achievement_id: ua
        for ua in db.scalars(
            select(UserAchievement).where(UserAchievement.user_id == user.id)
        )
    }
    newly: list[dict] = []
    for ach in achievements:
        value = _metric_value(db, user, ach.metric.value)
        ua = existing.get(ach.id)
        if ua is None:
            ua = UserAchievement(user_id=user.id, achievement_id=ach.id, progress=0)
            db.add(ua)
        ua.progress = value
        if ua.unlocked_at is None and value >= ach.threshold:
            ua.unlocked_at = clock.now()
            newly.append(
                {
                    "code": ach.code,
                    "title": ach.title,
                    "description": ach.description,
                    "icon": ach.icon,
                    "tier": ach.tier,
                    "metric": ach.metric.value,
                    "threshold": ach.threshold,
                    "progress": value,
                    "unlocked": True,
                    "unlocked_at": ua.unlocked_at,
                }
            )
    return newly


def list_achievements(db: Session, user: User) -> list[dict]:
    achievements = list(db.scalars(select(Achievement).order_by(Achievement.threshold)))
    existing = {
        ua.achievement_id: ua
        for ua in db.scalars(
            select(UserAchievement).where(UserAchievement.user_id == user.id)
        )
    }
    out = []
    for ach in achievements:
        ua = existing.get(ach.id)
        progress = ua.progress if ua else _metric_value(db, user, ach.metric.value)
        out.append(
            {
                "code": ach.code,
                "title": ach.title,
                "description": ach.description,
                "icon": ach.icon,
                "tier": ach.tier,
                "metric": ach.metric.value,
                "threshold": ach.threshold,
                "progress": min(progress, ach.threshold),
                "unlocked": bool(ua and ua.unlocked_at),
                "unlocked_at": ua.unlocked_at if ua else None,
            }
        )
    return out


# ---------------------------------------------------------------------------
# Leaderboard
# ---------------------------------------------------------------------------
def leaderboard(db: Session, user: User) -> dict:
    """Rank all users by XP earned in the current (Mon–Sun) week."""
    week_start = clock.today() - timedelta(days=clock.today().weekday())
    users = list(db.scalars(select(User)))
    rows = []
    for u in users:
        weekly_xp = sum(
            r.xp_earned
            for r in db.scalars(
                select(DailyXp).where(
                    DailyXp.user_id == u.id, DailyXp.day >= week_start
                )
            )
        )
        rows.append((u, weekly_xp))

    rows.sort(key=lambda r: r[1], reverse=True)
    entries = [
        {
            "rank": i + 1,
            "user_id": u.id,
            "display_name": u.display_name,
            "avatar": u.avatar,
            "weekly_xp": xp,
            "is_current_user": u.id == user.id,
        }
        for i, (u, xp) in enumerate(rows)
    ]
    return {"league": "Emerald League", "entries": entries}
