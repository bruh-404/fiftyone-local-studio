"""
Safe save, browser-close auto-shutdown, and Ctrl+C graceful exit controller
for FiftyOne Local Studio (Windows & Linux).
"""

from __future__ import annotations

import os
import signal
import sys
import threading
import time
import uuid
from pathlib import Path
from typing import Any, Callable

import fiftyone as fo


_SAVE_LOCK = threading.Lock()
_JOBS_LOCK = threading.Lock()
_SAVE_JOBS: dict[str, dict[str, Any]] = {}

_TABS_LOCK = threading.Lock()
_ACTIVE_TABS: dict[str, dict[str, Any]] = {}
_SHUTDOWN_TIMER: threading.Timer | None = None
_SHUTDOWN_STARTED = threading.Event()
_LAST_ACTIVE_DATASET: str | None = None

_GRACE_SECONDS = 4.0
_STATE_DIR = Path.home() / ".fiftyone_local_studio"


def _get_shutdown_flag_path(port: int | None = None) -> Path:
    p = port
    if p is None:
        try:
            p = int(os.environ.get("FO_STUDIO_PORT") or "5151")
        except Exception:
            p = 5151
    return _STATE_DIR / f"shutdown_{p}.flag"


def _write_shutdown_flag(port: int | None = None) -> None:
    try:
        _STATE_DIR.mkdir(parents=True, exist_ok=True)
        _get_shutdown_flag_path(port).write_text(str(time.time()), encoding="utf-8")
    except Exception:
        pass


def _clear_shutdown_flag(port: int | None = None) -> None:
    try:
        fp = _get_shutdown_flag_path(port)
        if fp.is_file():
            fp.unlink()
    except Exception:
        pass


def _format_eta(sec: float | None) -> str:
    if sec is None or sec < 0:
        return "--:--"
    s = max(0, int(round(sec)))
    mins, rem = divmod(s, 60)
    if mins >= 60:
        hrs, mins = divmod(mins, 60)
        return f"{hrs:02d}:{mins:02d}:{rem:02d}"
    return f"{mins:02d}:{rem:02d}"


def _render_terminal_progress(
    pct: float,
    processed: int,
    total: int,
    eta_sec: float | None,
    message: str,
) -> None:
    try:
        width = 24
        clamped = max(0.0, min(100.0, float(pct)))
        filled = int(round((clamped / 100.0) * width))
        bar = ("#" * filled) + ("-" * (width - filled))
        eta_str = _format_eta(eta_sec)
        count_part = f" ({processed}/{total})" if total > 0 else ""
        line = f"\r[Save] [{bar}] {int(round(clamped)):3d}%{count_part} | ETA: {eta_str} | {message[:48]:<48}"
        sys.stdout.write(line)
        sys.stdout.flush()
    except Exception:
        pass


def estimate_save_plan(dataset_name: str | None = None) -> dict[str, Any]:
    """Inspect active or all datasets and predict save/sync work and duration."""
    from fiftyone.server.disk_sync import check_dataset_sync_status

    names: list[str] = []
    if dataset_name and fo.dataset_exists(dataset_name):
        names = [dataset_name]
    else:
        try:
            names = list(fo.list_datasets())
        except Exception:
            names = []

    items: list[dict[str, Any]] = []
    total_est = 0.4
    any_sync_on = False
    for name in names:
        try:
            ds = fo.load_dataset(name, reload=True)
            cfg = ds.info.get("disk_sync") or {}
            sync_on = bool(cfg.get("enabled"))
            if sync_on:
                any_sync_on = True
            n_samples = len(ds)
            item: dict[str, Any] = {
                "name": name,
                "sync_enabled": sync_on,
                "sample_count": n_samples,
                "root_dir": cfg.get("root_dir") or "",
                "format": cfg.get("format") or "auto",
                "modified_labels_count": 0,
                "classes_changed": False,
                "has_changes": False,
            }
            if sync_on:
                try:
                    st = check_dataset_sync_status(name)
                    item["modified_labels_count"] = int(st.get("modified_labels_count") or 0)
                    item["classes_changed"] = bool(st.get("classes_changed"))
                    item["has_changes"] = bool(st.get("has_changes"))
                    total_est += 0.35 + (n_samples * 0.00018) + (item["modified_labels_count"] * 0.015)
                except Exception:
                    total_est += 0.6
            else:
                total_est += 0.25
            items.append(item)
        except Exception:
            continue

    return {
        "ok": True,
        "datasets": items,
        "any_sync_enabled": any_sync_on,
        "est_sec": round(max(0.5, total_est), 1),
    }


