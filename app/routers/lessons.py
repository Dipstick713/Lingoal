"""Lesson player endpoints: fetch a lesson, check an answer, complete a lesson."""
from __future__ import annotations

import random

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import Exercise, ExerciseType, Lesson
from app.schemas import (
    CheckRequest,
    CheckResponse,
    CompleteRequest,
    CompleteResponse,
    LessonOut,
)
from app.services import grading, progress

router = APIRouter(prefix="/api", tags=["lesson"])


def _public_payload(exercise: Exercise) -> dict:
    """Return the exercise payload safe to expose to the client.

    For ``match`` we never send the correct left→right pairing. Instead we split
    the pairs into two independently shuffled columns so the mapping stays
    server-side and grading remains authoritative.
    """
    if exercise.type == ExerciseType.match:
        pairs = exercise.payload.get("pairs", [])
        left = [p["left"] for p in pairs]
        right = [p["right"] for p in pairs]
        random.shuffle(left)
        random.shuffle(right)
        return {"left": left, "right": right}
    return exercise.payload


@router.get("/lessons/{lesson_id}", response_model=LessonOut)
def get_lesson(lesson_id: int, db: Session = Depends(get_db)):
    lesson = db.scalar(
        select(Lesson)
        .where(Lesson.id == lesson_id)
        .options(selectinload(Lesson.exercises))
    )
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")

    user = progress.get_current_user(db)
    if not progress.lesson_is_unlocked(db, user, lesson):
        raise HTTPException(status_code=403, detail="Lesson is locked")

    return {
        "id": lesson.id,
        "skill_id": lesson.skill_id,
        "title": lesson.title,
        "xp_reward": lesson.xp_reward,
        # Answers are intentionally omitted from the payload sent to the client.
        "exercises": [
            {
                "id": ex.id,
                "order_index": ex.order_index,
                "type": ex.type,
                "prompt": ex.prompt,
                "payload": _public_payload(ex),
                "hint": ex.hint,
            }
            for ex in lesson.exercises
        ],
    }


@router.post("/exercises/{exercise_id}/check", response_model=CheckResponse)
def check_answer(
    exercise_id: int, body: CheckRequest, db: Session = Depends(get_db)
):
    exercise = db.get(Exercise, exercise_id)
    if exercise is None:
        raise HTTPException(status_code=404, detail="Exercise not found")

    user = progress.get_current_user(db)
    if user.hearts <= 0:
        raise HTTPException(status_code=409, detail="Out of hearts")

    correct, correct_answer = grading.grade(exercise, body.answer)
    if not correct:
        user = progress.spend_heart(db, user)

    return {
        "correct": correct,
        "correct_answer": correct_answer,
        "hearts": user.hearts,
        "out_of_hearts": user.hearts <= 0,
    }


@router.post("/lessons/{lesson_id}/complete", response_model=CompleteResponse)
def complete_lesson(
    lesson_id: int, body: CompleteRequest, db: Session = Depends(get_db)
):
    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")

    user = progress.get_current_user(db)
    reward = progress.complete_lesson(
        db, user, lesson, body.correct_count, body.total_count
    )
    return {"reward": reward, "user": progress.serialize_user(db, user)}
