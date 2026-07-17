"""Learning path (skill tree) endpoint."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import PathOut
from app.services import progress

router = APIRouter(prefix="/api", tags=["path"])


@router.get("/path", response_model=PathOut)
def get_path(db: Session = Depends(get_db)):
    user = progress.get_current_user(db)
    return progress.build_path(db, user)
