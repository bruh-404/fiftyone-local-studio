#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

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

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "FiftyOne Local Studio Launcher (fifiyone)"
  echo "Usage:"
  echo "  fifiyone                  Launch on default port 5151"
  echo "  fifiyone 5152             Launch on custom port 5152"
  echo "  fifiyone --port 5152      Launch on custom port 5152"
  echo "  fifiyone <cli-args...>    Forward arguments to fiftyone CLI"
  exit 0
fi

PORT=5151
FORWARD_CLI=0

if [[ $# -eq 1 && "$1" =~ ^[0-9]+$ ]]; then
  PORT="$1"
elif [[ $# -eq 2 && ( "$1" == "--port" || "$1" == "-p" ) && "$2" =~ ^[0-9]+$ ]]; then
  PORT="$2"
elif [[ $# -gt 0 ]]; then
  FORWARD_CLI=1
fi

if [[ "$FORWARD_CLI" -eq 1 ]]; then
  exec "$PY_BIN" -m fiftyone.core.cli "$@"
fi

echo "Starting FiftyOne Local Studio on http://localhost:$PORT ..."
exec "$PY_BIN" -m fiftyone.core.cli app launch --port "$PORT" --wait -1
