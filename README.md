<div align="center">

# FiftyOne Local Studio

**Enhanced 100% Local Computer Vision Dataset Studio for Windows & Linux**

[English](README.md) · [فارسی](README.fa.md) · [Deutsch](README.de.md)

[![Built on FiftyOne](https://img.shields.io/badge/Built%20on-Voxel51%20FiftyOne%201.22.1-orange)](https://github.com/voxel51/fiftyone)
[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-blue)](#prerequisites)
[![OS](https://img.shields.io/badge/OS-Windows%20%7C%20Linux-green)](#prerequisites)
[![License](https://img.shields.io/badge/License-Apache%202.0-lightgrey)](LICENSE)

</div>

---

## Acknowledgments & Upstream Attribution

This project is an enhanced local extension built on top of **[Voxel51 FiftyOne](https://github.com/voxel51/fiftyone)** (`v1.22.1`, Apache 2.0 License).
Huge thanks and full credit to the **Voxel51 team and contributors** for building the core FiftyOne dataset engine, data model, MongoDB integration, Looker canvas, and open-source ecosystem.

---

## Key Features & Enhancements

Everything operates **100% locally** on your machine—no images, labels, or metadata ever leave your computer.

1. **Folder Browser & Auto-Detect Local Dataset Importer**
   - Browse local folders directly inside the Web UI Home page (`+ Add Dataset`) without writing Python boilerplate.
   - Auto-detects **YOLOv5 / YOLOv8** (`data.yaml`, `images/`, `labels/`), **COCO Detection** (JSON), **Pascal VOC** (XML), **Classification Tree**, and **Plain Image Directories**, previewing sample counts and classes before loading.
2. **Bidirectional Disk Sync & Accurate Conflict Detection**
   - Keeps FiftyOne database edits synchronized with your dataset files on disk (`YAML`, `.txt`, `.json`, `.xml`).
   - Deleting images when Sync is ON safely moves files to the **Windows Recycle Bin** (or OS Trash / delete cleanly on Linux).
   - **Auto Conflict Check on Open (No False Alarms):** Uses order-independent per-class box matching with float rounding tolerance so 6-decimal YOLO rounding or box order never causes false conflicts; when real external disk changes exist, prompts you to choose **Load Disk → App**, **Apply App → Disk**, or **Disable Sync**.
3. **Interactive Image Crop Tool (Smart Label Recalculation)**
   - Opens in **Full** image mode (`0, 0, W, H`) with all 8 corner/edge drag handles clearly visible; crop by dragging on canvas or typing exact `X / Y / W / H` pixel values.
   - Automatically recalculates all remaining bounding box coordinates so annotations remain aligned pixel-for-pixel.
   - **Partial-Cut Box Prompt:** Warns before applying when a crop cuts through part of a box, letting you choose **Keep (fit to crop)** or **Delete** per box or in bulk.
   - **Outside Box Notification:** Completely out-of-frame boxes are removed automatically with an instant notification listing removed classes.
   - Refreshes image, dimensions (`width`, `height`, `size_bytes`), and boxes live inside the open viewer without closing the modal, with persistent cache-busting and strict `no-store` media headers so cropped images stay up-to-date across app restarts.
4. **Fixed Deterministic Ordering, Unlimited Sequential Viewer & Clamped Labeling**
   - **Fixed Default Order & Seamless Next/Prev:** Datasets always use a deterministic default order (alphabetical on import) that never shuffles on restart, box edits/additions/deletions, or crops; server-windowed modal navigation steps strictly `1 → 2 → 3 → …` without jumping across pages or losing the Next arrow around image `210`.
   - **Full-Image Auto-Fit (`Explore` & `Annotate`):** Opening or navigating between samples (`Next` / `Prev`) always displays the entire image centered at `90%` with clean margins on all 4 sides—no clipped edges or manual mouse zoom-out required.
   - **Strict In-Bounds Annotation Clamping:** Creating, dragging, and resizing bounding boxes (plus keypoints and polylines) stay strictly inside `[0, 1]` image bounds—dragging stops cleanly at borders without shrinking boxes, and the backend (`sample.py`) also enforces `[0, 1]` bounds before saving to MongoDB and disk labels.
5. **Save / Exit Button, Browser-Close Auto-Save & Safe `Ctrl+C` Protection**
   - **Header `Save / Exit` Button:** Previews dataset Sync status and predicted save time, with live progress bar + ETA to either **Save All Changes** (stay open) or **Save & Shut Down App** (verifies MongoDB + Disk sync when Sync is ON, or App DB only when Sync is OFF, then cleanly shuts down both server and terminal).
   - **Browser-Close Auto-Save & Clean Shutdown:** Closing the browser tab automatically flushes & syncs all changes in the background (after a 4-second reload grace window so `F5` refreshes stay uninterrupted) and cleanly closes the server & CMD window.
   - **Safe `Ctrl+C` in CMD / PowerShell / Linux Terminal:** Intercepts `Ctrl+C`, saves all pending changes with a live terminal progress bar and predicted ETA, prints confirmation when complete, and only then exits safely.
6. **Scalable Duplicate & Similar Image Finder (`FAST` / `THINKING` / `MAX`)**
   - Scans strictly within your active section/split (e.g., `train`, `val`, or any active filter), built to scale cleanly to **50,000+ images** with a persistent local SQLite signature & embedding cache (`~/.fiftyone_local_studio/`).
   - **Three Precision Modes + Pre-Scan Time Prediction:**
     - **`FAST` (Offline Engine 1 — Methods 1+2):** Exact `SHA256` + `pHash`/`dHash` + compact color signature with multi-index hashing.
     - **`THINKING` (Offline Engine 1 — Methods 1+2+3, Recommended):** Adds horizontal-flip checks, color-vector candidate recall, and Stage-3 structural `SSIM` + OpenCV `ORB` geometric verification with anchor-guarded clustering.
     - **`MAX` (Deep AI Engine 2 — Method 4 + Stage-3 Verification):** Uses `EfficientNet-B0` (1280-D visual embeddings) + cosine search + structural/color verification; includes a live **Hardware/GPU & Package Readiness Check** (explains missing packages or CPU vs CUDA GPU) and a one-click **Auto-Install & Prepare MAX** installer for Windows & Linux with proxy-safe error handling.
   - **Live Progress Bar, ETA & One-Click Return:** Non-blocking background job shows percentage, processed count, stage, live ETA, Cancel, and Run-in-Background; displays duplicate groups side by side with summary counts, and clicking the **Duplicates** button again immediately returns to the previous view of that section.
7. **Global & Per-Image Label Visibility + Per-Class Distinct Colors Toggle**
   - **Global Label Toggle (`Labels: ON / OFF`):** Hide or show all label overlays and tags across the entire grid and viewer with one click—strictly visual, no labels are ever deleted or modified.
   - **Per-Image Modal Toggle (`Explore` & `Annotate`):** Dedicated eye button inside the sample viewer temporarily hides or reveals labels on the open image and automatically resets back to the global default when you exit or switch samples.
   - **Per-Class Distinct Colors (`Class Colors: ON / OFF`):** Automatically assigns a distinct, high-contrast color to every label class (e.g., `person`, `bicycle`, `motorcycle`) across Grid thumbnails, Modal `Explore`, Modal `Annotate`, and QuickBar class filter dots; toggle OFF at any time to switch back to a uniform single-field color (saved across sessions).
8. **Class Management (`+ Add Class` / `- Delete Class`)**
   - Add classes directly to the annotation schema and sync to `data.yaml` / COCO categories.
   - Delete classes with live impact counts in two safe modes:
     - **Mode A (Boxes Only):** Remove boxes of that class, keep all images & other labels, and cleanly remap YOLO class IDs.
     - **Mode B (Images + Labels):** Delete all images and label files containing that class (sent to Recycle Bin when Sync is ON).
9. **Upgraded Metadata Sidebar & Preserved Filter Position**
   - **Merged Multi-Select Dimensions (`W × H`):** Select one, multiple, or **`All`** image dimensions simultaneously, search sizes, click **`Clear all`**, or set manual min/max W/H ranges.
   - **File Size Dual-Thumb Slider (`size_bytes`):** Interactive byte range slider (`B / KB / MB`) + min/max numeric inputs (works even when `⚡ Query Performance` is active).
   - **Color Channels Slider & Limits (`num_channels`):** Dual-thumb channel range bar (`1 Gray`, `2`, `3 RGB`, `4 RGBA`), min/max channel limits, and active channel readout.
   - Active split/class filters and grid scroll position are preserved when editing or deleting samples, plus an **`Image X / Y`** counter overlay in the viewer.
10. **Dataset Analytics Dashboard**
    - Per-split (`train`, `val`, `test`) and overall metrics: split ratios, class balance alerts, unused class warnings, ultra-tiny box detection, file size **Min / Avg / Max / Total**, per-dimension image counts, and **per-channel image counts across splits & overall**, with one-click **`Filter`** jumps.
11. **Full Multi-Language UI (`EN` / `DE` / `FA`), Light/Dark Themes & Built-In Docs**
   - Instant runtime switching between **English**, **Deutsch**, and **فارسی** (RTL-aware) across header, sidebars, Analytics, View Bar stages (`+ stage`), Panels menu (`Curate` / `Analyze`), **Field Visibility** (`Selection` & `Filter rule`), dialogs, and built-in **Documentation** tab.
   - High-contrast **Light / Dark** theme styling across all buttons, modals, and badges.
   - **Direct Contextual Docs Links:** Clicking `(i)` inside **Field Visibility** or `⚡` in the sidebar jumps straight to the corresponding built-in guide section instead of leaving localhost.
   - Clean 100% local header (removed Discord & Explore Enterprise clutter, with the GitHub icon pointing directly to this repository).

---

## Project Structure

```text
fiftyone-local-studio/
├── README.md                  # English documentation
├── README.fa.md               # Persian (فارسی) documentation
├── README.de.md               # German (Deutsch) documentation
├── LICENSE                    # Apache 2.0 + Voxel51 attribution
├── requirements.txt           # Pinned runtime & proxy-safe dependencies
├── install.bat                # Windows one-click installer launcher
├── install.ps1                # Windows automated setup (venv, deps, proxy, verify)
├── install.sh                 # Linux automated setup (venv, deps, proxy, verify)
├── launch.ps1                 # Windows launcher (auto NO_PROXY localhost bypass)
├── launch.sh                  # Linux launcher (auto NO_PROXY localhost bypass)
├── scripts/
│   ├── apply_patch.py         # Deploy overrides cleanly with backup & --restore support
│   ├── verify_install.py      # Environment, imports, MongoDB, proxy & asset check
│   └── setup_path.py          # Register global 'fiftyone' command in PATH (Windows & Linux)
└── src/
    └── fiftyone_overrides/    # Modified & added FiftyOne server/core/static files
        ├── core/
        ├── server/
        └── service/
```

---

## Prerequisites

| Requirement | Details |
| :--- | :--- |
| **Operating System** | Windows 10/11 (64-bit) or Linux (Ubuntu 20.04+, Debian, Fedora, Arch) |
| **Python** | **Python 3.10, 3.11, or 3.12** (`3.12` recommended; required for `fiftyone==1.22.1`) |
| **Disk Space** | ~2 GB free (for `fiftyone`, `fiftyone-db` local MongoDB binary, and packages) |
| **Windows System Lib** | [Microsoft Visual C++ Redistributable 2015–2022 (x64)](https://aka.ms/vs/17/release/vc_redist.x64.exe) (needed by `mongod.exe`; checked automatically by `install.ps1`) |
| **Linux System Libs** | `python3-venv`, `libcurl4`, `libssl3` (or `libssl-dev`), `libatomic1` (needed by `fiftyone-db`) |
| **Network / Proxy** | Internet access during initial `pip install`; **100% offline afterward**. If you use HTTP/SOCKS proxies (e.g., port `10808`), `localhost` and `127.0.0.1` must be in `NO_PROXY` (handled automatically by the included scripts). |

---

## Installation — Method 1: Automated (Recommended)

### Windows
1. Clone or download this repository:
   ```powershell
   git clone https://github.com/bruh-404/fiftyone-local-studio.git
   cd fiftyone-local-studio
   ```
2. Double-click **`install.bat`** — or run in PowerShell:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\install.ps1
   ```
3. To start the app later **from any folder** in CMD or PowerShell:
   ```powershell
   fiftyone
   ```
   *(Custom port: `fiftyone 5152` or `.\launch.ps1 -Port 5152`. Install flags: `.\install.ps1 -Global`, `.\install.ps1 -Port 5152 -SkipLaunch`)*

**What `install.ps1` handles automatically:**
- Detects Python `3.10–3.12` (or installs Python 3.12 via `winget` if missing).
- Checks for `vcruntime140_1.dll` / VC++ Redistributable (used by MongoDB).
- Inspects active Process/User/Registry proxy variables, adds `localhost,127.0.0.1,::1` to `NO_PROXY`, pre-installs `pysocks` if SOCKS proxy is active, and retries `pip` directly if your local proxy port is offline or rejects PyPI.
- Creates `.venv`, installs dependencies, backs up original `fiftyone` files, deploys `src/fiftyone_overrides`, verifies MongoDB & routes, registers **`fiftyone`** in your User `PATH`, and offers to launch immediately.

### Linux
1. Clone the repository and make the scripts executable:
   ```bash
   git clone https://github.com/bruh-404/fiftyone-local-studio.git
   cd fiftyone-local-studio
   chmod +x install.sh launch.sh
   ```
2. Run the automated installer:
   ```bash
   ./install.sh
   ```
3. Launch anytime afterward **from any directory**:
   ```bash
   fiftyone
   ```
   *(Custom port: `fiftyone 5152` or `./launch.sh --port 5152`. Install flags: `./install.sh --global`, `./install.sh --port 5152 --no-launch`)*

---

## Installation — Method 2: Manual Step-by-Step

If you prefer full manual control without running the installer scripts:

### Step 1: Clone the Repository
```bash
git clone https://github.com/bruh-404/fiftyone-local-studio.git
cd fiftyone-local-studio
```

### Step 2: Create & Activate Virtual Environment
**Windows (PowerShell):**
```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
```
**Linux:**
```bash
# Ubuntu / Debian prerequisites if missing:
# sudo apt-get update && sudo apt-get install -y python3-venv python3-pip libcurl4 libatomic1
python3.12 -m venv .venv
source .venv/bin/activate
```

### Step 3: Configure Proxy Safely (Important if Using a VPN/Proxy)
If you use a proxy such as `http://127.0.0.1:10808` or `socks5://127.0.0.1:10808`, exclude localhost traffic **before** installing/launching so FiftyOne's Python client and local web server do not loop through your proxy:

**Windows (PowerShell):**
```powershell
$env:NO_PROXY = "localhost,127.0.0.1,::1"
$env:no_proxy = "localhost,127.0.0.1,::1"
# Optional: persist for future terminals:
[Environment]::SetEnvironmentVariable("NO_PROXY", "localhost,127.0.0.1,::1", "User")
```
**Linux:**
```bash
export NO_PROXY="localhost,127.0.0.1,::1"
export no_proxy="localhost,127.0.0.1,::1"
```

### Step 4: Install Dependencies
```bash
python -m pip install --upgrade pip wheel setuptools
python -m pip install -r requirements.txt
```
*(If `pip` fails with `SOCKS` or proxy errors while your proxy is disabled/unreachable, temporarily unset `HTTP_PROXY`/`HTTPS_PROXY`/`ALL_PROXY` or run `python -m pip install --proxy "" -r requirements.txt`.)*

### Step 5: Apply Project Files & Register Global Command (Optional)
```bash
python scripts/apply_patch.py --apply
python scripts/verify_install.py
# Optional: register global 'fiftyone' launcher in User PATH (works in any new terminal without activating .venv):
python scripts/setup_path.py
```
*(Note: If you skip `setup_path.py` and used `.venv`, always activate `.venv` first before running `fiftyone app launch --port 5151 --wait -1`.)*
*(To inspect changes first without writing, pass `--dry-run`. To revert cleanly back to stock upstream FiftyOne at any time, run `python scripts/apply_patch.py --restore`.)*

### Step 6: Launch & Open in Browser
- If you ran `setup_path.py`, open any normal terminal (outside an activated `.venv`) and run **`fiftyone`** (or **`fiftyone 5152`**).
- If `.venv` is currently activated in your terminal, run:
```bash
fiftyone app launch --port 5151 --wait -1
```
Open **`http://localhost:5151`** in your browser and press **`Ctrl + F5`** once if an older browser cache exists.

---

## Troubleshooting

- **App hangs, shows connection refused, or `SOCKS` / proxy errors when opening `http://localhost:5151`:**
  Make sure `NO_PROXY=localhost,127.0.0.1,::1` is set in your terminal/user environment, or always start with `.\launch.ps1` / `./launch.sh`.
- **Browser shows old UI after updating:**
  Hard-refresh the page with **`Ctrl + F5`** (or `Cmd + Shift + R`).
- **MongoDB / `fiftyone-db` fails to start:**
  On Windows, install [Microsoft Visual C++ Redistributable x64](https://aka.ms/vs/17/release/vc_redist.x64.exe). On Linux, ensure `libcurl4` and `libatomic1` are installed.
