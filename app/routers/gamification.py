"""Hearts refill, leaderboard, and achievements endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database import get_db
from app.schemas import AchievementOut, HeartsRefillResponse, LeaderboardOut
from app.services import progress

router = APIRouter(prefix="/api", tags=["gamification"])


@router.post("/hearts/refill", response_model=HeartsRefillResponse)
def refill_hearts(use_gems: bool = False, db: Session = Depends(get_db)):
    """Mocked "practice / refill" — free by default, or spend gems if requested."""
    user = progress.get_current_user(db)
    if user.hearts >= user.max_hearts:
        return {"hearts": user.hearts, "gems": user.gems}

    cost = settings.heart_refill_gem_cost if use_gems else 0
    if use_gems and user.gems < cost:
        raise HTTPException(status_code=402, detail="Not enough gems")

    user = progress.refill_hearts(db, user, cost_gems=cost)
    return {"hearts": user.hearts, "gems": user.gems}


@router.get("/leaderboard", response_model=LeaderboardOut)
def get_leaderboard(db: Session = Depends(get_db)):
    user = progress.get_current_user(db)
    return progress.leaderboard(db, user)


@router.get("/achievements", response_model=list[AchievementOut])
def get_achievements(db: Session = Depends(get_db)):
    user = progress.get_current_user(db)
    return progress.list_achievements(db, user)
