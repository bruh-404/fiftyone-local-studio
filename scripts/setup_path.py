from __future__ import annotations

import os
from pathlib import Path
import stat
import sys

COMMAND_NAME = "fifiyone"
REPO_ROOT = Path(__file__).resolve().parent.parent


def setup_windows() -> Path:
    import ctypes
    import winreg

    local_app = os.environ.get("LOCALAPPDATA") or str(Path.home() / "AppData" / "Local")
    bin_dir = Path(local_app) / "fiftyone-local-studio" / "bin"
    bin_dir.mkdir(parents=True, exist_ok=True)

    launch_ps1 = str(REPO_ROOT / "launch.ps1")
    cmd_path = bin_dir / f"{COMMAND_NAME}.cmd"
    cmd_body = (
        "@echo off\r\n"
        "setlocal\r\n"
        f'powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "{launch_ps1}" %*\r\n'
        "exit /b %ERRORLEVEL%\r\n"
    )
    cmd_path.write_text(cmd_body, encoding="utf-8")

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
        if not any(os.path.normcase(os.path.expandvars(e)) == target_norm for e in entries):
            entries.insert(0, str(bin_dir))
            new_val = ";".join(entries)
            if val_type not in (winreg.REG_SZ, winreg.REG_EXPAND_SZ):
                val_type = winreg.REG_EXPAND_SZ
            winreg.SetValueEx(key, "Path", 0, val_type, new_val)
            print(f"[PATH] Added {bin_dir} to User PATH.")
        else:
            print(f"[PATH] {bin_dir} is already in User PATH.")

    HWND_BROADCAST = 0xFFFF
    WM_SETTINGCHANGE = 0x001A
    ctypes.windll.user32.SendMessageTimeoutW(
        HWND_BROADCAST, WM_SETTINGCHANGE, 0, "Environment", 0x0002, 1000, None
    )

    cur_proc_path = os.environ.get("PATH", "")
    if target_norm not in {os.path.normcase(p.strip()) for p in cur_proc_path.split(";") if p.strip()}:
        os.environ["PATH"] = f"{bin_dir};{cur_proc_path}"

    return cmd_path


def setup_linux() -> Path:
    bin_dir = Path.home() / ".local" / "bin"
    bin_dir.mkdir(parents=True, exist_ok=True)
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
