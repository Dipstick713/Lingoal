"""User profile, settings, and the dev date-simulation endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core import clock
from app.database import get_db
from app.schemas import SetDateRequest, UpdateSettings, UserOut
from app.services import progress

router = APIRouter(prefix="/api", tags=["user"])


@router.get("/me", response_model=UserOut)
def get_me(db: Session = Depends(get_db)):
    user = progress.get_current_user(db)
    return progress.serialize_user(db, user)


@router.patch("/me", response_model=UserOut)
def update_me(body: UpdateSettings, db: Session = Depends(get_db)):
    user = progress.get_current_user(db)
    if body.display_name is not None:
        user.display_name = body.display_name
    if body.avatar is not None:
        user.avatar = body.avatar
    if body.daily_goal_xp is not None:
        user.daily_goal_xp = max(10, min(500, body.daily_goal_xp))
    db.commit()
    db.refresh(user)
    return progress.serialize_user(db, user)


@router.post("/dev/set-date", response_model=UserOut)
def set_simulated_date(body: SetDateRequest, db: Session = Depends(get_db)):
    """Testing aid: pin the app's notion of "today" to exercise streak logic.

    POST ``{"date": "2026-07-20"}`` to jump forward; ``{"date": null}`` clears it.
    """
    clock.set_simulated_today(body.simulated_date)
    user = progress.get_current_user(db)
    return progress.serialize_user(db, user)
