"""
Scalable duplicate and near-duplicate image detection engine for FiftyOne Local Studio.
Supports FAST (SHA256 + pHash/dHash + Color), THINKING (FAST + Flip + SSIM/ORB),
and MAX (Deep Visual Embeddings + Stage-3 verification) with persistent SQLite caching,
system capability inspection, cross-platform auto-setup, live progress, and ETA.
"""

from __future__ import annotations

import concurrent.futures
import hashlib
import io
import math
import os
import platform
import shutil
import sqlite3
import subprocess
import sys
import threading
import time
import uuid
from collections import defaultdict
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image, ImageOps

import fiftyone as fo


CACHE_DIR = Path.home() / ".fiftyone_local_studio"
CACHE_DB_PATH = CACHE_DIR / "dup_cache_v1.sqlite3"
MAX_MODEL_TAG = "efficientnet_b0_v1"
MAX_MODEL_LABEL = "EfficientNet-B0 (1280-D)"
MAX_MODEL_SIZE_MB = 20.5

_DB_LOCK = threading.Lock()
_JOBS_LOCK = threading.Lock()
_JOBS: dict[str, dict[str, Any]] = {}
_SETUP_LOCK = threading.Lock()
_SETUP_JOB: dict[str, Any] | None = None
_MODEL_LOCK = threading.Lock()
_CACHED_TORCH_MODEL: dict[str, Any] = {}


def _build_dct_matrix(n: int = 32) -> np.ndarray:
    k = np.arange(n, dtype=np.float32)[:, None]
    i = np.arange(n, dtype=np.float32)[None, :]
    mat = np.cos(math.pi * (2.0 * i + 1.0) * k / (2.0 * n))
    mat[0, :] *= math.sqrt(1.0 / n)
    mat[1:, :] *= math.sqrt(2.0 / n)
    return mat


_DCT_32 = _build_dct_matrix(32)
_DCT_32_T = _DCT_32.T.copy()

_POPCOUNT_LUT = np.array([bin(x).count("1") for x in range(256)], dtype=np.uint8)

_IMAGENET_MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32).reshape(3, 1, 1)
_IMAGENET_STD = np.array([0.229, 0.224, 0.225], dtype=np.float32).reshape(3, 1, 1)


