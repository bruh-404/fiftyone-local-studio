#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT=5151

while [[ $# -gt 0 ]]; do
  case "$1" in
    --port) PORT="${2:-5151}"; shift 2 ;;
    *) echo "Usage: ./launch.sh [--port 5151]"; exit 1 ;;
  esac
done

CUR_NP="${NO_PROXY:-${no_proxy:-}}"
for host in localhost 127.0.0.1 ::1; do
  if [[ ",${CUR_NP,,}," != *",${host,,},"* ]]; then
    CUR_NP="${CUR_NP:+$CUR_NP,}$host"
  fi
done
export NO_PROXY="$CUR_NP"
export no_proxy="$CUR_NP"

if [[ -x "$REPO_ROOT/.venv/bin/python" ]]; then
  PY_BIN="$REPO_ROOT/.venv/bin/python"
else
  PY_BIN="$(command -v python3 || command -v python)"
fi

echo "Starting FiftyOne Local Studio on http://localhost:$PORT ..."
exec "$PY_BIN" -m fiftyone.core.cli app launch --port "$PORT" --wait -1
