#!/usr/bin/env bash
# Start the ILMA RAG backend.
# Run from the repo root: ./start_backend.sh

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# ── Python environment ────────────────────────────────────────────────────────
if [ ! -d ".venv" ]; then
  echo "→ Creating Python virtual environment…"
  python3 -m venv .venv
fi

source .venv/bin/activate

echo "→ Installing / verifying Python dependencies…"
pip install -q --upgrade pip
pip install -q -r backend/requirements.txt

# ── API key check ─────────────────────────────────────────────────────────────
if [ -z "${OPENAI_API_KEY:-}" ]; then
  if [ -f ".env" ]; then
    export $(grep -v '^#' .env | xargs)
  fi
fi

if [ -z "${OPENAI_API_KEY:-}" ]; then
  echo ""
  echo "ERROR: OPENAI_API_KEY is not set."
  echo "  Export it in your shell:  export OPENAI_API_KEY=sk-..."
  echo "  Or create a .env file:    echo 'OPENAI_API_KEY=sk-...' > .env"
  exit 1
fi

echo "→ Starting FastAPI server on http://localhost:8000"
echo "   (Vite dev server at http://localhost:5173 will proxy /api/* to this)"
echo ""
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