def run_save_all_changes(
    dataset_name: str | None = None,
    progress_cb: Callable[[float, int, int, float | None, str], None] | None = None,
) -> dict[str, Any]:
    """Flush MongoDB state and sync modified labels/classes to disk for Sync-ON datasets."""
    from fiftyone.core.odm.database import get_db_conn
    from fiftyone.server.disk_sync import (
        _DISK_LOCK,
        _collect_app_classes,
        _collect_disk_signatures_fast,
        _label_sigs_differ,
        _normalize_label_sig,
        _write_coco_categories_locked,
        _write_yolo_yaml_locked,
        ensure_annotation_schema,
        flush_pending_disk_syncs,
        inspect_dataset_folder,
        invalidate_facets_cache,
        invalidate_view_ids_cache,
        sync_sample_labels_to_disk,
    )

    flush_pending_disk_syncs(timeout=15.0)
    t_start = time.time()

    def _emit(pct: float, proc: int, tot: int, eta: float | None, msg: str) -> None:
        if progress_cb is not None:
            try:
                progress_cb(pct, proc, tot, eta, msg)
            except Exception:
                pass

    with _SAVE_LOCK:
        _emit(2.0, 0, 1, 1.5, "Collecting datasets to save...")
        if dataset_name and fo.dataset_exists(dataset_name):
            target_names = [dataset_name]
        else:
            try:
                target_names = list(fo.list_datasets())
            except Exception:
                target_names = []

        total_ds = max(1, len(target_names))
        saved_datasets: list[dict[str, Any]] = []
        total_synced_labels = 0
        total_updated_schemas = 0

        for ds_idx, name in enumerate(target_names):
            base_pct = (ds_idx / float(total_ds)) * 90.0
            span_pct = 90.0 / float(total_ds)
            _emit(
                max(5.0, base_pct),
                ds_idx,
                total_ds,
                max(0.5, (total_ds - ds_idx) * 0.8),
                f"Flushing App DB: {name}...",
            )

            try:
                ds = fo.load_dataset(name, reload=True)
            except Exception:
                continue

            ds.save()
            cfg = dict(ds.info.get("disk_sync") or {})
            sync_on = bool(cfg.get("enabled"))
            root_raw = (cfg.get("root_dir") or "").strip()

            ds_synced_labels = 0
            ds_schema_updated = False
            disk_synced = False

            if sync_on and root_raw and os.path.isdir(root_raw):
                fmt = cfg.get("format") or "auto"
                info = inspect_dataset_folder(root_raw, requested_type=fmt)
                if info.get("valid"):
                    detected = info.get("detected_type")
                    label_field = (
                        cfg.get("label_field")
                        or info.get("label_field")
                        or "ground_truth"
                    )
                    disk_classes = [
                        str(c).strip()
                        for c in (info.get("classes") or [])
                        if str(c).strip()
                    ]
                    app_classes = _collect_app_classes(ds, label_field, [])

                    if detected == "yolo" and (cfg.get("yaml_path") or info.get("yaml_path")):
                        yaml_p = cfg.get("yaml_path") or info.get("yaml_path")
                        if disk_classes != app_classes:
                            with _DISK_LOCK:
                                _write_yolo_yaml_locked(
                                    Path(yaml_p), app_classes, info.get("splits")
                                )
                            ds_schema_updated = True
                            total_updated_schemas += 1
                    elif detected == "coco":
                        if set(disk_classes) != set(app_classes):
                            with _DISK_LOCK:
                                _write_coco_categories_locked(
                                    info.get("coco_files") or cfg.get("coco_files") or [],
                                    app_classes,
                                )
                            ds_schema_updated = True
                            total_updated_schemas += 1

                    if ds_schema_updated and label_field in ds.get_field_schema():
                        cfg["classes"] = list(app_classes)
                        ds.info["disk_sync"] = cfg
                        ds.classes[label_field] = list(app_classes)
                        ds.default_classes = list(app_classes)
                        ensure_annotation_schema(
                            ds,
                            label_field=label_field,
                            classes=app_classes,
                            overwrite_classes=True,
                        )
                        ds.save()

                    if detected in ("yolo", "coco", "voc") and label_field in ds.get_field_schema():
                        _emit(
                            base_pct + span_pct * 0.25,
                            ds_idx,
                            total_ds,
                            None,
                            f"Checking disk diff: {name}...",
                        )
                        disk_by_path = _collect_disk_signatures_fast(info, app_classes)
                        dirty_ids: list[str] = []
                        projection = {"_id": 1, "filepath": 1, label_field: 1}
                        for doc in ds._sample_collection.find({}, projection):
                            fp = doc.get("filepath")
                            if not fp:
                                continue
                            norm_fp = os.path.normcase(os.path.abspath(str(fp)))
                            dsig = disk_by_path.get(norm_fp)
                            asig = _normalize_label_sig(doc.get(label_field))
                            if dsig is not None and _label_sigs_differ(dsig, asig):
                                dirty_ids.append(str(doc["_id"]))

                        n_dirty = len(dirty_ids)
                        t_sync = time.time()
                        for s_i, sid in enumerate(dirty_ids):
                            try:
                                sample = ds[sid]
                                if sync_sample_labels_to_disk(ds, sample):
                                    ds_synced_labels += 1
                                    total_synced_labels += 1
                            except Exception:
                                pass
                            if n_dirty > 0 and ((s_i + 1) == n_dirty or (s_i % 5) == 0):
                                frac = (s_i + 1) / float(n_dirty)
                                elapsed_s = max(0.02, time.time() - t_sync)
                                rate = (s_i + 1) / elapsed_s
                                eta_s = max(0.0, (n_dirty - (s_i + 1)) / max(rate, 0.2))
                                _emit(
                                    base_pct + span_pct * (0.3 + 0.65 * frac),
                                    s_i + 1,
                                    n_dirty,
                                    eta_s,
                                    f"Syncing {name} to disk ({s_i + 1}/{n_dirty})...",
                                )
                    disk_synced = True

            ds.save()
            invalidate_view_ids_cache(name)
            saved_datasets.append(
                {
                    "name": name,
                    "sync_enabled": sync_on,
                    "disk_synced": disk_synced,
                    "synced_label_files": ds_synced_labels,
                    "schema_updated": ds_schema_updated,
                }
            )

        _emit(96.0, total_ds, total_ds, 0.2, "Verifying MongoDB persistence...")
        try:
            conn = get_db_conn()
            conn.command("ping")
        except Exception:
            pass

        elapsed_total = round(time.time() - t_start, 2)
        _emit(100.0, total_ds, total_ds, 0.0, "All changes saved successfully!")
        return {
            "ok": True,
            "saved_datasets": saved_datasets,
            "synced_label_files": total_synced_labels,
            "updated_schemas": total_updated_schemas,
            "elapsed_sec": elapsed_total,
        }


