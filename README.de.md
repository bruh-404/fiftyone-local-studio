<div align="center">

# FiftyOne Local Studio

**Erweitertes, zu 100 % lokales Computer-Vision-Datensatz-Studio für Windows & Linux**

[English](README.md) · [فارسی](README.fa.md) · [Deutsch](README.de.md)

[![Built on FiftyOne](https://img.shields.io/badge/Built%20on-Voxel51%20FiftyOne%201.22.1-orange)](https://github.com/voxel51/fiftyone)
[![Python](https://img.shields.io/badge/Python-3.10%20%7C%203.11%20%7C%203.12-blue)](#voraussetzungen)
[![OS](https://img.shields.io/badge/OS-Windows%20%7C%20Linux-green)](#voraussetzungen)
[![License](https://img.shields.io/badge/License-Apache%202.0-lightgrey)](LICENSE)

</div>

---

## Danksagung & Upstream-Hinweis

Dieses Projekt basiert auf **[Voxel51 FiftyOne](https://github.com/voxel51/fiftyone)** (`v1.22.1`, Apache-2.0-Lizenz).
Herzlichen Dank und volle Anerkennung an das **Voxel51-Team und alle Mitwirkenden** für die Entwicklung der zugrunde liegenden Plattform.

---

## Neue Funktionen & Erweiterungen

Alle Abläufe laufen **100 % lokal** auf Ihrem Rechner – keine Bilder oder Annotationen verlassen Ihr System:

1. **Lokaler Ordner-Browser & Auto-Erkennung beim Import**
   - Durchsuchen Sie lokale Festplattenordner direkt über die Startseite (`+ Datensatz`).
   - Erkennt automatisch **YOLOv5 / YOLOv8** (`data.yaml`), **COCO** (JSON), **Pascal VOC** (XML), **Klassifikations-Ordner** sowie **reine Bildverzeichnisse**.
2. **Zwei-Wege-Disk-Sync & Konfliktprüfung beim Öffnen**
   - Synchronisiert Änderungen in der App direkt mit `data.yaml`, `.txt`, `.json` oder `.xml` auf der Festplatte.
   - Gelöschte Bilder wandern bei aktivem Sync sicher in den **Windows-Papierkorb** (bzw. Papierkorb unter Linux via `send2trash`).
   - Erkennt manuelle Änderungen auf Disk beim Öffnen automatisch und bietet **Disk → App**, **App → Disk** oder **Sync AUS** an.
3. **Intelligentes Bild-Zuschneiden (Crop) mit automatischer Box-Anpassung**
   - Startet standardmäßig im **Full-Modus** (`0, 0, B, H`) mit vollständig sichtbaren Ziehpunkten; Zuschneiden per Mausrahmen oder exakten Pixelwerten (`X / Y / B / H`).
   - Berechnet alle Box-Koordinaten pixelgenau neu; warnt vorab bei **angeschnittenen Boxen** (Behalten vs. Löschen) und meldet automatisch entfernte Boxen außerhalb des Ausschnitts per Benachrichtigung.
   - Sofortige Aktualisierung von Bild, Abmessungen und Boxen direkt im geöffneten Viewer inklusive persistentem Cache-Busting und `no-store`-Headern für zuverlässige Anzeige nach einem Neustart.
4. **Vollbild-Ansicht im Viewer & Begrenzung von Labels innerhalb des Bildes**
   - **Automatische Vollbild-Einpassung (`Explore` & `Annotate`):** Beim Öffnen oder Wechseln von Bildern wird stets das gesamte Bild zentriert (90 % mit sauberem Rand) angezeigt – ohne abgeschnittene Ränder oder manuelles Herauszoomen.
   - **Strikte Bildgrenzen beim Annotieren:** Beim Zeichnen, Verschieben (ohne Stauchung am Rand) und Skalieren von Boxen sowie Keypoints und Polylinien bleiben alle Koordinaten strikt innerhalb von `[0, 1]` – sowohl live im Canvas als auch beim Speichern im Backend (`sample.py`).
5. **Klassenverwaltung (`+ Klasse hinzu` / `- Klasse löschen`)**
   - Neue Klassen direkt im Schema und in `data.yaml` / COCO JSON anlegen.
   - Klassen löschen mit Vorab-Zählung in zwei sicheren Modi: **Nur Boxen entfernen (inkl. YOLO-ID-Neuzuordnung)** oder **Bilder + Labels löschen**.
6. **Erweiterte Metadaten-Seitenleiste & Erhaltene Filterposition**
   - **Kombinierte Bildabmessungen (`B × H`):** Mehrfachauswahl, Option **„Alle (Alle Abmessungen)“**, **„Alle löschen“** und optionaler manueller Min/Max-Bereich.
   - **Dual-Schieberegler für Dateigröße (`size_bytes`) & Farbkanäle (`num_channels`):** Interaktive Regler und Min/Max-Limits (auch bei aktivem `⚡ Query Performance`).
   - Aktive Filter und Scroll-Position bleiben beim Löschen/Bearbeiten erhalten; Anzeige **`Bild X / Y`** direkt im Viewer.
7. **Lokale Datensatz-Analytik (`Analytics`)**
   - Split-Verhältnisse (`train / val / test`), Klassenungleichgewicht, Min/Ø/Max/Gesamt-Dateigröße, Bildanzahl nach Abmessung sowie **Bildanzahl je Farbkanal nach Split und Gesamt** inklusive Direkt-Filterbutton.
8. **Dreisprachige Oberfläche (`EN` / `DE` / `FA`), Hell/Dunkel & Integrierte Doku**
   - Vollständig übersetzte Oberfläche inklusive **Feldsichtbarkeit (`Field visibility`)**, **View-Bar-Stages (`+ Stage`)**, **Panels-Menü (`Curate` / `Analyze`)** und **Dokumentation**.
   - `(i)` in der Feldsichtbarkeit und `⚡` in der Seitenleiste öffnen direkt den passenden Abschnitt der eingebauten Dokumentation.
   - Aufgeräumter Header ohne Discord & Explore Enterprise; GitHub-Symbol verweist direkt auf dieses Repository.

---

## Voraussetzungen

- **Betriebssystem:** Windows 10/11 (64-Bit) oder Linux (Ubuntu/Debian/Fedora/Arch)
- **Python:** **3.10, 3.11 oder 3.12** (`fiftyone==1.22.1`)
- **Speicherplatz:** ca. 2 GB frei
- **Windows:** [Visual C++ Redistributable 2015–2022 x64](https://aka.ms/vs/17/release/vc_redist.x64.exe) (für `mongod.exe`)
- **Linux:** `python3-venv`, `libcurl4`, `libssl3`, `libatomic1`
- **Proxy:** Falls ein Proxy (z. B. Port `10808`) aktiv ist, muss `NO_PROXY=localhost,127.0.0.1,::1` gesetzt sein (wird von den Install- und Start-Skripten automatisch erledigt).

---

## Installation — Methode 1: Automatisch (Empfohlen)

### Windows
```powershell
git clone https://github.com/bruh-404/fiftyone-local-studio.git
cd fiftyone-local-studio
# Doppelklick auf install.bat oder:
powershell -ExecutionPolicy Bypass -File .\install.ps1
# Danach von überall in CMD/PowerShell starten mit:
fiftyone
# (oder im Ordner: .\launch.ps1)
```

### Linux
```bash
git clone https://github.com/bruh-404/fiftyone-local-studio.git
cd fiftyone-local-studio
chmod +x install.sh launch.sh
./install.sh
# Danach von überall im Terminal starten mit:
fiftyone
```

---

## Installation — Methode 2: Manuell (Schritt für Schritt)

1. Repository klonen und in das Verzeichnis wechseln:
   ```bash
   git clone https://github.com/bruh-404/fiftyone-local-studio.git
   cd fiftyone-local-studio
   ```
2. Virtuelle Umgebung erstellen & aktivieren:
   - Windows: `py -3.12 -m venv .venv` dann `.\.venv\Scripts\Activate.ps1`
   - Linux: `python3.12 -m venv .venv` dann `source .venv/bin/activate`
3. Lokalen Proxy-Bypass setzen (falls Proxy aktiv):
   - Windows: `$env:NO_PROXY="localhost,127.0.0.1,::1"; $env:no_proxy="localhost,127.0.0.1,::1"`
   - Linux: `export NO_PROXY="localhost,127.0.0.1,::1"; export no_proxy="localhost,127.0.0.1,::1"`
4. Abhängigkeiten installieren:
   ```bash
   python -m pip install --upgrade pip wheel setuptools
   python -m pip install -r requirements.txt
   ```
5. Erweiterungen anwenden, prüfen & globalen Befehl einrichten:
   ```bash
   python scripts/apply_patch.py --apply
   python scripts/verify_install.py
   # Optional: globalen Befehl 'fiftyone' im PATH registrieren:
   python scripts/setup_path.py
   ```
   *(Zurücksetzen auf Original-FiftyOne jederzeit per `python scripts/apply_patch.py --restore` möglich.)*
6. Starten (mit `fiftyone` in jedem neuen Terminal ohne aktives `.venv`, oder bei aktivierter `.venv` per):
   ```bash
   fiftyone app launch --port 5151 --wait -1
   ```
   Danach im Browser **`http://localhost:5151`** öffnen und einmal **`Ctrl + F5`** drücken.
