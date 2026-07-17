"""Server-side answer grading for every exercise type.

The client never receives the stored answer; it submits its attempt and the
server decides correctness. Matching is intentionally lenient (case-,
punctuation-, and accent-insensitive) to mirror Duolingo's forgiving grading.
"""
from __future__ import annotations

import re
import unicodedata
from typing import Any

from app.models import Exercise, ExerciseType


def normalize(text: str) -> str:
    """Lowercase, strip accents/punctuation, and collapse whitespace."""
    text = unicodedata.normalize("NFKD", text)
    text = "".join(c for c in text if not unicodedata.combining(c))
    text = text.lower().strip()
    text = re.sub(r"[.,!?¿¡;:\"'()]", "", text)
    text = re.sub(r"\s+", " ", text)
    return text


def _accepted(exercise: Exercise) -> list[str]:
    return [str(a) for a in exercise.answer.get("accepted", [])]


def grade(exercise: Exercise, answer: Any) -> tuple[bool, Any]:
    """Return ``(is_correct, display_answer)`` for a submitted answer.

    ``display_answer`` is a human-readable "correct answer" the client shows in
    the feedback bar when the attempt is wrong.
    """
    etype = exercise.type

    if etype == ExerciseType.multiple_choice:
        correct = str(exercise.answer.get("correct", ""))
        submitted = _extract_text(answer)
        return normalize(submitted) == normalize(correct), correct

    if etype in (
        ExerciseType.translate,
        ExerciseType.fill_blank,
        ExerciseType.type_answer,
        ExerciseType.listen,
    ):
        accepted = _accepted(exercise)
        submitted = _extract_text(answer)
        is_ok = any(normalize(submitted) == normalize(a) for a in accepted)
        display = accepted[0] if accepted else ""
        return is_ok, display

    if etype == ExerciseType.match:
        # answer.pairs is a list of [left, right] correct couples.
        correct_pairs = {
            normalize(str(l)): normalize(str(r))
            for l, r in exercise.answer.get("pairs", [])
        }
        submitted_map = answer.get("matches", {}) if isinstance(answer, dict) else {}
        submitted_norm = {
            normalize(str(k)): normalize(str(v)) for k, v in submitted_map.items()
        }
        is_ok = submitted_norm == correct_pairs
        return is_ok, exercise.answer.get("pairs", [])

    return False, None


def _extract_text(answer: Any) -> str:
    """Accept either a raw string or ``{"text": ...}`` / ``{"id": ...}``."""
    if isinstance(answer, str):
        return answer
    if isinstance(answer, dict):
        return str(answer.get("text", answer.get("id", "")))
    return str(answer)
