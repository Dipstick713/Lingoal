"""Idempotent database seed.

Populates one Spanish (from English) course with two units, five skills, ten
lessons and a rich mix of all exercise types; a default learner that already
has some progress; a set of rival users for the leaderboard; and the
achievement catalog. Safe to run repeatedly — it no-ops if a course exists.
"""
from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

from sqlalchemy import select

from app.core.config import settings
from app.database import SessionLocal, engine, Base
from app.models import (
    Achievement,
    AchievementMetric,
    Course,
    DailyXp,
    Exercise,
    ExerciseType,
    Lesson,
    Skill,
    Unit,
    User,
    UserLessonProgress,
)

T = ExerciseType


# ---------------------------------------------------------------------------
# Exercise builders — small helpers keep the content below readable.
# ---------------------------------------------------------------------------
def mc(prompt, options, correct, hint=None):
    return dict(type=T.multiple_choice, prompt=prompt,
               payload={"options": options}, answer={"correct": correct}, hint=hint)


def translate(prompt, source, tokens, accepted, hint=None):
    return dict(type=T.translate, prompt=prompt,
               payload={"source": source, "tokens": tokens},
               answer={"accepted": accepted}, hint=hint)


def match(prompt, pairs, hint=None):
    return dict(type=T.match, prompt=prompt,
               payload={"pairs": [{"left": l, "right": r} for l, r in pairs]},
               answer={"pairs": [[l, r] for l, r in pairs]}, hint=hint)


def fill(prompt, sentence, options, accepted, hint=None):
    # Normalize word options into {id, text} so the client renders them the same
    # way it renders multiple-choice options.
    opts = [{"id": chr(97 + i), "text": t} for i, t in enumerate(options)]
    return dict(type=T.fill_blank, prompt=prompt,
               payload={"sentence": sentence, "options": opts},
               answer={"accepted": accepted}, hint=hint)


def type_answer(prompt, source, accepted, hint=None):
    return dict(type=T.type_answer, prompt=prompt,
               payload={"source": source}, answer={"accepted": accepted}, hint=hint)


def listen(prompt, tts, accepted, hint=None):
    return dict(type=T.listen, prompt=prompt,
               payload={"tts": tts}, answer={"accepted": accepted}, hint=hint)


