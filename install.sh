#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$REPO_ROOT"

GLOBAL_INSTALL=0
PORT=5151
NO_LAUNCH=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --global) GLOBAL_INSTALL=1; shift ;;
    --port) PORT="${2:-5151}"; shift 2 ;;
    --no-launch) NO_LAUNCH=1; shift ;;
    -h|--help)
      echo "Usage: ./install.sh [--global] [--port 5151] [--no-launch]"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

ensure_no_proxy() {
  local cur="${NO_PROXY:-${no_proxy:-}}"
  local req=("localhost" "127.0.0.1" "::1")
  local merged="$cur"
  for item in "${req[@]}"; do
    if [[ ",${merged,,}," != *",${item,,},"* ]]; then
      if [[ -z "$merged" ]]; then
        merged="$item"
      else
        merged="$merged,$item"
      fi
    fi
  done
  export NO_PROXY="$merged"
  export no_proxy="$merged"
}

check_local_proxy_alive() {
  for var in HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy; do
    local val="${!var:-}"
    if [[ "$val" =~ 127\.0\.0\.1:([0-9]+) ]]; then
      local pport="${BASH_REMATCH[1]}"
      if command -v timeout >/dev/null 2>&1; then
        if ! timeout 1 bash -c "</dev/tcp/127.0.0.1/$pport" 2>/dev/null; then
          echo "[PROXY] Local proxy 127.0.0.1:$pport unreachable; ignoring $var for this run."
          unset "$var"
        fi
      fi
    fi
  done
}

find_python() {
  for cand in python3.12 python3.11 python3.10 python3 python; do
    if command -v "$cand" >/dev/null 2>&1; then
      if "$cand" -c "import sys; raise SystemExit(0 if (3,10) <= sys.version_info[:2] <= (3,12) else 1)" 2>/dev/null; then
        echo "$cand"
        return 0
      fi
    fi
  done
  return 1
}

run_pip() {
  local py="$1"
  shift
  local args=("-m" "pip" "$@" "--retries" "5" "--timeout" "60")
  if "$py" "${args[@]}"; then
    return 0
  fi
  if [[ -n "${ALL_PROXY:-}${all_proxy:-}" ]] && [[ -n "${HTTP_PROXY:-}${HTTPS_PROXY:-}${http_proxy:-}${https_proxy:-}" ]]; then
    echo "[WARN] pip failed with ALL_PROXY active. Retrying via HTTP/HTTPS proxy only..."
    env -u ALL_PROXY -u all_proxy "$py" "${args[@]}" && return 0
  fi
  if [[ -n "${HTTP_PROXY:-}${HTTPS_PROXY:-}${ALL_PROXY:-}${http_proxy:-}${https_proxy:-}${all_proxy:-}" ]]; then
    echo "[WARN] pip failed via configured proxy. Retrying with direct network..."
    env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy \
      "$py" "${args[@]}" && return 0
  fi
  return 1
}

echo "====================================================="
echo " FiftyOne Local Studio - Linux Installer"
echo "====================================================="

check_local_proxy_alive
ensure_no_proxy

if command -v ldconfig >/dev/null 2>&1; then
  if ! ldconfig -p 2>/dev/null | grep -q "libcurl"; then
    echo "[WARN] libcurl shared library not detected (often required by fiftyone-db / mongod)."
    echo "       On Debian/Ubuntu run: sudo apt-get update && sudo apt-get install -y libcurl4 libssl3 libatomic1"
  fi
fi

PY_BIN="$(find_python || true)"
if [[ -z "$PY_BIN" ]]; then
  echo "[ERROR] Compatible Python (3.10 - 3.12) not found."
  echo "        On Ubuntu/Debian: sudo apt-get update && sudo apt-get install -y python3 python3-venv python3-pip"
  exit 1
fi
echo "[OK] Using Python: $($PY_BIN --version)"

TARGET_PY="$PY_BIN"
if [[ "$GLOBAL_INSTALL" -eq 0 ]]; then
  if ! "$PY_BIN" -m venv --help >/dev/null 2>&1; then
    echo "[ERROR] python venv module is missing."
    echo "        On Ubuntu/Debian run: sudo apt-get update && sudo apt-get install -y python3-venv"
    exit 1
  fi
  if [[ ! -x "$REPO_ROOT/.venv/bin/python" ]]; then
    echo "Creating virtual environment in $REPO_ROOT/.venv ..."
    "$PY_BIN" -m venv "$REPO_ROOT/.venv"
  fi
  TARGET_PY="$REPO_ROOT/.venv/bin/python"
fi

if ! "$TARGET_PY" -m pip --version >/dev/null 2>&1; then
  "$TARGET_PY" -m ensurepip --upgrade || true
fi

if [[ -n "${HTTP_PROXY:-}${ALL_PROXY:-}${http_proxy:-}${all_proxy:-}" ]]; then
  run_pip "$TARGET_PY" install --upgrade pysocks || true
fi

run_pip "$TARGET_PY" install --upgrade pip wheel setuptools
run_pip "$TARGET_PY" install -r "$REPO_ROOT/requirements.txt"

"$TARGET_PY" "$REPO_ROOT/scripts/apply_patch.py" --apply
"$TARGET_PY" "$REPO_ROOT/scripts/verify_install.py"
chmod +x "$REPO_ROOT/install.sh" "$REPO_ROOT/launch.sh" || true
"$TARGET_PY" "$REPO_ROOT/scripts/setup_path.py" || true

echo ""
echo "[SUCCESS] Installation complete!"
echo "Open any terminal anywhere and run: fifiyone  (or ./launch.sh --port $PORT)"

if [[ "$NO_LAUNCH" -eq 0 && -t 0 ]]; then
  read -r -p "Launch FiftyOne Local Studio now on http://localhost:$PORT ? [Y/n] " ans
  if [[ -z "$ans" || "$ans" =~ ^[Yy]$ ]]; then
    exec "$REPO_ROOT/launch.sh" --port "$PORT"
  fi
fi
