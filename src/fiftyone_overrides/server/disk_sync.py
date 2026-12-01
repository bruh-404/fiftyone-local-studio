"""
Disk synchronization, format validation, dataset import, and Recycle Bin utilities.
"""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import ctypes
import json
import logging
import mimetypes
import os
if os.name == 'nt':
    from ctypes import wintypes
from pathlib import Path
import shutil
import string
import tempfile
import threading
import time
import uuid
import xml.etree.ElementTree as ET

from bson import ObjectId
from PIL import Image, ImageOps
import pymongo
import yaml

import fiftyone as fo
import fiftyone.core.annotation.constants as foac
import fiftyone.core.json as foj
import fiftyone.core.labels as fol
import fiftyone.core.metadata as fomm
from fiftyone.core.odm.database import get_db_conn

logger = logging.getLogger(__name__)

_DISK_LOCK = threading.RLock()
_META_LOCK_GUARD = threading.Lock()
_META_LOCKS: dict[str, threading.Lock] = {}
_META_BG_RUNNING: set[str] = set()

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"}

SUPPORTED_FORMATS = [
    {
        "id": "auto",
        "label": "Auto-detect (YOLO / COCO / VOC / Classification / Images)",
        "description": "Inspect folder layout and automatically detect the dataset type.",
    },
    {
        "id": "yolo",
        "label": "YOLOv5 / YOLOv8 Detection (data.yaml + images/labels)",
        "description": "YOLO detection dataset with data.yaml / dataset.yaml and per-image .txt labels.",
    },
    {
        "id": "coco",
        "label": "COCO Detection (JSON + images)",
        "description": "COCO format JSON file(s) with images, annotations, and categories.",
    },
    {
        "id": "voc",
        "label": "Pascal VOC Detection (XML + images)",
        "description": "Pascal VOC XML annotation files paired with image files.",
    },
    {
        "id": "classification_tree",
        "label": "Classification Directory Tree",
        "description": "Class subfolders containing images (one folder per class).",
    },
    {
        "id": "image_dir",
        "label": "Image Directory (Images Only)",
        "description": "Unlabeled images in a directory or split folders (train/val/test).",
    },
]

_SPLIT_ALIASES = {
    "train": "train",
    "training": "train",
    "val": "val",
    "valid": "val",
    "validation": "val",
    "test": "test",
    "testing": "test",
}

if os.name == 'nt':
    class _SHFILEOPSTRUCTW(ctypes.Structure):
        _fields_ = [
            ("hwnd", wintypes.HWND),
            ("wFunc", ctypes.c_uint),
            ("pFrom", wintypes.LPCWSTR),
            ("pTo", wintypes.LPCWSTR),
            ("fFlags", wintypes.WORD),
            ("fAnyOperationsAborted", wintypes.BOOL),
            ("hNameMappings", ctypes.c_void_p),
            ("lpszProgressTitle", wintypes.LPCWSTR),
        ]

def send_paths_to_recycle_bin(paths: list[str]) -> list[str]:
    """Move existing files to the Windows Recycle Bin in batches."""
    normalized: list[str] = []
    seen: set[str] = set()
    for raw in paths:
        if not raw:
            continue
        abs_path = os.path.abspath(raw)
        key = os.path.normcase(abs_path)
        if key not in seen and os.path.exists(abs_path):
            seen.add(key)
            normalized.append(abs_path)

    if not normalized:
        return []

    if os.name != "nt":
        try:
            from send2trash import send2trash
        except Exception:
            send2trash = None
        for path in normalized:
            if send2trash is not None:
                try:
                    send2trash(path)
                    continue
                except Exception:
                    pass
            os.remove(path)
        return normalized

    FO_DELETE = 3
    FOF_SILENT = 0x0004
    FOF_NOCONFIRMATION = 0x0010
    FOF_ALLOWUNDO = 0x0040
    FOF_NOERRORUI = 0x0400
    flags = FOF_ALLOWUNDO | FOF_NOCONFIRMATION | FOF_NOERRORUI | FOF_SILENT

    moved: list[str] = []
    chunk_size = 150
    for i in range(0, len(normalized), chunk_size):
        chunk = normalized[i : i + chunk_size]
        op = _SHFILEOPSTRUCTW()
        op.hwnd = None
        op.wFunc = FO_DELETE
        op.pFrom = "\0".join(chunk) + "\0\0"
        op.pTo = None
        op.fFlags = flags
        op.fAnyOperationsAborted = False
        op.hNameMappings = None
        op.lpszProgressTitle = None

        rc = ctypes.windll.shell32.SHFileOperationW(ctypes.byref(op))
        if rc != 0 or op.fAnyOperationsAborted:
            raise OSError(
                f"Failed to move files to Windows Recycle Bin (SHFileOperationW code={rc})"
            )
        moved.extend(chunk)

    return moved

