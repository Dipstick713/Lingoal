# 🦉 Lingoal — a Duolingo-style language learning web app

A functional, visually faithful clone of Duolingo. Move through a skill tree,
play lessons made of five interactive exercise types, earn XP, keep a streak,
lose and regain hearts, climb a leaderboard, and unlock achievements — all
persisted per learner behind a clean FastAPI backend.

> **Course content is seeded** (one Spanish-from-English course). The focus is
> the lesson loop and the gamification mechanics, exactly as the brief asks.

---

## Table of contents
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Quick start](#quick-start)
- [Architecture overview](#architecture-overview)
- [Database schema](#database-schema)
- [API overview](#api-overview)
- [Gamification rules](#gamification-rules)
- [Feature checklist](#feature-checklist)
- [Testing](#testing)
- [Deployment](#deployment)
- [Assumptions](#assumptions)

---

## Tech stack

| Layer     | Choice                                                                 |
| --------- | ---------------------------------------------------------------------- |
| Frontend  | **Next.js 16** (App Router) · TypeScript · Tailwind CSS v4             |
| State     | TanStack Query (server state) · Zustand (toasts/UI) · Framer Motion    |
| Backend   | **FastAPI** · SQLAlchemy 2.0 · Pydantic v2 · Uvicorn                   |
| Database  | **SQLite** locally · **Postgres** in production (identical models)     |
| Tests     | Pytest (pure gamification rules)                                        |

---

## Repository structure

The backend lives in the **repository root**; the frontend lives in **`frontend/`**.

```
Lingoal/
├── app/                     # FastAPI backend
│   ├── main.py              # app entry: CORS, routers, startup seed
│   ├── database.py          # engine, session, Base, get_db dependency
│   ├── models.py            # SQLAlchemy models (the whole schema)
│   ├── schemas.py           # Pydantic request/response contracts
│   ├── seed.py              # idempotent content + learner + rivals seed
│   ├── core/
│   │   ├── config.py        # env-driven settings & gameplay constants
│   │   ├── clock.py         # overridable "today" for testable streaks
│   │   └── gamification.py  # PURE rules: streak, hearts, crowns, levels
│   ├── routers/             # users, path, lessons, gamification
│   └── services/
│       ├── progress.py      # path building + lesson-completion transaction
│       └── grading.py       # server-authoritative answer checking
├── tests/                   # pytest unit tests for gamification rules
├── requirements.txt
├── render.yaml              # Render blueprint (backend + persistent disk)
├── run.sh                   # one-command local backend boot
└── frontend/                # Next.js app
    ├── app/                 # routes: (main)/ path·profile·leaderboard·shop·settings, lesson/[id]
    ├── components/          # TopBar, Nav, PathNode, LessonPlayer, exercises/*, modals/*
    └── lib/                 # api client, query hooks, types, theme, tts, toast
```

> **Note on layout:** the brief suggests a `backend/` folder, but per the
> project's requested structure the backend sits at the repo root and only the
> frontend is nested in `frontend/`.

---

## Quick start

**Prerequisites:** Python 3.11+ and Node.js 20.9+.

### 1. Backend (repo root)

```bash
./run.sh                 # creates .venv, installs deps, seeds DB, runs API
# API → http://localhost:8000   ·   interactive docs → http://localhost:8000/docs
```

<details>
<summary>Manual steps (if you prefer)</summary>

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed        # create + seed duolingo.db
uvicorn app.main:app --reload
```
</details>

### 2. Frontend (`frontend/`)

```bash
cd frontend
npm install
cp .env.local.example .env.local      # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
# App → http://localhost:3000
```

The database ships seeded, so the app is immediately usable: the default learner
already has Unit 1 partly completed, a 4-day streak, XP, and unlocked
achievements.

---

## Architecture overview

**Server-authoritative gameplay.** The client never grades itself. Every answer
is submitted to `POST /api/exercises/{id}/check`, which grades it, deducts a
heart on a miss, and returns the result. Completing a lesson calls
`POST /api/lessons/{id}/complete`, a single transaction that awards XP, updates
crowns and skill unlocks, advances the streak, records daily XP, and evaluates
achievements. This keeps the frontend a pure view of trusted state.

**Separation of concerns.**
- `routers/` are thin HTTP adapters (validation + status codes only).
- `services/progress.py` owns stateful orchestration inside DB transactions.
- `services/grading.py` owns answer checking (lenient: case/accent/punctuation
  insensitive, multiple accepted answers).
- `core/gamification.py` holds the mechanics as **pure functions** so they are
  unit-testable without a database.

**Frontend state.** TanStack Query is the single source of truth for server
state; completing a lesson invalidates `me`, `path`, `leaderboard`, and
`achievements` so the whole UI reflects new progress. Exercise components are
controlled and share one small `ExerciseProps` contract, so the `LessonPlayer`
state machine treats all five types uniformly.

---

## Database schema

```mermaid
erDiagram
    COURSE ||--o{ UNIT : has
    UNIT ||--o{ SKILL : has
    SKILL ||--o{ LESSON : has
    LESSON ||--o{ EXERCISE : has
    USER ||--o{ USER_LESSON_PROGRESS : tracks
    USER ||--o{ USER_SKILL_PROGRESS : tracks
    USER ||--o{ DAILY_XP : logs
    USER ||--o{ USER_ACHIEVEMENT : earns
    ACHIEVEMENT ||--o{ USER_ACHIEVEMENT : unlocked_by
    LESSON ||--o{ USER_LESSON_PROGRESS : completed_in
    SKILL ||--o{ USER_SKILL_PROGRESS : progressed_in
```

| Table                    | Purpose |
| ------------------------ | ------- |
| **courses**              | A language course (`Spanish`, English→Spanish, flag). |
| **units**                | Ordered sections of a course, each with a theme color. |
| **skills**               | Ordered skills within a unit; render as path nodes. |
| **lessons**              | Ordered lessons within a skill; carry an `xp_reward`. |
| **exercises**            | Polymorphic exercises: `type` + JSON `payload` (rendered) + JSON `answer` (server-only) + `hint`. |
| **users**                | Learner + all persistent stats (xp, gems, hearts, `hearts_updated_at`, streak, `last_active_date`, daily goal). Also seeded rivals. |
| **user_lesson_progress** | Per-user lesson completion + best score (unique per user+lesson). |
| **user_skill_progress**  | Per-user crowns + unlock flag per skill (unique per user+skill). |
| **daily_xp**             | XP earned per user per day (unique per user+day) — powers streaks, the daily goal, and the weekly leaderboard. |
| **achievements**         | Catalog: metric (`xp`/`streak`/`lessons`/`crowns`), threshold, tier. |
| **user_achievements**    | Per-user progress + unlock timestamp (unique per user+achievement). |

**Exercise payload shapes** (all stored as JSON; the `answer` column is never
sent to the client, and `match` pairings are split into shuffled columns before
serving):

| Type              | `payload`                              | `answer`                    |
| ----------------- | -------------------------------------- | --------------------------- |
| `multiple_choice` | `{options:[{id,text,emoji}]}`          | `{correct:"..."}`           |
| `translate`       | `{source, tokens:[...]}`               | `{accepted:[...]}`          |
| `match`           | `{pairs:[{left,right}]}` → served as `{left:[], right:[]}` | `{pairs:[[l,r]]}` |
| `fill_blank`      | `{sentence:"… ___ …", options}`        | `{accepted:[...]}`          |
| `type_answer`     | `{source}`                             | `{accepted:[...]}`          |
| `listen` (audio)  | `{tts}`                                | `{accepted:[...]}`          |

---

## API overview

Base URL `http://localhost:8000`. Full interactive schema at `/docs`.

| Method & path                        | Description |
| ------------------------------------ | ----------- |
| `GET /api/me`                        | Current learner + computed hearts (lazy regen), level, today's XP, minutes-to-next-heart. |
| `PATCH /api/me`                      | Update display name, avatar, or daily goal. |
| `GET /api/path`                      | Full unit→skill→lesson tree with per-user state (`locked`/`available`/`started`/`completed`/`legendary`) and crowns. |
| `GET /api/lessons/{id}`              | Lesson + ordered exercises (answers stripped). 403 if the skill is locked. |
| `POST /api/exercises/{id}/check`     | Grade one answer; deducts a heart on a miss; 409 when out of hearts. |
| `POST /api/lessons/{id}/complete`    | Transactionally award XP, crowns, unlocks, streak, daily XP, achievements. |
| `POST /api/hearts/refill`            | Refill hearts (free, or spend gems with `?use_gems=true`). |
| `GET /api/leaderboard`               | Weekly-XP ranking across the learner + seeded rivals. |
| `GET /api/achievements`              | All achievements with progress + unlock state. |
| `POST /api/dev/set-date`             | Testing aid: pin "today" to exercise streak logic (`{"date":"2026-07-20"}` or `null`). |

---

## Gamification rules

All live in [`app/core/gamification.py`](app/core/gamification.py) as pure,
tested functions:

- **Hearts** — start at 5; a wrong answer costs one; they regenerate **1 every
  30 minutes**, computed lazily on read from `hearts_updated_at` (the fractional
  remainder toward the next heart is preserved). Refill for free (practice) or
  350 gems.
- **Streak** — increments the first time a lesson is completed on a new calendar
  day; a same-day repeat is a no-op; a skipped day resets it to 1. Uses the
  overridable clock so it's testable via `POST /api/dev/set-date`.
- **Crowns & unlocking** — one crown per completed lesson (capped at 5). Skills
  unlock strictly in order: a skill opens once every lesson of the previous skill
  is done; a fully-crowned skill becomes `legendary`.
- **Levels** — derived from total XP via an XP ladder (flat 2000 XP/level past
  the ladder).
- **Wrong answers re-queue** — like Duolingo, a missed exercise is appended to
  the end of the lesson and must be answered correctly before the lesson ends;
  accuracy is `correct-first-try / total`.

---

## Feature checklist

**Core (all implemented)**
- ✅ Learning path with unit/skill nodes, lock/unlock, crown rings, states
- ✅ Top bar: streak, XP/gems, hearts, daily-goal ring
- ✅ Lesson player: 5 exercise types, signature feedback bar, progress bar
- ✅ Hearts loss + out-of-hearts modal; XP + crown award on completion
- ✅ Streak logic (simulated/testable), leaderboard, hearts regen + refill, daily goal
- ✅ All progress persists per user in SQLite
- ✅ Seeded course content + learner profile page with stats
- ✅ Modals (lesson complete, out of hearts), toasts, confetti, mascot flourishes

**Bonus (implemented)**
- ✅ Audio: Web Audio **sound effects** (correct/wrong/complete/tap) that work
  everywhere, plus **text-to-speech** for words/sentences via the Web Speech API
  (speaker buttons + "listen & type"). See [Audio](#audio).
- ✅ Achievements / badges system with a profile grid
- ✅ Real leaderboard across seeded users (weekly XP)
- ✅ Dark mode (persisted toggle)
- ✅ Responsive design (mobile bottom-nav ↔ desktop sidebar)

**Mocked placeholders**
- Speech recognition, Super subscription, friends/social, multiple languages,
  real auth (single default learner) — shown as "Coming soon".

---

## Testing

```bash
source .venv/bin/activate
pytest -q          # gamification unit tests (streak, hearts, crowns, levels)
```

The lesson loop was also verified end-to-end (all exercise types, correct/wrong
feedback, hearts depletion, and lesson completion) via a headless browser.

---

## Deployment

**Backend → Render.** A [`render.yaml`](render.yaml) blueprint provisions a
**free managed Postgres** database and a FastAPI web service wired to it, so
progress persists across restarts. (Render's free web tier has no persistent
disk, so the deployed instance uses Postgres; local dev still uses SQLite — the
SQLAlchemy models are identical, and the app normalizes the `postgres://` URL to
the psycopg driver automatically.) The schema is created and seeded on first
boot. After the frontend is live, set `CORS_ORIGINS` to its URL and redeploy.

**Frontend → Vercel.** Import the repo, set **Root Directory = `frontend`**, and
set `NEXT_PUBLIC_API_URL` to the Render backend URL. Vercel auto-detects Next.js.

---

## Audio

Two independent layers:

- **Sound effects** (`lib/sfx.ts`) are synthesized with the Web Audio API — no
  assets, no OS dependency — so the correct/wrong/complete/tap feedback plays in
  every modern browser. Toggle with the 🔊 button in the top bar.
- **Text-to-speech** reads words and sentences aloud. It prefers the browser
  Web Speech API for natural voices, but those depend on **voices installed in
  the OS** (macOS/Windows ship them; many Linux distros do not). When no OS voice
  is available, the app transparently falls back to a **bundled offline engine**
  (`lib/mespeakTts.ts` — meSpeak/espeak pre-bundled to
  `public/mespeak/mespeak.bundle.js`, lazy-loaded only when needed), so exercise
  audio works **everywhere**, including a bare Linux box. Rebuild that bundle
  with `npm run build:mespeak`.

## Assumptions

- A single, always-logged-in default learner (`learner`) — the brief allows
  simplified auth.
- Content is intentionally small and seeded: one Spanish course, 2 units, 5
  skills, 10 lessons, exercises across all five types.
- Audio uses the browser Web Speech API rather than shipped audio files.
- SQLite is used for local development; the deployed instance uses Render's free
  Postgres (same SQLAlchemy models, selected purely via `DATABASE_URL`).
```
