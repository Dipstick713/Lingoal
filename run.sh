#!/usr/bin/env bash
# Boot the Lingoal backend: create a venv, install deps, seed, and run the API.
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -d ".venv" ]; then
  echo "→ Creating virtual environment…"
  python3 -m venv .venv
fi

# shellcheck disable=SC1091
source .venv/bin/activate

echo "→ Installing dependencies…"
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt

echo "→ Seeding database (idempotent)…"
python -m app.seed

echo "→ Starting API on http://localhost:8000 (docs at /docs)…"
exec uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
