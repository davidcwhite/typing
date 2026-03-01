#!/usr/bin/env bash
set -e

# Stop the local Vite dev server used by this app.
PIDS="$(lsof -ti:5173 || true)"

if [ -z "$PIDS" ]; then
  echo "No process found on port 5173."
  exit 0
fi

echo "Stopping process(es) on port 5173: $PIDS"
kill $PIDS
echo "Touchtype dev server stopped."