# ---------------------------------------------------------------------------
# Course content
# ---------------------------------------------------------------------------
def _course_content() -> list[dict]:
    return [
        {
            "title": "Unit 1", "description": "Form basic phrases, greet people",
            "color": "#58cc02",
            "skills": [
                {
                    "title": "Basics", "icon": "🌟",
                    "description": "The very first Spanish words",
                    "lessons": [
                        [
                            mc("Which one is “the apple”?",
                               [{"id": "a", "text": "la manzana", "emoji": "🍎"},
                                {"id": "b", "text": "el agua", "emoji": "💧"},
                                {"id": "c", "text": "el pan", "emoji": "🍞"}],
                               "la manzana"),
                            mc("Select the correct translation of “water”",
                               [{"id": "a", "text": "leche"},
                                {"id": "b", "text": "agua"},
                                {"id": "c", "text": "vino"}],
                               "agua"),
                            translate("Translate this sentence",
                                      "I am a boy",
                                      ["yo", "soy", "un", "niño", "ella", "gato"],
                                      ["yo soy un niño"]),
                            match("Tap the matching pairs",
                                  [("apple", "manzana"), ("water", "agua"),
                                   ("bread", "pan"), ("milk", "leche")]),
                            type_answer("Write this in Spanish", "I am a girl",
                                        ["yo soy una niña", "soy una niña"]),
                        ],
                        [
                            fill("Fill in the blank", "Yo ___ agua",
                                 ["bebo", "como", "soy"], ["bebo"]),
                            translate("Translate this sentence",
                                      "The girl eats bread",
                                      ["la", "niña", "come", "pan", "bebe", "el"],
                                      ["la niña come pan"]),
                            mc("Which one is “milk”?",
                               [{"id": "a", "text": "leche", "emoji": "🥛"},
                                {"id": "b", "text": "manzana", "emoji": "🍎"},
                                {"id": "c", "text": "pan", "emoji": "🍞"}],
                               "leche"),
                            listen("Type what you hear", "agua", ["agua"]),
                            type_answer("Write this in Spanish", "I eat bread",
                                        ["yo como pan", "como pan"]),
                        ],
                    ],
                },
                {
                    "title": "Greetings", "icon": "👋",
                    "description": "Say hello and introduce yourself",
                    "lessons": [
                        [
                            mc("How do you say “Hello”?",
                               [{"id": "a", "text": "Adiós"},
                                {"id": "b", "text": "Hola"},
                                {"id": "c", "text": "Gracias"}],
                               "Hola"),
                            match("Tap the matching pairs",
                                  [("hello", "hola"), ("goodbye", "adiós"),
                                   ("thanks", "gracias"), ("please", "por favor")]),
                            translate("Translate this sentence",
                                      "Good morning",
                                      ["buenos", "días", "noches", "hola"],
                                      ["buenos dias", "buenos días"]),
                            type_answer("Write this in Spanish", "Thank you very much",
                                        ["muchas gracias"]),
                        ],
                        [
                            fill("Fill in the blank", "___ me llamo Ana",
                                 ["Hola", "Adiós", "Gracias"], ["hola"]),
                            listen("Type what you hear", "hola", ["hola"]),
                            translate("Translate this sentence",
                                      "My name is Maria",
                                      ["me", "llamo", "maria", "soy", "tú"],
                                      ["me llamo maria"]),
                            mc("How do you say “Goodbye”?",
                               [{"id": "a", "text": "Hola"},
                                {"id": "b", "text": "Adiós"},
                                {"id": "c", "text": "Buenas"}],
                               "Adiós"),
                        ],
                    ],
                },
                {
                    "title": "Food", "icon": "🍎",
                    "description": "Order food and drinks",
                    "lessons": [
                        [
                            match("Tap the matching pairs",
                                  [("coffee", "café"), ("tea", "té"),
                                   ("sugar", "azúcar"), ("egg", "huevo")]),
                            mc("Which one is “coffee”?",
                               [{"id": "a", "text": "café", "emoji": "☕"},
                                {"id": "b", "text": "té", "emoji": "🍵"},
                                {"id": "c", "text": "agua", "emoji": "💧"}],
                               "café"),
                            translate("Translate this sentence",
                                      "I want coffee",
                                      ["yo", "quiero", "café", "té", "como"],
                                      ["yo quiero cafe", "quiero cafe",
                                       "yo quiero café", "quiero café"]),
                            type_answer("Write this in Spanish", "The tea is hot",
                                        ["el te esta caliente", "el té está caliente"]),
                        ],
                        [
                            fill("Fill in the blank", "Quiero un ___ , por favor",
                                 ["café", "gato", "niño"], ["café", "cafe"]),
                            listen("Type what you hear", "café", ["café", "cafe"]),
                            translate("Translate this sentence",
                                      "She drinks tea",
                                      ["ella", "bebe", "té", "come", "yo"],
                                      ["ella bebe te", "ella bebe té"]),
                            mc("Which one is “egg”?",
                               [{"id": "a", "text": "huevo", "emoji": "🥚"},
                                {"id": "b", "text": "azúcar", "emoji": "🧂"},
                                {"id": "c", "text": "café", "emoji": "☕"}],
                               "huevo"),
                        ],
                    ],
                },
            ],
        },
        {
            "title": "Unit 2", "description": "Get around town, meet family",
            "color": "#1cb0f6",
            "skills": [
                {
                    "title": "Travel", "icon": "✈️",
                    "description": "Find your way around",
                    "lessons": [
                        [
                            match("Tap the matching pairs",
                                  [("city", "ciudad"), ("street", "calle"),
                                   ("hotel", "hotel"), ("map", "mapa")]),
                            mc("Which one is “the city”?",
                               [{"id": "a", "text": "la ciudad"},
                                {"id": "b", "text": "la calle"},
                                {"id": "c", "text": "el mapa"}],
                               "la ciudad"),
                            translate("Translate this sentence",
                                      "Where is the hotel?",
                                      ["dónde", "está", "el", "hotel", "la", "ciudad"],
                                      ["donde esta el hotel", "dónde está el hotel"]),
                            type_answer("Write this in Spanish", "I go to the city",
                                        ["yo voy a la ciudad", "voy a la ciudad"]),
                        ],
                        [
                            fill("Fill in the blank", "El ___ está en la calle",
                                 ["hotel", "café", "gato"], ["hotel"]),
                            listen("Type what you hear", "ciudad", ["ciudad"]),
                            translate("Translate this sentence",
                                      "The map is here",
                                      ["el", "mapa", "está", "aquí", "allí"],
                                      ["el mapa esta aqui", "el mapa está aquí"]),
                            mc("How do you say “street”?",
                               [{"id": "a", "text": "calle"},
                                {"id": "b", "text": "ciudad"},
                                {"id": "c", "text": "mapa"}],
                               "calle"),
                        ],
                    ],
                },
                {
                    "title": "Family", "icon": "👨‍👩‍👧",
                    "description": "Talk about your family",
                    "lessons": [
                        [
                            match("Tap the matching pairs",
                                  [("mother", "madre"), ("father", "padre"),
                                   ("sister", "hermana"), ("brother", "hermano")]),
                            mc("Which one is “mother”?",
                               [{"id": "a", "text": "madre"},
                                {"id": "b", "text": "padre"},
                                {"id": "c", "text": "hermano"}],
                               "madre"),
                            translate("Translate this sentence",
                                      "My father is here",
                                      ["mi", "padre", "está", "aquí", "madre"],
                                      ["mi padre esta aqui", "mi padre está aquí"]),
                            type_answer("Write this in Spanish", "I have a sister",
                                        ["yo tengo una hermana", "tengo una hermana"]),
                        ],
                        [
                            fill("Fill in the blank", "Mi ___ come pan",
                                 ["hermano", "ciudad", "café"], ["hermano"]),
                            listen("Type what you hear", "familia", ["familia"]),
                            translate("Translate this sentence",
                                      "The family drinks water",
                                      ["la", "familia", "bebe", "agua", "come"],
                                      ["la familia bebe agua"]),
                            mc("How do you say “brother”?",
                               [{"id": "a", "text": "hermano"},
                                {"id": "b", "text": "hermana"},
                                {"id": "c", "text": "padre"}],
                               "hermano"),
                        ],
                    ],
                },
            ],
        },
    ]