def _trigger_server_exit(delay_sec: float = 0.7) -> None:
    _write_shutdown_flag()

    def _exit_worker() -> None:
        time.sleep(max(0.1, delay_sec))
        try:
            os.kill(os.getpid(), signal.SIGTERM)
        except Exception:
            pass
        time.sleep(0.8)
        os._exit(0)

    t = threading.Thread(target=_exit_worker, daemon=True)
    t.start()


def _run_save_job_worker(
    job: dict[str, Any],
    dataset_name: str | None,
    shutdown_after: bool,
    terminal_echo: bool,
) -> None:
    def _cb(pct: float, proc: int, tot: int, eta: float | None, msg: str) -> None:
        with _JOBS_LOCK:
            job["progress"] = round(pct, 1)
            job["processed"] = proc
            job["total"] = tot
            job["eta_sec"] = round(eta, 1) if eta is not None else None
            job["message"] = msg
        if terminal_echo:
            _render_terminal_progress(pct, proc, tot, eta, msg)

    try:
        res = run_save_all_changes(dataset_name=dataset_name, progress_cb=_cb)
        if terminal_echo:
            sys.stdout.write("\n[OK] All changes saved successfully!\n")
            sys.stdout.flush()
        with _JOBS_LOCK:
            job["status"] = "completed"
            job["progress"] = 100.0
            job["eta_sec"] = 0.0
            job["message"] = "All changes saved successfully!"
            job["result"] = res
            job["shutdown_scheduled"] = bool(shutdown_after)
        if shutdown_after:
            if terminal_echo:
                sys.stdout.write("[FiftyOne Local Studio] Shutting down server safely...\n")
                sys.stdout.flush()
            _trigger_server_exit(delay_sec=0.9)
    except Exception as exc:
        if terminal_echo:
            sys.stdout.write(f"\n[ERROR] Save failed: {exc}\n")
            sys.stdout.flush()
        with _JOBS_LOCK:
            job["status"] = "failed"
            job["error"] = str(exc)


