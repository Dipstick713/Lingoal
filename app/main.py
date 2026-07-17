"""FastAPI application entry point."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database import Base, engine
from app.routers import gamification, lessons, path, users
from app.seed import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables and seed on first boot (idempotent) so the deployed app is
    # immediately usable without a manual migration step.
    Base.metadata.create_all(bind=engine)
    seed_if_empty()
    yield


app = FastAPI(
    title="Lingoal API",
    description="Backend for a Duolingo-style language learning web app.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users.router)
app.include_router(path.router)
app.include_router(lessons.router)
app.include_router(gamification.router)


@app.get("/", tags=["health"])
def health():
    return {"status": "ok", "service": "lingoal-api"}