def _open_cache_db() -> sqlite3.Connection:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(CACHE_DB_PATH), timeout=30.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS classical_cache (
            filepath TEXT PRIMARY KEY,
            mtime_ns INTEGER NOT NULL,
            file_size INTEGER NOT NULL,
            sha256 BLOB NOT NULL,
            phash INTEGER NOT NULL,
            dhash INTEGER NOT NULL,
            dhash_flip INTEGER NOT NULL,
            color_vec BLOB NOT NULL,
            thumb_gray BLOB NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS embedding_cache (
            filepath TEXT NOT NULL,
            model_tag TEXT NOT NULL,
            mtime_ns INTEGER NOT NULL,
            file_size INTEGER NOT NULL,
            emb_vec BLOB NOT NULL,
            PRIMARY KEY (filepath, model_tag)
        )
        """
    )
    return conn


def _uint64_to_int64(val: int) -> int:
    val &= 0xFFFFFFFFFFFFFFFF
    return val - 0x10000000000000000 if val >= 0x8000000000000000 else val


def _int64_to_uint64(val: int) -> int:
    return val & 0xFFFFFFFFFFFFFFFF


def _bits_to_uint64(bits: np.ndarray) -> int:
    flat = np.asarray(bits, dtype=np.uint8).ravel()[:64]
    packed = np.packbits(flat)
    val = 0
    for b in packed:
        val = (val << 8) | int(b)
    return val


def _compute_phash64(gray32: np.ndarray) -> int:
    dct = _DCT_32 @ gray32.astype(np.float32) @ _DCT_32_T
    low = dct[:8, :8].ravel()
    med = float(np.median(low[1:]))
    return _bits_to_uint64(low > med)


def _compute_dhash64(img_gray: Image.Image) -> int:
    arr = np.asarray(img_gray.resize((9, 8), Image.Resampling.BILINEAR), dtype=np.int16)
    diff = arr[:, 1:] > arr[:, :-1]
    return _bits_to_uint64(diff)


def _compute_color_signature(img_rgb: Image.Image) -> np.ndarray:
    small = np.asarray(img_rgb.resize((4, 4), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
    grid_vec = small.reshape(-1)
    hsv_img = img_rgb.resize((32, 32), Image.Resampling.BILINEAR).convert("HSV")
    hsv = np.asarray(hsv_img, dtype=np.uint8)
    h_hist = np.histogram(hsv[:, :, 0], bins=12, range=(0, 256))[0].astype(np.float32)
    s_hist = np.histogram(hsv[:, :, 1], bins=6, range=(0, 256))[0].astype(np.float32)
    v_hist = np.histogram(hsv[:, :, 2], bins=6, range=(0, 256))[0].astype(np.float32)
    h_hist /= max(float(h_hist.sum()), 1.0)
    s_hist /= max(float(s_hist.sum()), 1.0)
    v_hist /= max(float(v_hist.sum()), 1.0)
    vec = np.concatenate([grid_vec * 0.7, h_hist * 1.1, s_hist * 0.8, v_hist * 0.8]).astype(np.float32)
    norm = float(np.linalg.norm(vec))
    if norm > 1e-8:
        vec /= norm
    return vec


def _extract_classical_features(filepath: str) -> dict[str, Any] | None:
    try:
        st = os.stat(filepath)
        mtime_ns = int(st.st_mtime_ns)
        file_size = int(st.st_size)
        with open(filepath, "rb") as f:
            raw = f.read()
        sha256 = hashlib.sha256(raw).digest()
        with Image.open(io.BytesIO(raw)) as im:
            im = ImageOps.exif_transpose(im)
            rgb = im.convert("RGB")
            gray = rgb.convert("L")
            gray32_img = gray.resize((32, 32), Image.Resampling.BILINEAR)
            gray32 = np.asarray(gray32_img, dtype=np.uint8)
            phash = _compute_phash64(gray32)
            dhash = _compute_dhash64(gray)
            dhash_flip = _compute_dhash64(ImageOps.mirror(gray))
            color_vec = _compute_color_signature(rgb)
        return {
            "filepath": filepath,
            "mtime_ns": mtime_ns,
            "file_size": file_size,
            "sha256": sha256,
            "phash": phash,
            "dhash": dhash,
            "dhash_flip": dhash_flip,
            "color_vec": color_vec,
            "thumb_gray": gray32,
        }
    except Exception:
        return None


def _hamming64(a: int, b: int) -> int:
    return int((a ^ b).bit_count())


def _compute_ssim_32(a: np.ndarray, b: np.ndarray) -> float:
    x = a.astype(np.float32)
    y = b.astype(np.float32)
    mx = float(x.mean())
    my = float(y.mean())
    dx = x - mx
    dy = y - my
    vx = float((dx * dx).mean())
    vy = float((dy * dy).mean())
    cov = float((dx * dy).mean())
    c1 = (0.01 * 255.0) ** 2
    c2 = (0.03 * 255.0) ** 2
    num = (2.0 * mx * my + c1) * (2.0 * cov + c2)
    den = (mx * mx + my * my + c1) * (vx + vy + c2)
    if den <= 1e-8:
        return 1.0
    return max(-1.0, min(1.0, float(num / den)))


def _compute_orb_similarity(path_a: str, path_b: str) -> tuple[int, float]:
    try:
        import cv2
    except Exception:
        return (0, 0.0)
    try:
        def _load_gray(p: str) -> np.ndarray | None:
            data = np.fromfile(p, dtype=np.uint8)
            img = cv2.imdecode(data, cv2.IMREAD_GRAYSCALE)
            if img is None:
                return None
            h, w = img.shape[:2]
            max_dim = max(h, w)
            if max_dim > 384:
                scale = 384.0 / max_dim
                img = cv2.resize(
                    img,
                    (max(16, int(w * scale)), max(16, int(h * scale))),
                    interpolation=cv2.INTER_AREA,
                )
            return img

        ga = _load_gray(path_a)
        gb = _load_gray(path_b)
        if ga is None or gb is None:
            return (0, 0.0)
        orb = cv2.ORB_create(nfeatures=400)
        kpa, desa = orb.detectAndCompute(ga, None)
        kpb, desb = orb.detectAndCompute(gb, None)
        if desa is None or desb is None or len(kpa) < 12 or len(kpb) < 12:
            return (0, 0.0)
        bf = cv2.BFMatcher(cv2.NORM_HAMMING, crossCheck=False)
        knn = bf.knnMatch(desa, desb, k=2)
        good = []
        for pair in knn:
            if len(pair) == 2:
                m, n = pair
                if m.distance < 0.76 * n.distance:
                    good.append(m)
        min_kp = max(1, min(len(kpa), len(kpb)))
        ratio = float(len(good)) / float(min_kp)
        if len(good) >= 16:
            pts_a = np.float32([kpa[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
            pts_b = np.float32([kpb[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
            _, mask = cv2.findHomography(pts_a, pts_b, cv2.RANSAC, 6.0)
            if mask is not None:
                inliers = int(mask.sum())
                inlier_ratio = float(inliers) / float(min_kp)
                return (inliers, inlier_ratio)
        return (len(good), ratio * 0.7)
    except Exception:
        return (0, 0.0)


def _check_nvidia_gpu() -> tuple[bool, str | None]:
    exe = shutil.which("nvidia-smi")
    if not exe:
        return (False, None)
    try:
        out = subprocess.check_output(
            [exe, "--query-gpu=name,memory.total", "--format=csv,noheader"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=5,
        ).strip()
        if out:
            return (True, out.splitlines()[0].strip())
    except Exception:
        pass
    return (False, None)


def _find_cached_efficientnet_weights() -> Path | None:
    candidates: list[Path] = []
    try:
        import torch

        hub_dir = Path(torch.hub.get_dir()) / "checkpoints"
        candidates.append(hub_dir)
    except Exception:
        pass
    candidates.append(Path.home() / ".cache" / "torch" / "hub" / "checkpoints")
    candidates.append(CACHE_DIR / "models")
    for folder in candidates:
        if folder.is_dir():
            for p in folder.glob("efficientnet_b0*.pth"):
                if p.is_file() and p.stat().st_size > 10_000_000:
                    return p
    return None


def _resolve_active_view_samples(
    dataset_name: str,
    stages: list | None = None,
    filters: dict | None = None,
    saved_view_slug: str | None = None,
) -> tuple[list[str], list[str]]:
    if not dataset_name or not fo.dataset_exists(dataset_name):
        raise ValueError(f"Dataset '{dataset_name}' not found.")

    import fiftyone.server.view as fosv

    ds = fo.load_dataset(dataset_name, reload=True)
    view_name = None
    if saved_view_slug:
        try:
            doc = ds._get_saved_view_doc(saved_view_slug, slug=True)
            view_name = doc.name
        except Exception:
            view_name = None

    view = fosv.get_view(
        dataset_name,
        view_name=view_name,
        stages=stages or None,
        filters=filters or None,
        reload=False,
    )
    ids, filepaths = view.values(["id", "filepath"])
    return ([str(x) for x in ids], [str(p or "") for p in filepaths])


def _count_cache_hits(filepaths: list[str]) -> tuple[int, int]:
    if not filepaths:
        return (0, 0)
    unique_paths = list(dict.fromkeys(p for p in filepaths if p))
    if not unique_paths:
        return (0, 0)
    fast_hits = 0
    max_hits = 0
    with _DB_LOCK:
        conn = _open_cache_db()
        try:
            chunk = 800
            for idx in range(0, len(unique_paths), chunk):
                part = unique_paths[idx : idx + chunk]
                placeholders = ",".join("?" for _ in part)
                cur = conn.execute(
                    f"SELECT COUNT(*) FROM classical_cache WHERE filepath IN ({placeholders})",
                    part,
                )
                fast_hits += int(cur.fetchone()[0])
                cur2 = conn.execute(
                    f"SELECT COUNT(*) FROM embedding_cache WHERE model_tag = ? AND filepath IN ({placeholders})",
                    [MAX_MODEL_TAG] + part,
                )
                max_hits += int(cur2.fetchone()[0])
        finally:
            conn.close()
    return (fast_hits, max_hits)


def _estimate_durations(
    sample_count: int,
    fast_cached: int,
    max_cached: int,
    cpu_cores: int,
    device: str,
    has_cv2: bool,
) -> dict[str, dict[str, Any]]:
    n = max(0, int(sample_count))
    workers = max(1, min(12, int(cpu_cores or 4)))
    uncached_fast = max(0, n - fast_cached)
    uncached_max = max(0, n - max_cached)

    fast_extract = uncached_fast * (0.011 / math.sqrt(workers))
    fast_match = (n / 10000.0) * 1.4
    fast_est = max(0.8, fast_extract + fast_match) if n > 0 else 0.0

    think_extract = uncached_fast * (0.012 / math.sqrt(workers))
    think_match = (n / 10000.0) * (3.8 if has_cv2 else 2.6) + (n * 0.0018)
    think_est = max(1.2, think_extract + think_match) if n > 0 else 0.0

    if device == "cuda":
        per_img_max = 0.0055
        max_match = (n / 10000.0) * 1.2 + (n / 50000.0) ** 2 * 4.0
    elif device == "mps":
        per_img_max = 0.012
        max_match = (n / 10000.0) * 1.8 + (n / 50000.0) ** 2 * 10.0
    else:
        per_img_max = 0.095 / max(1.0, math.sqrt(workers / 2.0))
        max_match = (n / 10000.0) * 2.2 + (n / 50000.0) ** 2 * 18.0

    max_extract = uncached_max * per_img_max + (0.0 if n == 0 else 1.8)
    max_est = max(2.0, max_extract + max_match) if n > 0 else 0.0

    def _pack(est: float) -> dict[str, Any]:
        return {
            "est_sec": round(est, 1),
            "min_sec": round(est * 0.7, 1),
            "max_sec": round(est * 1.45, 1),
        }

    return {
        "fast": _pack(fast_est),
        "thinking": _pack(think_est),
        "max": _pack(max_est),
    }


def get_duplicate_capabilities(
    dataset_name: str,
    stages: list | None = None,
    filters: dict | None = None,
    saved_view_slug: str | None = None,
) -> dict[str, Any]:
    ids, filepaths = _resolve_active_view_samples(
        dataset_name, stages, filters, saved_view_slug
    )
    sample_count = len(ids)
    fast_cached, max_cached = _count_cache_hits(filepaths)
    cpu_cores = int(os.cpu_count() or 4)
    has_nvidia_gpu, nvidia_name = _check_nvidia_gpu()

    pkg_versions: dict[str, str | None] = {}
    for mod_name in ("PIL", "numpy", "scipy", "cv2", "torch", "torchvision"):
        try:
            m = __import__(mod_name)
            pkg_versions[mod_name] = str(getattr(m, "__version__", "installed"))
        except Exception:
            pkg_versions[mod_name] = None

    has_torch = pkg_versions["torch"] is not None
    has_torchvision = pkg_versions["torchvision"] is not None
    has_cv2 = pkg_versions["cv2"] is not None

    cuda_available = False
    mps_available = False
    gpu_name = nvidia_name
    if has_torch:
        try:
            import torch

            cuda_available = bool(torch.cuda.is_available())
            if cuda_available:
                gpu_name = torch.cuda.get_device_name(0)
            mps_backend = getattr(torch.backends, "mps", None)
            mps_available = bool(mps_backend and mps_backend.is_available())
        except Exception:
            pass

    if cuda_available:
        device = "cuda"
    elif mps_available:
        device = "mps"
    else:
        device = "cpu"

    weights_path = _find_cached_efficientnet_weights()
    weights_cached = weights_path is not None

    missing_items: list[str] = []
    warnings: list[str] = []
    if not has_torch:
        missing_items.append("torch")
    if not has_torchvision:
        missing_items.append("torchvision")
    if not weights_cached:
        missing_items.append("model_weights")

    if not cuda_available and not mps_available:
        if has_nvidia_gpu:
            warnings.append("nvidia_gpu_without_cuda_torch")
        else:
            warnings.append("no_gpu_cpu_fallback")
    if not has_cv2:
        warnings.append("opencv_optional")

    estimates = _estimate_durations(
        sample_count=sample_count,
        fast_cached=fast_cached,
        max_cached=max_cached,
        cpu_cores=cpu_cores,
        device=device,
        has_cv2=has_cv2,
    )

    with _SETUP_LOCK:
        setup_state = dict(_SETUP_JOB) if _SETUP_JOB else None

    return {
        "ok": True,
        "dataset": dataset_name,
        "sample_count": sample_count,
        "cached_fast_count": fast_cached,
        "cached_max_count": max_cached,
        "hardware": {
            "os": platform.system().lower(),
            "cpu_cores": cpu_cores,
            "has_nvidia_gpu": has_nvidia_gpu,
            "gpu_name": gpu_name,
            "cuda_available": cuda_available,
            "mps_available": mps_available,
            "device": device,
        },
        "packages": {
            "pillow": pkg_versions["PIL"],
            "numpy": pkg_versions["numpy"],
            "scipy": pkg_versions["scipy"],
            "cv2": pkg_versions["cv2"],
            "torch": pkg_versions["torch"],
            "torchvision": pkg_versions["torchvision"],
        },
        "max_engine": {
            "ready": bool(has_torch and has_torchvision and weights_cached),
            "can_run": bool(has_torch and has_torchvision),
            "weights_cached": weights_cached,
            "model_name": MAX_MODEL_LABEL,
            "model_size_mb": MAX_MODEL_SIZE_MB,
            "missing_items": missing_items,
            "warnings": warnings,
            "can_auto_install": True,
        },
        "estimates": estimates,
        "setup_job": setup_state,
    }


def _clean_proxy_env() -> dict[str, str]:
    env = os.environ.copy()
    existing_no = env.get("NO_PROXY") or env.get("no_proxy") or ""
    parts = [p.strip() for p in existing_no.split(",") if p.strip()]
    for host in ("localhost", "127.0.0.1", "::1"):
        if host not in parts:
            parts.append(host)
    env["NO_PROXY"] = ",".join(parts)
    env["no_proxy"] = env["NO_PROXY"]
    return env


def _run_pip_install(packages: list[str], extra_args: list[str] | None = None) -> tuple[bool, str]:
    base_cmd = [
        sys.executable,
        "-m",
        "pip",
        "install",
        "--disable-pip-version-check",
        "--no-input",
    ]
    if extra_args:
        base_cmd.extend(extra_args)
    base_cmd.extend(packages)

    env = _clean_proxy_env()
    try:
        proc = subprocess.run(
            base_cmd,
            env=env,
            capture_output=True,
            text=True,
            timeout=900,
        )
        if proc.returncode == 0:
            return (True, proc.stdout[-800:] if proc.stdout else "OK")
        err_txt = (proc.stderr or proc.stdout or "").strip()
        if "permission" in err_txt.lower() or "access is denied" in err_txt.lower():
            proc2 = subprocess.run(
                base_cmd[:4] + ["--user"] + base_cmd[4:],
                env=env,
                capture_output=True,
                text=True,
                timeout=900,
            )
            if proc2.returncode == 0:
                return (True, proc2.stdout[-800:] if proc2.stdout else "OK")
            err_txt = (proc2.stderr or proc2.stdout or err_txt).strip()
        return (False, err_txt[-1000:])
    except subprocess.TimeoutExpired:
        return (False, "pip install timed out (network or proxy may be slow/blocked).")
    except Exception as exc:
        return (False, str(exc))


def _load_or_download_max_model(device: str) -> Any:
    with _MODEL_LOCK:
        cached = _CACHED_TORCH_MODEL.get(device)
        if cached is not None:
            return cached

    import torch
    import torchvision.models as tv_models

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    weights = tv_models.EfficientNet_B0_Weights.DEFAULT
    model = tv_models.efficientnet_b0(weights=weights)
    model.classifier = torch.nn.Identity()
    model.eval()
    if device == "cuda" and torch.cuda.is_available():
        model = model.to("cuda")
    elif device == "mps":
        model = model.to("mps")
    else:
        cpu_threads = max(1, min(12, int(os.cpu_count() or 4)))
        try:
            torch.set_num_threads(cpu_threads)
        except Exception:
            pass
        model = model.to("cpu")

    with _MODEL_LOCK:
        _CACHED_TORCH_MODEL[device] = model
    return model


def _run_max_setup_worker(job: dict[str, Any], install_opencv: bool = False) -> None:
    def _upd(**kwargs: Any) -> None:
        with _SETUP_LOCK:
            job.update(kwargs)
            job["updated_at"] = time.time()

    try:
        _upd(status="running", phase="checking", progress=5.0, message="Checking system environment...")
        has_nvidia_gpu, _ = _check_nvidia_gpu()

        need_torch = False
        need_tv = False
        try:
            import torch
        except Exception:
            need_torch = True
        try:
            import torchvision
        except Exception:
            need_tv = True

        if need_torch or need_tv:
            pkgs = []
            if need_torch:
                pkgs.append("torch")
            if need_tv:
                pkgs.append("torchvision")

            if has_nvidia_gpu:
                _upd(
                    phase="installing_torch_cuda",
                    progress=18.0,
                    message="Installing PyTorch (CUDA GPU build)...",
                )
                ok, out = _run_pip_install(
                    pkgs,
                    ["--index-url", "https://download.pytorch.org/whl/cu124"],
                )
                if not ok:
                    _upd(
                        phase="installing_torch_cpu_fallback",
                        progress=35.0,
                        message="CUDA wheel unavailable; falling back to PyTorch CPU build...",
                    )
                    ok, out = _run_pip_install(
                        pkgs,
                        ["--index-url", "https://download.pytorch.org/whl/cpu"],
                    )
                    if not ok:
                        ok, out = _run_pip_install(pkgs)
            else:
                _upd(
                    phase="installing_torch_cpu",
                    progress=25.0,
                    message="Installing PyTorch + TorchVision (CPU build)...",
                )
                ok, out = _run_pip_install(
                    pkgs,
                    ["--index-url", "https://download.pytorch.org/whl/cpu"],
                )
                if not ok:
                    ok, out = _run_pip_install(pkgs)

            if not ok:
                _upd(
                    status="failed",
                    phase="failed",
                    progress=100.0,
                    error=f"Failed to install PyTorch/TorchVision. Check internet/proxy settings.\n{out}",
                )
                return

        if install_opencv:
            try:
                import cv2
            except Exception:
                _upd(
                    phase="installing_opencv",
                    progress=60.0,
                    message="Installing OpenCV (optional ORB verifier)...",
                )
                _run_pip_install(["opencv-python-headless"])

        _upd(
            phase="downloading_model",
            progress=72.0,
            message=f"Downloading {MAX_MODEL_LABEL} weights (~{MAX_MODEL_SIZE_MB} MB)...",
        )
        try:
            import torch

            dev = "cuda" if torch.cuda.is_available() else "cpu"
            _load_or_download_max_model(dev)
        except Exception as exc:
            _upd(
                status="failed",
                phase="failed",
                progress=100.0,
                error=f"Failed to download/load {MAX_MODEL_LABEL} model weights. Check internet or proxy.\n{exc}",
            )
            return

        _upd(
            status="completed",
            phase="done",
            progress=100.0,
            message="MAX AI engine is ready.",
            error=None,
        )
    except Exception as exc:
        _upd(
            status="failed",
            phase="failed",
            progress=100.0,
            error=str(exc),
        )


def start_max_setup_job(install_opencv: bool = False) -> dict[str, Any]:
    global _SETUP_JOB
    with _SETUP_LOCK:
        if _SETUP_JOB and _SETUP_JOB.get("status") == "running":
            return dict(_SETUP_JOB)
        job = {
            "id": uuid.uuid4().hex[:12],
            "status": "running",
            "phase": "starting",
            "progress": 2.0,
            "message": "Starting MAX setup...",
            "error": None,
            "started_at": time.time(),
            "updated_at": time.time(),
        }
        _SETUP_JOB = job

    t = threading.Thread(
        target=_run_max_setup_worker,
        args=(job, install_opencv),
        daemon=True,
    )
    t.start()
    return dict(job)


def get_max_setup_status() -> dict[str, Any]:
    with _SETUP_LOCK:
        if not _SETUP_JOB:
            return {"status": "idle"}
        return dict(_SETUP_JOB)


class _AnchorClusterer:
    """Anchor-guarded clustering to prevent transitive chaining on large datasets."""

    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.members: dict[int, list[int]] = {i: [i] for i in range(n)}
        self.pair_scores: dict[tuple[int, int], float] = {}

    def find(self, x: int) -> int:
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def try_union(
        self,
        a: int,
        b: int,
        score: float,
        anchor_check=None,
        max_group_size: int = 80,
    ) -> bool:
        ra = self.find(a)
        rb = self.find(b)
        key = (a, b) if a < b else (b, a)
        if score > self.pair_scores.get(key, 0.0):
            self.pair_scores[key] = score
        if ra == rb:
            return True
        ma = self.members[ra]
        mb = self.members[rb]
        if len(ma) + len(mb) > max_group_size:
            return False
        if len(ma) < len(mb):
            ra, rb = rb, ra
            ma, mb = mb, ma
        if anchor_check is not None and (len(ma) > 1 or len(mb) > 1):
            if not anchor_check(ra, rb):
                return False
        self.parent[rb] = ra
        ma.extend(mb)
        del self.members[rb]
        return True

    def build_groups(self, ids: list[str], filepaths: list[str]) -> dict[str, Any]:
        groups = []
        for root, idxs in self.members.items():
            if len(idxs) < 2:
                continue
            idxs_sorted = sorted(idxs)
            scores = []
            for p in range(len(idxs_sorted)):
                for q in range(p + 1, min(len(idxs_sorted), p + 8)):
                    k = (idxs_sorted[p], idxs_sorted[q])
                    if k in self.pair_scores:
                        scores.append(self.pair_scores[k])
            avg_sim = float(sum(scores) / len(scores)) if scores else 0.95
            groups.append(
                {
                    "indices": idxs_sorted,
                    "size": len(idxs_sorted),
                    "similarity": round(avg_sim, 4),
                }
            )
        groups.sort(key=lambda g: (-g["size"], -g["similarity"], g["indices"][0]))

        ordered_ids: list[str] = []
        group_map: dict[str, int] = {}
        group_summaries: list[dict[str, Any]] = []
        for g_idx, g in enumerate(groups, start=1):
            g_ids = [ids[i] for i in g["indices"]]
            for sid in g_ids:
                ordered_ids.append(sid)
                group_map[sid] = g_idx
            group_summaries.append(
                {
                    "group": g_idx,
                    "size": g["size"],
                    "similarity": g["similarity"],
                    "sample_ids": g_ids,
                }
            )

        duplicate_sample_count = len(ordered_ids)
        group_count = len(groups)
        extra_count = max(0, duplicate_sample_count - group_count)
        return {
            "group_count": group_count,
            "duplicate_sample_count": duplicate_sample_count,
            "extra_duplicate_count": extra_count,
            "ordered_sample_ids": ordered_ids,
            "sample_group_map": group_map,
            "groups": group_summaries[:200],
        }


def _load_or_extract_classical(
    filepaths: list[str],
    job: dict[str, Any],
    cancel_event: threading.Event,
    progress_start: float,
    progress_end: float,
) -> list[dict[str, Any] | None]:
    n = len(filepaths)
    results: list[dict[str, Any] | None] = [None] * n
    if n == 0:
        return results

    stat_map: dict[str, tuple[int, int]] = {}
    unique_paths: list[str] = []
    seen_p: set[str] = set()
    for p in filepaths:
        if p and p not in seen_p:
            seen_p.add(p)
            unique_paths.append(p)
            try:
                st = os.stat(p)
                stat_map[p] = (int(st.st_mtime_ns), int(st.st_size))
            except Exception:
                pass

    cached_by_path: dict[str, dict[str, Any]] = {}
    with _DB_LOCK:
        conn = _open_cache_db()
        try:
            chunk = 700
            for idx in range(0, len(unique_paths), chunk):
                part = unique_paths[idx : idx + chunk]
                placeholders = ",".join("?" for _ in part)
                cur = conn.execute(
                    f"""
                    SELECT filepath, mtime_ns, file_size, sha256, phash, dhash, dhash_flip, color_vec, thumb_gray
                    FROM classical_cache
                    WHERE filepath IN ({placeholders})
                    """,
                    part,
                )
                for row in cur.fetchall():
                    fp = row[0]
                    expected = stat_map.get(fp)
                    if expected and expected[0] == row[1] and expected[1] == row[2]:
                        cached_by_path[fp] = {
                            "filepath": fp,
                            "mtime_ns": row[1],
                            "file_size": row[2],
                            "sha256": bytes(row[3]),
                            "phash": _int64_to_uint64(int(row[4])),
                            "dhash": _int64_to_uint64(int(row[5])),
                            "dhash_flip": _int64_to_uint64(int(row[6])),
                            "color_vec": np.frombuffer(row[7], dtype=np.float32).copy(),
                            "thumb_gray": np.frombuffer(row[8], dtype=np.uint8).reshape(32, 32).copy(),
                        }
        finally:
            conn.close()

    missing_paths = [p for p in unique_paths if p not in cached_by_path and p in stat_map]
    done_count = len(cached_by_path)
    total_unique = max(1, len(unique_paths))

    def _update_prog(done: int, t0: float, processed_new: int) -> None:
        frac = min(1.0, done / float(total_unique))
        prog = progress_start + (progress_end - progress_start) * frac
        eta = None
        if processed_new >= 8 and len(missing_paths) > processed_new:
            elapsed = max(0.05, time.time() - t0)
            rate = processed_new / elapsed
            rem_extract = (len(missing_paths) - processed_new) / max(rate, 0.1)
            eta = round(rem_extract + max(1.0, n / 8000.0), 1)
        with _JOBS_LOCK:
            job["progress"] = round(prog, 2)
            job["processed"] = done
            job["total"] = total_unique
            if eta is not None:
                prev_eta = job.get("eta_sec")
                job["eta_sec"] = round(prev_eta * 0.7 + eta * 0.3, 1) if prev_eta else eta

    t0 = time.time()
    _update_prog(done_count, t0, 0)

    if missing_paths:
        workers = max(2, min(12, int(os.cpu_count() or 4)))
        pending_writes: list[tuple] = []
        processed_new = 0
        last_ui_ts = 0.0

        def _flush_writes() -> None:
            if not pending_writes:
                return
            batch = list(pending_writes)
            pending_writes.clear()
            with _DB_LOCK:
                conn = _open_cache_db()
                try:
                    conn.executemany(
                        """
                        INSERT OR REPLACE INTO classical_cache
                        (filepath, mtime_ns, file_size, sha256, phash, dhash, dhash_flip, color_vec, thumb_gray)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        batch,
                    )
                    conn.commit()
                finally:
                    conn.close()

        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            batch_size = 256
            for start in range(0, len(missing_paths), batch_size):
                if cancel_event.is_set():
                    break
                sub = missing_paths[start : start + batch_size]
                for feat in ex.map(_extract_classical_features, sub):
                    if cancel_event.is_set():
                        break
                    processed_new += 1
                    done_count += 1
                    if feat is not None:
                        cached_by_path[feat["filepath"]] = feat
                        pending_writes.append(
                            (
                                feat["filepath"],
                                feat["mtime_ns"],
                                feat["file_size"],
                                feat["sha256"],
                                _uint64_to_int64(feat["phash"]),
                                _uint64_to_int64(feat["dhash"]),
                                _uint64_to_int64(feat["dhash_flip"]),
                                feat["color_vec"].tobytes(),
                                feat["thumb_gray"].tobytes(),
                            )
                        )
                        if len(pending_writes) >= 400:
                            _flush_writes()
                    now = time.time()
                    if now - last_ui_ts >= 0.25:
                        last_ui_ts = now
                        _update_prog(done_count, t0, processed_new)
        _flush_writes()
        _update_prog(done_count, t0, processed_new)

    for idx, p in enumerate(filepaths):
        results[idx] = cached_by_path.get(p)
    return results


