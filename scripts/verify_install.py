from __future__ import annotations

import argparse
import os
from pathlib import Path
import platform
import sys


def ensure_local_no_proxy() -> list[str]:
    required = ["localhost", "127.0.0.1", "::1"]
    current = os.environ.get("NO_PROXY") or os.environ.get("no_proxy") or ""
    items = [p.strip() for p in current.split(",") if p.strip()]
    lower_items = {p.lower() for p in items}
    missing = [h for h in required if h not in lower_items]
    if missing:
        merged = ",".join(items + missing)
        os.environ["NO_PROXY"] = merged
        os.environ["no_proxy"] = merged
    return missing


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify FiftyOne Local Studio installation.")
    parser.add_argument("--skip-db", action="store_true", help="Skip live MongoDB connection test")
    args = parser.parse_args()

    print(f"Python: {sys.version.split()[0]} ({platform.system()} {platform.release()})")
    if sys.version_info < (3, 10) or sys.version_info >= (3, 13):
        print("[WARN] Recommended Python range for fiftyone==1.22.1 is 3.10 to 3.12.")

    proxy_vars = [
        k for k in ("HTTP_PROXY", "HTTPS_PROXY", "ALL_PROXY", "http_proxy", "https_proxy", "all_proxy")
        if os.environ.get(k)
    ]
    missing_np = ensure_local_no_proxy()
    if proxy_vars:
        print(f"Detected proxy env vars: {', '.join(proxy_vars)}")
        if missing_np:
            print(f"[INFO] Added {', '.join(missing_np)} to process NO_PROXY for local server safety.")

    required_modules = [
        ("fiftyone", "fiftyone"),
        ("PIL", "Pillow"),
        ("yaml", "PyYAML"),
        ("pymongo", "pymongo"),
        ("starlette", "starlette"),
        ("fiftyone.server.disk_sync", "disk_sync"),
        ("fiftyone.server.duplicate_finder", "duplicate_finder"),
        ("fiftyone.server.safe_shutdown", "safe_shutdown"),
        ("fiftyone.server.routes.disk_dataset", "disk_dataset routes"),
    ]
    if os.name != "nt":
        required_modules.append(("send2trash", "send2trash"))
    for mod_name, label in required_modules:
        try:
            __import__(mod_name)
        except Exception as exc:
            print(f"[ERROR] Failed importing {label} ({mod_name}): {exc}", file=sys.stderr)
            return 1

    import fiftyone as fo
    from fiftyone.server.routes.disk_dataset import DiskDatasetRoutes

    fo_dir = Path(fo.__file__).resolve().parent
    required_static = [
        fo_dir / "server" / "static" / "index.html",
        fo_dir / "server" / "static" / "assets" / "foUiEnhancements.js",
        fo_dir / "server" / "static" / "assets" / "foUiEnhancements.css",
        fo_dir / "server" / "static" / "assets" / "addDatasetHome.js",
        fo_dir / "server" / "static" / "assets" / "datasetAnalyticsPanel.js",
        fo_dir / "server" / "static" / "assets" / "src-BlFBzxmL.js",
        fo_dir / "server" / "static" / "assets" / "src-CMTdsiVv.js",
        fo_dir / "server" / "static" / "assets" / "src-CxciOJQF.js",
    ]
    for path in required_static:
        if not path.is_file() or path.stat().st_size == 0:
            print(f"[ERROR] Missing static file: {path}", file=sys.stderr)
            return 1

    print(f"FiftyOne version: {fo.__version__}")
    print(f"Disk routes registered: {len(DiskDatasetRoutes)}")

    if not args.skip_db:
        try:
            from fiftyone.core.odm.database import get_db_conn
            conn = get_db_conn()
            conn.command("ping")
            print(f"MongoDB check: OK (datasets: {len(fo.list_datasets())})")
        except Exception as exc:
            print(f"[ERROR] MongoDB initialization/connection failed: {exc}", file=sys.stderr)
            return 1

    print("Verification passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