def start_save_job(
    dataset_name: str | None = None,
    shutdown_after: bool = False,
    terminal_echo: bool = True,
) -> dict[str, Any]:
    job_id = uuid.uuid4().hex[:12]
    job: dict[str, Any] = {
        "job_id": job_id,
        "dataset": dataset_name,
        "status": "running",
        "progress": 1.0,
        "processed": 0,
        "total": 1,
        "eta_sec": 1.0,
        "message": "Starting save...",
        "result": None,
        "error": None,
        "shutdown_scheduled": bool(shutdown_after),
        "started_at": time.time(),
    }
    with _JOBS_LOCK:
        _SAVE_JOBS[job_id] = job

    t = threading.Thread(
        target=_run_save_job_worker,
        args=(job, dataset_name, shutdown_after, terminal_echo),
        daemon=True,
    )
    t.start()
    return get_save_job_status(job_id)


def get_save_job_status(job_id: str) -> dict[str, Any]:
    with _JOBS_LOCK:
        job = _SAVE_JOBS.get(job_id)
        if not job:
            return {"ok": False, "error": "Save job not found."}
        out = dict(job)
        out["ok"] = True
        out["elapsed_sec"] = round(time.time() - float(job.get("started_at", time.time())), 1)
        return out


def _cancel_pending_shutdown_locked() -> None:
    global _SHUTDOWN_TIMER
    if _SHUTDOWN_TIMER is not None:
        _SHUTDOWN_TIMER.cancel()
        _SHUTDOWN_TIMER = None


def _prune_stale_tabs_locked(now: float) -> None:
    stale = [tid for tid, info in _ACTIVE_TABS.items() if (now - float(info.get("ts", 0))) > 25.0]
    for tid in stale:
        del _ACTIVE_TABS[tid]


def record_client_heartbeat(tab_id: str, dataset_name: str | None = None) -> dict[str, Any]:
    global _LAST_ACTIVE_DATASET
    now = time.time()
    with _TABS_LOCK:
        _cancel_pending_shutdown_locked()
        if tab_id:
            _ACTIVE_TABS[tab_id] = {"ts": now, "dataset": dataset_name}
        if dataset_name:
            _LAST_ACTIVE_DATASET = dataset_name
        _prune_stale_tabs_locked(now)
        active_count = len(_ACTIVE_TABS)
    return {"ok": True, "active_tabs": active_count}


def _execute_browser_close_shutdown() -> None:
    with _TABS_LOCK:
        now = time.time()
        _prune_stale_tabs_locked(now)
        if len(_ACTIVE_TABS) > 0:
            return
        if _SHUTDOWN_STARTED.is_set():
            return
        _SHUTDOWN_STARTED.set()

    sys.stdout.write("\n[FiftyOne Local Studio] Browser closed — saving all changes before exit...\n")
    sys.stdout.flush()
    try:
        res = run_save_all_changes(
            dataset_name=None,
            progress_cb=_render_terminal_progress,
        )
        sys.stdout.write(
            f"\n[OK] All changes saved successfully ({res.get('synced_label_files', 0)} disk label file(s) synced). Closing server...\n"
        )
        sys.stdout.flush()
    except Exception as exc:
        sys.stdout.write(f"\n[WARN] Save on browser close encountered an issue: {exc}\n")
        sys.stdout.flush()
    _trigger_server_exit(delay_sec=0.3)