def _build_hash_candidate_pairs(
    feats: list[dict[str, Any] | None],
    include_flip: bool,
    max_bucket: int = 350,
    max_per_node: int = 24,
) -> list[tuple[int, int]]:
    buckets_p4: dict[tuple[int, int], list[int]] = defaultdict(list)
    buckets_d4: dict[tuple[int, int], list[int]] = defaultdict(list)
    buckets_p8: dict[tuple[int, int], list[int]] = defaultdict(list)
    buckets_df4: dict[tuple[int, int], list[int]] = defaultdict(list)

    for idx, f in enumerate(feats):
        if f is None:
            continue
        ph = f["phash"]
        dh = f["dhash"]
        for b in range(4):
            shift = b * 16
            buckets_p4[(b, (ph >> shift) & 0xFFFF)].append(idx)
            buckets_d4[(b, (dh >> shift) & 0xFFFF)].append(idx)
        for b in range(8):
            shift = b * 8
            buckets_p8[(b, (ph >> shift) & 0xFF)].append(idx)
        if include_flip:
            df = f["dhash_flip"]
            for b in range(4):
                shift = b * 16
                buckets_df4[(b, (df >> shift) & 0xFFFF)].append(idx)

    pair_set: set[tuple[int, int]] = set()
    node_deg: dict[int, int] = defaultdict(int)

    def _collect(bucket_dict: dict[tuple[int, int], list[int]], cap: int) -> None:
        for idxs in bucket_dict.values():
            m = len(idxs)
            if m < 2:
                continue
            limit = min(m, cap)
            for a_pos in range(limit):
                i = idxs[a_pos]
                if node_deg[i] >= max_per_node * 3:
                    continue
                for b_pos in range(a_pos + 1, limit):
                    j = idxs[b_pos]
                    pair = (i, j) if i < j else (j, i)
                    if pair not in pair_set:
                        pair_set.add(pair)
                        node_deg[i] += 1
                        node_deg[j] += 1

    _collect(buckets_p4, max_bucket)
    _collect(buckets_d4, max_bucket)
    _collect(buckets_p8, min(140, max_bucket))

    if include_flip:
        for key, flip_idxs in buckets_df4.items():
            orig_idxs = buckets_d4.get(key)
            if not orig_idxs:
                continue
            for i in flip_idxs[:120]:
                for j in orig_idxs[:120]:
                    if i == j:
                        continue
                    pair = (i, j) if i < j else (j, i)
                    pair_set.add(pair)

    return list(pair_set)