# ---------------------------------------------------------------------------
# Achievements catalog
# ---------------------------------------------------------------------------
def _achievements() -> list[dict]:
    M = AchievementMetric
    return [
        dict(code="first_lesson", title="Getting Started",
             description="Complete your first lesson", icon="🎯",
             metric=M.lessons, threshold=1, tier="bronze"),
        dict(code="five_lessons", title="On a Roll",
             description="Complete 5 lessons", icon="🎓",
             metric=M.lessons, threshold=5, tier="silver"),
        dict(code="ten_lessons", title="Scholar",
             description="Complete 10 lessons", icon="📚",
             metric=M.lessons, threshold=10, tier="gold"),
        dict(code="xp_100", title="Century",
             description="Earn 100 XP", icon="⚡",
             metric=M.xp, threshold=100, tier="bronze"),
        dict(code="xp_500", title="XP Machine",
             description="Earn 500 XP", icon="🔥",
             metric=M.xp, threshold=500, tier="gold"),
        dict(code="streak_3", title="Committed",
             description="Reach a 3 day streak", icon="📅",
             metric=M.streak, threshold=3, tier="bronze"),
        dict(code="streak_7", title="Week Warrior",
             description="Reach a 7 day streak", icon="🗓️",
             metric=M.streak, threshold=7, tier="gold"),
        dict(code="crowns_5", title="Crown Collector",
             description="Earn 5 crowns", icon="👑",
             metric=M.crowns, threshold=5, tier="silver"),
    ]


# ---------------------------------------------------------------------------
# Seed entry points
# ---------------------------------------------------------------------------
def seed_if_empty() -> None:
    """Create tables (if missing) and seed content once."""
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        if db.scalar(select(Course)) is not None:
            _ensure_default_user(db)
            return
        _seed_course(db)
        _seed_achievements(db)
        default_user = _ensure_default_user(db)
        _seed_rivals(db)
        _seed_default_progress(db, default_user)
        db.commit()


