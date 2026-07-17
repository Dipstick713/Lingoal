"""Application configuration.

All tunable values live here and can be overridden via environment variables
(loaded from a local ``.env`` file in development). Keeping gameplay constants
in one place makes the gamification rules easy to find and reason about.
"""
from __future__ import annotations

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # --- Storage ---------------------------------------------------------
    # Path to the SQLite file. On Render this points at the mounted disk.
    database_url: str = "sqlite:///./duolingo.db"

    # --- CORS ------------------------------------------------------------
    # Comma-separated list of allowed browser origins for the frontend.
    cors_origins: str = "http://localhost:3000"

    # --- Default learner -------------------------------------------------
    # The assignment allows a single, always-logged-in learner.
    default_username: str = "learner"

    # --- Gamification constants -----------------------------------------
    max_hearts: int = 5
    heart_regen_minutes: int = 30      # one heart regenerates every N minutes
    heart_refill_gem_cost: int = 350   # cost of a full refill in the shop
    crowns_per_skill: int = 5          # a skill is "gilded" at this many crowns
    default_daily_goal_xp: int = 50

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