def _add_color_vector_candidates(
    feats: list[dict[str, Any] | None],
    pair_set: set[tuple[int, int]],
    min_sim: float = 0.975,
    top_k: int = 12,
    cancel_event: threading.Event | None = None,
) -> None:
    valid_idxs = [i for i, f in enumerate(feats) if f is not None]
    m = len(valid_idxs)
    if m < 2:
        return
    mat = np.stack([feats[i]["color_vec"] for i in valid_idxs], axis=0).astype(np.float32)
    chunk = 512
    for start in range(0, m, chunk):
        if cancel_event and cancel_event.is_set():
            break
        end = min(m, start + chunk)
        sims = mat[start:end] @ mat.T
        for row_off in range(end - start):
            row_idx = start + row_off
            row = sims[row_off]
            row[row_idx] = -1.0
            hits = np.flatnonzero(row >= min_sim)
            if hits.size == 0:
                continue
            if hits.size > top_k:
                top_pos = np.argpartition(row[hits], -top_k)[-top_k:]
                hits = hits[top_pos]
            gi = valid_idxs[row_idx]
            for h in hits:
                gj = valid_idxs[int(h)]
                if gi != gj:
                    pair_set.add((gi, gj) if gi < gj else (gj, gi))


def _run_fast_or_thinking(
    mode: str,
    ids: list[str],
    filepaths: list[str],
    job: dict[str, Any],
    cancel_event: threading.Event,
) -> dict[str, Any]:
    n = len(ids)
    is_thinking = mode == "thinking"

    with _JOBS_LOCK:
        job["phase"] = "extracting_signatures"
    feats = _load_or_extract_classical(
        filepaths,
        job,
        cancel_event,
        progress_start=2.0,
        progress_end=68.0 if is_thinking else 76.0,
    )
    if cancel_event.is_set():
        return {}

    clusterer = _AnchorClusterer(n)

    with _JOBS_LOCK:
        job["phase"] = "exact_matching"
        job["progress"] = 72.0 if is_thinking else 80.0
    sha_buckets: dict[bytes, list[int]] = defaultdict(list)
    for i, f in enumerate(feats):
        if f is not None:
            sha_buckets[f["sha256"]].append(i)
    exact_pairs: set[tuple[int, int]] = set()
    for idxs in sha_buckets.values():
        if len(idxs) > 1:
            anchor = idxs[0]
            for other in idxs[1:]:
                clusterer.try_union(anchor, other, 1.0, max_group_size=250)
                pair = (anchor, other) if anchor < other else (other, anchor)
                exact_pairs.add(pair)

    if cancel_event.is_set():
        return {}

    with _JOBS_LOCK:
        job["phase"] = "indexing_candidates"
        job["progress"] = 78.0 if is_thinking else 86.0

    cand_list = _build_hash_candidate_pairs(
        feats,
        include_flip=is_thinking,
        max_bucket=320 if is_thinking else 240,
        max_per_node=28 if is_thinking else 18,
    )
    cand_set = set(cand_list)
    if is_thinking:
        _add_color_vector_candidates(
            feats,
            cand_set,
            min_sim=0.978,
            top_k=10,
            cancel_event=cancel_event,
        )
    cand_list = [p for p in cand_set if p not in exact_pairs]

    if cancel_event.is_set():
        return {}

    with _JOBS_LOCK:
        job["phase"] = "verifying_pairs" if is_thinking else "comparing_hashes"
        job["progress"] = 82.0 if is_thinking else 90.0

    verified_edges: list[tuple[float, int, int]] = []
    total_cands = max(1, len(cand_list))
    t_verify = time.time()
    orb_budget = 1600
    orb_used = 0
    has_cv2 = False
    if is_thinking:
        try:
            import cv2

            has_cv2 = True
        except Exception:
            has_cv2 = False

    for c_idx, (i, j) in enumerate(cand_list):
        if cancel_event.is_set():
            return {}
        fi = feats[i]
        fj = feats[j]
        if fi is None or fj is None:
            continue
        if clusterer.find(i) == clusterer.find(j):
            continue

        hp = _hamming64(fi["phash"], fj["phash"])
        hd = _hamming64(fi["dhash"], fj["dhash"])
        cs = float(np.dot(fi["color_vec"], fj["color_vec"]))

        if not is_thinking:
            if (hp <= 6 and hd <= 8 and cs >= 0.90) or (hp <= 4 and hd <= 10 and cs >= 0.87):
                ssim = _compute_ssim_32(fi["thumb_gray"], fj["thumb_gray"])
                if ssim >= 0.78:
                    score = 0.4 * (1.0 - hp / 64.0) + 0.3 * (1.0 - hd / 64.0) + 0.3 * max(0.0, ssim)
                    verified_edges.append((score, i, j))
        else:
            hdf = min(
                _hamming64(fi["dhash_flip"], fj["dhash"]),
                _hamming64(fi["dhash"], fj["dhash_flip"]),
            )
            if hp > 16 and hd > 16 and hdf > 10 and cs < 0.972:
                continue

            ssim_direct = _compute_ssim_32(fi["thumb_gray"], fj["thumb_gray"])
            ssim_flip = (
                _compute_ssim_32(np.fliplr(fi["thumb_gray"]), fj["thumb_gray"])
                if hdf <= 10
                else -1.0
            )
            best_ssim = max(ssim_direct, ssim_flip)

            accepted = False
            score = 0.0
            if best_ssim >= 0.88 and cs >= 0.90:
                accepted = True
                score = 0.55 * best_ssim + 0.25 * cs + 0.20 * (1.0 - min(hp, hd, hdf) / 64.0)
            elif (hp <= 8 and hd <= 10 and best_ssim >= 0.78 and cs >= 0.88) or (
                hdf <= 7 and ssim_flip >= 0.82 and cs >= 0.88
            ):
                accepted = True
                score = 0.45 * best_ssim + 0.25 * cs + 0.30 * (1.0 - min(hp, hd, hdf) / 64.0)
            elif has_cv2 and orb_used < orb_budget and cs >= 0.85 and (best_ssim >= 0.66 or hp <= 13 or hd <= 13):
                orb_used += 1
                inliers, ratio = _compute_orb_similarity(filepaths[i], filepaths[j])
                if inliers >= 24 and ratio >= 0.18:
                    accepted = True
                    score = min(0.98, 0.78 + ratio * 0.45)

            if accepted:
                verified_edges.append((score, i, j))

        if (c_idx & 511) == 0:
            frac = c_idx / float(total_cands)
            base_p = 82.0 if is_thinking else 90.0
            end_p = 96.0
            elapsed = max(0.05, time.time() - t_verify)
            eta = ((total_cands - c_idx) / max(1.0, c_idx / elapsed)) if c_idx > 200 else None
            with _JOBS_LOCK:
                job["progress"] = round(base_p + (end_p - base_p) * frac, 2)
                if eta is not None:
                    job["eta_sec"] = round(eta, 1)

    with _JOBS_LOCK:
        job["phase"] = "clustering"
        job["progress"] = 97.0

    verified_edges.sort(key=lambda x: -x[0])

    def _anchor_ok(ra: int, rb: int) -> bool:
        fa = feats[ra]
        fb = feats[rb]
        if fa is None or fb is None:
            return False
        if fa["sha256"] == fb["sha256"]:
            return True
        cs = float(np.dot(fa["color_vec"], fb["color_vec"]))
        if cs < 0.84:
            return False
        s1 = _compute_ssim_32(fa["thumb_gray"], fb["thumb_gray"])
        if s1 >= 0.74:
            return True
        if is_thinking:
            s2 = _compute_ssim_32(np.fliplr(fa["thumb_gray"]), fb["thumb_gray"])
            if s2 >= 0.78:
                return True
        return False

    for score, i, j in verified_edges:
        clusterer.try_union(i, j, score, anchor_check=_anchor_ok, max_group_size=120)

    return clusterer.build_groups(ids, filepaths)


