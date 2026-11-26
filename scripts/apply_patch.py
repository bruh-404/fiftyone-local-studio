from __future__ import annotations

import argparse
import compileall
import json
from pathlib import Path
import shutil
import sys

EXPECTED_FIFTYONE_VERSION = "1.22.1"
REPO_ROOT = Path(__file__).resolve().parent.parent
OVERRIDES_ROOT = REPO_ROOT / "src" / "fiftyone_overrides"
BACKUP_DIRNAME = ".fo_local_studio_backup"


def get_fiftyone_root() -> tuple[Path, str]:
    try:
        import fiftyone
    except ImportError as exc:
        raise RuntimeError(
            "FiftyOne is not installed in this Python environment. "
            "Run: pip install -r requirements.txt"
        ) from exc
    return Path(fiftyone.__file__).resolve().parent, getattr(fiftyone, "__version__", "")


def apply_overrides(force: bool = False, dry_run: bool = False) -> int:
    if not OVERRIDES_ROOT.is_dir():
        raise RuntimeError(f"Overrides directory not found: {OVERRIDES_ROOT}")

    fo_root, version = get_fiftyone_root()
    if version != EXPECTED_FIFTYONE_VERSION and not force:
        raise RuntimeError(
            f"Detected fiftyone=={version}, expected {EXPECTED_FIFTYONE_VERSION}. "
            "Install fiftyone==1.22.1 or pass --force."
        )

    files = sorted(f for f in OVERRIDES_ROOT.rglob("*") if f.is_file())
    if not files:
        raise RuntimeError("No override files found under src/fiftyone_overrides.")

    backup_dir = fo_root / BACKUP_DIRNAME
    manifest_path = backup_dir / "manifest.json"

    if manifest_path.is_file():
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    else:
        manifest = {"modified": [], "added": []}

    modified_set = set(manifest.get("modified", []))
    added_set = set(manifest.get("added", []))

    print(f"Target FiftyOne path: {fo_root} (v{version})")
    print(f"Files to deploy: {len(files)}")

    for src in files:
        rel = src.relative_to(OVERRIDES_ROOT).as_posix()
        dst = fo_root / src.relative_to(OVERRIDES_ROOT)
        if dry_run:
            action = "OVERWRITE" if dst.exists() else "ADD"
            print(f"  [dry-run] {action}: {rel}")
            continue

        if dst.exists():
            if rel not in modified_set and rel not in added_set:
                bak = backup_dir / "orig" / src.relative_to(OVERRIDES_ROOT)
                bak.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(dst, bak)
                modified_set.add(rel)
        else:
            if rel not in modified_set:
                added_set.add(rel)

        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    if not dry_run:
        backup_dir.mkdir(parents=True, exist_ok=True)
        manifest_path.write_text(
            json.dumps(
                {
                    "fiftyone_version": version,
                    "modified": sorted(modified_set),
                    "added": sorted(added_set),
                },
                indent=2,
            ),
            encoding="utf-8",
        )
        compileall.compile_dir(str(fo_root / "server"), quiet=1)
        compileall.compile_dir(str(fo_root / "core"), quiet=1)
        print(f"Applied {len(files)} files cleanly. Backup saved in {backup_dir}")

    return 0


def restore_originals() -> int:
    fo_root, version = get_fiftyone_root()
    backup_dir = fo_root / BACKUP_DIRNAME
    manifest_path = backup_dir / "manifest.json"
    if not manifest_path.is_file():
        print("No backup manifest found; nothing to restore.")
        return 1

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for rel in manifest.get("modified", []):
        bak = backup_dir / "orig" / rel
        dst = fo_root / rel
        if bak.is_file():
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(bak, dst)
    for rel in manifest.get("added", []):
        dst = fo_root / rel
        if dst.exists():
            dst.unlink()

    shutil.rmtree(backup_dir, ignore_errors=True)
    compileall.compile_dir(str(fo_root / "server"), quiet=1)
    print(f"Restored original FiftyOne ({version}) state cleanly.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Apply or restore FiftyOne Local Studio overrides.")
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--apply", action="store_true", help="Apply overrides (default)")
    group.add_argument("--restore", action="store_true", help="Restore original upstream files from backup")
    parser.add_argument("--dry-run", action="store_true", help="Print actions without modifying files")
    parser.add_argument("--force", action="store_true", help="Ignore FiftyOne version check")
    args = parser.parse_args()

    try:
        if args.restore:
            return restore_originals()
        return apply_overrides(force=args.force, dry_run=args.dry_run)
    except Exception as exc:
        print(f"[ERROR] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