def _atomic_write_text(path: Path, text: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        prefix=".fo_tmp_", suffix=path.suffix, dir=str(path.parent)
    )
    try:
        with os.fdopen(fd, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(text)
        os.replace(tmp_name, path)
    except Exception:
        if os.path.exists(tmp_name):
            try:
                os.remove(tmp_name)
            except OSError:
                pass
        raise

def _read_image_metadata(path: Path) -> fomm.ImageMetadata:
    width = height = num_channels = None
    try:
        with Image.open(path) as img:
            width, height = img.size
            try:
                if img.getexif().get(274, 1) in (5, 6, 7, 8):
                    width, height = height, width
            except Exception:
                pass
            num_channels = len(img.getbands())
    except Exception:
        pass
    size_bytes = path.stat().st_size if path.exists() else None
    mime_type = mimetypes.guess_type(str(path))[0]
    return fomm.ImageMetadata(
        size_bytes=size_bytes,
        mime_type=mime_type,
        width=width,
        height=height,
        num_channels=num_channels,
    )

def _get_meta_lock(dataset_name: str) -> threading.Lock:
    with _META_LOCK_GUARD:
        lock = _META_LOCKS.get(dataset_name)
        if lock is None:
            lock = threading.Lock()
            _META_LOCKS[dataset_name] = lock
        return lock

_MISSING_META_QUERY = {
    "$or": [
        {"metadata": None},
        {"metadata.width": None},
        {"metadata.width": {"$lte": 0}},
        {"metadata.height": None},
        {"metadata.height": {"$lte": 0}},
        {"metadata.size_bytes": None},
    ]
}

def ensure_dataset_metadata(ds: fo.Dataset) -> int:
    """Populate missing image width, height, channels, mime_type, and size_bytes fast."""
    coll = ds._sample_collection
    lock = _get_meta_lock(ds.name)
    with lock:
        missing_docs = list(coll.find(_MISSING_META_QUERY, {"_id": 1, "filepath": 1}))
        if not missing_docs:
            return 0

        if "metadata" not in ds.get_field_schema():
            try:
                ds.add_sample_field(
                    "metadata",
                    fo.EmbeddedDocumentField,
                    embedded_doc_type=fo.ImageMetadata,
                )
            except Exception:
                pass

        def _compute_one(doc):
            fp = doc.get("filepath")
            if not fp:
                return None
            p = Path(str(fp))
            if not p.is_file():
                return None
            meta = _read_image_metadata(p)
            if meta.width is None and meta.size_bytes is None:
                return None
            payload = {
                "_cls": "ImageMetadata",
                "size_bytes": meta.size_bytes,
                "mime_type": meta.mime_type,
                "width": meta.width,
                "height": meta.height,
                "num_channels": meta.num_channels,
            }
            return pymongo.UpdateOne({"_id": doc["_id"]}, {"$set": {"metadata": payload}})

        updated = 0
        ops: list[pymongo.UpdateOne] = []
        with ThreadPoolExecutor(max_workers=8) as pool:
            for op in pool.map(_compute_one, missing_docs, chunksize=64):
                if op is not None:
                    ops.append(op)
                    if len(ops) >= 2000:
                        res = coll.bulk_write(ops, ordered=False)
                        updated += res.modified_count
                        ops.clear()
        if ops:
            res = coll.bulk_write(ops, ordered=False)
            updated += res.modified_count
        return updated

def _ensure_metadata_bg(dataset_name: str) -> None:
    with _META_LOCK_GUARD:
        if dataset_name in _META_BG_RUNNING:
            return
        _META_BG_RUNNING.add(dataset_name)

    def _worker():
        try:
            if fo.dataset_exists(dataset_name):
                ds = fo.load_dataset(dataset_name, reload=True)
                ensure_dataset_metadata(ds)
        except Exception as exc:
            logger.debug("Background metadata computation skipped for %s: %s", dataset_name, exc)
        finally:
            with _META_LOCK_GUARD:
                _META_BG_RUNNING.discard(dataset_name)

    threading.Thread(target=_worker, daemon=True, name=f"fo-meta-{dataset_name}").start()

def _query_dataset_resolutions(ds: fo.Dataset, limit: int = 2000) -> list[dict]:
    coll = ds._sample_collection
    pipe = [
        {
            "$match": {
                "metadata.width": {"$gt": 0},
                "metadata.height": {"$gt": 0},
            }
        },
        {
            "$group": {
                "_id": {"w": "$metadata.width", "h": "$metadata.height"},
                "count": {"$sum": 1},
            }
        },
        {"$sort": {"count": -1, "_id.w": -1, "_id.h": -1}},
        {"$limit": limit},
    ]
    rows = []
    for rr in coll.aggregate(pipe):
        rw = rr["_id"].get("w")
        rh = rr["_id"].get("h")
        if rw and rh:
            rows.append(
                {
                    "width": int(rw),
                    "height": int(rh),
                    "label": f"{int(rw)}×{int(rh)}",
                    "count": int(rr["count"]),
                }
            )
    return rows

def _normalize_split_name(name: str) -> str:
    return _SPLIT_ALIASES.get(name.strip().lower(), name.strip().lower())

def _is_image_file(path: Path) -> bool:
    return path.is_file() and path.suffix.lower() in IMAGE_EXTS

def _collect_images_in_dir(directory: Path) -> list[Path]:
    if not directory.is_dir():
        return []
    return sorted(p for p in directory.rglob("*") if _is_image_file(p))

def _resolve_yolo_labels_dir(images_dir: Path, root_dir: Path) -> Path:
    parts = list(images_dir.parts)
    for idx in range(len(parts) - 1, -1, -1):
        if parts[idx].lower() == "images":
            candidate = Path(*parts[:idx], "labels", *parts[idx + 1 :])
            return candidate
    if images_dir.parent.name.lower() in _SPLIT_ALIASES:
        return root_dir / "labels" / images_dir.parent.name
    return root_dir / "labels" / images_dir.name

def _derive_yolo_label_path(
    image_path: Path, root_dir: Path | None = None, splits_meta: dict | None = None
) -> Path:
    if splits_meta:
        img_norm = os.path.normcase(os.path.abspath(str(image_path)))
        for split_info in splits_meta.values():
            images_dir = split_info.get("images_dir")
            labels_dir = split_info.get("labels_dir")
            if not images_dir or not labels_dir:
                continue
            dir_norm = os.path.normcase(os.path.abspath(images_dir))
            if img_norm == dir_norm or img_norm.startswith(dir_norm + os.sep):
                rel = os.path.relpath(os.path.abspath(str(image_path)), os.path.abspath(images_dir))
                return (Path(labels_dir) / rel).with_suffix(".txt")

    parts = list(image_path.parts)
    for idx in range(len(parts) - 2, -1, -1):
        if parts[idx].lower() == "images":
            return Path(*parts[:idx], "labels", *parts[idx + 1 :]).with_suffix(".txt")

    if root_dir is not None:
        return (root_dir / "labels" / image_path.name).with_suffix(".txt")
    return image_path.with_suffix(".txt")

def _parse_yolo_names(raw_names) -> tuple[list[str], str]:
    """Return ordered class list and original names style ('list' or 'dict')."""
    if isinstance(raw_names, list):
        return [str(x) for x in raw_names], "list"
    if isinstance(raw_names, dict):
        items = sorted(
            ((int(k), str(v)) for k, v in raw_names.items()), key=lambda kv: kv[0]
        )
        max_idx = items[-1][0] if items else -1
        classes = [f"class_{i}" for i in range(max_idx + 1)]
        for idx, val in items:
            if idx >= 0:
                classes[idx] = val
        return classes, "dict"
    return [], "list"

def _validate_yolo_label_sample(label_files: list[Path]) -> tuple[bool, str | None]:
    for lbl in label_files[:25]:
        try:
            text = lbl.read_text(encoding="utf-8", errors="replace")
        except OSError as exc:
            return False, f"Cannot read label file '{lbl.name}': {exc}"
        for line_no, raw in enumerate(text.splitlines(), 1):
            line = raw.strip()
            if not line:
                continue
            toks = line.split()
            if len(toks) < 5:
                return (
                    False,
                    f"Malformed YOLO label in '{lbl.name}' line {line_no}: expected >=5 numbers, got {len(toks)}.",
                )
            try:
                cls_id = int(float(toks[0]))
                if cls_id < 0:
                    raise ValueError("negative class id")
                for v in toks[1:]:
                    float(v)
            except ValueError:
                return (
                    False,
                    f"Malformed YOLO numeric value in '{lbl.name}' line {line_no}.",
                )
    return True, None

def _inspect_yolo(root: Path) -> dict:
    yaml_path = None
    for candidate in ("data.yaml", "dataset.yaml"):
        p = root / candidate
        if p.is_file():
            yaml_path = p
            break

    splits_meta: dict[str, dict] = {}
    classes: list[str] = []
    names_style = "list"

    if yaml_path is not None:
        try:
            cfg = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        except Exception as exc:
            return {
                "valid": False,
                "error": f"Failed to parse YAML file '{yaml_path.name}': {exc}",
            }
        if not isinstance(cfg, dict):
            return {
                "valid": False,
                "error": f"Invalid YOLO YAML in '{yaml_path.name}': expected mapping.",
            }

        classes, names_style = _parse_yolo_names(cfg.get("names"))
        base_dir = root
        raw_base = cfg.get("path")
        if raw_base:
            cand = Path(str(raw_base))
            if not cand.is_absolute():
                cand = (root / cand).resolve()
            if cand.is_dir():
                base_dir = cand

        for key in ("train", "val", "valid", "test"):
            if key not in cfg or not cfg[key]:
                continue
            val = cfg[key]
            entries = val if isinstance(val, list) else [val]
            norm_split = _normalize_split_name(key)
            for rel_entry in entries:
                img_dir = Path(str(rel_entry))
                if not img_dir.is_absolute():
                    img_dir = (base_dir / img_dir).resolve()
                    if not img_dir.is_dir():
                        img_dir = (root / str(rel_entry)).resolve()
                if img_dir.is_dir():
                    lbl_dir = _resolve_yolo_labels_dir(img_dir, base_dir)
                    imgs = _collect_images_in_dir(img_dir)
                    lbls = sorted(lbl_dir.rglob("*.txt")) if lbl_dir.is_dir() else []
                    ok_lbl, err_lbl = _validate_yolo_label_sample(lbls)
                    if not ok_lbl:
                        return {"valid": False, "error": err_lbl}
                    if imgs:
                        splits_meta[norm_split] = {
                            "yaml_key": key,
                            "images_dir": str(img_dir),
                            "labels_dir": str(lbl_dir),
                            "image_count": len(imgs),
                            "label_count": len(lbls),
                        }

    if not splits_meta:
        images_root = root / "images"
        labels_root = root / "labels"
        if images_root.is_dir() and labels_root.is_dir():
            split_dirs = [d for d in sorted(images_root.iterdir()) if d.is_dir()]
            if split_dirs:
                for sd in split_dirs:
                    imgs = _collect_images_in_dir(sd)
                    if not imgs:
                        continue
                    lbl_dir = labels_root / sd.name
                    lbls = sorted(lbl_dir.rglob("*.txt")) if lbl_dir.is_dir() else []
                    ok_lbl, err_lbl = _validate_yolo_label_sample(lbls)
                    if not ok_lbl:
                        return {"valid": False, "error": err_lbl}
                    splits_meta[_normalize_split_name(sd.name)] = {
                        "yaml_key": sd.name,
                        "images_dir": str(sd),
                        "labels_dir": str(lbl_dir),
                        "image_count": len(imgs),
                        "label_count": len(lbls),
                    }
            else:
                imgs = _collect_images_in_dir(images_root)
                lbls = sorted(labels_root.rglob("*.txt"))
                ok_lbl, err_lbl = _validate_yolo_label_sample(lbls)
                if not ok_lbl:
                    return {"valid": False, "error": err_lbl}
                if imgs:
                    splits_meta["train"] = {
                        "yaml_key": "train",
                        "images_dir": str(images_root),
                        "labels_dir": str(labels_root),
                        "image_count": len(imgs),
                        "label_count": len(lbls),
                    }

    if not splits_meta:
        return {
            "valid": False,
            "error": (
                "Invalid YOLO dataset structure: expected 'data.yaml'/'dataset.yaml' "
                "pointing to image directories, or 'images/' and 'labels/' folders with images."
            ),
        }

    total_images = sum(s["image_count"] for s in splits_meta.values())
    total_labels = sum(s["label_count"] for s in splits_meta.values())
    if yaml_path is None:
        yaml_path = root / "data.yaml"

    return {
        "valid": True,
        "supported": True,
        "detected_type": "yolo",
        "format_label": "YOLOv5 / YOLOv8 Detection",
        "root_dir": str(root),
        "yaml_path": str(yaml_path),
        "names_style": names_style,
        "classes": classes,
        "splits": splits_meta,
        "sample_count": total_images,
        "label_count": total_labels,
        "label_field": "ground_truth",
    }

def _find_coco_candidates(root: Path) -> list[Path]:
    candidates: list[Path] = []
    seen: set[Path] = set()

    def _add(p: Path):
        rp = p.resolve()
        if rp.is_file() and rp not in seen:
            seen.add(rp)
            candidates.append(rp)

    for p in sorted(root.glob("*.json")):
        _add(p)
    ann_dir = root / "annotations"
    if ann_dir.is_dir():
        for p in sorted(ann_dir.glob("*.json")):
            _add(p)
    for sub in sorted(root.iterdir()):
        if sub.is_dir():
            for name in ("_annotations.coco.json", "labels.json", "annotations.json"):
                _add(sub / name)
    return candidates

def _resolve_coco_image_root(
    root: Path, json_path: Path, sample_file_names: list[str]
) -> Path | None:
    probe_dirs = [json_path.parent, json_path.parent / "images"]
    parent_split = json_path.parent.name
    if json_path.stem.startswith("instances_"):
        split_guess = json_path.stem[len("instances_") :]
        probe_dirs.extend([root / split_guess, root / "images" / split_guess])
    elif parent_split.lower() in _SPLIT_ALIASES:
        probe_dirs.extend([json_path.parent, root / "images" / parent_split])
    probe_dirs.extend(
        [
            root / "images",
            root / "data",
            root,
            root / "images" / "test",
            root / "images" / "train",
            root / "images" / "valid",
            root / "images" / "val",
        ]
    )

    for candidate_dir in probe_dirs:
        if not candidate_dir.is_dir():
            continue
        for fname in sample_file_names[:20]:
            rel = Path(fname.replace("\\", "/"))
            if (candidate_dir / rel).is_file() or (candidate_dir / rel.name).is_file():
                return candidate_dir
    return None

def _inspect_coco(root: Path) -> dict:
    json_files = _find_coco_candidates(root)
    valid_entries: list[dict] = []
    all_classes: list[str] = []
    seen_classes: set[str] = set()
    total_matched = 0

    for jp in json_files:
        try:
            payload = json.loads(jp.read_text(encoding="utf-8"))
        except Exception:
            continue
        if not isinstance(payload, dict):
            continue
        images = payload.get("images")
        annotations = payload.get("annotations")
        categories = payload.get("categories")
        if not (
            isinstance(images, list)
            and isinstance(annotations, list)
            and isinstance(categories, list)
        ):
            continue

        sample_names = [
            str(im["file_name"])
            for im in images[:30]
            if isinstance(im, dict) and im.get("file_name")
        ]
        img_root = _resolve_coco_image_root(root, jp, sample_names)
        if img_root is None and images:
            continue

        matched = 0
        if img_root is not None:
            for im in images:
                if not isinstance(im, dict) or not im.get("file_name"):
                    continue
                fname = str(im["file_name"]).replace("\\", "/")
                if (img_root / fname).is_file() or (img_root / Path(fname).name).is_file():
                    matched += 1
        if matched == 0:
            continue

        split_name = None
        if jp.parent != root and jp.parent.name.lower() in _SPLIT_ALIASES:
            split_name = _normalize_split_name(jp.parent.name)
        elif jp.stem.startswith("instances_"):
            raw_split = jp.stem[len("instances_") :]
            if raw_split.lower() in _SPLIT_ALIASES:
                split_name = _normalize_split_name(raw_split)

        for cat in sorted(categories, key=lambda c: int(c.get("id", 0))):
            cname = str(cat.get("name", "")).strip()
            if cname and cname not in seen_classes:
                seen_classes.add(cname)
                all_classes.append(cname)

        total_matched += matched
        valid_entries.append(
            {
                "json_path": str(jp),
                "images_dir": str(img_root),
                "split": split_name,
                "image_count": matched,
                "annotation_count": len(annotations),
            }
        )

    if not valid_entries:
        return {
            "valid": False,
            "error": (
                "Invalid COCO dataset structure: no valid COCO JSON file "
                "('images', 'annotations', 'categories') with matching image files was found."
            ),
        }

    return {
        "valid": True,
        "supported": True,
        "detected_type": "coco",
        "format_label": "COCO Detection",
        "root_dir": str(root),
        "coco_files": valid_entries,
        "classes": all_classes,
        "sample_count": total_matched,
        "label_field": "ground_truth",
    }

def _inspect_voc(root: Path) -> dict:
    xml_dirs = [root / "Annotations", root / "labels", root]
    xml_files: list[Path] = []
    for xd in xml_dirs:
        if xd.is_dir():
            found = sorted(xd.glob("*.xml"))
            if found:
                xml_files = found
                break

    if not xml_files:
        return {
            "valid": False,
            "error": "Invalid Pascal VOC dataset structure: no .xml annotation files found.",
        }

    classes: list[str] = []
    seen_cls: set[str] = set()
    matched_pairs: list[tuple[Path, Path]] = []
    img_dirs = [root / "JPEGImages", root / "images", root]

    for xp in xml_files:
        try:
            tree = ET.parse(xp)
            ann = tree.getroot()
            if ann.tag != "annotation":
                continue
        except ET.ParseError as exc:
            return {"valid": False, "error": f"Malformed VOC XML '{xp.name}': {exc}"}

        fname_node = ann.find("filename")
        fname = fname_node.text.strip() if fname_node is not None and fname_node.text else ""
        img_match = None
        for idir in img_dirs:
            if not idir.is_dir():
                continue
            if fname and (idir / fname).is_file():
                img_match = idir / fname
                break
            for ext in IMAGE_EXTS:
                cand = idir / f"{xp.stem}{ext}"
                if cand.is_file():
                    img_match = cand
                    break
            if img_match is not None:
                break

        if img_match is not None:
            matched_pairs.append((img_match, xp))
            for obj in ann.findall("object"):
                name_node = obj.find("name")
                if name_node is not None and name_node.text:
                    cname = name_node.text.strip()
                    if cname and cname not in seen_cls:
                        seen_cls.add(cname)
                        classes.append(cname)

    if not matched_pairs:
        return {
            "valid": False,
            "error": "Invalid Pascal VOC dataset: XML annotations did not match any images.",
        }

    return {
        "valid": True,
        "supported": True,
        "detected_type": "voc",
        "format_label": "Pascal VOC Detection",
        "root_dir": str(root),
        "classes": classes,
        "sample_count": len(matched_pairs),
        "label_field": "ground_truth",
    }

def _inspect_classification_tree(root: Path) -> dict:
    if (root / "images").is_dir() and (root / "labels").is_dir():
        return {
            "valid": False,
            "error": "Directory has YOLO 'images/' + 'labels/' layout, not a classification tree.",
        }

    subdirs = [d for d in sorted(root.iterdir()) if d.is_dir() and not d.name.startswith(".")]
    split_mode = bool(subdirs) and all(
        d.name.lower() in _SPLIT_ALIASES for d in subdirs
    )

    entries = []
    classes_seen: list[str] = []
    seen_set: set[str] = set()

    if split_mode:
        for sd in subdirs:
            split_name = _normalize_split_name(sd.name)
            cls_dirs = [c for c in sorted(sd.iterdir()) if c.is_dir()]
            for cd in cls_dirs:
                imgs = _collect_images_in_dir(cd)
                if not imgs:
                    continue
                if cd.name not in seen_set:
                    seen_set.add(cd.name)
                    classes_seen.append(cd.name)
                entries.append((split_name, cd.name, imgs))
    else:
        for cd in subdirs:
            if cd.name.lower() in {"images", "labels", "annotations"}:
                continue
            imgs = _collect_images_in_dir(cd)
            if not imgs:
                continue
            if cd.name not in seen_set:
                seen_set.add(cd.name)
                classes_seen.append(cd.name)
            entries.append((None, cd.name, imgs))

    if len(classes_seen) < 2 or not entries:
        return {
            "valid": False,
            "error": "Invalid classification directory tree: expected at least 2 class subfolders containing images.",
        }

    total = sum(len(imgs) for _, _, imgs in entries)
    return {
        "valid": True,
        "supported": True,
        "detected_type": "classification_tree",
        "format_label": "Classification Directory Tree",
        "root_dir": str(root),
        "classes": classes_seen,
        "sample_count": total,
        "label_field": "ground_truth",
    }

def _inspect_image_dir(root: Path) -> dict:
    imgs = _collect_images_in_dir(root)
    if not imgs:
        return {
            "valid": False,
            "error": "No image files found in the selected directory.",
        }

    splits_found: dict[str, int] = {}
    for p in imgs:
        rel = p.relative_to(root)
        if rel.parts and rel.parts[0].lower() in _SPLIT_ALIASES:
            sp = _normalize_split_name(rel.parts[0])
            splits_found[sp] = splits_found.get(sp, 0) + 1
        elif len(rel.parts) >= 2 and rel.parts[1].lower() in _SPLIT_ALIASES:
            sp = _normalize_split_name(rel.parts[1])
            splits_found[sp] = splits_found.get(sp, 0) + 1

    return {
        "valid": True,
        "supported": True,
        "detected_type": "image_dir",
        "format_label": "Image Directory",
        "root_dir": str(root),
        "classes": [],
        "splits_counts": splits_found,
        "sample_count": len(imgs),
        "label_field": None,
    }

def _collect_disk_records(info: dict, classes: list[str]) -> list[dict]:
    """Read image and label records from disk for any validated dataset format."""
    fmt = info["detected_type"]
    root = Path(info["root_dir"])
    records: list[dict] = []

    if fmt == "yolo":
        for split_name, sp_meta in info["splits"].items():
            img_dir = Path(sp_meta["images_dir"])
            for img_path in _collect_images_in_dir(img_dir):
                lbl_path = _derive_yolo_label_path(
                    img_path, root_dir=root, splits_meta=info["splits"]
                )
                dets = _parse_yolo_label_file(lbl_path, classes)
                records.append(
                    {
                        "filepath": str(img_path),
                        "split": split_name,
                        "disk_label_path": str(lbl_path),
                        "label_value": fol.Detections(detections=dets),
                    }
                )

    elif fmt == "coco":
        for entry in info["coco_files"]:
            jp = Path(entry["json_path"])
            img_root = Path(entry["images_dir"])
            payload = json.loads(jp.read_text(encoding="utf-8"))
            cat_map = {
                int(c["id"]): str(c["name"])
                for c in payload.get("categories", [])
                if "id" in c and "name" in c
            }
            anns_by_img: dict[int, list[dict]] = {}
            for ann in payload.get("annotations", []):
                anns_by_img.setdefault(int(ann["image_id"]), []).append(ann)

            for im in payload.get("images", []):
                fname = str(im.get("file_name", "")).replace("\\", "/")
                if not fname:
                    continue
                img_path = img_root / fname
                if not img_path.is_file():
                    img_path = img_root / Path(fname).name
                if not img_path.is_file():
                    continue

                meta = _read_image_metadata(img_path)
                w = float(im.get("width") or meta.width or 1.0)
                h = float(im.get("height") or meta.height or 1.0)
                dets: list[fol.Detection] = []
                for ann in anns_by_img.get(int(im["id"]), []):
                    bbox = ann.get("bbox")
                    if not bbox or len(bbox) != 4:
                        continue
                    bx, by, bw, bh = (float(v) for v in bbox)
                    lbl = cat_map.get(int(ann.get("category_id", -1)), "object")
                    if lbl not in classes:
                        classes.append(lbl)
                    dets.append(
                        fol.Detection(
                            label=lbl,
                            bounding_box=[
                                max(0.0, min(1.0, bx / w)),
                                max(0.0, min(1.0, by / h)),
                                max(0.0, min(1.0, bw / w)),
                                max(0.0, min(1.0, bh / h)),
                            ],
                        )
                    )

                split_val = entry.get("split")
                if not split_val:
                    for part in Path(fname).parts:
                        if part.lower() in _SPLIT_ALIASES:
                            split_val = _normalize_split_name(part)
                            break

                records.append(
                    {
                        "filepath": str(img_path.resolve()),
                        "metadata": meta,
                        "split": split_val,
                        "disk_coco_file": str(jp),
                        "disk_coco_image_id": int(im["id"]),
                        "label_value": fol.Detections(detections=dets),
                    }
                )

    elif fmt == "voc":
        xml_dirs = [root / "Annotations", root / "labels", root]
        xml_files = []
        for xd in xml_dirs:
            if xd.is_dir():
                found = sorted(xd.glob("*.xml"))
                if found:
                    xml_files = found
                    break
        img_dirs = [root / "JPEGImages", root / "images", root]
        for xp in xml_files:
            ann = ET.parse(xp).getroot()
            if ann.tag != "annotation":
                continue
            fname_node = ann.find("filename")
            fname = fname_node.text.strip() if fname_node is not None and fname_node.text else ""
            img_match = None
            for idir in img_dirs:
                if not idir.is_dir():
                    continue
                if fname and (idir / fname).is_file():
                    img_match = idir / fname
                    break
                for ext in IMAGE_EXTS:
                    cand = idir / f"{xp.stem}{ext}"
                    if cand.is_file():
                        img_match = cand
                        break
                if img_match is not None:
                    break
            if img_match is None:
                continue

            meta = _read_image_metadata(img_match)
            size_node = ann.find("size")
            w = float(size_node.findtext("width") or meta.width or 1.0) if size_node is not None else float(meta.width or 1.0)
            h = float(size_node.findtext("height") or meta.height or 1.0) if size_node is not None else float(meta.height or 1.0)
            dets = []
            for obj in ann.findall("object"):
                cname = (obj.findtext("name") or "").strip()
                bb = obj.find("bndbox")
                if not cname or bb is None:
                    continue
                xmin = float(bb.findtext("xmin") or 0.0)
                ymin = float(bb.findtext("ymin") or 0.0)
                xmax = float(bb.findtext("xmax") or 0.0)
                ymax = float(bb.findtext("ymax") or 0.0)
                if cname not in classes:
                    classes.append(cname)
                dets.append(
                    fol.Detection(
                        label=cname,
                        bounding_box=[
                            max(0.0, min(1.0, xmin / w)),
                            max(0.0, min(1.0, ymin / h)),
                            max(0.0, min(1.0, (xmax - xmin) / w)),
                            max(0.0, min(1.0, (ymax - ymin) / h)),
                        ],
                    )
                )
            records.append(
                {
                    "filepath": str(img_match.resolve()),
                    "metadata": meta,
                    "disk_label_path": str(xp.resolve()),
                    "label_value": fol.Detections(detections=dets),
                }
            )

    elif fmt == "classification_tree":
        subdirs = [d for d in sorted(root.iterdir()) if d.is_dir() and not d.name.startswith(".")]
        split_mode = bool(subdirs) and all(d.name.lower() in _SPLIT_ALIASES for d in subdirs)
        if split_mode:
            for sd in subdirs:
                sp_name = _normalize_split_name(sd.name)
                for cd in sorted(sd.iterdir()):
                    if not cd.is_dir():
                        continue
                    for img_path in _collect_images_in_dir(cd):
                        records.append(
                            {
                                "filepath": str(img_path.resolve()),
                                "split": sp_name,
                                "label_value": fol.Classification(label=cd.name),
                            }
                        )
        else:
            for cd in subdirs:
                if cd.name.lower() in {"images", "labels", "annotations"}:
                    continue
                for img_path in _collect_images_in_dir(cd):
                    records.append(
                        {
                            "filepath": str(img_path.resolve()),
                            "label_value": fol.Classification(label=cd.name),
                        }
                    )

    elif fmt == "image_dir":
        for img_path in _collect_images_in_dir(root):
            rel = img_path.relative_to(root)
            split_val = None
            if rel.parts and rel.parts[0].lower() in _SPLIT_ALIASES:
                split_val = _normalize_split_name(rel.parts[0])
            elif len(rel.parts) >= 2 and rel.parts[1].lower() in _SPLIT_ALIASES:
                split_val = _normalize_split_name(rel.parts[1])
            records.append(
                {
                    "filepath": str(img_path.resolve()),
                    "split": split_val,
                }
            )

    return records

def _build_sample_from_record(rec: dict, label_field: str | None) -> fo.Sample:
    img_path = Path(rec["filepath"])
    meta = rec.get("metadata") or _read_image_metadata(img_path)
    kwargs = {"filepath": rec["filepath"], "metadata": meta}
    for key in ("split", "disk_label_path", "disk_coco_file", "disk_coco_image_id"):
        if rec.get(key) is not None:
            kwargs[key] = rec[key]
    if label_field and rec.get("label_value") is not None:
        kwargs[label_field] = rec["label_value"]
    return fo.Sample(**kwargs)

_INSPECTORS = {
    "yolo": _inspect_yolo,
    "coco": _inspect_coco,
    "voc": _inspect_voc,
    "classification_tree": _inspect_classification_tree,
    "image_dir": _inspect_image_dir,
}

def inspect_dataset_folder(folder_path: str, requested_type: str = "auto") -> dict:
    """Inspect a dataset directory and validate its structure against requested_type."""
    raw = (folder_path or "").strip()
    if not raw:
        return {
            "valid": False,
            "supported": False,
            "error": "Please select a dataset folder.",
        }

    root = Path(raw).expanduser()
    if not root.exists() or not root.is_dir():
        return {
            "valid": False,
            "supported": False,
            "error": f"Folder does not exist: {raw}",
        }
    root = root.resolve()

    req = (requested_type or "auto").strip().lower()
    if req == "auto":
        for fmt in ("yolo", "coco", "voc", "classification_tree", "image_dir"):
            res = _INSPECTORS[fmt](root)
            if res.get("valid"):
                return res
        return {
            "valid": False,
            "supported": False,
            "error": "Unsupported or empty dataset folder: no recognized YOLO, COCO, VOC, classification, or image directory structure was found.",
        }

    inspector = _INSPECTORS.get(req)
    if inspector is None:
        return {
            "valid": False,
            "supported": False,
            "error": f"Unsupported dataset format '{requested_type}'.",
        }

    result = inspector(root)
    if result.get("valid"):
        return result

    for alt_fmt in ("yolo", "coco", "voc", "classification_tree", "image_dir"):
        if alt_fmt == req:
            continue
        alt = _INSPECTORS[alt_fmt](root)
        if alt.get("valid"):
            result["detected_alternative"] = alt["detected_type"]
            result["error"] = (
                f"{result['error']} (Detected structure appears to be: {alt['format_label']}.)"
            )
            break
    result["supported"] = False
    return result

def list_directory_entries(path: str | None = None) -> dict:
    """List subdirectories and drives for the UI folder picker."""
    shortcuts = []
    seen_shortcuts: set[str] = set()
    home = Path.home()
    candidates = [
        ("Current Folder", Path(os.getcwd())),
        ("Home", home),
        ("Downloads", home / "Downloads"),
        ("Documents", home / "Documents"),
        ("Desktop", home / "Desktop"),
    ]
    for label, p in candidates:
        if p.exists() and p.is_dir():
            rp = str(p.resolve())
            key = os.path.normcase(rp)
            if key not in seen_shortcuts:
                seen_shortcuts.add(key)
                shortcuts.append({"label": label, "path": rp})

    if os.name == "nt":
        drives = [f"{d}:\\" for d in string.ascii_uppercase if os.path.exists(f"{d}:\\")]
    else:
        drives = ["/"]

    target = Path(path).expanduser() if path and path.strip() else Path(os.getcwd())
    if not target.exists() or not target.is_dir():
        target = Path(os.getcwd())
    target = target.resolve()

    parent = str(target.parent) if target.parent != target else None
    dirs = []
    files_preview = []
    try:
        for entry in sorted(target.iterdir(), key=lambda e: e.name.lower()):
            if entry.is_dir():
                dirs.append({"name": entry.name, "path": str(entry)})
            elif len(files_preview) < 12:
                files_preview.append(entry.name)
    except PermissionError:
        pass

    return {
        "current_path": str(target),
        "parent_path": parent,
        "drives": drives,
        "shortcuts": shortcuts,
        "directories": dirs,
        "files_preview": files_preview,
    }

def _parse_yolo_label_file(
    lbl_path: Path, classes: list[str]
) -> list[fol.Detection]:
    if not lbl_path.is_file():
        return []

    detections: list[fol.Detection] = []
    text = lbl_path.read_text(encoding="utf-8", errors="replace")
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        toks = line.split()
        if len(toks) < 5:
            continue
        try:
            cls_id = int(float(toks[0]))
            if len(toks) == 5:
                cx, cy, bw, bh = (float(x) for x in toks[1:5])
                x0 = max(0.0, min(1.0, cx - bw / 2.0))
                y0 = max(0.0, min(1.0, cy - bh / 2.0))
                bw = max(0.0, min(1.0 - x0, bw))
                bh = max(0.0, min(1.0 - y0, bh))
            else:
                coords = [float(x) for x in toks[1:]]
                xs = coords[0::2]
                ys = coords[1::2]
                x0 = max(0.0, min(1.0, min(xs)))
                y0 = max(0.0, min(1.0, min(ys)))
                x1 = max(x0, min(1.0, max(xs)))
                y1 = max(y0, min(1.0, max(ys)))
                bw = x1 - x0
                bh = y1 - y0
        except ValueError:
            continue

        while cls_id >= len(classes):
            classes.append(f"class_{len(classes)}")
        detections.append(
            fol.Detection(label=classes[cls_id], bounding_box=[x0, y0, bw, bh])
        )
    return detections

def ensure_annotation_schema(
    dataset: fo.Dataset,
    label_field: str = "ground_truth",
    classes: list[str] | None = None,
    overwrite_classes: bool = False,
) -> None:
    """Configure and activate FiftyOne's modal annotation schema for label_field."""
    schema_fields = dataset.get_field_schema()
    if not label_field or label_field not in schema_fields:
        return

    if overwrite_classes and classes is not None:
        seen_ow: set[str] = set()
        merged_classes = []
        for c in classes:
            cs = str(c).strip()
            if cs and cs not in seen_ow:
                seen_ow.add(cs)
                merged_classes.append(cs)
    else:
        merged_classes = []
        seen: set[str] = set()
        for src in (
            classes,
            dataset.classes.get(label_field),
            dataset.default_classes,
        ):
            if not src:
                continue
            for c in src:
                cs = str(c).strip()
                if cs and cs not in seen:
                    seen.add(cs)
                    merged_classes.append(cs)

    existing = (dataset.label_schemas or {}).get(label_field)
    if existing and isinstance(existing, dict):
        label_schema = dict(existing)
    else:
        try:
            label_schema = dataset.generate_label_schemas(
                fields=label_field, scan_samples=False
            )
        except Exception as exc:
            logger.debug("Could not generate label schema for %s: %s", label_field, exc)
            return

    if overwrite_classes and classes is not None:
        label_schema[foac.CLASSES] = list(merged_classes)
        label_schema[foac.COMPONENT] = foac.DROPDOWN
    elif merged_classes:
        label_schema[foac.CLASSES] = merged_classes
        label_schema[foac.COMPONENT] = foac.DROPDOWN

    dataset.update_label_schema(
        label_field,
        label_schema,
        allow_new_attrs=True,
        allow_new_fields=True,
    )
    active = list(dataset.active_label_schemas or [])
    if label_field not in active:
        dataset.activate_label_schemas([label_field] + active)

def _validate_collection_counts(dataset: fo.Dataset) -> None:
    try:
        dataset._sample_collection.database.command(
            "validate", dataset._sample_collection_name
        )
    except Exception:
        pass

def import_dataset_from_folder(
    folder_path: str,
    dataset_name: str | None = None,
    requested_type: str = "auto",
    auto_sync: bool = True,
    overwrite: bool = False,
) -> dict:
    """Validate and import a dataset directory into FiftyOne with optional disk sync."""
    info = inspect_dataset_folder(folder_path, requested_type=requested_type)
    if not info.get("valid"):
        raise ValueError(info.get("error") or "Invalid dataset folder")

    root = Path(info["root_dir"])
    name = (dataset_name or "").strip() or root.name
    if fo.dataset_exists(name) and not overwrite:
        raise ValueError(
            f"Dataset '{name}' already exists. Choose a different name or enable overwrite."
        )

    fmt = info["detected_type"]
    classes = list(info.get("classes") or [])
    label_field = info.get("label_field")

    records = _collect_disk_records(info, classes)
    if not records:
        raise ValueError("No valid samples were found to import.")

    samples = [_build_sample_from_record(rec, label_field) for rec in records]

    dataset = fo.Dataset(name=name, persistent=True, overwrite=overwrite)
    batch_size = 2000
    for i in range(0, len(samples), batch_size):
        dataset.add_samples(samples[i : i + batch_size], expand_schema=True)

    if label_field and classes:
        dataset.classes[label_field] = list(classes)
        dataset.default_classes = list(classes)

    field_schema = dataset.get_field_schema()
    if "split" in field_schema:
        dataset.create_index("split")
    if label_field and label_field in field_schema and fmt in ("yolo", "coco", "voc"):
        dataset.create_index(f"{label_field}.detections.label")

    disk_sync_cfg = {
        "enabled": bool(auto_sync),
        "format": fmt,
        "format_label": info.get("format_label"),
        "root_dir": str(root),
        "yaml_path": info.get("yaml_path"),
        "names_style": info.get("names_style", "list"),
        "label_field": label_field,
        "classes": list(classes),
        "splits": info.get("splits", {}),
        "coco_files": info.get("coco_files", []),
    }
    dataset.info["disk_sync"] = disk_sync_cfg
    dataset.save()

    if label_field:
        ensure_annotation_schema(dataset, label_field=label_field, classes=classes)

    _validate_collection_counts(dataset)
    dataset.save()

    return {
        "ok": True,
        "dataset_name": dataset.name,
        "sample_count": len(dataset),
        "detected_type": fmt,
        "format_label": info.get("format_label"),
        "classes": list(classes),
        "splits": sorted(set(dataset.distinct("split"))) if "split" in field_schema else [],
        "auto_sync": bool(auto_sync),
    }

def get_ordered_classes(dataset: fo.Dataset, label_field: str = "ground_truth") -> list[str]:
    disk_sync = dataset.info.get("disk_sync") or {}
    ds_classes = dataset.classes or {}
    if label_field and label_field in ds_classes and ds_classes.get(label_field) is not None:
        primary = ds_classes.get(label_field)
    elif dataset.default_classes:
        primary = dataset.default_classes
    else:
        primary = disk_sync.get("classes")
    ordered: list[str] = []
    seen: set[str] = set()
    for c in primary or []:
        cs = str(c).strip()
        if cs and cs not in seen:
            seen.add(cs)
            ordered.append(cs)
    return ordered

def _write_yolo_yaml_locked(
    yaml_path: Path, classes: list[str], splits_meta: dict | None = None
) -> None:
    cfg: dict = {}
    names_style = "list"
    if yaml_path.is_file():
        loaded = yaml.safe_load(yaml_path.read_text(encoding="utf-8"))
        if isinstance(loaded, dict):
            cfg = loaded
            if isinstance(loaded.get("names"), dict):
                names_style = "dict"

    if splits_meta and not any(k in cfg for k in ("train", "val", "valid", "test")):
        for sp_info in splits_meta.values():
            yk = sp_info.get("yaml_key")
            imgs_dir = sp_info.get("images_dir")
            if yk and imgs_dir:
                try:
                    cfg[yk] = os.path.relpath(imgs_dir, str(yaml_path.parent)).replace("\\", "/")
                except ValueError:
                    cfg[yk] = imgs_dir

    cfg["nc"] = len(classes)
    if names_style == "dict":
        cfg["names"] = {i: name for i, name in enumerate(classes)}
    else:
        cfg["names"] = list(classes)

    text = yaml.safe_dump(cfg, sort_keys=False, allow_unicode=True)
    _atomic_write_text(yaml_path, text)

def add_class_to_dataset_and_disk(
    dataset: fo.Dataset, class_name: str, label_field: str = "ground_truth"
) -> dict:
    """Add a class to FiftyOne dataset metadata, active annotation schema, and disk YAML/COCO."""
    cname = (class_name or "").strip()
    if not cname:
        raise ValueError("Class name cannot be empty.")

    classes = get_ordered_classes(dataset, label_field=label_field)
    already_exists = cname in classes
    if not already_exists:
        classes.append(cname)

    dataset.classes[label_field] = list(classes)
    dataset.default_classes = list(classes)

    disk_sync = dict(dataset.info.get("disk_sync") or {})
    yaml_updated = None
    coco_updated = []

    if disk_sync:
        disk_sync["classes"] = list(classes)
        dataset.info["disk_sync"] = disk_sync

        if disk_sync.get("enabled"):
            with _DISK_LOCK:
                if disk_sync.get("format") == "yolo" and disk_sync.get("yaml_path"):
                    yp = Path(disk_sync["yaml_path"])
                    _write_yolo_yaml_locked(yp, classes, disk_sync.get("splits"))
                    yaml_updated = str(yp)
                elif disk_sync.get("format") == "coco":
                    for cf in disk_sync.get("coco_files", []):
                        jp = Path(cf["json_path"])
                        if not jp.is_file():
                            continue
                        payload = json.loads(jp.read_text(encoding="utf-8"))
                        cats = payload.setdefault("categories", [])
                        if not any(str(c.get("name", "")) == cname for c in cats):
                            next_id = max((int(c.get("id", 0)) for c in cats), default=0) + 1
                            cats.append({"id": next_id, "name": cname, "supercategory": cname})
                            _atomic_write_text(
                                jp, json.dumps(payload, indent=2, ensure_ascii=False)
                            )
                            coco_updated.append(str(jp))

    dataset.save()
    ensure_annotation_schema(dataset, label_field=label_field, classes=classes)

    return {
        "class_name": cname,
        "already_exists": already_exists,
        "classes": classes,
        "yaml_updated": yaml_updated,
        "coco_updated": coco_updated,
    }

def sync_label_schema_classes_to_disk(dataset: fo.Dataset, field_name: str) -> None:
    """Propagate classes updated in Schema Manager back to dataset classes & disk YAML/COCO."""
    if not field_name or not dataset.label_schemas:
        return
    schema = dataset.label_schemas.get(field_name)
    if not isinstance(schema, dict):
        return
    schema_classes = schema.get(foac.CLASSES)
    if not isinstance(schema_classes, list):
        return

    current = get_ordered_classes(dataset, label_field=field_name)
    merged = list(current)
    for c in schema_classes:
        cs = str(c).strip()
        if cs and cs not in merged:
            merged.append(cs)

    if merged != current:
        for cs in merged:
            if cs not in current:
                add_class_to_dataset_and_disk(dataset, cs, label_field=field_name)

def _write_sample_yolo_labels(dataset: fo.Dataset, sample: fo.Sample, disk_sync: dict) -> str | None:
    label_field = disk_sync.get("label_field") or "ground_truth"
    raw_lbl = sample.get_field("disk_label_path") if sample.has_field("disk_label_path") else None
    root_dir = Path(disk_sync["root_dir"]) if disk_sync.get("root_dir") else None
    lbl_path = (
        Path(raw_lbl)
        if raw_lbl
        else _derive_yolo_label_path(
            Path(sample.filepath), root_dir=root_dir, splits_meta=disk_sync.get("splits")
        )
    )

    classes = get_ordered_classes(dataset, label_field=label_field)
    label_val = sample.get_field(label_field) if sample.has_field(label_field) else None
    detections = getattr(label_val, "detections", None) or []

    lines: list[str] = []
    for det in detections:
        bbox = getattr(det, "bounding_box", None)
        cname = str(getattr(det, "label", "") or "").strip()
        if not bbox or len(bbox) != 4 or not cname:
            continue
        if cname not in classes:
            add_class_to_dataset_and_disk(dataset, cname, label_field=label_field)
            classes = get_ordered_classes(dataset, label_field=label_field)
        cls_id = classes.index(cname)
        clamped = _clamp_bbox_raw(bbox)
        if clamped is None:
            continue
        x0, y0, bw, bh = clamped
        cx = max(0.0, min(1.0, x0 + bw / 2.0))
        cy = max(0.0, min(1.0, y0 + bh / 2.0))
        lines.append(f"{cls_id} {cx:.6f} {cy:.6f} {bw:.6f} {bh:.6f}")

    content = ("\n".join(lines) + "\n") if lines else ""
    with _DISK_LOCK:
        _atomic_write_text(lbl_path, content)
    return str(lbl_path)

def _write_sample_coco_labels(dataset: fo.Dataset, sample: fo.Sample, disk_sync: dict) -> str | None:
    label_field = disk_sync.get("label_field") or "ground_truth"
    coco_file = sample.get_field("disk_coco_file") if sample.has_field("disk_coco_file") else None
    if not coco_file:
        coco_files = disk_sync.get("coco_files") or []
        if len(coco_files) == 1:
            coco_file = coco_files[0].get("json_path")
    if not coco_file or not os.path.isfile(coco_file):
        return None

    jp = Path(coco_file)
    label_val = sample.get_field(label_field) if sample.has_field(label_field) else None
    detections = getattr(label_val, "detections", None) or []
    meta = sample.metadata
    w = float(meta.width) if meta and meta.width else 0.0
    h = float(meta.height) if meta and meta.height else 0.0
    if not w or not h:
        meta = _read_image_metadata(Path(sample.filepath))
        w = float(meta.width or 1.0)
        h = float(meta.height or 1.0)

    with _DISK_LOCK:
        payload = json.loads(jp.read_text(encoding="utf-8"))
        images = payload.setdefault("images", [])
        categories = payload.setdefault("categories", [])
        annotations = payload.setdefault("annotations", [])

        img_id = sample.get_field("disk_coco_image_id") if sample.has_field("disk_coco_image_id") else None
        fname_base = Path(sample.filepath).name
        if img_id is None:
            for im in images:
                fn = Path(str(im.get("file_name", "")).replace("\\", "/")).name
                if fn == fname_base:
                    img_id = im.get("id")
                    break
        if img_id is None:
            return None

        for im in images:
            if int(im.get("id", -1)) == int(img_id):
                im["width"] = int(w)
                im["height"] = int(h)
                break

        cat_by_name = {str(c["name"]): int(c["id"]) for c in categories if "name" in c and "id" in c}
        next_cat_id = max(cat_by_name.values(), default=0) + 1
        next_ann_id = max((int(a.get("id", 0)) for a in annotations), default=0) + 1

        new_annotations = [a for a in annotations if int(a.get("image_id", -1)) != int(img_id)]
        for det in detections:
            bbox = getattr(det, "bounding_box", None)
            cname = str(getattr(det, "label", "") or "").strip()
            if not bbox or len(bbox) != 4 or not cname:
                continue
            if cname not in cat_by_name:
                cat_by_name[cname] = next_cat_id
                categories.append({"id": next_cat_id, "name": cname, "supercategory": cname})
                next_cat_id += 1
            x0, y0, bw, bh = (float(v) for v in bbox)
            px = round(x0 * w, 2)
            py = round(y0 * h, 2)
            pw = round(bw * w, 2)
            ph = round(bh * h, 2)
            new_annotations.append(
                {
                    "id": next_ann_id,
                    "image_id": int(img_id),
                    "category_id": cat_by_name[cname],
                    "bbox": [px, py, pw, ph],
                    "area": round(pw * ph, 2),
                    "iscrowd": 0,
                }
            )
            next_ann_id += 1

        payload["annotations"] = new_annotations
        _atomic_write_text(jp, json.dumps(payload, indent=2, ensure_ascii=False))
    return str(jp)

def _write_sample_voc_labels(dataset: fo.Dataset, sample: fo.Sample, disk_sync: dict) -> str | None:
    xml_path_raw = sample.get_field("disk_label_path") if sample.has_field("disk_label_path") else None
    if not xml_path_raw:
        return None
    xp = Path(xml_path_raw)
    if not xp.is_file():
        return None

    label_field = disk_sync.get("label_field") or "ground_truth"
    label_val = sample.get_field(label_field) if sample.has_field(label_field) else None
    detections = getattr(label_val, "detections", None) or []
    meta = sample.metadata or _read_image_metadata(Path(sample.filepath))
    w = float(meta.width or 1.0)
    h = float(meta.height or 1.0)

    with _DISK_LOCK:
        tree = ET.parse(xp)
        ann = tree.getroot()
        size_el = ann.find("size")
        if size_el is not None:
            w_el = size_el.find("width")
            h_el = size_el.find("height")
            if w_el is not None:
                w_el.text = str(int(round(w)))
            if h_el is not None:
                h_el.text = str(int(round(h)))
        for existing_obj in list(ann.findall("object")):
            ann.remove(existing_obj)
        for det in detections:
            bbox = getattr(det, "bounding_box", None)
            cname = str(getattr(det, "label", "") or "").strip()
            if not bbox or len(bbox) != 4 or not cname:
                continue
            x0, y0, bw, bh = (float(v) for v in bbox)
            obj = ET.SubElement(ann, "object")
            ET.SubElement(obj, "name").text = cname
            ET.SubElement(obj, "pose").text = "Unspecified"
            ET.SubElement(obj, "truncated").text = "0"
            ET.SubElement(obj, "difficult").text = "0"
            bb = ET.SubElement(obj, "bndbox")
            ET.SubElement(bb, "xmin").text = str(round(x0 * w))
            ET.SubElement(bb, "ymin").text = str(round(y0 * h))
            ET.SubElement(bb, "xmax").text = str(round((x0 + bw) * w))
            ET.SubElement(bb, "ymax").text = str(round((y0 + bh) * h))

        xml_str = ET.tostring(ann, encoding="unicode")
        _atomic_write_text(xp, xml_str)
    return str(xp)

_SYNC_QUEUE_LOCK = threading.Lock()
_SYNC_QUEUE_COND = threading.Condition(_SYNC_QUEUE_LOCK)
_SYNC_QUEUE_ITEMS: list[tuple[str, str]] = []
_SYNC_QUEUE_SET: set[tuple[str, str]] = set()
_SYNC_QUEUE_IN_FLIGHT = 0
_SYNC_WORKER_STARTED = False


def _sync_worker_loop() -> None:
    global _SYNC_QUEUE_IN_FLIGHT
    while True:
        with _SYNC_QUEUE_COND:
            while not _SYNC_QUEUE_ITEMS:
                _SYNC_QUEUE_COND.wait()
            item = _SYNC_QUEUE_ITEMS.pop(0)
            _SYNC_QUEUE_SET.discard(item)
            _SYNC_QUEUE_IN_FLIGHT += 1
        ds_name, sid = item
        try:
            if fo.dataset_exists(ds_name):
                ds = fo.load_dataset(ds_name, reload=False)
                if (ds.info.get("disk_sync") or {}).get("enabled"):
                    sample = ds[sid]
                    sync_sample_labels_to_disk(ds, sample)
        except Exception:
            pass
        finally:
            with _SYNC_QUEUE_COND:
                _SYNC_QUEUE_IN_FLIGHT = max(0, _SYNC_QUEUE_IN_FLIGHT - 1)
                if not _SYNC_QUEUE_ITEMS and _SYNC_QUEUE_IN_FLIGHT == 0:
                    _SYNC_QUEUE_COND.notify_all()


def enqueue_sample_disk_sync(dataset_name: str, sample_id: str) -> None:
    global _SYNC_WORKER_STARTED
    if not dataset_name or not sample_id:
        return
    key = (str(dataset_name), str(sample_id))
    with _SYNC_QUEUE_COND:
        if not _SYNC_WORKER_STARTED:
            t = threading.Thread(target=_sync_worker_loop, daemon=True)
            t.start()
            _SYNC_WORKER_STARTED = True
        if key not in _SYNC_QUEUE_SET:
            _SYNC_QUEUE_SET.add(key)
            _SYNC_QUEUE_ITEMS.append(key)
        _SYNC_QUEUE_COND.notify_all()


def flush_pending_disk_syncs(timeout: float = 15.0) -> None:
    deadline = time.time() + max(0.5, float(timeout))
    with _SYNC_QUEUE_COND:
        while _SYNC_QUEUE_ITEMS or _SYNC_QUEUE_IN_FLIGHT > 0:
            rem = deadline - time.time()
            if rem <= 0:
                break
            _SYNC_QUEUE_COND.wait(timeout=min(0.25, rem))


def sync_sample_labels_to_disk(dataset: fo.Dataset, sample: fo.Sample) -> str | None:
    """Persist updated labels/bounding boxes for a single sample back to its disk file."""
    disk_sync = dataset.info.get("disk_sync") or {}
    if not disk_sync.get("enabled"):
        return None

    fmt = disk_sync.get("format")
    if fmt == "yolo":
        return _write_sample_yolo_labels(dataset, sample, disk_sync)
    if fmt == "coco":
        return _write_sample_coco_labels(dataset, sample, disk_sync)
    if fmt == "voc":
        return _write_sample_voc_labels(dataset, sample, disk_sync)
    return None

def sync_deleted_samples_to_disk(
    dataset: fo.Dataset, sample_records: list[dict]
) -> dict:
    """Delete disk image & label files (via Recycle Bin) matching deleted samples."""
    disk_sync = dataset.info.get("disk_sync") or {}
    if not disk_sync.get("enabled") or not sample_records:
        return {"enabled": False, "moved_files": 0}

    fmt = disk_sync.get("format")
    root_dir = Path(disk_sync["root_dir"]) if disk_sync.get("root_dir") else None
    splits_meta = disk_sync.get("splits")

    paths_to_trash: list[str] = []
    coco_removals: dict[str, set[tuple[int | None, str]]] = {}

    for rec in sample_records:
        fp = rec.get("filepath")
        if fp:
            paths_to_trash.append(fp)

        lbl_path = rec.get("disk_label_path")
        if lbl_path:
            paths_to_trash.append(lbl_path)
        elif fmt == "yolo" and fp:
            derived = _derive_yolo_label_path(
                Path(fp), root_dir=root_dir, splits_meta=splits_meta
            )
            paths_to_trash.append(str(derived))

        if fmt == "coco":
            cf = rec.get("disk_coco_file")
            if not cf and len(disk_sync.get("coco_files") or []) == 1:
                cf = disk_sync["coco_files"][0].get("json_path")
            if cf and fp:
                coco_removals.setdefault(cf, set()).add(
                    (rec.get("disk_coco_image_id"), Path(fp).name)
                )

    moved = send_paths_to_recycle_bin(paths_to_trash)

    coco_updated = 0
    if fmt == "coco" and coco_removals:
        with _DISK_LOCK:
            for cf, targets in coco_removals.items():
                jp = Path(cf)
                if not jp.is_file():
                    continue
                payload = json.loads(jp.read_text(encoding="utf-8"))
                target_ids = {tid for tid, _ in targets if tid is not None}
                target_names = {nm for _, nm in targets}
                kept_images = []
                removed_ids = set(target_ids)
                for im in payload.get("images", []):
                    im_id = im.get("id")
                    im_name = Path(str(im.get("file_name", "")).replace("\\", "/")).name
                    if im_id in target_ids or im_name in target_names:
                        if im_id is not None:
                            removed_ids.add(im_id)
                    else:
                        kept_images.append(im)
                payload["images"] = kept_images
                payload["annotations"] = [
                    a for a in payload.get("annotations", []) if a.get("image_id") not in removed_ids
                ]
                _atomic_write_text(jp, json.dumps(payload, indent=2, ensure_ascii=False))
                coco_updated += 1

    return {"enabled": True, "moved_files": len(moved), "coco_updated": coco_updated}

def _collect_disk_image_paths(info: dict) -> list[str]:
    """Quickly collect image filepaths on disk without parsing label contents."""
    fmt = info["detected_type"]
    root = Path(info["root_dir"])
    if fmt == "yolo":
        paths: list[str] = []
        for sp_meta in info["splits"].values():
            paths.extend(str(p) for p in _collect_images_in_dir(Path(sp_meta["images_dir"])))
        return paths
    if fmt == "coco":
        paths = []
        for entry in info["coco_files"]:
            jp = Path(entry["json_path"])
            img_root = Path(entry["images_dir"])
            payload = json.loads(jp.read_text(encoding="utf-8"))
            for im in payload.get("images", []):
                fname = str(im.get("file_name", "")).replace("\\", "/")
                if not fname:
                    continue
                img_path = img_root / fname
                if not img_path.is_file():
                    img_path = img_root / Path(fname).name
                if img_path.is_file():
                    paths.append(str(img_path.resolve()))
        return paths
    if fmt == "voc":
        recs = _collect_disk_records(info, list(info.get("classes") or []))
        return [r["filepath"] for r in recs]
    return [str(p.resolve()) for p in _collect_images_in_dir(root)]

def preview_disk_sync(
    dataset: fo.Dataset, folder_path: str, requested_type: str = "auto"
) -> dict:
    """Compare FiftyOne dataset samples against disk images without mutating either side."""
    info = inspect_dataset_folder(folder_path, requested_type=requested_type)
    if not info.get("valid"):
        return info

    app_paths = {
        os.path.normcase(os.path.abspath(fp)) for fp in dataset.values("filepath")
    }
    disk_paths = {
        os.path.normcase(os.path.abspath(fp))
        for fp in _collect_disk_image_paths(info)
    }
    return {
        "valid": True,
        "format_label": info.get("format_label"),
        "detected_type": info.get("detected_type"),
        "root_dir": info.get("root_dir"),
        "app_count": len(app_paths),
        "disk_count": len(disk_paths),
        "disk_only_count": len(disk_paths - app_paths),
        "app_only_count": len(app_paths - disk_paths),
    }

def _collect_app_classes(
    dataset: fo.Dataset, label_field: str, base_classes: list[str]
) -> list[str]:
    merged: list[str] = []
    seen: set[str] = set()
    for c in base_classes:
        cs = str(c).strip()
        if cs and cs not in seen:
            seen.add(cs)
            merged.append(cs)
    for c in get_ordered_classes(dataset, label_field=label_field):
        if c not in seen:
            seen.add(c)
            merged.append(c)
    schema = dataset.get_field_schema()
    if label_field and label_field in schema:
        doc_type = getattr(schema[label_field], "document_type", None)
        path = (
            f"{label_field}.detections.label"
            if doc_type is fol.Detections
            else f"{label_field}.label"
        )
        try:
            for c in dataset.distinct(path):
                cs = str(c).strip() if c is not None else ""
                if cs and cs not in seen:
                    seen.add(cs)
                    merged.append(cs)
        except Exception:
            pass
    return merged

def _attach_sample_disk_links(dataset: fo.Dataset, info: dict) -> None:
    """Attach disk label/COCO references onto existing samples matching disk paths."""
    fmt = info["detected_type"]
    if fmt not in ("yolo", "coco", "voc"):
        return

    raw_records = _collect_disk_records(info, list(info.get("classes") or []))
    by_path = {
        os.path.normcase(os.path.abspath(rec["filepath"])): rec for rec in raw_records
    }
    for sample in dataset:
        norm_fp = os.path.normcase(os.path.abspath(sample.filepath))
        rec = by_path.get(norm_fp)
        changed = False
        if rec is not None:
            for k in ("disk_label_path", "disk_coco_file", "disk_coco_image_id"):
                if rec.get(k) is not None and (
                    not sample.has_field(k) or sample.get_field(k) != rec[k]
                ):
                    sample[k] = rec[k]
                    changed = True
            if rec.get("split") and not sample.has_field("split"):
                sample["split"] = rec["split"]
                changed = True
        elif fmt == "yolo":
            derived = str(
                _derive_yolo_label_path(
                    Path(sample.filepath),
                    root_dir=Path(info["root_dir"]),
                    splits_meta=info.get("splits"),
                )
            )
            if not sample.has_field("disk_label_path") or sample.get_field("disk_label_path") != derived:
                sample["disk_label_path"] = derived
                changed = True
        if changed:
            sample.save()

def link_dataset_to_folder(
    dataset: fo.Dataset,
    folder_path: str,
    requested_type: str = "auto",
    auto_sync: bool = True,
    attach_samples: bool = True,
    preserve_app_classes: bool = False,
) -> dict:
    """Attach disk_sync metadata to an existing FiftyOne dataset."""
    info = inspect_dataset_folder(folder_path, requested_type=requested_type)
    if not info.get("valid"):
        raise ValueError(info.get("error") or "Invalid dataset folder")

    label_field = info.get("label_field") or "ground_truth"
    detected = info["detected_type"]
    if preserve_app_classes:
        classes = _collect_app_classes(dataset, label_field, [])
    elif detected in ("yolo", "coco", "voc", "classification_tree"):
        classes = list(info.get("classes") or [])
    else:
        classes = list(info.get("classes") or get_ordered_classes(dataset, label_field))

    disk_sync_cfg = {
        "enabled": bool(auto_sync),
        "format": detected,
        "format_label": info.get("format_label"),
        "root_dir": info["root_dir"],
        "yaml_path": info.get("yaml_path"),
        "names_style": info.get("names_style", "list"),
        "label_field": label_field if label_field in dataset.get_field_schema() else None,
        "classes": classes,
        "splits": info.get("splits", {}),
        "coco_files": info.get("coco_files", []),
    }
    dataset.info["disk_sync"] = disk_sync_cfg
    if disk_sync_cfg["label_field"]:
        if classes or not preserve_app_classes:
            dataset.classes[label_field] = list(classes)
            dataset.default_classes = list(classes)
    dataset.save()
    if attach_samples and auto_sync:
        _attach_sample_disk_links(dataset, info)
    if disk_sync_cfg["label_field"]:
        ensure_annotation_schema(
            dataset,
            label_field=label_field,
            classes=classes,
            overwrite_classes=(not preserve_app_classes and detected in ("yolo", "coco", "voc", "classification_tree")),
        )
    return disk_sync_cfg

def _write_coco_categories_locked(coco_files: list[dict], classes: list[str]) -> None:
    """Synchronize COCO JSON categories (and strip annotations for deleted classes) cleanly."""
    clean_classes = [str(c).strip() for c in classes if str(c).strip()]
    allowed = set(clean_classes)
    for cf in coco_files or []:
        jp = Path(cf.get("json_path", ""))
        if not jp.is_file():
            continue
        payload = json.loads(jp.read_text(encoding="utf-8"))
        old_cats = payload.get("categories") or []
        by_name: dict[str, dict] = {}
        for c in old_cats:
            cname = str(c.get("name", "")).strip()
            if cname and "id" in c and cname not in by_name:
                by_name[cname] = c

        used_ids = {int(c["id"]) for c in by_name.values() if str(c.get("name", "")) in allowed}
        next_id = max(used_ids, default=0) + 1
        new_cats: list[dict] = []
        valid_ids: set[int] = set()
        for cname in clean_classes:
            if cname in by_name:
                entry = dict(by_name[cname])
                cid = int(entry["id"])
            else:
                while next_id in used_ids:
                    next_id += 1
                cid = next_id
                used_ids.add(cid)
                next_id += 1
                entry = {"id": cid, "name": cname, "supercategory": cname}
            new_cats.append(entry)
            valid_ids.add(cid)

        payload["categories"] = new_cats
        payload["annotations"] = [
            ann for ann in (payload.get("annotations") or []) if int(ann.get("category_id", -1)) in valid_ids
        ]
        _atomic_write_text(jp, json.dumps(payload, indent=2, ensure_ascii=False))

def sync_app_to_disk(dataset: fo.Dataset) -> dict:
    """Apply current FiftyOne App samples, deletions, labels, and classes onto disk (dirty-only)."""
    flush_pending_disk_syncs(timeout=15.0)
    disk_sync = dict(dataset.info.get("disk_sync") or {})
    root_raw = disk_sync.get("root_dir")
    if not root_raw or not os.path.isdir(root_raw):
        raise ValueError("This dataset is not linked to an existing disk folder.")

    fmt = disk_sync.get("format") or "auto"
    info = inspect_dataset_folder(root_raw, requested_type=fmt)
    if not info.get("valid"):
        raise ValueError(info.get("error") or "Disk folder failed validation.")

    detected = info["detected_type"]
    label_field = disk_sync.get("label_field") or info.get("label_field") or "ground_truth"
    classes = _collect_app_classes(dataset, label_field, [])
    prev_disk_classes = [str(c).strip() for c in (info.get("classes") or []) if str(c).strip()]

    disk_sync["enabled"] = True
    disk_sync["classes"] = list(classes)
    disk_sync["splits"] = info.get("splits", disk_sync.get("splits", {}))
    disk_sync["coco_files"] = info.get("coco_files", disk_sync.get("coco_files", []))
    disk_sync["yaml_path"] = info.get("yaml_path") or disk_sync.get("yaml_path")
    dataset.info["disk_sync"] = disk_sync
    if label_field in dataset.get_field_schema():
        dataset.classes[label_field] = list(classes)
        dataset.default_classes = list(classes)
    dataset.save()

    classes_changed = False
    if detected == "yolo" and disk_sync.get("yaml_path"):
        if prev_disk_classes != classes:
            with _DISK_LOCK:
                _write_yolo_yaml_locked(
                    Path(disk_sync["yaml_path"]), classes, info.get("splits")
                )
            classes_changed = True
    elif detected == "coco":
        if set(prev_disk_classes) != set(classes):
            with _DISK_LOCK:
                _write_coco_categories_locked(disk_sync.get("coco_files") or [], classes)
            classes_changed = True

    disk_by_path = _collect_disk_signatures_fast(info, classes if classes_changed else prev_disk_classes)

    projection = {"_id": 1, "filepath": 1, "split": 1, "disk_label_path": 1}
    if label_field:
        projection[label_field] = 1

    app_paths: set[str] = set()
    app_only_docs: list[dict] = []
    dirty_sample_ids: list[str] = []

    for doc in dataset._sample_collection.find({}, projection):
        raw_fp = str(doc.get("filepath") or "")
        if not raw_fp:
            continue
        norm_fp = os.path.normcase(os.path.abspath(raw_fp))
        app_paths.add(norm_fp)
        if norm_fp not in disk_by_path:
            app_only_docs.append(doc)
        elif detected in ("yolo", "coco", "voc"):
            dsig = disk_by_path[norm_fp]
            asig = _normalize_label_sig(doc.get(label_field))
            if dsig is not None and (classes_changed or _label_sigs_differ(dsig, asig)):
                dirty_sample_ids.append(str(doc["_id"]))

    copied_to_disk = 0
    splits_meta = info.get("splits") or {}
    default_split_info = next(iter(splits_meta.values()), None)
    root_path = Path(info["root_dir"])
    for doc in app_only_docs:
        src_fp = Path(str(doc.get("filepath") or ""))
        if not src_fp.is_file():
            continue
        sp_name = str(doc.get("split") or "").strip()
        sp_info = splits_meta.get(sp_name) or default_split_info
        target_dir = Path(sp_info["images_dir"]) if sp_info and sp_info.get("images_dir") else root_path
        target_dir.mkdir(parents=True, exist_ok=True)
        dst_fp = target_dir / src_fp.name
        if dst_fp.exists():
            stem = src_fp.stem
            suf = src_fp.suffix
            idx_num = 1
            while dst_fp.exists():
                dst_fp = target_dir / f"{stem}_{idx_num}{suf}"
                idx_num += 1
        try:
            with _DISK_LOCK:
                shutil.copy2(src_fp, dst_fp)
            sample = dataset[str(doc["_id"])]
            sample.filepath = str(dst_fp)
            if detected == "yolo":
                lbl_p = _derive_yolo_label_path(dst_fp, root_dir=root_path, splits_meta=splits_meta)
                sample["disk_label_path"] = str(lbl_p)
            sample.save()
            app_paths.add(os.path.normcase(os.path.abspath(str(dst_fp))))
            dirty_sample_ids.append(str(doc["_id"]))
            copied_to_disk += 1
        except Exception:
            pass

    disk_extras = [
        {"filepath": fp}
        for fp in disk_by_path.keys()
        if fp not in app_paths
    ]
    trash_res = {"moved_files": 0}
    if disk_extras:
        trash_res = sync_deleted_samples_to_disk(dataset, disk_extras)

    synced_labels = 0
    if detected in ("yolo", "coco", "voc") and dirty_sample_ids:
        seen_dirty: set[str] = set()
        for sid in dirty_sample_ids:
            if sid in seen_dirty:
                continue
            seen_dirty.add(sid)
            try:
                sample = dataset[sid]
                if sync_sample_labels_to_disk(dataset, sample):
                    synced_labels += 1
            except Exception:
                pass

    if label_field in dataset.get_field_schema():
        ensure_annotation_schema(
            dataset,
            label_field=label_field,
            classes=classes,
            overwrite_classes=True,
        )

    invalidate_facets_cache(dataset.name)
    invalidate_view_ids_cache(dataset.name)

    return {
        "removed_on_disk": len(disk_extras),
        "copied_to_disk": copied_to_disk,
        "moved_files": trash_res.get("moved_files", 0),
        "synced_labels": synced_labels,
        "total": len(dataset),
        "classes": classes,
    }

def disable_disk_sync(dataset: fo.Dataset) -> dict:
    """Turn off automatic disk sync while keeping dataset info remembered."""
    disk_sync = dict(dataset.info.get("disk_sync") or {})
    disk_sync["enabled"] = False
    dataset.info["disk_sync"] = disk_sync
    dataset.save()
    invalidate_facets_cache(dataset.name)
    return disk_sync

def sync_dataset_from_disk(dataset: fo.Dataset) -> dict:
    """Re-scan the linked disk directory to sync additions, deletions, and edits into FiftyOne."""
    disk_sync = dataset.info.get("disk_sync") or {}
    root_raw = disk_sync.get("root_dir")
    if not root_raw or not os.path.isdir(root_raw):
        raise ValueError("This dataset is not linked to an existing disk folder.")

    fmt = disk_sync.get("format") or "auto"
    info = inspect_dataset_folder(root_raw, requested_type=fmt)
    if not info.get("valid"):
        raise ValueError(info.get("error") or "Disk folder failed validation.")

    label_field = disk_sync.get("label_field") or info.get("label_field") or "ground_truth"
    classes = list(info.get("classes") or [])
    detected_fmt = info.get("detected_type")
    if classes or detected_fmt in ("yolo", "coco", "voc", "classification_tree"):
        dataset.classes[label_field] = list(classes)
        dataset.default_classes = list(classes)

    disk_sync.update(
        {
            "classes": list(classes),
            "splits": info.get("splits", {}),
            "coco_files": info.get("coco_files", []),
            "yaml_path": info.get("yaml_path") or disk_sync.get("yaml_path"),
        }
    )
    dataset.info["disk_sync"] = disk_sync
    dataset.save()

    existing_by_path: dict[str, str] = {}
    for sid, fp in zip(dataset.values("id"), dataset.values("filepath")):
        existing_by_path[os.path.normcase(os.path.abspath(fp))] = str(sid)

    raw_records = _collect_disk_records(info, classes)
    disk_records: dict[str, dict] = {
        os.path.normcase(os.path.abspath(rec["filepath"])): rec for rec in raw_records
    }

    removed_ids = [
        sid for norm_fp, sid in existing_by_path.items() if norm_fp not in disk_records
    ]
    if removed_ids:
        dataset.delete_samples(removed_ids)

    def _label_signature(val):
        if isinstance(val, fol.Detections):
            return [
                (d.label, [round(x, 6) for x in d.bounding_box])
                for d in (val.detections or [])
            ]
        if isinstance(val, fol.Classification):
            return val.label
        return None

    added_samples: list[fo.Sample] = []
    updated_count = 0

    for norm_fp, rec in disk_records.items():
        if norm_fp not in existing_by_path:
            added_samples.append(_build_sample_from_record(rec, label_field))
        elif rec.get("label_value") is not None:
            sid = existing_by_path[norm_fp]
            sample = dataset[sid]
            cur_val = sample.get_field(label_field) if sample.has_field(label_field) else None
            if _label_signature(cur_val) != _label_signature(rec["label_value"]):
                sample[label_field] = rec["label_value"]
                for k in ("disk_label_path", "disk_coco_file", "disk_coco_image_id", "split"):
                    if rec.get(k) is not None:
                        sample[k] = rec[k]
                sample.save()
                updated_count += 1

    if added_samples:
        for i in range(0, len(added_samples), 2000):
            dataset.add_samples(added_samples[i : i + 2000], expand_schema=True)

    if label_field in dataset.get_field_schema() and (
        classes or detected_fmt in ("yolo", "coco", "voc", "classification_tree")
    ):
        ensure_annotation_schema(
            dataset,
            label_field=label_field,
            classes=classes,
            overwrite_classes=True,
        )

    _validate_collection_counts(dataset)
    dataset.save()

    return {
        "added": len(added_samples),
        "removed": len(removed_ids),
        "updated": updated_count,
        "total": len(dataset),
        "classes": classes,
    }

def _find_samples_with_class(
    dataset: fo.Dataset, class_name: str, label_field: str = "ground_truth"
) -> tuple[list[dict], int]:
    """Return matching Mongo sample records (with projection) and total matching box/label count."""
    cname = (class_name or "").strip()
    if not cname or not label_field or label_field not in dataset.get_field_schema():
        return [], 0

    query = {
        "$or": [
            {f"{label_field}.detections.label": cname},
            {f"{label_field}.polylines.label": cname},
            {f"{label_field}.classifications.label": cname},
            {f"{label_field}.label": cname},
        ]
    }
    projection = {
        "_id": 1,
        "filepath": 1,
        "disk_label_path": 1,
        "disk_coco_file": 1,
        "disk_coco_image_id": 1,
        label_field: 1,
    }
    docs = list(dataset._sample_collection.find(query, projection))
    label_count = 0
    for doc in docs:
        val = doc.get(label_field)
        if not isinstance(val, dict):
            continue
        if val.get("label") == cname:
            label_count += 1
        for key in ("detections", "polylines", "classifications"):
            items = val.get(key)
            if isinstance(items, list):
                label_count += sum(
                    1 for item in items if isinstance(item, dict) and item.get("label") == cname
                )
    return docs, label_count

def preview_class_deletion(
    dataset: fo.Dataset, class_name: str, label_field: str = "ground_truth"
) -> dict:
    """Count samples and label instances containing ``class_name`` without mutating data."""
    docs, label_count = _find_samples_with_class(
        dataset, class_name, label_field=label_field
    )
    return {
        "class_name": (class_name or "").strip(),
        "label_field": label_field,
        "sample_count": len(docs),
        "label_count": label_count,
    }

def _remap_yolo_labels_on_class_removal(
    dataset: fo.Dataset,
    disk_sync: dict,
    old_classes: list[str],
    new_classes: list[str],
    deleted_class_name: str,
    label_field: str,
) -> dict:
    """Update YOLO YAML and strip/remap class IDs across all existing YOLO .txt files on disk."""
    if deleted_class_name not in old_classes:
        return {"yaml_updated": None, "rewritten_labels": 0}

    deleted_idx = old_classes.index(deleted_class_name)
    remap: dict[int, int] = {}
    for idx, cname in enumerate(old_classes):
        if idx == deleted_idx:
            continue
        if cname in new_classes:
            remap[idx] = new_classes.index(cname)

    yaml_updated = None
    rewritten = 0
    with _DISK_LOCK:
        if disk_sync.get("yaml_path"):
            yp = Path(disk_sync["yaml_path"])
            _write_yolo_yaml_locked(yp, new_classes, disk_sync.get("splits"))
            yaml_updated = str(yp)

        candidate_txts: set[Path] = set()
        for sp_meta in (disk_sync.get("splits") or {}).values():
            ldir_raw = sp_meta.get("labels_dir")
            if ldir_raw and os.path.isdir(ldir_raw):
                for p in Path(ldir_raw).rglob("*.txt"):
                    if p.is_file():
                        candidate_txts.add(p)

        root_dir = Path(disk_sync["root_dir"]) if disk_sync.get("root_dir") else None
        splits_meta = disk_sync.get("splits")
        for doc in dataset._sample_collection.find(
            {}, {"filepath": 1, "disk_label_path": 1}
        ):
            raw_lbl = doc.get("disk_label_path")
            if raw_lbl and os.path.isfile(raw_lbl):
                candidate_txts.add(Path(raw_lbl))
            elif doc.get("filepath"):
                derived = _derive_yolo_label_path(
                    Path(doc["filepath"]), root_dir=root_dir, splits_meta=splits_meta
                )
                if derived.is_file():
                    candidate_txts.add(derived)

        for lbl_path in candidate_txts:
            try:
                raw_text = lbl_path.read_text(encoding="utf-8", errors="ignore")
            except Exception:
                continue
            new_lines: list[str] = []
            changed = False
            for line in raw_text.splitlines():
                stripped = line.strip()
                if not stripped:
                    continue
                parts = stripped.split()
                try:
                    cls_id = int(float(parts[0]))
                except (ValueError, IndexError):
                    new_lines.append(stripped)
                    continue
                if cls_id == deleted_idx:
                    changed = True
                    continue
                new_id = remap.get(cls_id, cls_id)
                if new_id != cls_id:
                    changed = True
                    parts[0] = str(new_id)
                    new_lines.append(" ".join(parts))
                else:
                    new_lines.append(stripped)

            if changed:
                out_text = ("\n".join(new_lines) + "\n") if new_lines else ""
                _atomic_write_text(lbl_path, out_text)
                rewritten += 1

    return {"yaml_updated": yaml_updated, "rewritten_labels": rewritten}

def _remove_class_from_coco_files(
    disk_sync: dict, class_name: str, remove_annotations: bool
) -> list[str]:
    updated_files: list[str] = []
    with _DISK_LOCK:
        for cf in disk_sync.get("coco_files") or []:
            jp = Path(cf.get("json_path", ""))
            if not jp.is_file():
                continue
            payload = json.loads(jp.read_text(encoding="utf-8"))
            cats = payload.get("categories") or []
            removed_cat_ids = {
                c.get("id") for c in cats if str(c.get("name", "")) == class_name
            }
            if not removed_cat_ids:
                continue
            payload["categories"] = [
                c for c in cats if str(c.get("name", "")) != class_name
            ]
            if remove_annotations:
                payload["annotations"] = [
                    a
                    for a in payload.get("annotations", [])
                    if a.get("category_id") not in removed_cat_ids
                ]
            _atomic_write_text(jp, json.dumps(payload, indent=2, ensure_ascii=False))
            updated_files.append(str(jp))
    return updated_files

def delete_class_from_dataset_and_disk(
    dataset: fo.Dataset,
    class_name: str,
    mode: str = "remove_boxes_only",
    label_field: str = "ground_truth",
) -> dict:
    """Remove a class in either box-only mode or full sample+file deletion mode."""
    cname = (class_name or "").strip()
    if not cname:
        raise ValueError("Class name cannot be empty.")
    if mode not in ("remove_boxes_only", "delete_samples_with_class"):
        raise ValueError(f"Unsupported class deletion mode: {mode}")

    schema = dataset.get_field_schema()
    if label_field not in schema:
        raise ValueError(f"Label field '{label_field}' not found on dataset.")

    old_classes = get_ordered_classes(dataset, label_field=label_field)
    if cname not in old_classes:
        try:
            seen_labels = [
                str(v).strip()
                for v in dataset.distinct(f"{label_field}.detections.label")
                if v is not None
            ]
            for sl in seen_labels:
                if sl and sl not in old_classes:
                    old_classes.append(sl)
        except Exception:
            pass
    new_classes = [c for c in old_classes if c != cname]

    matching_docs, matching_label_count = _find_samples_with_class(
        dataset, cname, label_field=label_field
    )
    matching_ids = [str(d["_id"]) for d in matching_docs]

    disk_sync = dict(dataset.info.get("disk_sync") or {})
    sync_enabled = bool(disk_sync.get("enabled"))
    fmt = disk_sync.get("format")

    removed_boxes = 0
    modified_samples = 0
    deleted_samples = 0
    moved_files = 0
    yaml_updated = None
    coco_updated: list[str] = []

    if mode == "remove_boxes_only":
        if matching_ids:
            view = dataset.select(matching_ids)
            for sample in view:
                val = sample.get_field(label_field)
                if val is None:
                    continue
                changed_sample = False
                if hasattr(val, "detections") and val.detections is not None:
                    kept = []
                    for det in val.detections:
                        if getattr(det, "label", None) == cname:
                            removed_boxes += 1
                            changed_sample = True
                        else:
                            kept.append(det)
                    val.detections = kept
                elif hasattr(val, "polylines") and val.polylines is not None:
                    kept = []
                    for poly in val.polylines:
                        if getattr(poly, "label", None) == cname:
                            removed_boxes += 1
                            changed_sample = True
                        else:
                            kept.append(poly)
                    val.polylines = kept
                elif hasattr(val, "classifications") and val.classifications is not None:
                    kept = []
                    for cls_item in val.classifications:
                        if getattr(cls_item, "label", None) == cname:
                            removed_boxes += 1
                            changed_sample = True
                        else:
                            kept.append(cls_item)
                    val.classifications = kept
                elif getattr(val, "label", None) == cname:
                    sample.clear_field(label_field)
                    removed_boxes += 1
                    changed_sample = True

                if changed_sample:
                    sample.save()
                    modified_samples += 1

        dataset.classes[label_field] = list(new_classes)
        dataset.default_classes = list(new_classes)
        if disk_sync:
            disk_sync["classes"] = list(new_classes)
            dataset.info["disk_sync"] = disk_sync
        dataset.save()
        ensure_annotation_schema(
            dataset, label_field=label_field, classes=new_classes, overwrite_classes=True
        )

        if sync_enabled:
            if fmt == "yolo":
                yres = _remap_yolo_labels_on_class_removal(
                    dataset, disk_sync, old_classes, new_classes, cname, label_field
                )
                yaml_updated = yres.get("yaml_updated")
            elif fmt == "coco":
                coco_updated = _remove_class_from_coco_files(
                    disk_sync, cname, remove_annotations=True
                )
            elif fmt == "voc" and matching_ids:
                for sid in matching_ids:
                    try:
                        sync_sample_labels_to_disk(dataset, dataset[sid])
                    except KeyError:
                        pass
    else:
        if matching_ids:
            dataset.delete_samples(matching_ids)
            _validate_collection_counts(dataset)
            deleted_samples = len(matching_ids)
            if sync_enabled:
                trash_res = sync_deleted_samples_to_disk(dataset, matching_docs)
                moved_files = trash_res.get("moved_files", 0)

        dataset.classes[label_field] = list(new_classes)
        dataset.default_classes = list(new_classes)
        if disk_sync:
            disk_sync["classes"] = list(new_classes)
            dataset.info["disk_sync"] = disk_sync
        dataset.save()
        ensure_annotation_schema(
            dataset, label_field=label_field, classes=new_classes, overwrite_classes=True
        )

        if sync_enabled:
            if fmt == "yolo":
                yres = _remap_yolo_labels_on_class_removal(
                    dataset, disk_sync, old_classes, new_classes, cname, label_field
                )
                yaml_updated = yres.get("yaml_updated")
            elif fmt == "coco":
                coco_updated = _remove_class_from_coco_files(
                    disk_sync, cname, remove_annotations=True
                )

    return {
        "class_name": cname,
        "mode": mode,
        "matched_samples": len(matching_ids),
        "matched_labels": matching_label_count,
        "modified_samples": modified_samples,
        "removed_boxes": removed_boxes,
        "deleted_samples": deleted_samples,
        "moved_files": moved_files,
        "classes": new_classes,
        "yaml_updated": yaml_updated,
        "coco_updated": coco_updated,
    }

_VIEW_IDS_CACHE_LOCK = threading.Lock()
_VIEW_IDS_CACHE: dict[tuple, tuple[float, int, list[str]]] = {}
_VIEW_IDS_CACHE_TTL = 25.0


def invalidate_view_ids_cache(dataset_name: str | None = None) -> None:
    with _VIEW_IDS_CACHE_LOCK:
        if not dataset_name:
            _VIEW_IDS_CACHE.clear()
        else:
            drop = [k for k in _VIEW_IDS_CACHE if k[0] == dataset_name]
            for k in drop:
                del _VIEW_IDS_CACHE[k]


def _get_ordered_view_ids(
    dataset_name: str,
    stages: list | None = None,
    filters: dict | None = None,
    saved_view_slug: str | None = None,
) -> list[str]:
    import fiftyone.server.view as fosv

    ds = fo.load_dataset(dataset_name, reload=True)
    ds_count = len(ds)
    key = (
        dataset_name,
        json.dumps(stages or [], sort_keys=True, default=str),
        json.dumps(filters or {}, sort_keys=True, default=str),
        saved_view_slug or "",
    )
    now = time.time()
    with _VIEW_IDS_CACHE_LOCK:
        cached = _VIEW_IDS_CACHE.get(key)
        if cached is not None:
            ts, cached_ds_count, cached_ids = cached
            if (now - ts) < _VIEW_IDS_CACHE_TTL and cached_ds_count == ds_count:
                return cached_ids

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
    ids = [str(x) for x in view.values("id")]
    with _VIEW_IDS_CACHE_LOCK:
        if len(_VIEW_IDS_CACHE) >= 16:
            oldest_key = min(_VIEW_IDS_CACHE.items(), key=lambda kv: kv[1][0])[0]
            del _VIEW_IDS_CACHE[oldest_key]
        _VIEW_IDS_CACHE[key] = (now, ds_count, ids)
    return ids


def get_sample_position(
    dataset_name: str,
    sample_id: str,
    stages: list | None = None,
    filters: dict | None = None,
    saved_view_slug: str | None = None,
    include_window: bool = True,
    window_before: int = 80,
    window_after: int = 220,
) -> dict:
    """Return the 1-based position of sample_id, total count, and deterministic nav window."""
    if not dataset_name or not sample_id or not fo.dataset_exists(dataset_name):
        return {
            "index": None,
            "total": 0,
            "prev_id": None,
            "next_id": None,
            "window_start": 0,
            "window_ids": [],
        }

    ids = _get_ordered_view_ids(
        dataset_name,
        stages=stages,
        filters=filters,
        saved_view_slug=saved_view_slug,
    )
    total = len(ids)
    sid = str(sample_id)
    try:
        pos = ids.index(sid)
    except ValueError:
        return {
            "index": None,
            "total": total,
            "prev_id": None,
            "next_id": None,
            "window_start": 0,
            "window_ids": [],
        }

    res = {
        "index": pos + 1,
        "total": total,
        "prev_id": ids[pos - 1] if pos > 0 else None,
        "next_id": ids[pos + 1] if pos + 1 < total else None,
    }
    if include_window:
        w_start = max(0, pos - max(10, int(window_before)))
        w_end = min(total, pos + max(20, int(window_after)))
        res["window_start"] = w_start
        res["window_ids"] = ids[w_start:w_end]
    return res

def _mongo_label_items_expr(label_field: str | None, doc_type) -> dict | list:
    if not label_field:
        return []
    if doc_type is fol.Detections:
        return {"$ifNull": [f"${label_field}.detections", []]}
    if doc_type is fol.Polylines:
        return {"$ifNull": [f"${label_field}.polylines", []]}
    if doc_type is fol.Classifications:
        return {"$ifNull": [f"${label_field}.classifications", []]}
    if doc_type in (fol.Detection, fol.Classification, fol.Polyline):
        return {
            "$cond": [
                {"$ne": [{"$ifNull": [f"${label_field}.label", None]}, None]},
                [f"${label_field}"],
                [],
            ]
        }
    return []

def get_dataset_analytics(dataset_name: str) -> dict:
    """Compute per-class, per-split (train/valid/test), min/max/avg, ratio, and quality stats."""
    if not dataset_name or not fo.dataset_exists(dataset_name):
        raise ValueError(f"Dataset '{dataset_name}' not found.")

    ds = fo.load_dataset(dataset_name, reload=True)
    ensure_dataset_metadata(ds)
    schema = ds.get_field_schema()
    disk_sync = ds.info.get("disk_sync") or {}

    split_field = None
    for candidate in ("split", "original_split"):
        if candidate in schema:
            split_field = candidate
            break

    label_field = disk_sync.get("label_field")
    if not label_field or label_field not in schema:
        if "ground_truth" in schema:
            label_field = "ground_truth"
        else:
            for fname, fobj in schema.items():
                doc_type = getattr(fobj, "document_type", None)
                if doc_type in (
                    fol.Detections,
                    fol.Detection,
                    fol.Classification,
                    fol.Classifications,
                    fol.Polylines,
                    fol.Polyline,
                ):
                    label_field = fname
                    break

    doc_type = (
        getattr(schema[label_field], "document_type", None)
        if label_field and label_field in schema
        else None
    )
    items_expr = _mongo_label_items_expr(label_field, doc_type)
    sp_expr = {"$ifNull": [f"${split_field}", "unassigned"]} if split_field else "all"

    coll = ds._sample_collection

    pipe_a = [
        {
            "$project": {
                "sp": sp_expr,
                "w": "$metadata.width",
                "h": "$metadata.height",
                "sz": "$metadata.size_bytes",
                "n_boxes": {"$size": items_expr} if items_expr != [] else 0,
            }
        },
        {
            "$group": {
                "_id": "$sp",
                "images": {"$sum": 1},
                "empty_images": {"$sum": {"$cond": [{"$eq": ["$n_boxes", 0]}, 1, 0]}},
                "non_empty_images": {"$sum": {"$cond": [{"$gt": ["$n_boxes", 0]}, 1, 0]}},
                "boxes": {"$sum": "$n_boxes"},
                "max_boxes_in_img": {"$max": "$n_boxes"},
                "min_boxes_nonzero": {
                    "$min": {"$cond": [{"$gt": ["$n_boxes", 0]}, "$n_boxes", None]}
                },
                "b_0": {"$sum": {"$cond": [{"$eq": ["$n_boxes", 0]}, 1, 0]}},
                "b_1": {"$sum": {"$cond": [{"$eq": ["$n_boxes", 1]}, 1, 0]}},
                "b_2_3": {
                    "$sum": {
                        "$cond": [
                            {"$and": [{"$gte": ["$n_boxes", 2]}, {"$lte": ["$n_boxes", 3]}]},
                            1,
                            0,
                        ]
                    }
                },
                "b_4_5": {
                    "$sum": {
                        "$cond": [
                            {"$and": [{"$gte": ["$n_boxes", 4]}, {"$lte": ["$n_boxes", 5]}]},
                            1,
                            0,
                        ]
                    }
                },
                "b_6_10": {
                    "$sum": {
                        "$cond": [
                            {"$and": [{"$gte": ["$n_boxes", 6]}, {"$lte": ["$n_boxes", 10]}]},
                            1,
                            0,
                        ]
                    }
                },
                "b_11p": {"$sum": {"$cond": [{"$gte": ["$n_boxes", 11]}, 1, 0]}},
                "min_w": {"$min": "$w"},
                "max_w": {"$max": "$w"},
                "min_h": {"$min": "$h"},
                "max_h": {"$max": "$h"},
                "avg_w": {"$avg": "$w"},
                "avg_h": {"$avg": "$h"},
                "sized_images": {"$sum": {"$cond": [{"$gt": ["$sz", 0]}, 1, 0]}},
                "min_size_bytes": {"$min": {"$cond": [{"$gt": ["$sz", 0]}, "$sz", None]}},
                "max_size_bytes": {"$max": {"$cond": [{"$gt": ["$sz", 0]}, "$sz", None]}},
                "avg_size_bytes": {"$avg": {"$cond": [{"$gt": ["$sz", 0]}, "$sz", None]}},
                "total_size_bytes": {"$sum": {"$cond": [{"$gt": ["$sz", 0]}, "$sz", 0]}},
            }
        },
    ]
    split_rows_raw = list(coll.aggregate(pipe_a, allowDiskUse=True))

    preferred_order = {"train": 0, "val": 1, "valid": 1, "test": 2, "unassigned": 98, "all": 99}
    split_rows_raw.sort(
        key=lambda r: (preferred_order.get(str(r["_id"]).lower(), 50), str(r["_id"]).lower())
    )

    total_images = sum(r["images"] for r in split_rows_raw)
    total_boxes_samples = sum(r["boxes"] for r in split_rows_raw)
    total_empty = sum(r["empty_images"] for r in split_rows_raw)

    density_totals = {
        "0": sum(r.get("b_0", 0) for r in split_rows_raw),
        "1": sum(r.get("b_1", 0) for r in split_rows_raw),
        "2-3": sum(r.get("b_2_3", 0) for r in split_rows_raw),
        "4-5": sum(r.get("b_4_5", 0) for r in split_rows_raw),
        "6-10": sum(r.get("b_6_10", 0) for r in split_rows_raw),
        "11+": sum(r.get("b_11p", 0) for r in split_rows_raw),
    }

    pipe_res = [
        {
            "$match": {
                "metadata.width": {"$gt": 0},
                "metadata.height": {"$gt": 0},
            }
        },
        {
            "$group": {
                "_id": {"sp": sp_expr, "w": "$metadata.width", "h": "$metadata.height"},
                "count": {"$sum": 1},
            }
        },
    ]
    res_rows_raw = list(coll.aggregate(pipe_res, allowDiskUse=True))

    pipe_ch = [
        {
            "$match": {
                "metadata.num_channels": {"$gt": 0},
            }
        },
        {
            "$group": {
                "_id": {"sp": sp_expr, "ch": "$metadata.num_channels"},
                "count": {"$sum": 1},
            }
        },
    ]
    ch_rows_raw = list(coll.aggregate(pipe_ch, allowDiskUse=True))

    class_split_rows = []
    if items_expr != []:
        pipe_c = [
            {"$project": {"sp": sp_expr, "items": items_expr}},
            {"$unwind": "$items"},
            {
                "$project": {
                    "sp": 1,
                    "label": "$items.label",
                    "bb": {"$ifNull": ["$items.bounding_box", []]},
                }
            },
            {"$match": {"label": {"$nin": [None, ""]}}},
            {
                "$project": {
                    "sp": 1,
                    "label": 1,
                    "has_bb": {"$gte": [{"$size": "$bb"}, 4]},
                    "bw": {
                        "$cond": [
                            {"$gte": [{"$size": "$bb"}, 4]},
                            {"$arrayElemAt": ["$bb", 2]},
                            0.0,
                        ]
                    },
                    "bh": {
                        "$cond": [
                            {"$gte": [{"$size": "$bb"}, 4]},
                            {"$arrayElemAt": ["$bb", 3]},
                            0.0,
                        ]
                    },
                }
            },
            {
                "$project": {
                    "sp": 1,
                    "label": 1,
                    "has_bb": 1,
                    "bw": 1,
                    "bh": 1,
                    "area": {"$multiply": ["$bw", "$bh"]},
                }
            },
            {
                "$group": {
                    "_id": {"sid": "$_id", "sp": "$sp", "label": "$label"},
                    "n": {"$sum": 1},
                    "area_sum": {"$sum": "$area"},
                    "bb_count": {"$sum": {"$cond": ["$has_bb", 1, 0]}},
                    "small": {
                        "$sum": {
                            "$cond": [{"$and": ["$has_bb", {"$lt": ["$area", 0.01]}]}, 1, 0]
                        }
                    },
                    "medium": {
                        "$sum": {
                            "$cond": [
                                {
                                    "$and": [
                                        "$has_bb",
                                        {"$gte": ["$area", 0.01]},
                                        {"$lt": ["$area", 0.09]},
                                    ]
                                },
                                1,
                                0,
                            ]
                        }
                    },
                    "large": {
                        "$sum": {
                            "$cond": [{"$and": ["$has_bb", {"$gte": ["$area", 0.09]}]}, 1, 0]
                        }
                    },
                    "tiny": {
                        "$sum": {
                            "$cond": [
                                {
                                    "$and": [
                                        "$has_bb",
                                        {"$or": [{"$lte": ["$bw", 0.005]}, {"$lte": ["$bh", 0.005]}]},
                                    ]
                                },
                                1,
                                0,
                            ]
                        }
                    },
                }
            },
            {
                "$group": {
                    "_id": {"sp": "$_id.sp", "label": "$_id.label"},
                    "images": {"$sum": 1},
                    "boxes": {"$sum": "$n"},
                    "min_per_image": {"$min": "$n"},
                    "max_per_image": {"$max": "$n"},
                    "area_sum": {"$sum": "$area_sum"},
                    "bb_count": {"$sum": "$bb_count"},
                    "small": {"$sum": "$small"},
                    "medium": {"$sum": "$medium"},
                    "large": {"$sum": "$large"},
                    "tiny": {"$sum": "$tiny"},
                }
            },
        ]
        class_split_rows = list(coll.aggregate(pipe_c, allowDiskUse=True))

    ordered_classes = get_ordered_classes(ds, label_field=label_field or "ground_truth")
    seen_labels = []
    for row in class_split_rows:
        lbl = str(row["_id"]["label"])
        if lbl not in ordered_classes and lbl not in seen_labels:
            seen_labels.append(lbl)
    all_classes = ordered_classes + seen_labels

    splits_meta: dict[str, dict] = {}
    splits_order: list[str] = []
    for r in split_rows_raw:
        sp = str(r["_id"])
        splits_order.append(sp)
        imgs = int(r["images"])
        bxs = int(r["boxes"])
        emp = int(r["empty_images"])
        non_emp = int(r["non_empty_images"])
        sized_cnt = int(r.get("sized_images") or 0)
        splits_meta[sp] = {
            "split": sp,
            "images": imgs,
            "image_pct": round(100.0 * imgs / total_images, 1) if total_images else 0.0,
            "boxes": bxs,
            "box_pct": round(100.0 * bxs / total_boxes_samples, 1) if total_boxes_samples else 0.0,
            "empty_images": emp,
            "empty_pct": round(100.0 * emp / imgs, 1) if imgs else 0.0,
            "non_empty_images": non_emp,
            "avg_boxes_per_image": round(bxs / imgs, 2) if imgs else 0.0,
            "avg_boxes_non_empty": round(bxs / non_emp, 2) if non_emp else 0.0,
            "min_boxes_nonzero": int(r["min_boxes_nonzero"]) if r.get("min_boxes_nonzero") is not None else 0,
            "max_boxes_in_img": int(r.get("max_boxes_in_img") or 0),
            "file_size": {
                "sized_images": sized_cnt,
                "min_bytes": int(r["min_size_bytes"]) if r.get("min_size_bytes") is not None else 0,
                "avg_bytes": round(float(r["avg_size_bytes"]), 1) if r.get("avg_size_bytes") is not None else 0.0,
                "max_bytes": int(r["max_size_bytes"]) if r.get("max_size_bytes") is not None else 0,
                "total_bytes": int(r.get("total_size_bytes") or 0),
            },
        }

    res_map: dict[tuple[int, int], dict[str, int]] = {}
    for rr in res_rows_raw:
        rw = rr["_id"].get("w")
        rh = rr["_id"].get("h")
        rsp = str(rr["_id"].get("sp") or "all")
        if rw and rh:
            key = (int(rw), int(rh))
            bucket = res_map.setdefault(key, {})
            bucket[rsp] = bucket.get(rsp, 0) + int(rr["count"])

    top_resolutions = []
    for (rw, rh), sp_counts in sorted(
        res_map.items(),
        key=lambda kv: (-sum(kv[1].values()), -kv[0][0], -kv[0][1]),
    )[:200]:
        tot_cnt = sum(sp_counts.values())
        by_sp = {}
        for sp in splits_order:
            sp_cnt = sp_counts.get(sp, 0)
            sp_tot = splits_meta[sp]["images"]
            by_sp[sp] = {
                "count": sp_cnt,
                "pct_in_split": round(100.0 * sp_cnt / sp_tot, 1) if sp_tot else 0.0,
            }
        top_resolutions.append(
            {
                "width": rw,
                "height": rh,
                "label": f"{rw}×{rh}",
                "count": tot_cnt,
                "pct": round(100.0 * tot_cnt / total_images, 1) if total_images else 0.0,
                "by_split": by_sp,
            }
        )

    ch_map: dict[int, dict[str, int]] = {}
    for cr in ch_rows_raw:
        ch_val = cr["_id"].get("ch")
        csp = str(cr["_id"].get("sp") or "all")
        if ch_val and int(ch_val) > 0:
            ch_num = int(ch_val)
            bucket = ch_map.setdefault(ch_num, {})
            bucket[csp] = bucket.get(csp, 0) + int(cr["count"])

    color_channels = []
    for ch_num, sp_counts in sorted(ch_map.items(), key=lambda kv: kv[0]):
        tot_cnt = sum(sp_counts.values())
        by_sp = {}
        for sp in splits_order:
            sp_cnt = sp_counts.get(sp, 0)
            sp_tot = splits_meta[sp]["images"]
            by_sp[sp] = {
                "count": sp_cnt,
                "pct_in_split": round(100.0 * sp_cnt / sp_tot, 1) if sp_tot else 0.0,
            }
        color_channels.append(
            {
                "channels": ch_num,
                "count": tot_cnt,
                "pct": round(100.0 * tot_cnt / total_images, 1) if total_images else 0.0,
                "by_split": by_sp,
            }
        )

    sized_splits = [splits_meta[sp]["file_size"] for sp in splits_order if splits_meta[sp]["file_size"]["sized_images"] > 0]
    total_sized = sum(fs["sized_images"] for fs in sized_splits)
    total_bytes_all = sum(fs["total_bytes"] for fs in sized_splits)
    overall_file_size = {
        "sized_images": total_sized,
        "min_bytes": min((fs["min_bytes"] for fs in sized_splits), default=0),
        "avg_bytes": round(total_bytes_all / total_sized, 1) if total_sized else 0.0,
        "max_bytes": max((fs["max_bytes"] for fs in sized_splits), default=0),
        "total_bytes": total_bytes_all,
    }

    cs_map: dict[tuple[str, str], dict] = {}
    for row in class_split_rows:
        sp = str(row["_id"]["sp"])
        lbl = str(row["_id"]["label"])
        cs_map[(lbl, sp)] = row

    class_stats: list[dict] = []
    total_tiny_boxes = 0
    for cname in all_classes:
        tot_imgs = 0
        tot_boxes = 0
        min_v: int | None = None
        max_v = 0
        area_sum = 0.0
        bb_cnt = 0
        small_cnt = 0
        med_cnt = 0
        large_cnt = 0
        tiny_cnt = 0
        per_split: dict[str, dict] = {}

        for sp in splits_order:
            row = cs_map.get((cname, sp))
            sp_total_imgs = splits_meta[sp]["images"]
            sp_total_boxes = splits_meta[sp]["boxes"]
            if row:
                imgs = int(row["images"])
                bxs = int(row["boxes"])
                mn = int(row["min_per_image"])
                mx = int(row["max_per_image"])
                avg = round(bxs / imgs, 2) if imgs else 0.0
                tot_imgs += imgs
                tot_boxes += bxs
                min_v = mn if min_v is None else min(min_v, mn)
                max_v = max(max_v, mx)
                area_sum += float(row.get("area_sum") or 0.0)
                bb_cnt += int(row.get("bb_count") or 0)
                small_cnt += int(row.get("small") or 0)
                med_cnt += int(row.get("medium") or 0)
                large_cnt += int(row.get("large") or 0)
                tiny_cnt += int(row.get("tiny") or 0)
                per_split[sp] = {
                    "images": imgs,
                    "image_pct_in_split": round(100.0 * imgs / sp_total_imgs, 1) if sp_total_imgs else 0.0,
                    "zero_box_images": max(0, sp_total_imgs - imgs),
                    "boxes": bxs,
                    "box_pct_in_split": round(100.0 * bxs / sp_total_boxes, 1) if sp_total_boxes else 0.0,
                    "min_per_image": mn,
                    "avg_per_image": avg,
                    "max_per_image": mx,
                }
            else:
                per_split[sp] = {
                    "images": 0,
                    "image_pct_in_split": 0.0,
                    "zero_box_images": sp_total_imgs,
                    "boxes": 0,
                    "box_pct_in_split": 0.0,
                    "min_per_image": 0,
                    "avg_per_image": 0.0,
                    "max_per_image": 0,
                }

        total_tiny_boxes += tiny_cnt
        class_stats.append(
            {
                "name": cname,
                "images": tot_imgs,
                "image_pct": round(100.0 * tot_imgs / total_images, 1) if total_images else 0.0,
                "zero_box_images": max(0, total_images - tot_imgs),
                "boxes": tot_boxes,
                "box_pct": round(100.0 * tot_boxes / total_boxes_samples, 1) if total_boxes_samples else 0.0,
                "min_per_image": min_v if min_v is not None else 0,
                "avg_per_image": round(tot_boxes / tot_imgs, 2) if tot_imgs else 0.0,
                "max_per_image": max_v,
                "avg_area_pct": round(100.0 * (area_sum / bb_cnt), 2) if bb_cnt else 0.0,
                "size_small": small_cnt,
                "size_medium": med_cnt,
                "size_large": large_cnt,
                "tiny_boxes": tiny_cnt,
                "by_split": per_split,
            }
        )

    non_zero_boxes = [c["boxes"] for c in class_stats if c["boxes"] > 0]
    imbalance_ratio = (
        round(max(non_zero_boxes) / min(non_zero_boxes), 2)
        if len(non_zero_boxes) >= 2
        else 1.0
    )

    alerts: list[dict] = []
    zero_classes = [c["name"] for c in class_stats if c["boxes"] == 0]
    if zero_classes:
        alerts.append(
            {
                "level": "warning",
                "code": "unused_classes",
                "params": {"count": len(zero_classes), "classes": zero_classes},
                "title": f"{len(zero_classes)} unused class(es) with 0 boxes",
                "detail": ", ".join(zero_classes),
            }
        )
    if imbalance_ratio >= 5.0:
        alerts.append(
            {
                "level": "warning",
                "code": "class_imbalance",
                "params": {"ratio": imbalance_ratio},
                "title": f"High class imbalance ({imbalance_ratio}x max/min boxes)",
                "detail": "Most frequent class has much more training signal than rarest class.",
            }
        )
    for sp in splits_order:
        if sp.lower() in ("val", "valid", "test"):
            missing_here = [c["name"] for c in class_stats if c["boxes"] > 0 and c["by_split"][sp]["boxes"] == 0]
            if missing_here:
                alerts.append(
                    {
                        "level": "warning",
                        "code": "missing_split_class",
                        "params": {"split": sp, "classes": missing_here},
                        "title": f"Missing class(es) in '{sp}' split",
                        "detail": ", ".join(missing_here),
                    }
                )
    if total_empty > 0:
        empty_pct_all = round(100.0 * total_empty / total_images, 1) if total_images else 0.0
        alerts.append(
            {
                "level": "info",
                "code": "empty_images",
                "params": {"count": total_empty, "pct": empty_pct_all},
                "title": f"{total_empty} background / unlabeled image(s) ({empty_pct_all}%)",
                "detail": "Images containing 0 annotations.",
            }
        )
    if total_tiny_boxes > 0:
        alerts.append(
            {
                "level": "warning",
                "code": "tiny_boxes",
                "params": {"count": total_tiny_boxes},
                "title": f"{total_tiny_boxes} ultra-tiny box(es) (<= 0.5% width or height)",
                "detail": "May indicate stray click boxes or labeling artifacts.",
            }
        )

    return {
        "dataset": dataset_name,
        "split_field": split_field,
        "label_field": label_field,
        "label_type": doc_type.__name__ if doc_type else None,
        "summary": {
            "total_images": total_images,
            "total_classes": len(class_stats),
            "active_classes": len(non_zero_boxes),
            "total_boxes": total_boxes_samples,
            "empty_images": total_empty,
            "empty_pct": round(100.0 * total_empty / total_images, 1) if total_images else 0.0,
            "avg_boxes_per_image": round(total_boxes_samples / total_images, 2) if total_images else 0.0,
            "imbalance_ratio": imbalance_ratio,
            "file_size": overall_file_size,
        },
        "splits": [splits_meta[sp] for sp in splits_order],
        "classes": class_stats,
        "density_buckets": [
            {"label": k, "count": v} for k, v in density_totals.items()
        ],
        "resolutions": top_resolutions,
        "color_channels": color_channels,
        "alerts": alerts,
    }

def list_datasets_summary() -> list[dict]:
    """Return summaries of persistent datasets stored in FiftyOne."""
    conn = get_db_conn()
    docs = list(conn.datasets.find({}, {"name": 1, "media_type": 1, "info": 1}).sort("name", 1))
    summaries = []
    for doc in docs:
        name = doc.get("name")
        if not name:
            continue
        try:
            ds = fo.load_dataset(name, reload=True)
            count = ds._estimated_count()
            info = ds.info or {}
            disk_sync = info.get("disk_sync") or {}
            summaries.append(
                {
                    "name": name,
                    "media_type": doc.get("media_type") or "image",
                    "sample_count": count,
                    "disk_sync": {
                        "enabled": bool(disk_sync.get("enabled")),
                        "format": disk_sync.get("format"),
                        "format_label": disk_sync.get("format_label"),
                        "root_dir": disk_sync.get("root_dir"),
                        "classes": disk_sync.get("classes") or [],
                    }
                    if disk_sync
                    else None,
                }
            )
        except Exception as exc:
            logger.debug("Skipping dataset '%s' in summary: %s", name, exc)
    return summaries

_FACETS_CACHE_LOCK = threading.Lock()
_FACETS_CACHE: dict[str, tuple[float, int, bool, dict]] = {}
_FACETS_CACHE_TTL = 20.0


def invalidate_facets_cache(dataset_name: str | None = None) -> None:
    with _FACETS_CACHE_LOCK:
        if not dataset_name:
            _FACETS_CACHE.clear()
        else:
            _FACETS_CACHE.pop(dataset_name, None)


def get_dataset_facets(dataset_name: str, ensure_meta: bool = False) -> dict:
    """Return split field, split values, label filter path, classes, and resolutions for quick UI filters."""
    if not dataset_name or not fo.dataset_exists(dataset_name):
        return {
            "split_field": None,
            "splits": [],
            "label_filter_path": None,
            "classes": [],
            "resolutions": [],
            "metadata_ready": False,
            "disk_sync": None,
        }

    ds = fo.load_dataset(dataset_name, reload=True)
    ds_count = len(ds)
    disk_sync = ds.info.get("disk_sync") or {}
    sync_flag = bool(disk_sync.get("enabled"))
    now = time.time()
    if not ensure_meta:
        with _FACETS_CACHE_LOCK:
            cached = _FACETS_CACHE.get(dataset_name)
            if cached is not None:
                c_ts, c_cnt, c_sync, c_res = cached
                if (now - c_ts) < _FACETS_CACHE_TTL and c_cnt == ds_count and c_sync == sync_flag and c_res.get("metadata_ready"):
                    return c_res

    missing_meta = ds._sample_collection.find_one(_MISSING_META_QUERY, {"_id": 1}) is not None
    if ensure_meta and missing_meta:
        ensure_dataset_metadata(ds)
        missing_meta = False
    elif missing_meta:
        _ensure_metadata_bg(dataset_name)
    resolutions = _query_dataset_resolutions(ds)
    schema = ds.get_field_schema()

    split_field = None
    splits: list[str] = []
    for candidate in ("split", "original_split"):
        if candidate in schema:
            split_field = candidate
            try:
                vals = [str(v) for v in ds.distinct(candidate) if v is not None and str(v).strip()]
            except Exception:
                vals = []
            preferred_order = {"train": 0, "val": 1, "valid": 1, "test": 2}
            splits = sorted(set(vals), key=lambda x: (preferred_order.get(x.lower(), 99), x.lower()))
            break

    label_field = disk_sync.get("label_field")
    if not label_field or label_field not in schema:
        if "ground_truth" in schema:
            label_field = "ground_truth"
        else:
            for fname, fobj in schema.items():
                doc_type = getattr(fobj, "document_type", None)
                if doc_type in (fol.Detections, fol.Detection, fol.Classification):
                    label_field = fname
                    break

    label_filter_path = None
    classes: list[str] = []
    if label_field and label_field in schema:
        doc_type = getattr(schema[label_field], "document_type", None)
        if doc_type is fol.Detections:
            label_filter_path = f"{label_field}.detections.label"
        elif doc_type in (fol.Detection, fol.Classification):
            label_filter_path = f"{label_field}.label"

        ordered = get_ordered_classes(ds, label_field=label_field)
        seen = set(ordered)
        classes = list(ordered)
        if label_filter_path:
            try:
                for v in ds.distinct(label_filter_path):
                    vs = str(v).strip() if v is not None else ""
                    if vs and vs not in seen:
                        seen.add(vs)
                        classes.append(vs)
            except Exception:
                pass

    result_payload = {
        "split_field": split_field,
        "splits": splits,
        "label_field": label_field,
        "label_filter_path": label_filter_path,
        "classes": classes,
        "resolutions": resolutions,
        "metadata_ready": not missing_meta,
        "disk_sync": {
            "enabled": bool(disk_sync.get("enabled")),
            "root_dir": disk_sync.get("root_dir"),
            "format": disk_sync.get("format") or "auto",
            "format_label": disk_sync.get("format_label"),
        }
        if disk_sync
        else None,
    }
    with _FACETS_CACHE_LOCK:
        _FACETS_CACHE[dataset_name] = (time.time(), ds_count, sync_flag, result_payload)
    return result_payload

def _clamp_bbox_raw(bbox) -> tuple[float, float, float, float] | None:
    if not bbox or len(bbox) != 4:
        return None
    x0, y0, bw, bh = (float(v) for v in bbox)
    x0 = max(0.0, min(1.0, x0))
    y0 = max(0.0, min(1.0, y0))
    bw = max(0.0, min(1.0 - x0, bw))
    bh = max(0.0, min(1.0 - y0, bh))
    if bw <= 1e-6 or bh <= 1e-6:
        return None
    return (x0, y0, bw, bh)

def _normalize_label_sig(val) -> list[tuple]:
    """Return a sorted, comparable list of (kind_or_label, bbox_or_value) without MongoEngine docs."""
    if val is None:
        return []
    items: list[tuple] = []
    if isinstance(val, dict):
        if "detections" in val:
            for d in (val.get("detections") or []):
                bb = _clamp_bbox_raw(d.get("bounding_box"))
                lbl = str(d.get("label") or "").strip()
                if lbl and bb is not None:
                    items.append((lbl, bb))
            items.sort()
            return items
        if "label" in val:
            lbl = str(val.get("label") or "").strip()
            return [("cls", lbl)] if lbl else []
        if "bounding_box" in val:
            bb = _clamp_bbox_raw(val.get("bounding_box"))
            lbl = str(val.get("label") or "").strip()
            return [(lbl, bb)] if lbl and bb is not None else []
        return []
    if isinstance(val, fol.Detections):
        for d in (val.detections or []):
            bb = _clamp_bbox_raw(getattr(d, "bounding_box", None))
            lbl = str(getattr(d, "label", "") or "").strip()
            if lbl and bb is not None:
                items.append((lbl, bb))
        items.sort()
        return items
    if isinstance(val, fol.Detection):
        bb = _clamp_bbox_raw(getattr(val, "bounding_box", None))
        lbl = str(getattr(val, "label", "") or "").strip()
        return [(lbl, bb)] if lbl and bb is not None else []
    if isinstance(val, fol.Classification):
        lbl = str(getattr(val, "label", "") or "").strip()
        return [("cls", lbl)] if lbl else []
    return []

def _parse_yolo_sig_fast(lbl_path: Path, classes: list[str]) -> list[tuple]:
    """Parse YOLO label text into sorted (label, (x0, y0, bw, bh)) tuples."""
    if not lbl_path.is_file():
        return []
    items: list[tuple] = []
    text = lbl_path.read_text(encoding="utf-8", errors="replace")
    n_cls = len(classes)
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        toks = line.split()
        if len(toks) < 5:
            continue
        try:
            cls_id = int(float(toks[0]))
            if len(toks) == 5:
                cx, cy, bw, bh = (float(x) for x in toks[1:5])
                x0 = max(0.0, min(1.0, cx - bw / 2.0))
                y0 = max(0.0, min(1.0, cy - bh / 2.0))
                bw = max(0.0, min(1.0 - x0, bw))
                bh = max(0.0, min(1.0 - y0, bh))
            else:
                coords = [float(x) for x in toks[1:]]
                xs = coords[0::2]
                ys = coords[1::2]
                x0 = max(0.0, min(1.0, min(xs)))
                y0 = max(0.0, min(1.0, min(ys)))
                x1 = max(x0, min(1.0, max(xs)))
                y1 = max(y0, min(1.0, max(ys)))
                bw = x1 - x0
                bh = y1 - y0
        except ValueError:
            continue
        if bw <= 1e-6 or bh <= 1e-6:
            continue
        lbl = classes[cls_id] if 0 <= cls_id < n_cls else f"class_{cls_id}"
        items.append((lbl, (x0, y0, bw, bh)))
    items.sort()
    return items

def _label_sigs_differ(a: list[tuple], b: list[tuple], tol: float = 1e-3) -> bool:
    """Compare label signatures order-independently per class with floating-point tolerance."""
    if len(a) != len(b):
        return True
    if not a:
        return False

    by_lbl_a: dict[str, list] = {}
    by_lbl_b: dict[str, list] = {}
    for la, va in a:
        by_lbl_a.setdefault(la, []).append(va)
    for lb, vb in b:
        by_lbl_b.setdefault(lb, []).append(vb)

    if by_lbl_a.keys() != by_lbl_b.keys():
        return True

    for lbl, list_a in by_lbl_a.items():
        list_b = by_lbl_b[lbl]
        if len(list_a) != len(list_b):
            return True
        used = [False] * len(list_b)
        for va in list_a:
            matched_idx = -1
            best_dist = tol + 1.0
            if isinstance(va, tuple):
                for j, vb in enumerate(list_b):
                    if used[j] or not isinstance(vb, tuple) or len(vb) != len(va):
                        continue
                    dist = max(abs(x - y) for x, y in zip(va, vb))
                    if dist <= tol and dist < best_dist:
                        best_dist = dist
                        matched_idx = j
                        if dist <= 1e-6:
                            break
            else:
                for j, vb in enumerate(list_b):
                    if not used[j] and va == vb:
                        matched_idx = j
                        break
            if matched_idx < 0:
                return True
            used[matched_idx] = True
    return False

_SYNC_CACHE_DB_LOCK = threading.Lock()
_SYNC_CACHE_DIR = Path.home() / ".fiftyone_local_studio"
_SYNC_CACHE_DB_PATH = _SYNC_CACHE_DIR / "sync_cache_v1.sqlite3"


def _open_sync_cache_db():
    import sqlite3

    _SYNC_CACHE_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(_SYNC_CACHE_DB_PATH), timeout=20.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS yolo_sig_cache (
            lbl_path TEXT PRIMARY KEY,
            mtime_ns INTEGER NOT NULL,
            file_size INTEGER NOT NULL,
            classes_sig TEXT NOT NULL,
            sig_json TEXT NOT NULL
        )
        """
    )
    return conn


def _collect_disk_signatures_fast(
    info: dict, disk_classes: list[str]
) -> dict[str, list[tuple] | None]:
    """Read disk image filepaths and lightweight label signatures with mtime SQLite cache."""
    from concurrent.futures import ThreadPoolExecutor

    fmt = info["detected_type"]
    root = Path(info["root_dir"])
    classes_work = list(disk_classes)
    sigs: dict[str, list[tuple] | None] = {}

    if fmt == "yolo":
        classes_sig = "\x1f".join(classes_work)
        pairs: list[tuple[str, Path, str]] = []
        stat_map: dict[str, tuple[int, int]] = {}
        lbl_dir_stats: dict[str, tuple[int, int]] = {}
        for sp_meta in info["splits"].values():
            lbl_dir_raw = sp_meta.get("labels_dir")
            if lbl_dir_raw and os.path.isdir(lbl_dir_raw):
                try:
                    stack = [lbl_dir_raw]
                    while stack:
                        cur_d = stack.pop()
                        with os.scandir(cur_d) as it:
                            for entry in it:
                                if entry.is_file(follow_symlinks=False):
                                    st = entry.stat(follow_symlinks=False)
                                    lbl_dir_stats[os.path.normcase(os.path.abspath(entry.path))] = (
                                        int(st.st_mtime_ns),
                                        int(st.st_size),
                                    )
                                elif entry.is_dir(follow_symlinks=False):
                                    stack.append(entry.path)
                except OSError:
                    pass

        for sp_meta in info["splits"].values():
            img_dir = Path(sp_meta["images_dir"])
            lbl_dir_base = Path(sp_meta["labels_dir"]) if sp_meta.get("labels_dir") else None
            for img_path in _collect_images_in_dir(img_dir):
                if lbl_dir_base is not None:
                    try:
                        rel_img = img_path.relative_to(img_dir)
                        lbl_path = lbl_dir_base / rel_img.with_suffix(".txt")
                    except Exception:
                        lbl_path = _derive_yolo_label_path(
                            img_path, root_dir=root, splits_meta=info["splits"]
                        )
                else:
                    lbl_path = _derive_yolo_label_path(
                        img_path, root_dir=root, splits_meta=info["splits"]
                    )
                norm_fp = os.path.normcase(os.path.abspath(str(img_path)))
                norm_lbl = os.path.normcase(os.path.abspath(str(lbl_path)))
                pairs.append((norm_fp, lbl_path, norm_lbl))
                if norm_lbl in lbl_dir_stats:
                    stat_map[norm_lbl] = lbl_dir_stats[norm_lbl]
                elif lbl_dir_stats:
                    stat_map[norm_lbl] = (-1, -1)
                else:
                    try:
                        st = os.stat(lbl_path)
                        stat_map[norm_lbl] = (int(st.st_mtime_ns), int(st.st_size))
                    except OSError:
                        stat_map[norm_lbl] = (-1, -1)

        cached_by_lbl: dict[str, list[tuple]] = {}
        existing_lbls = [nl for nl, st in stat_map.items() if st[0] != -1]
        if existing_lbls:
            try:
                with _SYNC_CACHE_DB_LOCK:
                    conn = _open_sync_cache_db()
                    try:
                        chunk = 750
                        for idx in range(0, len(existing_lbls), chunk):
                            part = existing_lbls[idx : idx + chunk]
                            placeholders = ",".join("?" for _ in part)
                            cur = conn.execute(
                                f"SELECT lbl_path, mtime_ns, file_size, classes_sig, sig_json FROM yolo_sig_cache WHERE lbl_path IN ({placeholders})",
                                part,
                            )
                            for row in cur.fetchall():
                                nl = row[0]
                                exp = stat_map.get(nl)
                                if exp and exp[0] == row[1] and exp[1] == row[2] and row[3] == classes_sig:
                                    raw_items = json.loads(row[4])
                                    cached_by_lbl[nl] = [
                                        (it[0], tuple(it[1])) for it in raw_items
                                    ]
                    finally:
                        conn.close()
            except Exception:
                cached_by_lbl = {}

        to_parse: list[tuple[str, Path, str]] = []
        for norm_fp, lbl_path, norm_lbl in pairs:
            st = stat_map.get(norm_lbl, (-1, -1))
            if st[0] == -1:
                sigs[norm_fp] = []
            elif norm_lbl in cached_by_lbl:
                sigs[norm_fp] = cached_by_lbl[norm_lbl]
            else:
                to_parse.append((norm_fp, lbl_path, norm_lbl))

        if to_parse:
            def _read_one(item: tuple[str, Path, str]) -> tuple[str, str, list[tuple]]:
                return item[0], item[2], _parse_yolo_sig_fast(item[1], classes_work)

            if len(to_parse) > 32:
                with ThreadPoolExecutor(max_workers=8) as ex:
                    parsed_list = list(ex.map(_read_one, to_parse, chunksize=64))
            else:
                parsed_list = [_read_one(it) for it in to_parse]

            new_rows: list[tuple] = []
            for norm_fp, norm_lbl, parsed in parsed_list:
                sigs[norm_fp] = parsed
                st = stat_map.get(norm_lbl, (-1, -1))
                if st[0] != -1:
                    new_rows.append(
                        (
                            norm_lbl,
                            st[0],
                            st[1],
                            classes_sig,
                            json.dumps([[lbl, list(bb)] for lbl, bb in parsed]),
                        )
                    )
            if new_rows:
                try:
                    with _SYNC_CACHE_DB_LOCK:
                        conn = _open_sync_cache_db()
                        try:
                            conn.executemany(
                                """
                                INSERT OR REPLACE INTO yolo_sig_cache
                                (lbl_path, mtime_ns, file_size, classes_sig, sig_json)
                                VALUES (?, ?, ?, ?, ?)
                                """,
                                new_rows,
                            )
                            conn.commit()
                        finally:
                            conn.close()
                except Exception:
                    pass

    elif fmt == "coco":
        for entry in info["coco_files"]:
            jp = Path(entry["json_path"])
            img_root = Path(entry["images_dir"])
            payload = json.loads(jp.read_text(encoding="utf-8"))
            cat_map = {
                int(c["id"]): str(c["name"])
                for c in payload.get("categories", [])
                if "id" in c and "name" in c
            }
            anns_by_img: dict[int, list[dict]] = {}
            for ann in payload.get("annotations", []):
                anns_by_img.setdefault(int(ann["image_id"]), []).append(ann)

            for im in payload.get("images", []):
                fname = str(im.get("file_name", "")).replace("\\", "/")
                if not fname:
                    continue
                img_path = img_root / fname
                if not img_path.is_file():
                    img_path = img_root / Path(fname).name
                if not img_path.is_file():
                    continue
                w = im.get("width")
                h = im.get("height")
                if not w or not h:
                    meta = _read_image_metadata(img_path)
                    w = float(meta.width or 1.0)
                    h = float(meta.height or 1.0)
                else:
                    w = float(w)
                    h = float(h)
                items: list[tuple] = []
                for ann in anns_by_img.get(int(im["id"]), []):
                    bbox = ann.get("bbox")
                    if not bbox or len(bbox) != 4:
                        continue
                    bx, by, bw, bh = (float(v) for v in bbox)
                    lbl = cat_map.get(int(ann.get("category_id", -1)), "object")
                    bb = _clamp_bbox_raw([bx / w, by / h, bw / w, bh / h])
                    if bb is not None:
                        items.append((lbl, bb))
                items.sort()
                norm_fp = os.path.normcase(os.path.abspath(str(img_path.resolve())))
                sigs[norm_fp] = items

    elif fmt == "voc":
        xml_dirs = [root / "Annotations", root / "labels", root]
        xml_files = []
        for xd in xml_dirs:
            if xd.is_dir():
                found = sorted(xd.glob("*.xml"))
                if found:
                    xml_files = found
                    break
        img_dirs = [root / "JPEGImages", root / "images", root]
        for xp in xml_files:
            ann = ET.parse(xp).getroot()
            if ann.tag != "annotation":
                continue
            fname_node = ann.find("filename")
            fname = fname_node.text.strip() if fname_node is not None and fname_node.text else ""
            img_match = None
            for idir in img_dirs:
                if not idir.is_dir():
                    continue
                if fname and (idir / fname).is_file():
                    img_match = idir / fname
                    break
                for ext in IMAGE_EXTS:
                    cand = idir / f"{xp.stem}{ext}"
                    if cand.is_file():
                        img_match = cand
                        break
                if img_match is not None:
                    break
            if img_match is None:
                continue
            size_node = ann.find("size")
            w_raw = size_node.findtext("width") if size_node is not None else None
            h_raw = size_node.findtext("height") if size_node is not None else None
            if w_raw and h_raw:
                w, h = float(w_raw), float(h_raw)
            else:
                meta = _read_image_metadata(img_match)
                w, h = float(meta.width or 1.0), float(meta.height or 1.0)
            items = []
            for obj in ann.findall("object"):
                cname = (obj.findtext("name") or "").strip()
                bb = obj.find("bndbox")
                if not cname or bb is None:
                    continue
                xmin = float(bb.findtext("xmin") or 0.0)
                ymin = float(bb.findtext("ymin") or 0.0)
                xmax = float(bb.findtext("xmax") or 0.0)
                ymax = float(bb.findtext("ymax") or 0.0)
                cb = _clamp_bbox_raw([xmin / w, ymin / h, (xmax - xmin) / w, (ymax - ymin) / h])
                if cb is not None:
                    items.append((cname, cb))
            items.sort()
            norm_fp = os.path.normcase(os.path.abspath(str(img_match.resolve())))
            sigs[norm_fp] = items

    elif fmt == "classification_tree":
        subdirs = [d for d in sorted(root.iterdir()) if d.is_dir() and not d.name.startswith(".")]
        split_mode = bool(subdirs) and all(d.name.lower() in _SPLIT_ALIASES for d in subdirs)
        if split_mode:
            for sd in subdirs:
                for cd in sorted(sd.iterdir()):
                    if not cd.is_dir():
                        continue
                    for img_path in _collect_images_in_dir(cd):
                        norm_fp = os.path.normcase(os.path.abspath(str(img_path.resolve())))
                        sigs[norm_fp] = [("cls", cd.name)]
        else:
            for cd in subdirs:
                if cd.name.lower() in {"images", "labels", "annotations"}:
                    continue
                for img_path in _collect_images_in_dir(cd):
                    norm_fp = os.path.normcase(os.path.abspath(str(img_path.resolve())))
                    sigs[norm_fp] = [("cls", cd.name)]

    else:
        for img_path in _collect_images_in_dir(root):
            norm_fp = os.path.normcase(os.path.abspath(str(img_path.resolve())))
            sigs[norm_fp] = None

    return sigs

def check_dataset_sync_status(
    dataset_name: str,
    folder_path: str | None = None,
    requested_type: str = "auto",
    include_when_disabled: bool = False,
) -> dict:
    """Compare a FiftyOne dataset against its linked or candidate local disk folder."""
    if not dataset_name or not fo.dataset_exists(dataset_name):
        return {"enabled": False, "has_changes": False}

    flush_pending_disk_syncs(timeout=10.0)
    ds = fo.load_dataset(dataset_name, reload=True)
    disk_sync = ds.info.get("disk_sync") or {}
    enabled = bool(disk_sync.get("enabled"))
    if not enabled and not include_when_disabled:
        return {"enabled": False, "has_changes": False}

    root_raw = (folder_path or "").strip() or disk_sync.get("root_dir") or ""
    if not root_raw or not os.path.isdir(root_raw):
        return {
            "enabled": enabled,
            "valid": False,
            "missing_folder": True,
            "dataset": dataset_name,
            "root_dir": root_raw,
            "format": (requested_type if requested_type and requested_type != "auto" else disk_sync.get("format") or "auto"),
            "format_label": disk_sync.get("format_label") or "",
            "has_changes": True,
            "error": "Linked disk folder does not exist." if root_raw else "Dataset is not linked to a disk folder yet.",
        }

    fmt = (
        requested_type
        if requested_type and requested_type != "auto"
        else (disk_sync.get("format") or "auto")
    )
    info = inspect_dataset_folder(root_raw, requested_type=fmt)
    if not info.get("valid"):
        return {
            "enabled": enabled,
            "valid": False,
            "missing_folder": False,
            "dataset": dataset_name,
            "root_dir": root_raw,
            "format": fmt,
            "format_label": disk_sync.get("format_label") or "",
            "has_changes": True,
            "error": info.get("error") or "Disk folder failed validation.",
        }

    label_field = disk_sync.get("label_field") or info.get("label_field") or "ground_truth"
    disk_classes = [str(c).strip() for c in (info.get("classes") or []) if str(c).strip()]
    schema = ds.get_field_schema()
    if label_field in schema:
        app_classes = list(get_ordered_classes(ds, label_field=label_field))
        doc_type = getattr(schema[label_field], "document_type", None)
        lpath = (
            f"{label_field}.detections.label"
            if doc_type is fol.Detections
            else f"{label_field}.label"
        )
        try:
            seen_app = set(app_classes)
            for v in ds.distinct(lpath):
                vs = str(v).strip() if v is not None else ""
                if vs and vs not in seen_app:
                    seen_app.add(vs)
                    app_classes.append(vs)
        except Exception:
            pass
    else:
        app_classes = []

    disk_by_path = _collect_disk_signatures_fast(info, disk_classes)

    projection = {"filepath": 1}
    if label_field:
        projection[label_field] = 1
    app_by_path: dict[str, list[tuple]] = {}
    for doc in ds._sample_collection.find({}, projection):
        fp = doc.get("filepath")
        if not fp:
            continue
        norm_fp = os.path.normcase(os.path.abspath(str(fp)))
        app_by_path[norm_fp] = _normalize_label_sig(doc.get(label_field))

    disk_keys = set(disk_by_path.keys())
    app_keys = set(app_by_path.keys())
    disk_only_count = len(disk_keys - app_keys)
    app_only_count = len(app_keys - disk_keys)

    modified_labels_count = 0
    for norm_fp in disk_keys & app_keys:
        dsig = disk_by_path[norm_fp]
        if dsig is not None and _label_sigs_differ(dsig, app_by_path[norm_fp]):
            modified_labels_count += 1

    detected = info.get("detected_type")
    if detected in ("yolo", "coco", "voc", "classification_tree"):
        disk_only_classes = [c for c in disk_classes if c not in app_classes]
        app_only_classes = [c for c in app_classes if c not in disk_classes]
        classes_changed = bool(disk_only_classes or app_only_classes) or (
            detected == "yolo" and disk_classes != app_classes
        )
    else:
        disk_only_classes = []
        app_only_classes = []
        classes_changed = False

    has_changes = bool(
        disk_only_count > 0
        or app_only_count > 0
        or modified_labels_count > 0
        or classes_changed
    )

    return {
        "enabled": enabled,
        "valid": True,
        "missing_folder": False,
        "dataset": dataset_name,
        "root_dir": info.get("root_dir") or root_raw,
        "format": detected,
        "format_label": info.get("format_label"),
        "app_count": len(app_by_path),
        "disk_count": len(disk_by_path),
        "disk_only_count": disk_only_count,
        "app_only_count": app_only_count,
        "modified_labels_count": modified_labels_count,
        "disk_only_classes": disk_only_classes,
        "app_only_classes": app_only_classes,
        "classes_changed": classes_changed,
        "disk_classes": disk_classes,
        "app_classes": app_classes,
        "has_changes": has_changes,
    }

def apply_dataset_sync_action(
    dataset_name: str,
    action: str,
    folder_path: str | None = None,
    dataset_type: str = "auto",
) -> dict:
    """Resolve an App vs Disk sync conflict or enable/disable auto-sync cleanly."""
    if not dataset_name or not fo.dataset_exists(dataset_name):
        raise ValueError(f"Dataset '{dataset_name}' does not exist.")

    ds = fo.load_dataset(dataset_name, reload=True)
    fpath = (folder_path or "").strip()

    if action == "pull_disk_to_app":
        if fpath:
            link_dataset_to_folder(
                ds,
                folder_path=fpath,
                requested_type=dataset_type or "auto",
                auto_sync=True,
                attach_samples=False,
                preserve_app_classes=False,
            )
        res = sync_dataset_from_disk(ds)
        cfg = dict(ds.info.get("disk_sync") or {})
        cfg["enabled"] = True
        ds.info["disk_sync"] = cfg
        ds.save()
        return {"ok": True, "action": action, "enabled": True, "result": res}
    if action == "push_app_to_disk":
        if fpath:
            link_dataset_to_folder(
                ds,
                folder_path=fpath,
                requested_type=dataset_type or "auto",
                auto_sync=True,
                attach_samples=True,
                preserve_app_classes=True,
            )
        res = sync_app_to_disk(ds)
        return {"ok": True, "action": action, "enabled": True, "result": res}
    if action == "disable_sync":
        cfg = disable_disk_sync(ds)
        return {"ok": True, "action": action, "enabled": False, "result": cfg}
    raise ValueError(f"Unsupported sync action: {action}")

def _iter_sample_detection_fields(ds: fo.Dataset) -> list[str]:
    schema = ds.get_field_schema()
    fields: list[str] = []
    for fname, fobj in schema.items():
        if isinstance(fobj, fo.EmbeddedDocumentField) and issubclass(
            fobj.document_type, fol.Detections
        ):
            fields.append(fname)
    return fields

def _read_visual_image_size(path: Path) -> tuple[int, int]:
    with Image.open(path) as img:
        w, h = img.size
        try:
            if img.getexif().get(274, 1) in (5, 6, 7, 8):
                w, h = h, w
        except Exception:
            pass
    return int(w), int(h)

def _collect_sample_detections(ds: fo.Dataset, sample: fo.Sample) -> list[dict]:
    items: list[dict] = []
    for field_name in _iter_sample_detection_fields(ds):
        val = sample.get_field(field_name) if sample.has_field(field_name) else None
        dets = getattr(val, "detections", None) or []
        for det in dets:
            bbox = getattr(det, "bounding_box", None)
            if not bbox or len(bbox) != 4:
                continue
            items.append(
                {
                    "id": str(det.id),
                    "field": field_name,
                    "label": str(getattr(det, "label", "") or ""),
                    "bounding_box": [float(v) for v in bbox],
                }
            )
    return items

def _classify_crop_box(
    bbox: list[float],
    cx1: int,
    cy1: int,
    cx2: int,
    cy2: int,
    img_w: int,
    img_h: int,
    eps: float = 1.5,
) -> tuple[str, list[float] | None, float]:
    bx, by, bw, bh = (float(v) for v in bbox)
    crop_w = float(max(1, cx2 - cx1))
    crop_h = float(max(1, cy2 - cy1))

    x1 = bx * img_w
    y1 = by * img_h
    x2 = (bx + bw) * img_w
    y2 = (by + bh) * img_h
    box_area = max(0.0, (x2 - x1) * (y2 - y1))

    ix1 = max(x1, float(cx1))
    iy1 = max(y1, float(cy1))
    ix2 = min(x2, float(cx2))
    iy2 = min(y2, float(cy2))
    iw = max(0.0, ix2 - ix1)
    ih = max(0.0, iy2 - iy1)
    inter_area = iw * ih

    if iw < 2.0 or ih < 2.0 or inter_area <= 0.0 or (
        box_area > 0.0 and (inter_area / box_area) < 0.01
    ):
        return "outside", None, 0.0

    nx = max(0.0, min(1.0, (ix1 - cx1) / crop_w))
    ny = max(0.0, min(1.0, (iy1 - cy1) / crop_h))
    nw = max(0.0, min(1.0 - nx, iw / crop_w))
    nh = max(0.0, min(1.0 - ny, ih / crop_h))
    clipped_bbox = [round(nx, 6), round(ny, 6), round(nw, 6), round(nh, 6)]

    if (
        x1 < cx1 - eps
        or y1 < cy1 - eps
        or x2 > cx2 + eps
        or y2 > cy2 + eps
    ):
        pct = round(min(99.9, max(1.0, 100.0 * inter_area / max(box_area, 1e-6))), 1)
        return "partial", clipped_bbox, pct

    return "intact", clipped_bbox, 100.0

def _crop_image_file_atomic(
    src_path: Path, dst_path: Path, cx1: int, cy1: int, cx2: int, cy2: int
) -> tuple[int, int]:
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    ext = dst_path.suffix.lower() or src_path.suffix.lower() or ".jpg"
    fmt_map = {
        ".jpg": "JPEG",
        ".jpeg": "JPEG",
        ".png": "PNG",
        ".webp": "WEBP",
        ".bmp": "BMP",
        ".tif": "TIFF",
        ".tiff": "TIFF",
    }
    tmp_path = dst_path.parent / f".__crop_{uuid.uuid4().hex}{ext}"

    try:
        with Image.open(src_path) as raw_img:
            img_fmt = fmt_map.get(ext) or raw_img.format or "JPEG"
            img = ImageOps.exif_transpose(raw_img)
            cropped = img.crop((cx1, cy1, cx2, cy2))
            if img_fmt == "JPEG" and cropped.mode not in ("RGB", "L"):
                cropped = cropped.convert("RGB")
            save_kwargs = {"format": img_fmt}
            if img_fmt == "JPEG":
                save_kwargs.update({"quality": 95, "subsampling": 0})
            elif img_fmt == "WEBP":
                save_kwargs.update({"quality": 95})
            cropped.save(tmp_path, **save_kwargs)
            out_w, out_h = cropped.size
        os.replace(tmp_path, dst_path)
        return int(out_w), int(out_h)
    except Exception:
        try:
            if tmp_path.exists():
                tmp_path.unlink()
        except OSError:
            pass
        raise

def _serialize_sample_doc(ds: fo.Dataset, sample_id: str) -> dict | None:
    try:
        v = ds.select([sample_id])
        coll = ds._sample_collection
        docs = list(coll.aggregate(v._pipeline()))
        if not docs:
            return None
        return foj.stringify(docs[0])
    except Exception:
        return None

def get_sample_crop_info(dataset_name: str, sample_id: str) -> dict:
    if not dataset_name or not sample_id or not fo.dataset_exists(dataset_name):
        raise ValueError("Invalid dataset or sample_id.")
    ds = fo.load_dataset(dataset_name, reload=True)
    try:
        sample = ds[sample_id]
    except KeyError as exc:
        raise ValueError(f"Sample '{sample_id}' not found.") from exc

    fpath = Path(sample.filepath)
    if not fpath.is_file():
        raise ValueError(f"Image file not found on disk: {fpath}")

    w, h = _read_visual_image_size(fpath)
    disk_sync = ds.info.get("disk_sync") or {}
    return {
        "ok": True,
        "dataset": dataset_name,
        "sample_id": str(sample.id),
        "filepath": str(fpath),
        "width": w,
        "height": h,
        "size_bytes": fpath.stat().st_size,
        "disk_sync_enabled": bool(disk_sync.get("enabled")),
        "format": disk_sync.get("format") or "",
        "detections": _collect_sample_detections(ds, sample),
    }

def crop_dataset_sample(
    dataset_name: str,
    sample_id: str,
    crop_x: int,
    crop_y: int,
    crop_w: int,
    crop_h: int,
    partial_decisions: dict | None = None,
    dry_run: bool = False,
) -> dict:
    """Crop an image sample cleanly and keep/adapt/remove bounding boxes accurately."""
    if not dataset_name or not sample_id or not fo.dataset_exists(dataset_name):
        raise ValueError("Invalid dataset or sample_id.")

    ds = fo.load_dataset(dataset_name, reload=True)
    try:
        sample = ds[sample_id]
    except KeyError as exc:
        raise ValueError(f"Sample '{sample_id}' not found.") from exc

    src_path = Path(sample.filepath)
    if not src_path.is_file():
        raise ValueError(f"Image file not found on disk: {src_path}")

    img_w, img_h = _read_visual_image_size(src_path)
    min_dim = min(4, img_w, img_h)

    cx1 = max(0, min(img_w - min_dim, int(round(float(crop_x)))))
    cy1 = max(0, min(img_h - min_dim, int(round(float(crop_y)))))
    cw = max(min_dim, min(img_w - cx1, int(round(float(crop_w)))))
    ch = max(min_dim, min(img_h - cy1, int(round(float(crop_h)))))
    cx2 = cx1 + cw
    cy2 = cy1 + ch

    decisions = {str(k): str(v) for k, v in (partial_decisions or {}).items()}
    partial_boxes: list[dict] = []
    outside_boxes: list[dict] = []
    intact_count = 0
    per_field_updates: dict[str, list[fol.Detection]] = {}
    partial_kept_count = 0
    partial_deleted_count = 0
    missing_decisions = False

    for field_name in _iter_sample_detection_fields(ds):
        val = sample.get_field(field_name) if sample.has_field(field_name) else None
        dets = getattr(val, "detections", None)
        if dets is None:
            continue
        next_dets: list[fol.Detection] = []
        for det in dets:
            bbox = getattr(det, "bounding_box", None)
            if not bbox or len(bbox) != 4:
                continue
            det_id = str(det.id)
            lbl = str(getattr(det, "label", "") or "")
            status, new_bbox, pct = _classify_crop_box(
                bbox, cx1, cy1, cx2, cy2, img_w, img_h
            )
            if status == "outside":
                outside_boxes.append({"id": det_id, "field": field_name, "label": lbl})
                continue
            if status == "partial":
                partial_boxes.append(
                    {
                        "id": det_id,
                        "field": field_name,
                        "label": lbl,
                        "remaining_pct": pct,
                        "clipped_bbox": new_bbox,
                    }
                )
                dec = decisions.get(det_id)
                if dec not in ("keep", "delete"):
                    missing_decisions = True
                    continue
                if dec == "delete":
                    partial_deleted_count += 1
                    continue
                partial_kept_count += 1
                det_copy = det.copy()
                det_copy.bounding_box = new_bbox
                next_dets.append(det_copy)
                continue

            intact_count += 1
            det_copy = det.copy()
            det_copy.bounding_box = new_bbox
            next_dets.append(det_copy)

        per_field_updates[field_name] = next_dets

    if dry_run or (partial_boxes and missing_decisions):
        return {
            "ok": True,
            "requires_confirmation": True,
            "partial_boxes": partial_boxes,
            "outside_boxes": outside_boxes,
            "intact_count": intact_count,
        }

    disk_sync = ds.info.get("disk_sync") or {}
    sync_enabled = bool(disk_sync.get("enabled"))
    if sync_enabled:
        dst_path = src_path
    else:
        slug = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in dataset_name)
        crop_dir = Path.home() / ".fiftyone" / "cropped_media" / slug
        dst_path = crop_dir / f"{sample.id}_{int(time.time() * 1000)}{src_path.suffix}"

    with _DISK_LOCK:
        new_w, new_h = _crop_image_file_atomic(src_path, dst_path, cx1, cy1, cx2, cy2)

    if not dst_path.is_file() or dst_path.stat().st_size == 0:
        raise RuntimeError(f"Cropped image was not persisted to disk: {dst_path}")

    if str(dst_path) != str(src_path):
        sample.filepath = str(dst_path)

    for field_name, next_dets in per_field_updates.items():
        field_val = sample.get_field(field_name)
        if field_val is not None:
            field_val.detections = next_dets

    meta = _read_image_metadata(dst_path)
    sample.metadata = meta
    sample.save()
    ds.save()

    disk_label_file = None
    if sync_enabled:
        disk_label_file = sync_sample_labels_to_disk(ds, sample)
    invalidate_facets_cache(dataset_name)
    invalidate_view_ids_cache(dataset_name)

    serialized_sample = _serialize_sample_doc(ds, str(sample.id))
    return {
        "ok": True,
        "requires_confirmation": False,
        "dataset": dataset_name,
        "sample_id": str(sample.id),
        "orig_filepath": str(src_path),
        "filepath": str(dst_path),
        "disk_updated": sync_enabled,
        "disk_label_file": disk_label_file,
        "new_width": int(meta.width or new_w),
        "new_height": int(meta.height or new_h),
        "new_size_bytes": int(meta.size_bytes or 0),
        "intact_count": intact_count,
        "partial_kept_count": partial_kept_count,
        "partial_deleted_count": partial_deleted_count,
        "outside_deleted_count": len(outside_boxes),
        "removed_boxes": outside_boxes,
        "sample": serialized_sample,
    }

def get_dataset_numeric_bounds(dataset_name: str) -> dict:
    """Return fast min/max bounds for metadata.size_bytes and metadata.num_channels."""
    if not dataset_name or not fo.dataset_exists(dataset_name):
        raise ValueError(f"Dataset '{dataset_name}' not found.")
    ds = fo.load_dataset(dataset_name)
    coll = ds._sample_collection
    pipeline = [
        {
            "$group": {
                "_id": None,
                "min_bytes": {"$min": "$metadata.size_bytes"},
                "max_bytes": {"$max": "$metadata.size_bytes"},
                "min_ch": {"$min": "$metadata.num_channels"},
                "max_ch": {"$max": "$metadata.num_channels"},
                "ch_vals": {"$addToSet": "$metadata.num_channels"},
            }
        }
    ]
    rows = list(coll.aggregate(pipeline))
    row = rows[0] if rows else {}
    ch_vals = sorted(
        int(v) for v in (row.get("ch_vals") or []) if isinstance(v, (int, float))
    )
    min_b = row.get("min_bytes")
    max_b = row.get("max_bytes")
    min_c = row.get("min_ch")
    max_c = row.get("max_ch")
    return {
        "ok": True,
        "dataset": dataset_name,
        "size_bytes": {
            "min": int(min_b) if isinstance(min_b, (int, float)) else None,
            "max": int(max_b) if isinstance(max_b, (int, float)) else None,
        },
        "num_channels": {
            "min": int(min_c) if isinstance(min_c, (int, float)) else None,
            "max": int(max_c) if isinstance(max_c, (int, float)) else None,
            "values": ch_vals,
        },
    }