def _decode_for_max(filepath: str) -> np.ndarray | None:
    try:
        with Image.open(filepath) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            im = im.resize((224, 224), Image.Resampling.BILINEAR)
            arr = np.asarray(im, dtype=np.float32) / 255.0
            chw = np.transpose(arr, (2, 0, 1))
            chw = (chw - _IMAGENET_MEAN) / _IMAGENET_STD
            return chw
    except Exception:
        return None


def _run_max_deep_ai(
    ids: list[str],
    filepaths: list[str],
    job: dict[str, Any],
    cancel_event: threading.Event,
) -> dict[str, Any]:
    import torch

    n = len(ids)
    with _JOBS_LOCK:
        job["phase"] = "extracting_signatures"
    feats = _load_or_extract_classical(
        filepaths,
        job,
        cancel_event,
        progress_start=2.0,
        progress_end=18.0,
    )
    if cancel_event.is_set():
        return {}

    device = "cuda" if torch.cuda.is_available() else (
        "mps" if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available() else "cpu"
    )

    with _JOBS_LOCK:
        job["phase"] = "loading_ai_model"
        job["progress"] = 20.0
    model = _load_or_download_max_model(device)
    if cancel_event.is_set():
        return {}

    stat_map: dict[str, tuple[int, int]] = {}
    unique_paths: list[str] = []
    seen_p: set[str] = set()
    for p in filepaths:
        if p and p not in seen_p:
            seen_p.add(p)
            unique_paths.append(p)
            try:
                st = os.stat(p)
                stat_map[p] = (int(st.st_mtime_ns), int(st.st_size))
            except Exception:
                pass

    emb_by_path: dict[str, np.ndarray] = {}
    with _DB_LOCK:
        conn = _open_cache_db()
        try:
            chunk = 700
            for idx in range(0, len(unique_paths), chunk):
                part = unique_paths[idx : idx + chunk]
                placeholders = ",".join("?" for _ in part)
                cur = conn.execute(
                    f"""
                    SELECT filepath, mtime_ns, file_size, emb_vec
                    FROM embedding_cache
                    WHERE model_tag = ? AND filepath IN ({placeholders})
                    """,
                    [MAX_MODEL_TAG] + part,
                )
                for row in cur.fetchall():
                    fp = row[0]
                    expected = stat_map.get(fp)
                    if expected and expected[0] == row[1] and expected[1] == row[2]:
                        vec = np.frombuffer(row[3], dtype=np.float16).astype(np.float32)
                        emb_by_path[fp] = vec
        finally:
            conn.close()

    missing = [p for p in unique_paths if p not in emb_by_path and p in stat_map]
    total_unique = max(1, len(unique_paths))
    done_emb = len(emb_by_path)

    with _JOBS_LOCK:
        job["phase"] = "extracting_ai_embeddings"
        job["processed"] = done_emb
        job["total"] = total_unique

    if missing:
        batch_size = 64 if device == "cuda" else 24
        decode_workers = max(2, min(8, int(os.cpu_count() or 4)))
        t0 = time.time()
        processed_new = 0
        pending_writes: list[tuple] = []

        def _flush_emb() -> None:
            if not pending_writes:
                return
            batch = list(pending_writes)
            pending_writes.clear()
            with _DB_LOCK:
                conn = _open_cache_db()
                try:
                    conn.executemany(
                        """
                        INSERT OR REPLACE INTO embedding_cache
                        (filepath, model_tag, mtime_ns, file_size, emb_vec)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                        batch,
                    )
                    conn.commit()
                finally:
                    conn.close()

        with concurrent.futures.ThreadPoolExecutor(max_workers=decode_workers) as ex:
            with torch.inference_mode():
                for start in range(0, len(missing), batch_size):
                    if cancel_event.is_set():
                        break
                    sub = missing[start : start + batch_size]
                    decoded = list(ex.map(_decode_for_max, sub))
                    valid_paths = []
                    tensors = []
                    for p, arr in zip(sub, decoded):
                        if arr is not None:
                            valid_paths.append(p)
                            tensors.append(arr)
                    if tensors:
                        batch_np = np.stack(tensors, axis=0)
                        inp = torch.from_numpy(batch_np).to(device, non_blocking=(device == "cuda"))
                        out = model(inp)
                        out_np = out.detach().cpu().numpy().astype(np.float32)
                        norms = np.linalg.norm(out_np, axis=1, keepdims=True)
                        norms = np.maximum(norms, 1e-8)
                        out_np /= norms
                        for p, vec in zip(valid_paths, out_np):
                            emb_by_path[p] = vec
                            mtime_ns, fsize = stat_map[p]
                            pending_writes.append(
                                (
                                    p,
                                    MAX_MODEL_TAG,
                                    mtime_ns,
                                    fsize,
                                    vec.astype(np.float16).tobytes(),
                                )
                            )
                    processed_new += len(sub)
                    done_emb += len(sub)
                    if len(pending_writes) >= 256:
                        _flush_emb()

                    elapsed = max(0.05, time.time() - t0)
                    rate = processed_new / elapsed
                    rem_emb = max(0, len(missing) - processed_new) / max(rate, 0.05)
                    rem_match = max(1.0, (n / 10000.0) * 2.5)
                    frac = min(1.0, done_emb / float(total_unique))
                    with _JOBS_LOCK:
                        job["progress"] = round(20.0 + 62.0 * frac, 2)
                        job["processed"] = done_emb
                        job["total"] = total_unique
                        prev_eta = job.get("eta_sec")
                        est_eta = rem_emb + rem_match
                        job["eta_sec"] = round(prev_eta * 0.65 + est_eta * 0.35, 1) if prev_eta else round(est_eta, 1)
        _flush_emb()

    if cancel_event.is_set():
        return {}

    clusterer = _AnchorClusterer(n)
    with _JOBS_LOCK:
        job["phase"] = "exact_matching"
        job["progress"] = 83.0
    sha_buckets: dict[bytes, list[int]] = defaultdict(list)
    for i, f in enumerate(feats):
        if f is not None:
            sha_buckets[f["sha256"]].append(i)
    for idxs in sha_buckets.values():
        if len(idxs) > 1:
            anchor = idxs[0]
            for other in idxs[1:]:
                clusterer.try_union(anchor, other, 1.0, max_group_size=250)

    valid_idxs = [i for i, p in enumerate(filepaths) if p in emb_by_path]
    m = len(valid_idxs)
    if m < 2:
        return clusterer.build_groups(ids, filepaths)

    with _JOBS_LOCK:
        job["phase"] = "matching_ai_embeddings"
        job["progress"] = 85.0

    mat = np.stack([emb_by_path[filepaths[i]] for i in valid_idxs], axis=0).astype(np.float32)
    cand_edges: list[tuple[float, int, int]] = []
    seen_pairs: set[tuple[int, int]] = set()
    chunk = 512
    top_k = 20
    sim_floor = 0.885
    t_match = time.time()

    use_gpu_gemm = device == "cuda" and m <= 65000
    mat_t = torch.from_numpy(mat).to("cuda") if use_gpu_gemm else None

    for start in range(0, m, chunk):
        if cancel_event.is_set():
            return {}
        end = min(m, start + chunk)
        if use_gpu_gemm and mat_t is not None:
            with torch.inference_mode():
                sims = (mat_t[start:end] @ mat_t.T).detach().cpu().numpy()
        else:
            sims = mat[start:end] @ mat.T

        for row_off in range(end - start):
            row_i = start + row_off
            row = sims[row_off]
            row[row_i] = -1.0
            hits = np.flatnonzero(row >= sim_floor)
            if hits.size == 0:
                continue
            if hits.size > top_k:
                top_pos = np.argpartition(row[hits], -top_k)[-top_k:]
                hits = hits[top_pos]
            gi = valid_idxs[row_i]
            for h in hits:
                gj = valid_idxs[int(h)]
                if gi == gj:
                    continue
                pair = (gi, gj) if gi < gj else (gj, gi)
                if pair in seen_pairs:
                    continue
                seen_pairs.add(pair)
                cand_edges.append((float(row[int(h)]), pair[0], pair[1]))

        frac = end / float(m)
        elapsed = max(0.05, time.time() - t_match)
        eta = ((m - end) / max(1.0, end / elapsed)) if end > chunk else None
        with _JOBS_LOCK:
            job["progress"] = round(85.0 + 10.0 * frac, 2)
            if eta is not None:
                job["eta_sec"] = round(eta + 1.0, 1)

    with _JOBS_LOCK:
        job["phase"] = "verifying_pairs"
        job["progress"] = 96.0

    has_cv2 = False
    try:
        import cv2

        has_cv2 = True
    except Exception:
        has_cv2 = False

    orb_budget = 1200
    orb_used = 0
    cand_edges.sort(key=lambda x: -x[0])
    final_edges: list[tuple[float, int, int]] = []

    for cos_sim, i, j in cand_edges:
        if cancel_event.is_set():
            return {}
        if clusterer.find(i) == clusterer.find(j):
            continue
        fi = feats[i]
        fj = feats[j]
        cs = float(np.dot(fi["color_vec"], fj["color_vec"])) if (fi and fj) else 0.9
        ssim = _compute_ssim_32(fi["thumb_gray"], fj["thumb_gray"]) if (fi and fj) else 0.8

        if cos_sim >= 0.945 and cs >= 0.80:
            final_edges.append((cos_sim, i, j))
        elif cos_sim >= 0.915 and cs >= 0.86 and ssim >= 0.68:
            final_edges.append((0.75 * cos_sim + 0.25 * ssim, i, j))
        elif cos_sim >= 0.885 and has_cv2 and orb_used < orb_budget and cs >= 0.82:
            orb_used += 1
            inliers, ratio = _compute_orb_similarity(filepaths[i], filepaths[j])
            if inliers >= 20 and ratio >= 0.16:
                final_edges.append((0.7 * cos_sim + 0.3 * min(1.0, ratio * 2.5), i, j))

    with _JOBS_LOCK:
        job["phase"] = "clustering"
        job["progress"] = 98.5

    idx_to_pos = {gi: pos for pos, gi in enumerate(valid_idxs)}

    def _max_anchor_ok(ra: int, rb: int) -> bool:
        pa = idx_to_pos.get(ra)
        pb = idx_to_pos.get(rb)
        if pa is None or pb is None:
            return False
        sim = float(np.dot(mat[pa], mat[pb]))
        return sim >= 0.87

    for score, i, j in final_edges:
        clusterer.try_union(i, j, score, anchor_check=_max_anchor_ok, max_group_size=120)

    return clusterer.build_groups(ids, filepaths)


def _run_duplicate_job_worker(
    job: dict[str, Any],
    cancel_event: threading.Event,
    dataset_name: str,
    mode: str,
    stages: list | None,
    filters: dict | None,
    saved_view_slug: str | None,
) -> None:
    try:
        with _JOBS_LOCK:
            job["status"] = "running"
            job["phase"] = "loading_view"
            job["progress"] = 1.0

        ids, filepaths = _resolve_active_view_samples(
            dataset_name, stages, filters, saved_view_slug
        )
        n = len(ids)
        with _JOBS_LOCK:
            job["sample_count"] = n
            job["total"] = n

        if cancel_event.is_set():
            with _JOBS_LOCK:
                job["status"] = "cancelled"
                job["phase"] = "cancelled"
                job["eta_sec"] = 0.0
            return

        if n < 2:
            with _JOBS_LOCK:
                job["status"] = "completed"
                job["phase"] = "done"
                job["progress"] = 100.0
                job["eta_sec"] = 0.0
                job["result"] = {
                    "mode": mode,
                    "sample_count": n,
                    "group_count": 0,
                    "duplicate_sample_count": 0,
                    "extra_duplicate_count": 0,
                    "ordered_sample_ids": [],
                    "sample_group_map": {},
                    "groups": [],
                }
            return

        if mode == "max":
            try:
                import torch
                import torchvision
            except Exception:
                with _JOBS_LOCK:
                    job["status"] = "failed"
                    job["phase"] = "failed"
                    job["error"] = "PyTorch and TorchVision are required for MAX mode. Use auto-install first."
                return
            res = _run_max_deep_ai(ids, filepaths, job, cancel_event)
        else:
            res = _run_fast_or_thinking(mode, ids, filepaths, job, cancel_event)

        if cancel_event.is_set():
            with _JOBS_LOCK:
                job["status"] = "cancelled"
                job["phase"] = "cancelled"
                job["eta_sec"] = 0.0
            return

        res["mode"] = mode
        res["sample_count"] = n
        res["elapsed_sec"] = round(time.time() - job["started_at"], 2)

        with _JOBS_LOCK:
            job["status"] = "completed"
            job["phase"] = "done"
            job["progress"] = 100.0
            job["eta_sec"] = 0.0
            job["result"] = res
    except Exception as exc:
        with _JOBS_LOCK:
            job["status"] = "failed"
            job["phase"] = "failed"
            job["error"] = str(exc)


def start_duplicate_scan_job(
    dataset_name: str,
    mode: str = "thinking",
    stages: list | None = None,
    filters: dict | None = None,
    saved_view_slug: str | None = None,
) -> dict[str, Any]:
    clean_mode = (mode or "thinking").strip().lower()
    if clean_mode not in ("fast", "thinking", "max"):
        clean_mode = "thinking"

    job_id = uuid.uuid4().hex[:12]
    cancel_event = threading.Event()
    job: dict[str, Any] = {
        "job_id": job_id,
        "dataset": dataset_name,
        "mode": clean_mode,
        "status": "running",
        "phase": "starting",
        "progress": 0.0,
        "processed": 0,
        "total": 0,
        "sample_count": 0,
        "eta_sec": None,
        "error": None,
        "result": None,
        "started_at": time.time(),
        "_cancel": cancel_event,
    }

    with _JOBS_LOCK:
        stale = [
            jid
            for jid, j in _JOBS.items()
            if j.get("status") in ("completed", "failed", "cancelled")
            and (time.time() - float(j.get("started_at", 0))) > 1800
        ]
        for jid in stale:
            del _JOBS[jid]
        _JOBS[job_id] = job

    t = threading.Thread(
        target=_run_duplicate_job_worker,
        args=(job, cancel_event, dataset_name, clean_mode, stages, filters, saved_view_slug),
        daemon=True,
    )
    t.start()
    return get_duplicate_job_status(job_id)


def get_duplicate_job_status(job_id: str) -> dict[str, Any]:
    with _JOBS_LOCK:
        job = _JOBS.get(job_id)
        if not job:
            return {"ok": False, "error": "Job not found."}
        out = {k: v for k, v in job.items() if not k.startswith("_")}
        out["ok"] = True
        out["elapsed_sec"] = round(time.time() - float(job.get("started_at", time.time())), 1)
        return out


def cancel_duplicate_job(job_id: str) -> dict[str, Any]:
    with _JOBS_LOCK:
        job = _JOBS.get(job_id)
        if not job:
            return {"ok": False, "error": "Job not found."}
        ev = job.get("_cancel")
        if isinstance(ev, threading.Event):
            ev.set()
        if job.get("status") == "running":
            job["phase"] = "cancelling"
        return {"ok": True, "job_id": job_id, "status": job.get("status")}
