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
  echo "FiftyOne Local Studio Launcher (fiftyone)"
  echo "Usage:"
  echo "  fiftyone                  Launch on default port 5151"
  echo "  fiftyone 5152             Launch on custom port 5152"
  echo "  fiftyone --port 5152      Launch on custom port 5152"
  echo "  fiftyone <cli-args...>    Forward arguments to fiftyone CLI"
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

CLI_BOOT="import sys; from fiftyone.server.safe_shutdown import run_cli_with_safe_shutdown; sys.exit(run_cli_with_safe_shutdown())"

if [[ "$FORWARD_CLI" -eq 1 ]]; then
  EXEC_ARGS=("$@")
  if [[ $# -ge 2 && "$1" == "app" && "$2" == "launch" ]]; then
    has_wait_or_help=0
    for arg in "$@"; do
      case "$arg" in
        -w|--wait|--wait=*|-h|--help) has_wait_or_help=1; break ;;
      esac
    done
    if [[ "$has_wait_or_help" -eq 0 ]]; then
      EXEC_ARGS+=("--wait" "-1")
    fi
  fi
  exec "$PY_BIN" -c "$CLI_BOOT" "${EXEC_ARGS[@]}"
fi

echo "Starting FiftyOne Local Studio on http://localhost:$PORT ..."
exec "$PY_BIN" -c "$CLI_BOOT" app launch --port "$PORT" --wait -1