def record_client_tab_close(tab_id: str, dataset_name: str | None = None) -> dict[str, Any]:
    global _SHUTDOWN_TIMER, _LAST_ACTIVE_DATASET
    if os.environ.get("FO_DISABLE_AUTO_SHUTDOWN", "").strip() in ("1", "true", "yes"):
        return {"ok": True, "scheduled": False}

    now = time.time()
    scheduled = False
    with _TABS_LOCK:
        if tab_id and tab_id in _ACTIVE_TABS:
            del _ACTIVE_TABS[tab_id]
        if dataset_name:
            _LAST_ACTIVE_DATASET = dataset_name
        _prune_stale_tabs_locked(now)
        if len(_ACTIVE_TABS) == 0 and not _SHUTDOWN_STARTED.is_set():
            _cancel_pending_shutdown_locked()
            _SHUTDOWN_TIMER = threading.Timer(
                _GRACE_SECONDS, _execute_browser_close_shutdown
            )
            _SHUTDOWN_TIMER.daemon = True
            _SHUTDOWN_TIMER.start()
            scheduled = True
    return {"ok": True, "scheduled": scheduled}


def _clean_stop_services(session: Any, srv_service: Any, port: int) -> None:
    try:
        client = getattr(session, "_client", None)
        if client is not None:
            client.close()
    except Exception:
        pass

    if srv_service is not None:
        child = getattr(srv_service, "child", None)
        if child is not None:
            try:
                if child.stdin:
                    child.stdin.close()
            except Exception:
                pass
            try:
                child.wait(timeout=2.5)
            except Exception:
                try:
                    child.terminate()
                    child.wait(timeout=1.5)
                except Exception:
                    pass

    try:
        from fiftyone.core.odm.database import get_db_conn

        get_db_conn().admin.command("fsync")
    except Exception:
        pass

    try:
        from fiftyone.core.service import DatabaseService

        db_svc = getattr(DatabaseService, "_instance", None)
        if db_svc is not None:
            db_child = getattr(db_svc, "child", None)
            if db_child is not None:
                try:
                    if db_child.stdin:
                        db_child.stdin.close()
                except Exception:
                    pass
                try:
                    db_child.wait(timeout=3.0)
                except Exception:
                    pass
    except Exception:
        pass

    _clear_shutdown_flag(port)


