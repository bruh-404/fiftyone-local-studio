from __future__ import annotations

import os
from pathlib import Path
import stat
import sys

COMMAND_NAME = "fiftyone"
LEGACY_NAMES = ("fifiyone",)
REPO_ROOT = Path(__file__).resolve().parent.parent


def _find_machine_shadow_windows() -> Path | None:
    import winreg

    try:
        with winreg.OpenKey(
            winreg.HKEY_LOCAL_MACHINE,
            r"SYSTEM\CurrentControlSet\Control\Session Manager\Environment",
            0,
            winreg.KEY_READ,
        ) as key:
            machine_path, _ = winreg.QueryValueEx(key, "Path")
    except OSError:
        return None

    for raw_entry in machine_path.split(";"):
        entry = raw_entry.strip().strip('"')
        if not entry:
            continue
        folder = Path(os.path.expandvars(entry))
        for ext in (".exe", ".cmd", ".bat"):
            candidate = folder / f"{COMMAND_NAME}{ext}"
            if candidate.is_file():
                return candidate
    return None


def setup_windows() -> Path:
    import ctypes
    import winreg

    local_app = os.environ.get("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    bin_dir = Path(local_app) / "fiftyone-local-studio" / "bin"
    bin_dir.mkdir(parents=True, exist_ok=True)

    for legacy in LEGACY_NAMES:
        for ext in (".cmd", ".bat", ".ps1"):
            old_cmd = bin_dir / f"{legacy}{ext}"
            if old_cmd.is_file():
                old_cmd.unlink()

    launch_ps1 = str(REPO_ROOT / "launch.ps1")
    cmd_path = bin_dir / f"{COMMAND_NAME}.cmd"
    cmd_body = (
        "@echo off\r\n"
        "setlocal\r\n"
        f'powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "{launch_ps1}" %*\r\n'
        "exit /b %ERRORLEVEL%\r\n"
    )
    cmd_path.write_text(cmd_body, encoding="utf-8")

    ps1_shim_path = bin_dir / f"{COMMAND_NAME}.ps1"
    ps1_shim_body = f'& "{launch_ps1}" @args\r\nexit $LASTEXITCODE\r\n'
    ps1_shim_path.write_text(ps1_shim_body, encoding="utf-8")

    with winreg.OpenKey(
        winreg.HKEY_CURRENT_USER,
        r"Environment",
        0,
        winreg.KEY_READ | winreg.KEY_WRITE,
    ) as key:
        try:
            cur_val, val_type = winreg.QueryValueEx(key, "Path")
        except FileNotFoundError:
            cur_val, val_type = "", winreg.REG_EXPAND_SZ

        entries = [p.strip() for p in cur_val.split(";") if p.strip()]
        target_norm = os.path.normcase(str(bin_dir))
        filtered = [e for e in entries if os.path.normcase(os.path.expandvars(e)) != target_norm]
        reordered = [str(bin_dir)] + filtered
        if entries != reordered:
            new_val = ";".join(reordered)
            if val_type not in (winreg.REG_SZ, winreg.REG_EXPAND_SZ):
                val_type = winreg.REG_EXPAND_SZ
            winreg.SetValueEx(key, "Path", 0, val_type, new_val)
            print(f"[PATH] Registered {bin_dir} at front of User PATH.")
        else:
            print(f"[PATH] {bin_dir} is already first in User PATH.")

    HWND_BROADCAST = 0xFFFF
    WM_SETTINGCHANGE = 0x001A
    ctypes.windll.user32.SendMessageTimeoutW(
        HWND_BROADCAST, WM_SETTINGCHANGE, 0, "Environment", 0x0002, 1000, None
    )

    cur_proc_path = os.environ.get("PATH", "")
    proc_entries = [p.strip() for p in cur_proc_path.split(";") if p.strip()]
    proc_filtered = [p for p in proc_entries if os.path.normcase(p) != target_norm]
    os.environ["PATH"] = ";".join([str(bin_dir)] + proc_filtered)

    shadow = _find_machine_shadow_windows()
    if shadow is not None:
        print(
            f"[WARN] Found '{shadow}' in System PATH, which precedes User PATH. "
            f"Run '.\\launch.ps1' from {REPO_ROOT} if System PATH takes priority."
        )

    return cmd_path


def setup_linux() -> Path:
    bin_dir = Path.home() / ".local" / "bin"
    bin_dir.mkdir(parents=True, exist_ok=True)

    for legacy in LEGACY_NAMES:
        old_shim = bin_dir / legacy
        if old_shim.is_file():
            try:
                if "launch.sh" in old_shim.read_text(encoding="utf-8", errors="ignore"):
                    old_shim.unlink()
            except OSError:
                pass

    shim = bin_dir / COMMAND_NAME
    launch_sh = str(REPO_ROOT / "launch.sh")
    shim.write_text(
        f'#!/usr/bin/env bash\nexec "{launch_sh}" "$@"\n',
        encoding="utf-8",
        newline="\n",
    )
    shim.chmod(shim.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)

    export_line = 'export PATH="$HOME/.local/bin:$PATH"'
    for rc_name in (".bashrc", ".zshrc", ".profile"):
        rc_path = Path.home() / rc_name
        if rc_path.is_file():
            content = rc_path.read_text(encoding="utf-8", errors="ignore")
            if ".local/bin" not in content:
                with rc_path.open("a", encoding="utf-8", newline="\n") as fh:
                    if content and not content.endswith("\n"):
                        fh.write("\n")
                    fh.write(f"{export_line}\n")
                print(f"[PATH] Added ~/.local/bin to {rc_path}")

    return shim


def main() -> int:
    if os.name == "nt":
        out = setup_windows()
        print(f"[OK] Global command '{COMMAND_NAME}' installed at: {out}")
        print(f"Open a new CMD/PowerShell window anywhere and run: {COMMAND_NAME}")
    else:
        out = setup_linux()
        print(f"[OK] Global command '{COMMAND_NAME}' installed at: {out}")
        print(f"Run from anywhere in terminal: {COMMAND_NAME}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