def _seed_course(db) -> Course:
    course = Course(
        code="es-from-en", title="Spanish",
        from_language="English", to_language="Spanish", flag_emoji="🇪🇸",
    )
    db.add(course)
    db.flush()
    for u_idx, unit_data in enumerate(_course_content()):
        unit = Unit(
            course_id=course.id, order_index=u_idx,
            title=unit_data["title"], description=unit_data["description"],
            color=unit_data["color"],
        )
        db.add(unit)
        db.flush()
        for s_idx, skill_data in enumerate(unit_data["skills"]):
            skill = Skill(
                unit_id=unit.id, order_index=s_idx,
                title=skill_data["title"], icon=skill_data["icon"],
                description=skill_data["description"],
            )
            db.add(skill)
            db.flush()
            for l_idx, exercises in enumerate(skill_data["lessons"]):
                lesson = Lesson(
                    skill_id=skill.id, order_index=l_idx,
                    title=f"Lesson {l_idx + 1}", xp_reward=10 + l_idx * 5,
                )
                db.add(lesson)
                db.flush()
                for e_idx, ex in enumerate(exercises):
                    db.add(Exercise(
                        lesson_id=lesson.id, order_index=e_idx,
                        type=ex["type"], prompt=ex["prompt"],
                        payload=ex["payload"], answer=ex["answer"], hint=ex.get("hint"),
                    ))
    db.flush()
    return course


def _seed_achievements(db) -> None:
    for ach in _achievements():
        db.add(Achievement(**ach))
    db.flush()


def _ensure_default_user(db) -> User:
    user = db.scalar(select(User).where(User.username == settings.default_username))
    if user is None:
        user = User(
            username=settings.default_username, display_name="You",
            avatar="🦉", gems=500, hearts=settings.max_hearts,
            max_hearts=settings.max_hearts, daily_goal_xp=settings.default_daily_goal_xp,
            hearts_updated_at=datetime.now(timezone.utc),
        )
        db.add(user)
        db.flush()
    return user


def _seed_rivals(db) -> None:
    rivals = [
        ("sofia", "Sofía", "🦊", 620), ("liam", "Liam", "🐧", 540),
        ("mia", "Mia", "🐼", 410), ("noah", "Noah", "🦁", 360),
        ("emma", "Emma", "🐨", 300), ("lucas", "Lucas", "🐵", 210),
        ("ava", "Ava", "🐰", 150), ("ethan", "Ethan", "🐢", 90),
    ]
    today = datetime.now(timezone.utc).date()
    week_start = today - timedelta(days=today.weekday())
    for username, name, avatar, weekly_xp in rivals:
        u = User(
            username=username, display_name=name, avatar=avatar,
            total_xp=weekly_xp * 3, gems=200, is_seeded_rival=True,
            streak_count=(weekly_xp // 100),
            hearts_updated_at=datetime.now(timezone.utc),
        )
        db.add(u)
        db.flush()
        # Spread this week's XP across a few days so weekly totals are realistic.
        remaining = weekly_xp
        for offset in range(min(5, today.weekday() + 1)):
            share = remaining // (5 - offset) if (5 - offset) else remaining
            db.add(DailyXp(user_id=u.id, day=week_start + timedelta(days=offset),
                           xp_earned=share))
            remaining -= share
    db.flush()


def _seed_default_progress(db, user: User) -> None:
    """Give the default learner a head start: Basics fully done, Greetings begun,
    plus a few days of streak history so the app feels lived-in."""
    course = db.scalar(select(Course))
    skills = [s for u in course.units for s in u.skills]

    # Complete both lessons of the first skill and the first lesson of the second.
    to_complete: list[Lesson] = []
    to_complete += skills[0].lessons              # Basics: both lessons
    to_complete.append(skills[1].lessons[0])      # Greetings: lesson 1

    total_xp = 0
    for lesson in to_complete:
        db.add(UserLessonProgress(
            user_id=user.id, lesson_id=lesson.id, completed=True,
            best_score=100, completed_at=datetime.now(timezone.utc),
        ))
        total_xp += lesson.xp_reward

    user.total_xp = total_xp
    user.streak_count = 4
    user.longest_streak = 6

    today = datetime.now(timezone.utc).date()
    user.last_active_date = today
    # Backfill four consecutive active days ending today.
    for offset in range(4):
        day = today - timedelta(days=offset)
        db.add(DailyXp(user_id=user.id, day=day,
                       xp_earned=total_xp if offset == 0 else 30))
    db.flush()

    # Reflect the head start in achievements and stored skill progress.
    from app.services import progress as progress_service

    progress_service._relock_unlock_all(db, user)
    progress_service._evaluate_achievements(db, user)
    db.flush()


if __name__ == "__main__":
    seed_if_empty()
    print("Seed complete.")