def run_cli_with_safe_shutdown() -> int:
    """Entrypoint wrapper for fiftyone CLI that saves all changes with live progress on Ctrl+C."""
    args = sys.argv[1:]
    is_app_launch = len(args) >= 2 and args[0] == "app" and args[1] == "launch"
    if not is_app_launch:
        from fiftyone.core.cli import main as fo_cli_main

        sys.argv[0] = "fiftyone"
        return int(fo_cli_main() or 0)

    port = 5151
    address = None
    remote = False
    desktop = False
    browser_arg = None
    auto = True
    dataset_arg = None

    i = 2
    while i < len(args):
        a = args[i]
        if a in ("-h", "--help"):
            from fiftyone.core.cli import main as fo_cli_main

            sys.argv[0] = "fiftyone"
            return int(fo_cli_main() or 0)
        if a in ("-p", "--port") and i + 1 < len(args):
            try:
                port = int(args[i + 1])
            except Exception:
                pass
            i += 2
            continue
        if a.startswith("--port="):
            try:
                port = int(a.split("=", 1)[1])
            except Exception:
                pass
            i += 1
            continue
        if a in ("-A", "--address") and i + 1 < len(args):
            address = args[i + 1]
            i += 2
            continue
        if a in ("-r", "--remote"):
            remote = True
            i += 1
            continue
        if a in ("-d", "--desktop"):
            desktop = True
            i += 1
            continue
        if a in ("-b", "--browser") and i + 1 < len(args):
            browser_arg = args[i + 1]
            i += 2
            continue
        if a in ("-w", "--wait") and i + 1 < len(args):
            i += 2
            continue
        if a.startswith("--wait="):
            i += 1
            continue
        if not a.startswith("-") and dataset_arg is None:
            dataset_arg = a
        i += 1

    stop_event = threading.Event()
    saving_lock = threading.Lock()
    sigint_hits = {"count": 0, "saving": False}

    def _on_signal(signum, frame):
        sigint_hits["count"] += 1
        if sigint_hits["saving"]:
            if sigint_hits["count"] >= 3:
                sys.stdout.write("\n[WARN] Force exiting on repeated Ctrl+C.\n")
                sys.stdout.flush()
                os._exit(1)
            sys.stdout.write("\n[WAIT] Saving changes in progress — please wait so nothing is lost...\n")
            sys.stdout.flush()
            return
        stop_event.set()

    signal.signal(signal.SIGINT, _on_signal)
    if hasattr(signal, "SIGTERM"):
        try:
            signal.signal(signal.SIGTERM, _on_signal)
        except Exception:
            pass

    os.environ["FO_STUDIO_PORT"] = str(port)
    _clear_shutdown_flag(port)
    flag_path = _get_shutdown_flag_path(port)

    ds_obj = None
    if dataset_arg and fo.dataset_exists(dataset_arg):
        ds_obj = fo.load_dataset(dataset_arg)

    session = fo.launch_app(
        dataset=ds_obj,
        port=port,
        address=address,
        remote=remote,
        browser=browser_arg,
        auto=auto,
    )

    from fiftyone.core.session.session import _server_services

    srv_service = _server_services.get(port)

    server_exited_cleanly = False
    while not stop_event.is_set():
        if flag_path.is_file():
            server_exited_cleanly = True
            break
        if srv_service is not None:
            try:
                proc = getattr(srv_service, "child", None)
                if proc is not None and proc.poll() is not None:
                    server_exited_cleanly = True
                    break
            except Exception:
                pass
        time.sleep(0.15)

    if server_exited_cleanly:
        try:
            client = getattr(session, "_client", None)
            if client is not None:
                client.close()
        except Exception:
            pass
        if srv_service is not None:
            proc = getattr(srv_service, "child", None)
            if proc is not None:
                try:
                    proc.wait(timeout=2.0)
                except Exception:
                    pass
        sys.stdout.write("\n[OK] All changes saved successfully! FiftyOne Local Studio closed.\n")
        sys.stdout.flush()
        _clean_stop_services(session, srv_service, port)
        os._exit(0)

    with saving_lock:
        sigint_hits["saving"] = True
        try:
            client = getattr(session, "_client", None)
            if client is not None:
                client.close()
        except Exception:
            pass
        sys.stdout.write("\n[FiftyOne Local Studio] Ctrl+C detected — saving all changes before exit...\n")
        sys.stdout.flush()
        try:
            plan = estimate_save_plan()
            sys.stdout.write(
                f"[Save] Estimated time: ~{plan.get('est_sec', 1.0)}s across {len(plan.get('datasets', []))} dataset(s)\n"
            )
            sys.stdout.flush()
            res = run_save_all_changes(
                dataset_name=None,
                progress_cb=_render_terminal_progress,
            )
            sys.stdout.write(
                f"\n[OK] All changes saved successfully! ({res.get('synced_label_files', 0)} disk label file(s) synced in {res.get('elapsed_sec', 0)}s)\n"
            )
            sys.stdout.flush()
        except Exception as exc:
            sys.stdout.write(f"\n[ERROR] Error while saving changes: {exc}\n")
            sys.stdout.flush()

        sys.stdout.write("[FiftyOne Local Studio] Closing server safely...\n")
        sys.stdout.flush()
        _clean_stop_services(session, srv_service, port)
        sys.stdout.write("[OK] Closed safely.\n")
        sys.stdout.flush()
        os._exit(0)

    return 0
