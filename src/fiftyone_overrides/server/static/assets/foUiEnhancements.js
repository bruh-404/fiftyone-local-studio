import { o as __toESM } from "./rolldown-runtime-DAXXjFlN.js";
import { t as _react } from "./react-BS-zz9yQ.js";

const React = __toESM(_react());
const { useState, useEffect, useCallback, useRef, useMemo, createElement: h } = React;

const LANG_KEY = "fo_ui_lang";
const VALID_LANGS = ["en", "de", "fa"];

export function getFoLang() {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved && VALID_LANGS.includes(saved)) return saved;
  } catch (_e) {}
  return "en";
}

export function setFoLang(lang) {
  if (!VALID_LANGS.includes(lang)) return;
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch (_e) {}
  try {
    window.__foUiLang = lang;
  } catch (_e) {}
  window.dispatchEvent(new CustomEvent("fo-lang-change", { detail: lang }));
}

try {
  window.__foUiLang = getFoLang();
} catch (_e) {}

export function translateCoreLabel(raw) {
  const tr = getTranslations(getFoLang()).sidebarUi;
  if (!raw || !tr) return raw;
  if (raw === "Unsaved view") return tr.unsavedView;
  return raw;
}

try {
  window.__foTranslateCoreLabel = translateCoreLabel;
} catch (_e) {}

export function useFoLang() {
  const [lang, setLang] = useState(getFoLang);
  useEffect(() => {
    const onChange = (e) => {
      const next = e?.detail || getFoLang();
      if (VALID_LANGS.includes(next)) setLang(next);
    };
    const onStorage = (e) => {
      if (e.key === LANG_KEY) onChange({});
    };
    window.addEventListener("fo-lang-change", onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("fo-lang-change", onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return [lang, setFoLang];
}

export function useFoThemeMode() {
  const readMode = () =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark")
      ? "dark"
      : "light";
  const [mode, setMode] = useState(readMode);
  useEffect(() => {
    setMode(readMode());
    const obs = new MutationObserver(() => setMode(readMode()));
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-color-scheme"],
    });
    return () => obs.disconnect();
  }, []);
  return mode;
}

export function getFoPalette(mode) {
  const isLight = mode !== "dark";
  if (isLight) {
    return {
      isLight: true,
      pageBg: "#f1f5f9",
      cardBg: "#ffffff",
      cardAlt: "#f8fafc",
      inputBg: "#ffffff",
      border: "#cbd5e1",
      borderSoft: "#e2e8f0",
      text: "#0f172a",
      textMuted: "#334155",
      textSubtle: "#64748b",
      shadow: "0 6px 22px rgba(15, 23, 42, 0.08)",
      accent: "#ea580c",
      accentBg: "rgba(255, 109, 4, 0.11)",
      accentBorder: "#fb923c",
      accentText: "#c2410c",
      blue: "#2563eb",
      blueBg: "rgba(37, 99, 235, 0.1)",
      blueBorder: "#60a5fa",
      blueText: "#1d4ed8",
      green: "#16a34a",
      greenBg: "rgba(22, 163, 74, 0.11)",
      greenBorder: "#4ade80",
      greenText: "#15803d",
      red: "#dc2626",
      redBg: "rgba(220, 38, 38, 0.1)",
      redBorder: "#f87171",
      redText: "#b91c1c",
      amberBg: "rgba(217, 119, 6, 0.11)",
      amberBorder: "#fbbf24",
      amberText: "#b45309",
      trackBg: "#e2e8f0",
      svgBg: "#f8fafc",
      svgBox: "#ffffff",
      svgStroke: "#cbd5e1",
    };
  }
  return {
    isLight: false,
    pageBg: "#16181c",
    cardBg: "#1e2025",
    cardAlt: "#262930",
    inputBg: "#14161a",
    border: "rgba(255, 255, 255, 0.14)",
    borderSoft: "rgba(255, 255, 255, 0.08)",
    text: "#f8fafc",
    textMuted: "#cbd5e1",
    textSubtle: "#94a3b8",
    shadow: "0 10px 28px rgba(0, 0, 0, 0.42)",
    accent: "#ff6d04",
    accentBg: "rgba(255, 109, 4, 0.2)",
    accentBorder: "rgba(255, 109, 4, 0.55)",
    accentText: "#ffb070",
    blue: "#499cef",
    blueBg: "rgba(73, 156, 239, 0.18)",
    blueBorder: "rgba(73, 156, 239, 0.5)",
    blueText: "#93c5fd",
    green: "#30a46c",
    greenBg: "rgba(48, 164, 108, 0.18)",
    greenBorder: "rgba(74, 222, 128, 0.45)",
    greenText: "#86efac",
    red: "#e5484d",
    redBg: "rgba(229, 72, 77, 0.18)",
    redBorder: "rgba(248, 113, 113, 0.5)",
    redText: "#fca5a5",
    amberBg: "rgba(245, 158, 11, 0.16)",
    amberBorder: "rgba(251, 191, 36, 0.45)",
    amberText: "#fcd34d",
    trackBg: "rgba(255, 255, 255, 0.08)",
    svgBg: "#14171c",
    svgBox: "#22262f",
    svgStroke: "rgba(255, 255, 255, 0.18)",
  };
}

export function openFoDocs(section) {
  const sec = typeof section === "string" && section ? section : null;
  window.dispatchEvent(new CustomEvent("fo-docs-open", { detail: { open: true, section: sec } }));
}

export function closeFoDocs() {
  window.dispatchEvent(new CustomEvent("fo-docs-open", { detail: { open: false } }));
}

export function toggleFoDocs() {
  window.dispatchEvent(new CustomEvent("fo-docs-toggle"));
}

const OP_EXACT = {
  de: {
    "Add dataset class": "Dataset-Klasse hinzufügen",
    "Add class": "Klasse hinzufügen",
    "Delete dataset class": "Dataset-Klasse löschen",
    "Delete class": "Klasse löschen",
    "Delete selected samples": "Ausgewählte Samples löschen",
    "Delete selected labels": "Ausgewählte Labels löschen",
    Delete: "Löschen",
    Cancel: "Abbrechen",
    Close: "Schließen",
    Execute: "Ausführen",
    Done: "Fertig",
    "Label field": "Label-Feld",
    "Label fields": "Label-Felder",
    "Current classes": "Aktuelle Klassen",
    "New class name": "Neuer Klassenname",
    "Class to delete": "Zu löschende Klasse",
    "Class usage summary": "Klassen-Übersicht",
    "Choose what to delete": "Löschmodus wählen",
    "Delete ONLY boxes/labels of this class (keep all images & other classes)":
      "NUR Boxen/Labels dieser Klasse löschen (alle Bilder & anderen Klassen behalten)",
    "Removes only boxes/labels belonging to this class from each image's labels, deletes the class from the dataset schema/YAML, and keeps all images and remaining boxes intact.":
      "Entfernt nur Boxen/Labels dieser Klasse aus den Bildern, löscht die Klasse aus Schema/YAML und behält alle Bilder und übrigen Boxen.",
    "Delete EVERY image and label file that contains this class":
      "JEDES Bild und jede Label-Datei mit dieser Klasse löschen",
    "Deletes every image containing at least one box/label of this class (moves matching images and labels to Windows Recycle Bin when Disk sync is ON), and removes the class from schema/YAML.":
      "Löscht jedes Bild mit mindestens einer Box dieser Klasse (bei Disk-Sync EIN in den Windows-Papierkorb) und entfernt die Klasse aus Schema/YAML.",
    "Adds the class to the dataset annotation dropdown and updates data.yaml / dataset.yaml (or COCO categories) if disk sync is enabled.":
      "Fügt die Klasse zum Annotations-Dropdown hinzu und aktualisiert data.yaml / dataset.yaml (oder COCO-Kategorien), falls Disk-Sync aktiv ist.",
    "No classes found in this dataset to delete.": "Keine Klassen zum Löschen in diesem Datensatz gefunden.",
    "You must select samples to delete": "Sie müssen zuerst Bilder zum Löschen auswählen.",
    "Sync with disk": "Mit Festplatte synchronisieren",
    "Required property": "Pflichtfeld",
    "Invalid property": "Ungültiger Wert",
    "Invalid enum value": "Ungültige Auswahl",
    "Invalid object": "Ungültiges Objekt",
    "Cannot execute operator while validating form": "Formular wird noch geprüft",
    "Search operations by name...": "Aktionen nach Namen suchen...",
    "No matching operators": "Keine passenden Aktionen gefunden",
    "Choose specific field(s) whose labels to delete": "Felder auswählen, deren Labels gelöscht werden",
    "You must select field(s) whose labels to delete": "Bitte wählen Sie mindestens ein Label-Feld",
    "You must select labels to delete": "Bitte wählen Sie zuerst Labels zum Löschen",
    "Selected samples and all associated labels and annotations will be removed from the dataset. Original media files on disk will NOT be deleted.":
      "Ausgewählte Bilder und zugehörige Labels werden aus FiftyOne entfernt. Originaldateien auf Disk bleiben unverändert.",
  },
  fa: {
    "Add dataset class": "افزودن کلاس به دیتاست",
    "Add class": "افزودن کلاس",
    "Delete dataset class": "حذف کلاس از دیتاست",
    "Delete class": "حذف کلاس",
    "Delete selected samples": "حذف تصاویر انتخاب‌شده",
    "Delete selected labels": "حذف لیبل‌های انتخاب‌شده",
    Delete: "حذف",
    Cancel: "انصراف",
    Close: "بستن",
    Execute: "اجرا",
    Done: "تأیید",
    "Label field": "فیلد لیبل",
    "Label fields": "فیلدهای لیبل",
    "Current classes": "کلاس‌های فعلی",
    "New class name": "نام کلاس جدید",
    "Class to delete": "کلاس برای حذف",
    "Class usage summary": "خلاصه وضعیت کلاس",
    "Choose what to delete": "انتخاب نحوه حذف",
    "Delete ONLY boxes/labels of this class (keep all images & other classes)":
      "حذف فقط باکس‌ها/لیبل‌های این کلاس (تمام عکس‌ها و سایر کلاس‌ها باقی می‌مانند)",
    "Removes only boxes/labels belonging to this class from each image's labels, deletes the class from the dataset schema/YAML, and keeps all images and remaining boxes intact.":
      "فقط باکس‌ها و لیبل‌های متعلق به این کلاس از عکس‌ها پاک می‌شوند، نام کلاس از اسکیما/YAML حذف می‌شود و تمام تصاویر و سایر باکس‌ها دست‌نخورده باقی می‌مانند.",
    "Delete EVERY image and label file that contains this class":
      "حذف هر عکس و فایل لیبلی که شامل این کلاس باشد",
    "Deletes every image containing at least one box/label of this class (moves matching images and labels to Windows Recycle Bin when Disk sync is ON), and removes the class from schema/YAML.":
      "تمام تصاویری که حداقل یک باکس/لیبل از این کلاس دارند حذف می‌شوند (در صورت روشن بودن Sync، فایل عکس و لیبل به سطل زباله ویندوز منتقل می‌شوند) و کلاس از اسکیما/YAML حذف می‌شود.",
    "Adds the class to the dataset annotation dropdown and updates data.yaml / dataset.yaml (or COCO categories) if disk sync is enabled.":
      "کلاس جدید را به منوی برچسب‌گذاری (Annotate) اضافه می‌کند و در صورت روشن بودن Sync، فایل data.yaml / dataset.yaml (یا دسته‌های COCO JSON) را به‌روزرسانی می‌کند.",
    "No classes found in this dataset to delete.": "هیچ کلاسی برای حذف در این دیتاست یافت نشد.",
    "You must select samples to delete": "ابتدا باید یک یا چند تصویر را انتخاب کنید.",
    "Sync with disk": "همگام‌سازی با دیسک",
    "Required property": "تکمیل این فیلد الزامی است",
    "Invalid property": "مقدار نامعتبر است",
    "Invalid enum value": "گزینه انتخاب‌شده نامعتبر است",
    "Invalid object": "ساختار نامعتبر است",
    "Cannot execute operator while validating form": "فرم در حال بررسی است",
    "Search operations by name...": "جستجوی عملیات با نام...",
    "No matching operators": "هیچ عملیاتی پیدا نشد",
    "Choose specific field(s) whose labels to delete": "فیلدهایی که لیبل آن‌ها حذف شود را انتخاب کنید",
    "You must select field(s) whose labels to delete": "حداقل یک فیلد لیبل را انتخاب کنید",
    "You must select labels to delete": "ابتدا لیبل‌هایی را برای حذف انتخاب کنید",
    "Selected samples and all associated labels and annotations will be removed from the dataset. Original media files on disk will NOT be deleted.":
      "تصاویر انتخاب‌شده و تمام لیبل‌ها از دیتابیس برنامه حذف می‌شوند. فایل‌های اصلی روی هارد پاک نمی‌شوند.",
  },
};

export function translateOperatorText(text, lang) {
  if (typeof text !== "string" || !text || !lang || lang === "en") return text;
  const dict = OP_EXACT[lang];
  if (dict && Object.prototype.hasOwnProperty.call(dict, text)) return dict[text];
  const trimmed = text.trim();
  if (dict && Object.prototype.hasOwnProperty.call(dict, trimmed)) return dict[trimmed];

  if (lang === "fa") {
    let m;
    if ((m = text.match(/^Current classes \((\d+)\):\s*(.*)$/))) {
      const list = m[2] === "(none)" ? "خالی" : m[2];
      return `کلاس‌های فعلی (${m[1]}): ${list}`;
    }
    if ((m = text.match(/^Class '(.+?)' has (\d+) box\(es\)\/label\(s\) across (\d+) image\(s\)\.\s*(.*)$/))) {
      let note = m[4];
      let nm;
      if (note === "Disk sync OFF: only the FiftyOne App dataset is modified.") {
        note = "همگام‌سازی خاموش است (Sync OFF): فقط دیتاست داخل برنامه تغییر می‌کند.";
      } else if ((nm = note.match(/^Disk sync ON \((.+?)\): disk labels\/YAML will also update\.$/))) {
        note = `همگام‌سازی روشن است (${nm[1]}): فایل‌های لیبل و YAML/COCO روی هارد نیز به‌روزرسانی می‌شوند.`;
      }
      return `کلاس «${m[1]}» دارای ${Number(m[2]).toLocaleString()} باکس/لیبل در ${Number(m[3]).toLocaleString()} تصویر است. ${note}`;
    }
    if ((m = text.match(/^Delete (\d+) selected samples?\?$/))) {
      return `${m[1]} تصویر انتخاب‌شده حذف شود؟`;
    }
    if ((m = text.match(/^Selected samples, all associated labels\/annotations, and matching image & label files in '(.+?)' will be moved to the Windows Recycle Bin\.$/))) {
      return `تصاویر انتخاب‌شده، لیبل‌ها و فایل‌های متناظر در مسیر «${m[1]}» به سطل زباله ویندوز منتقل می‌شوند.`;
    }
    if ((m = text.match(/^Delete (\d+) selected labels?\?$/))) {
      return `${m[1]} لیبل انتخاب‌شده حذف شود؟`;
    }
    if (text.startsWith("Cannot execute operator with validation errors")) {
      const rest = text.replace("Cannot execute operator with validation errors", "").trim();
      const tRest = rest
        .replace(/Required property/g, dict["Required property"])
        .replace(/Invalid property/g, dict["Invalid property"]);
      return tRest ? `خطا در اعتبارسنجی فرم:\n${tRest}` : "امکان اجرا پیش از تکمیل فیلدهای الزامی وجود ندارد";
    }
  } else if (lang === "de") {
    let m;
    if ((m = text.match(/^Current classes \((\d+)\):\s*(.*)$/))) {
      const list = m[2] === "(none)" ? "(keine)" : m[2];
      return `Aktuelle Klassen (${m[1]}): ${list}`;
    }
    if ((m = text.match(/^Class '(.+?)' has (\d+) box\(es\)\/label\(s\) across (\d+) image\(s\)\.\s*(.*)$/))) {
      let note = m[4];
      let nm;
      if (note === "Disk sync OFF: only the FiftyOne App dataset is modified.") {
        note = "Disk-Sync AUS: Nur das Dataset in der App wird geändert.";
      } else if ((nm = note.match(/^Disk sync ON \((.+?)\): disk labels\/YAML will also update\.$/))) {
        note = `Disk-Sync EIN (${nm[1]}): Disk-Labels und YAML/COCO werden ebenfalls aktualisiert.`;
      }
      return `Klasse „${m[1]}“ hat ${Number(m[2]).toLocaleString()} Box(en)/Label(s) in ${Number(m[3]).toLocaleString()} Bild(ern). ${note}`;
    }
    if ((m = text.match(/^Delete (\d+) selected samples?\?$/))) {
      return `${m[1]} ausgewählte Bild(er) löschen?`;
    }
    if ((m = text.match(/^Selected samples, all associated labels\/annotations, and matching image & label files in '(.+?)' will be moved to the Windows Recycle Bin\.$/))) {
      return `Ausgewählte Samples sowie Bild- und Label-Dateien in „${m[1]}“ werden in den Windows-Papierkorb verschoben.`;
    }
    if (text.startsWith("Cannot execute operator with validation errors")) {
      const rest = text.replace("Cannot execute operator with validation errors", "").trim();
      const tRest = rest.replace(/Required property/g, dict["Required property"]);
      return tRest ? `Validierungsfehler im Formular:\n${tRest}` : "Bitte Pflichtfelder zuerst ausfüllen";
    }
  }
  return text;
}

export function translateOperatorSchema(node, lang, depth = 0) {
  if (!node || typeof node !== "object" || !lang || lang === "en" || depth > 12) return node;
  if (Array.isArray(node)) {
    return node.map((item) => translateOperatorSchema(item, lang, depth + 1));
  }
  const clone = { ...node };
  if (typeof clone.label === "string") clone.label = translateOperatorText(clone.label, lang);
  if (typeof clone.description === "string") clone.description = translateOperatorText(clone.description, lang);
  if (typeof clone.caption === "string") clone.caption = translateOperatorText(clone.caption, lang);
  if (typeof clone.errorMessage === "string") clone.errorMessage = translateOperatorText(clone.errorMessage, lang);
  if (typeof clone.submitButtonLabel === "string") clone.submitButtonLabel = translateOperatorText(clone.submitButtonLabel, lang);
  if (typeof clone.submit_button_label === "string") clone.submit_button_label = translateOperatorText(clone.submit_button_label, lang);
  if (typeof clone.cancelButtonLabel === "string") clone.cancelButtonLabel = translateOperatorText(clone.cancelButtonLabel, lang);
  if (typeof clone.cancel_button_label === "string") clone.cancel_button_label = translateOperatorText(clone.cancel_button_label, lang);

  if (clone.view && typeof clone.view === "object") {
    clone.view = translateOperatorSchema(clone.view, lang, depth + 1);
  }
  if (Array.isArray(clone.choices)) {
    clone.choices = clone.choices.map((ch) => translateOperatorSchema(ch, lang, depth + 1));
  }
  if (Array.isArray(clone.oneof)) {
    clone.oneof = clone.oneof.map((o) => translateOperatorSchema(o, lang, depth + 1));
  }
  if (Array.isArray(clone.oneOf)) {
    clone.oneOf = clone.oneOf.map((o) => translateOperatorSchema(o, lang, depth + 1));
  }
  if (Array.isArray(clone.types)) {
    clone.types = clone.types.map((o) => translateOperatorSchema(o, lang, depth + 1));
  }
  if (clone.items && typeof clone.items === "object") {
    clone.items = translateOperatorSchema(clone.items, lang, depth + 1);
  }
  if (clone.additionalProperties && typeof clone.additionalProperties === "object") {
    clone.additionalProperties = translateOperatorSchema(clone.additionalProperties, lang, depth + 1);
  }
  if (clone.properties instanceof Map) {
    const m = new Map();
    for (const [k, v] of clone.properties.entries()) {
      m.set(k, translateOperatorSchema(v, lang, depth + 1));
    }
    clone.properties = m;
  } else if (clone.properties && typeof clone.properties === "object") {
    const pObj = {};
    for (const [k, v] of Object.entries(clone.properties)) {
      pObj[k] = translateOperatorSchema(v, lang, depth + 1);
    }
    clone.properties = pObj;
  }
  if (clone.type && typeof clone.type === "object") {
    const tClone = { ...clone.type };
    if (tClone.properties instanceof Map) {
      const m = new Map();
      for (const [k, v] of tClone.properties.entries()) {
        m.set(k, translateOperatorSchema(v, lang, depth + 1));
      }
      tClone.properties = m;
    } else if (tClone.properties && typeof tClone.properties === "object") {
      const pObj = {};
      for (const [k, v] of Object.entries(tClone.properties)) {
        pObj[k] = translateOperatorSchema(v, lang, depth + 1);
      }
      tClone.properties = pObj;
    }
    if (tClone.elementType && typeof tClone.elementType === "object") {
      tClone.elementType = translateOperatorSchema(tClone.elementType, lang, depth + 1);
    }
    clone.type = tClone;
  }
  return clone;
}

const I18N = {
  en: {
    dir: "ltr",
    langName: "English",
    header: {
      addDataset: "+ Add Dataset",
      addDatasetTitle: "Add or switch dataset (Home)",
      docs: "Docs",
      docsTitle: "Open built-in guide & documentation",
      lightMode: "Light mode",
      darkMode: "Dark mode",
      selectDataset: "Select dataset",
    },
    home: {
      promoBadge: "Local Studio Guide",
      promoTitle: "New here? Explore the Visual User Guide & Documentation",
      promoDesc:
        "Learn how to import YOLO/COCO datasets locally, filter splits & classes without losing your place, add/delete classes safely, use the image counter, and inspect dataset analytics.",
      promoBtn: "Open Documentation",
      promoPills: [
        "100% Local & Private",
        "Recycle Bin Safe Delete",
        "EN / DE / FA",
      ],
      addTitle: "Add Local Dataset",
      addSubtitle:
        "Choose a dataset format and folder on your computer to inspect its structure and keep changes synced locally.",
      typeLabel: "Dataset Format",
      folderLabel: "Dataset Folder",
      folderPlaceholder: "e.g. /path/to/dataset or C:\\datasets\\yolo_data",
      browseBtn: "Browse Folder",
      checking: "Checking dataset folder structure...",
      invalidFolder: "Unsupported or invalid dataset structure.",
      detected: "Detected",
      samplesWord: "Samples",
      splitsWord: "Splits",
      classesWord: "Classes",
      nameLabel: "Dataset Name",
      autoSyncLabel:
        "Auto-sync with disk (deleted images go to Recycle Bin; box & YAML edits sync automatically)",
      overwriteLabel: "Overwrite if dataset name already exists",
      errNoFolder: "Please select a dataset folder.",
      errImport: "Failed to import dataset.",
      importing: "Importing...",
      submitBtn: "Add & Open Dataset",
      datasetsTitle: "Local Datasets",
      samplesCount: "samples",
      syncOn: "Sync ON",
      syncOff: "Sync OFF",
      openBtn: "Open →",
      modalTitle: "Select Dataset Folder",
      close: "Close",
      up: ".. Up",
      loading: "Loading...",
      noSubfolders: "No subfolders",
      filesPreview: "Files in folder",
      cancel: "Cancel",
      selectFolder: "Select This Folder",
      loadingDirs: "Loading directories...",
    },
    quickBar: {
      split: "Split",
      all: "All",
      classLabel: "Class",
      allClasses: "All classes",
      clearFilters: "Clear Filters",
      addClass: "+ Add Class",
      addClassTitle: "Add a new class to dataset schema and data.yaml",
      deleteClass: "- Delete Class",
      deleteClassTitle: "Delete a class (boxes only or all matching images + labels)",
      analytics: "Analytics",
      analyticsTitle: "Open Dataset Analytics (ratios, class balance & charts)",
      syncOn: "Sync: ON",
      syncOff: "Sync: OFF",
      syncOnTitle: "Disk sync ON — click to manage sync settings",
      syncOffTitle: "Disk sync OFF — click to link folder & enable sync",
      deleteBtn: "Delete",
      deleteBtnCount: "Delete",
      deleteBtnTitle: "Select images first to delete",
      deleteSelectedTitle: "Delete selected sample(s) (moves to Recycle Bin if Sync ON)",
      labelsOn: "Labels: ON",
      labelsOff: "Labels: OFF",
      labelsOnTitle: "Labels visible globally — click to hide overlays for cleaner inspection (no labels are deleted)",
      labelsOffTitle: "Labels hidden globally — click to show overlays again (no labels were deleted)",
      classColorsOn: "Class Colors: ON",
      classColorsOff: "Class Colors: OFF",
      classColorsOnTitle: "Per-class colors ON — each class label uses a distinct color (click to switch to single color)",
      classColorsOffTitle: "Per-class colors OFF — all classes share one color (click to color each class differently)",
      findDuplicates: "Duplicates",
      findDuplicatesTitle: "Find duplicate & near-duplicate images in the active section",
      dupExitBtn: (n) => `Duplicates (${n}) · Exit`,
      dupExitTitle: "Click to return to the normal view of this section (without duplicate filter)",
      dupRunningBtn: (p) => `Scanning ${p}%`,
    },
      modal: {
        imageOf: (u, o) => `Image ${u} / ${o}`,
        totalOnly: (o) => `Total: ${o}`,
        titleOf: (u, o) => `Image ${u} of ${o}`,
        editLabels: "Edit bounding boxes & labels (Annotate)",
        doneEditing: "Done editing labels (Explore)",
        cropImage: "Crop image (auto-adjust boxes)",
        hideLabels: "Hide labels on this image (resets when you exit)",
        showLabels: "Show labels on this image (resets when you exit)",
      },
      duplicates: {
        title: "Duplicate & Similar Image Finder",
        subtitle: "Scans only the currently active section/filter and displays matching groups side by side.",
        scopeCount: (n) => `${n.toLocaleString()} images in active view`,
        cachedNote: (n) => `${n.toLocaleString()} cached`,
        loadingCaps: "Inspecting active section & hardware capabilities...",
        chooseMode: "Select Detection Mode",
        recommendedBadge: "Recommended",
        readyBadge: "Ready",
        needsDownloadBadge: "Model Download Needed",
        needsInstallBadge: "Setup Needed",
        modeFastName: "FAST",
        modeFastTag: "Quick · Offline",
        modeFastEngine: "Engine 1 (SHA256 + pHash/dHash + Color)",
        modeFastDesc: "Finds exact duplicates, resizes, recompressions, and slight lighting shifts in seconds.",
        modeThinkingName: "THINKING",
        modeThinkingTag: "Balanced · Offline",
        modeThinkingEngine: "Engine 1 + Stage 3 (SHA256 + Multi-Hash + Flip + SSIM/ORB)",
        modeThinkingDesc: "Adds mirrored checks plus structural SSIM and OpenCV ORB geometric verification on candidates for high precision.",
        modeMaxName: "MAX",
        modeMaxTag: "Deep AI · Highest Accuracy",
        modeMaxEngine: "Engine 2 (EfficientNet-B0 1280-D Embeddings + Stage 3 Verify)",
        modeMaxDesc: "Deep visual neural embeddings catch crops, rotations, watermarks, and tough near-duplicates across any image type.",
        estPrefix: "Estimated time:",
        maxPanelTitle: "MAX AI Engine Readiness & Hardware Check",
        hwDevice: "Compute Device",
        hwCpuOnly: "CPU Mode (No NVIDIA GPU detected — works reliably, slower than GPU)",
        hwGpuReady: (g) => `GPU Accelerated (${g})`,
        hwGpuNoCuda: (g) => `NVIDIA GPU detected (${g}), but PyTorch is CPU-only`,
        hwCores: (c) => `${c} CPU cores`,
        pkgReady: "Installed",
        pkgMissing: "Missing",
        weightsReady: "Cached locally (offline ready)",
        weightsMissing: (mb) => `Not downloaded yet (~${mb} MB)`,
        whyMaxNotReady: "MAX requires the missing items above before running.",
        autoInstallBtn: "Auto-Install & Prepare MAX",
        autoInstallRunning: "Preparing MAX engine...",
        autoInstallDone: "MAX AI engine is ready!",
        autoInstallRetry: "Retry Auto-Install",
        autoInstallHint: "Automatically installs missing packages (Windows/Linux) and caches model weights with proxy-safe error handling.",
        startScanBtn: "Start Duplicate Scan",
        cancelScanBtn: "Cancel Scan",
        minimizeBtn: "Run in Background",
        closeBtn: "Close",
        reScanBtn: "Re-scan / Mode",
        exitDupBtn: "Return to Previous View",
        scanningTitle: "Analyzing Images for Duplicates...",
        processedOf: (d, t) => `${d.toLocaleString()} / ${t.toLocaleString()} images`,
        etaLabel: "Est. remaining:",
        elapsedLabel: "Elapsed:",
        calculating: "Calculating...",
        zeroDupTitle: "No Duplicate or Similar Images Found",
        zeroDupDesc: (n, m) => `Scanned ${n.toLocaleString()} images in ${m.toUpperCase()} mode — every image looks unique.`,
        bannerTitle: (dups, groups, extras) =>
          `Found ${dups.toLocaleString()} similar images in ${groups.toLocaleString()} groups (${extras.toLocaleString()} extra duplicates)`,
        resultHint: "Matching images are sorted side by side. Click the Duplicates button again to return to your normal view.",
        cancelledMsg: "Scan cancelled.",
        errorPrefix: "Error:",
        minSamplesMsg: "At least 2 images are needed in the active view to scan for duplicates.",
        phases: {
          starting: "Initializing scan...",
          loading_view: "Loading active section samples...",
          extracting_signatures: "Reading images & computing visual signatures...",
          exact_matching: "Checking exact byte duplicates (SHA256)...",
          indexing_candidates: "Indexing hash & color candidates...",
          comparing_hashes: "Comparing perceptual hashes & color similarity...",
          verifying_pairs: "Running Stage-3 structural SSIM & ORB verification...",
          loading_ai_model: "Loading EfficientNet-B0 neural model...",
          extracting_ai_embeddings: "Extracting 1280-D deep visual embeddings...",
          matching_ai_embeddings: "Searching nearest visual vectors...",
          clustering: "Grouping duplicate clusters...",
          cancelling: "Cancelling...",
          done: "Completed",
        },
      },
      crop: {
        btnLabel: "Crop",
        btnTitle: "Crop image cleanly without breaking label box alignment",
        title: "Crop Image & Auto-Adjust Bounding Boxes",
        subtitle: "Drag handles or adjust pixel coordinates. Remaining boxes stay pixel-aligned to the cropped region.",
        syncOnBadge: "Disk Sync ON: Cropped image & updated YOLO/COCO labels will also be written to Disk",
        syncOffBadge: "Disk Sync OFF: Original files on Disk stay untouched (cropped copy saved in App)",
        loading: "Loading image & boxes...",
        xLabel: "X (px)",
        yLabel: "Y (px)",
        wLabel: "Width (px)",
        hLabel: "Height (px)",
        fullReset: "Select Full Image",
        cancelBtn: "Cancel",
        applyBtn: "Apply Crop",
        applying: "Cropping image...",
        statusIntact: "Intact",
        statusPartial: "Partial",
        statusOutside: "Outside (Removed)",
        liveSummary: (ow, oh, cw, ch, intact, partial, outside) =>
          `Original: ${ow}×${oh} → Crop: ${cw}×${ch} · Intact: ${intact} · Partial cut: ${partial} · Outside (auto-remove): ${outside}`,
        warnTitle: (n) => `Warning: This crop cuts through part of ${n} bounding box(es)`,
        warnDesc: "Decide whether each partially cut box should be kept (clipped accurately to the cropped image) or deleted:",
        keepAllPartial: "Keep all partially cut boxes",
        deleteAllPartial: "Delete all partially cut boxes",
        keepOne: "Keep (fit to crop)",
        deleteOne: "Delete box",
        remPct: (pct) => `${pct}% remains inside crop`,
        outsideAlsoNote: (n) => `${n} box(es) are completely outside the crop frame and will be removed automatically.`,
        confirmApplyBtn: "Confirm & Crop Image",
        backAdjustBtn: "← Back to Crop Frame",
        dismiss: "Dismiss",
        toastCropped: (w, h) => `Image cropped (${w}×${h}) and box coordinates updated accurately.`,
        toastOutsideRemoved: (n, labels) =>
          `${n} box(es) completely outside the crop region were removed${labels ? ` (${labels})` : ""}.`,
        toastPartialSummary: (kept, del) =>
          `${kept > 0 ? `${kept} clipped box(es) kept & adapted` : ""}${kept > 0 && del > 0 ? " · " : ""}${del > 0 ? `${del} clipped box(es) deleted` : ""}`,
        toastDiskSynced: "Disk files synced.",
        toastAppOnly: "Original disk files untouched (Sync OFF).",
      },
      sidebarUi: {
        unsavedView: "Unsaved view",
        searchViews: "Search views...",
        saveViewBtn: "Save current filters as view",
        filterMode: "FILTER",
        visibilityMode: "VISIBILITY",
        filterModeTip: "Use the controls below to create filtered views into your data",
        visibilityModeTip: "Use the controls below to toggle visibility of field values in the grid",
        toggleToVisibility: "Toggle to visibility mode",
        toggleToFilter: "Toggle to filter mode",
        addGroup: "+ add group",
        sortBy: "Sort by",
        minLabel: "min",
        maxLabel: "max",
        minGtMax: "min cannot be greater than max",
        maxLtMin: "max cannot be less than min",
        resetBtn: "Reset",
        noResults: "No results",
        loading: "Loading",
        detectionsWord: "detections",
        labelsWord: "labels",
        selectLabelsWith: (l, c) => `Select ${l} with ${c}`,
        excludeLabelsWith: (l, c) => `Exclude ${l} with ${c}`,
        showSamplesWith: (c) => `Show samples with ${c}`,
        omitSamplesWith: (c) => `Omit samples with ${c}`,
        showItem: (c) => `Show ${c}`,
        hideItem: (c) => `Hide ${c}`,
        clearFieldSel: "Clear field selection",
        changeFieldVis: "Change field visibility",
        clearGroupFilters: (g) => `Clear ${g} filters`,
        clearGroupVisibility: (g) => `Clear ${g} visibility`,
        clearGroupShown: (g) => `Clear shown ${g}`,
        qpEnabledTitle: "Query Performance is Enabled",
        qpEnabledDesc: "Fields marked with ⚡ are indexed in MongoDB for fast filtering and sorting.",
        qpAvailableTitle: "Query Performance is Available!",
        qpAvailableDesc: "Index critical fields for faster data loading and query performance.",
        qpViewDocs: "View Documentation",
        qpGotIt: "Got it",
        qpDismiss: "Dismiss",
        qpIndexed: "Indexed",
        qpCompoundIndexed: "Compound indexed",
        qpSidebarGridOpt: "Sidebar and grid are optimized",
        qpGridOpt: "Grid is optimized",
        qpSidebarOpt: "Sidebar is optimized",
        dimPresetTitle: "Select dimensions (multi-select W × H)",
        dimAll: "All (Select all dimensions)",
        dimReset: "Clear all",
        dimensionsMerged: "Image Dimensions (W × H)",
        dimSearchPlaceholder: "Filter W×H (e.g. 640)...",
        dimSelectedCount: (n) => `${n} dimension(s) selected`,
        dimRangeToggle: "Manual Width / Height range",
        widthMinLabel: "W min",
        widthMaxLabel: "W max",
        heightMinLabel: "H min",
        heightMaxLabel: "H max",
        addStage: "+ stage",
        vbSubmit: "Submit",
        vbViewDocs: "View Documentation",
        vbNone: "None",
        stageLabels: {
          Concat: "Append another view",
          Exclude: "Exclude sample IDs",
          ExcludeBy: "Exclude by field values",
          ExcludeFields: "Hide specific fields",
          ExcludeFrames: "Exclude video frames",
          ExcludeGroups: "Exclude group IDs",
          ExcludeGroupSlices: "Hide group slices",
          ExcludeLabels: "Exclude matching labels",
          Exists: "Require non-empty field",
          FilterField: "Filter samples by expression",
          FilterKeypoints: "Filter keypoints",
          FilterLabels: "Filter boxes/labels",
          Flatten: "Flatten nested field",
          GeoNear: "Sort/filter near point",
          GeoWithin: "Filter within polygon",
          GroupBy: "Group samples by field",
          Limit: "Keep first N samples",
          LimitLabels: "Max labels per sample",
          MapLabels: "Rename label classes",
          MapValues: "Remap field values",
          Match: "Filter samples by condition",
          MatchFrames: "Filter video frames",
          MatchLabels: "Match samples by labels",
          MatchTags: "Filter by sample/label tags",
          Mongo: "Raw MongoDB pipeline",
          Select: "Select sample IDs",
          SelectBy: "Select & order by values",
          SelectFields: "Show only chosen fields",
          SelectFrames: "Keep specific frame numbers",
          SelectGroupSlices: "Keep specific group slices",
          SelectGroups: "Keep specific groups",
          SelectLabels: "Keep only matching labels",
          SetField: "Set/transform field values",
          Shuffle: "Shuffle sample order",
          Skip: "Skip first N samples",
          SortBy: "Sort samples by field",
          SortBySimilarity: "Sort by visual similarity",
          Take: "Random sample N items",
          ToClips: "Extract video clips",
          ToEvaluationPatches: "Expand evaluation patches",
          ToFrames: "Expand video frames",
          ToPatches: "Extract object patches",
          ToTrajectories: "Extract object tracks",
        },
        fvTitle: "Field visibility",
        fvDocsTooltip: "Open Field Visibility documentation",
        fvTabSelection: "Selection",
        fvTabFilterRule: "Filter rule",
        fvShowMetadata: "Show field metadata",
        fvIncludeNested: "Include nested fields",
        fvShowNested: "Show nested fields",
        fvSelectAll: "Select all",
        fvRulePlaceholder: "search by fields and attributes",
        fvHitEnter: "Hit Enter to see results!",
        fvEnterKey: "Enter ↵",
        fvExamplesTitle: "Examples:",
        fvExAny: 'Search across name, description, and all info.* keys for string "foo"',
        fvExName: 'Match fields whose name contains "ground_truth"',
        fvExOwner: 'Match fields whose owner contains "foo"',
        fvExDesc: 'Match fields whose description contains "foo"',
        fvApply: "Apply",
        fvReset: "Reset",
        channelsInDataset: (vals) => `In dataset: ${vals.join(", ")} ch`,
        channelsSliderRange: (a, b) => `Limit: ${a} – ${b} ch`,
        channelsAll: "All channels",
        channelsLimitMin: "Min ch",
        channelsLimitMax: "Max ch",
        channelsLegend: ["1 Gray", "2", "3 RGB", "4 RGBA"],
        bytesTotalRange: (a, b) => `Range: ${a} – ${b}`,
        bytesSelectedRange: (a, b) => `Active: ${a} – ${b}`,
        bytesAllSizes: "All file sizes",
        bytesMinInput: "Min (B)",
        bytesMaxInput: "Max (B)",
        groups: {
          TAGS: "TAGS",
          METADATA: "METADATA",
          LABELS: "LABELS",
          Labels: "Labels",
          PRIMITIVES: "PRIMITIVES",
          OTHER: "OTHER",
        },
        fields: {
          "sample tags": "sample tags",
          "label tags": "label tags",
          "temporal tags": "temporal tags",
          "sample tag": "sample tag",
          "label tag": "label tag",
          "temporal tag": "temporal tag",
          size_bytes: "size_bytes",
          mime_type: "mime_type",
          width: "width",
          height: "height",
          num_channels: "num_channels",
          id: "id",
          filepath: "filepath",
          created_at: "created_at",
          last_modified_at: "last_modified_at",
          split: "split",
          disk_label_path: "disk_label_path",
          ground_truth: "ground_truth",
          label: "label",
          confidence: "confidence",
          bounding_box: "bounding_box",
          index: "index",
          attributes: "attributes",
          tags: "tags",
          _label_tags: "label tags",
          "ground_truth.detections.label": "label",
          "ground_truth.detections.confidence": "confidence",
          "ground_truth.detections.id": "id",
          "ground_truth.detections.index": "index",
          source_dataset: "source_dataset",
          original_split: "original_split",
          n_persons: "n_persons",
        },
        filterBy: (lbl) => `+ filter by ${lbl}`,
        visibilityBy: (lbl) => `+ set visibility by ${lbl}`,
        units: {
          sample: "sample",
          samples: "samples",
          group: "group",
          groups: "groups",
          patch: "patch",
          patches: "patches",
          frame: "frame",
          frames: "frames",
          withSlice: " with slice",
        },
      },
      panels: {
        newPanelTitle: "New panel",
        noCategory: "No category",
        closeTabTitle: "Close",
        badgeNew: "NEW",
        badgeAlpha: "ALPHA",
        badgeBeta: "BETA",
        categories: {
          import: "Import",
          curate: "Curate",
          analyze: "Analyze",
          custom: "Custom",
        },
        items: {
          Samples: "Samples",
          Embeddings: "Embeddings",
          "Similarity Search": "Similarity Search",
          Histograms: "Histograms",
          Analytics: "Analytics",
          "Model Evaluation": "Model Evaluation",
          Map: "Map",
        },
      },
      syncModal: {
        badge: "Auto-Sync ON · Conflict Detected",
        enableBadge: "Enable Disk Sync · Choose Direction",
        title: "App & Disk Dataset Are Not in Sync",
        enableTitle: "Turn ON Disk Sync & Choose Sync Source",
        desc: "Changes were found between this FiftyOne dataset and its local folder on disk:",
        enableDesc: "Select the local folder and choose whether Disk should load into App or App state should sync onto Disk (all future edits will stay synced automatically):",
        folderLabel: "Local Folder Path",
        formatLabel: "Dataset Format",
        browseBtn: "Browse",
        checking: "Inspecting local folder & comparing classes/labels...",
        countsLine: (a, d) => `App: ${a} samples · Disk: ${d} images`,
        inSyncNote: "Images, labels, and classes currently match cleanly.",
        diskOnly: "New images on disk (not in App)",
        appOnly: "Images in App missing on disk",
        modifiedLabels: "Modified label files / boxes",
        classesDiff: "Class list differences (YAML / COCO JSON)",
        diskClassesLabel: "Disk classes",
        appClassesLabel: "App classes",
        missingFolderErr: "The linked disk folder no longer exists or is invalid:",
        question: "Which side should win? If you choose neither (Close / Cancel), Sync will be turned OFF automatically.",
        btnPull: "Load Disk into App (keep Disk unchanged & sync future edits)",
        btnPullSub: "Does NOT edit Disk; reloads Disk samples, labels, and YAML/COCO classes into App.",
        btnPush: "Apply App changes to Disk (keep App state & sync Disk)",
        btnPushSub: "Moves App-deleted images to Recycle Bin and writes App boxes & YAML/COCO classes to Disk.",
        btnDisable: "Do Neither — Turn Sync OFF",
        btnCancelOff: "Cancel (Keep Sync OFF)",
        working: "Applying sync action...",
        failedPrefix: "Sync error:",
      },
    analytics: {
      title: "Dataset Analytics",
      field: "Field",
      refresh: "Refresh",
      analyzing: "Analyzing...",
      backToSamples: "Back to Samples",
      computing: "Computing dataset analytics...",
      totalImages: "Total Images",
      emptyBg: "empty / background",
      totalClasses: "Total Classes",
      activeClasses: "active with ≥ 1 box",
      totalBoxes: "Total Boxes / Labels",
      avgBoxes: "Avg",
      boxesPerImg: "boxes / image",
      splitRatioTitle: "Train / Val / Test Ratio",
      splitsVia: "split(s)",
      via: "via",
      classBalance: "Class Balance Ratio",
      imbalanceSub: "Max class boxes / Min active class boxes",
      splitRatioBar: "Split Ratio (Images)",
      images: "Images",
      boxes: "Boxes",
      thSplit: "Split",
      thImages: "Images",
      thImgShare: "Image Share",
      thTotalBoxes: "Total Boxes",
      thBoxShare: "Box Share",
      thMinImg: "Min / Img",
      thAvgImg: "Avg / Img",
      thMaxImg: "Max / Img",
      thEmpty: "Empty (0 Box)",
      thAction: "Action",
      viewBtn: "View",
      inspectSplit: "Inspect Split:",
      allSplitsCombined: "All Splits Combined",
      boxesImgsPerClass: "Boxes & Images per Class",
      allSplits: "All Splits",
      noClasses: "No class annotations found.",
      splitSharePerClass: "Split Share per Class (Boxes)",
      densityTitle: "Boxes per Image Distribution",
      zeroBox: "0 box",
      scaleTitle: "Box Scale (S / M / L) & Resolutions",
      topResolutions: "Top Image Resolutions",
      perClassBreakdown: "Per-Class Breakdown (All Splits + Train / Val / Test)",
      perClassSplit: "Per-Class Breakdown — Split",
      minAvgMaxNote: "Min / Avg / Max computed over images containing ≥ 1 box of that class",
      thClass: "Class",
      thImgsPct: "Images (%)",
      thBoxesPct: "Boxes (%)",
      thMinAvgMax: "Min / Avg / Max",
      thSamples: "Samples",
      thImgsWithClass: "Images with Class",
      thZeroBoxImgs: "0-Box Images",
      thBoxShare2: "Box Share",
      thMinPerImg: "Min / Image",
      thAvgPerImg: "Avg / Image",
      thMaxPerImg: "Max / Image",
      filterBtn: "Filter",
      dimensionsAndSizesTitle: "Image Dimensions & File Sizes (Train / Val / Test & Overall)",
      fileSizeStatsTitle: "Image File Size Statistics (Min / Avg / Max / Total)",
      minFileSize: "Min Image Size",
      avgFileSize: "Avg Image Size",
      maxFileSize: "Max Image Size",
      totalFileSize: "Total Size",
      overallAll: "Overall (All Splits)",
      dimensionsDistTitle: "Image Counts by Dimensions (W × H)",
      thResolution: "Dimensions (W × H)",
      thOverallCount: "Overall",
      noDimensionsYet: "No image dimensions available yet.",
      filterResolutionTip: "Filter images in Grid matching these exact pixel dimensions",
      showAllDims: (n) => `Show all ${n} dimensions`,
      showTopDims: "Show top 10",
      fileSizeKpiTitle: "Image File Size",
      fileSizeKpiSub: (mn, mx) => `Min: ${mn} · Max: ${mx}`,
      channelStatsTitle: "Color Channel Distribution (Train / Val / Test & Overall)",
      thColorChannel: "Color Channels",
      channelName: (c) =>
        Number(c) === 1
          ? "1 ch (Grayscale)"
          : Number(c) === 3
          ? "3 ch (RGB)"
          : Number(c) === 4
          ? "4 ch (RGBA)"
          : `${c} channels`,
      noChannelsYet: "No color channel metadata available yet.",
      filterChannelTip: "Filter images in Grid matching this exact color channel count",
      alerts: {
        unusedTitle: (n) => `${n} unused class(es) with 0 boxes`,
        imbalanceTitle: (r) => `High class imbalance (${r}x max/min boxes)`,
        imbalanceDetail: "Most frequent class has much more training signal than rarest class.",
        missingSplitTitle: (sp) => `Missing class(es) in '${sp}' split`,
        emptyTitle: (n, pct) => `${n} background / unlabeled image(s) (${pct}%)`,
        emptyDetail: "Images containing 0 annotations.",
        tinyTitle: (n) => `${n} ultra-tiny box(es) (<= 0.5% width or height)`,
        tinyDetail: "May indicate stray click boxes or labeling artifacts.",
      },
    },
    docs: {
      tabTitle: "Documentation & User Guide",
      backBtn: "← Back to Workspace",
      closeBtn: "Close",
      heroTitle: "FiftyOne Local Dataset Studio — Complete Guide",
      heroSubtitle:
        "Everything runs 100% locally on your Windows machine. No images or annotations ever leave your computer. Capabilities below are ordered from the most essential workflows to advanced tools.",
      tocLabel: "Jump to section:",
      sections: [
        {
          id: "import",
          priority: "Priority 1 · Core Workflow",
          title: "1. Import Local Datasets & Safe Disk Sync",
          summary:
            "Load YOLOv5/v8, COCO, Pascal VOC, Classification trees, or plain image folders directly from disk without duplicating or uploading files.",
          bullets: [
            "Open the Home page (click FiftyOne logo or '+ Add Dataset'), then click 'Browse Folder' to pick your dataset directory.",
            "Auto-detect automatically inspects data.yaml, images/train|valid|test, labels/, or COCO JSON and previews sample counts & classes before importing.",
            "Keep 'Auto-sync with disk' checked so deleting samples moves files safely to the Windows Recycle Bin (never permanently lost!) and edits sync to labels & YAML.",
          ],
          tip: "Tip: Existing local datasets appear as cards under 'Local Datasets' on the Home page—click any card to open it immediately.",
          diagram: "import",
        },
        {
          id: "filters",
          priority: "Priority 2 · Daily Review & View Stages",
          title: "2. Quick Split/Class Filtering, View Bar Stages (+ Stage) & Preserved Position",
          summary:
            "Switch instantly between All / train / val / test splits, chain pipeline View Stages (+ stage / × / ?), and keep all filters and your scroll position intact when editing or deleting.",
          bullets: [
            "Use the Split pills (All, train, val, test) and Class pills/dropdown in the top bar for one-click filtering.",
            "Click '+ stage' in the View Bar to chain pipeline stages (FilterField, FilterLabels, ExcludeFields, SortBy, Limit, etc.), click × to reset stages, or click ? to open this guide.",
            "When you edit boxes, crop, or delete an image, your active split/class filters and grid position stay preserved instead of resetting to image #1.",
          ],
          tip: "Tip: Click 'Clear Filters' anytime to reset all active split, class, and sidebar filters in one click.",
          diagram: "filters",
        },
        {
          id: "sidebar",
          priority: "Priority 3 · Left Sidebar Parameters & ⚡ Query Performance",
          title: "3. Every Left Sidebar Parameter Explained + Range Sliders & ⚡",
          summary:
            "Every control in the left panel manages filtering, visual overlays, or fast indexed queries—including interactive range sliders for file size (bytes) and color channels, plus multi-select image dimensions.",
          bullets: [
            "FILTER vs VISIBILITY (Eye icon): FILTER removes non-matching images from the grid; VISIBILITY keeps all images visible and hides/shows only the drawn boxes or tag badges.",
            "Bytes & Color Channel Sliders: Expand METADATA → size_bytes or num_channels to drag interactive dual-thumb range bars and set exact min/max byte or color channel limits (even when ⚡ Query Performance is active).",
            "Merged Multi-Select Dimensions (W × H): Inside METADATA → Image Dimensions (W × H), check multiple dimensions at once (e.g. both 416×416 and 640×640) or click 'Clear all' to clear every selection in one click.",
          ],
          sideItems: [
            { name: "Unsaved view", desc: "Save current filters & sort rules as a named view, switch saved views, or reset." },
            { name: "⚡ Query Performance", desc: "Marks database-indexed fields (id, filepath, created_at, ground_truth, split) for fast queries on large datasets." },
            { name: "⚙ Field Visibility", desc: "Opens the Field Visibility modal (explained in full in Section 4 below) or clears active field checkboxes at once." },
            { name: "TAGS · sample tags / label tags", desc: "sample tags tag/filter whole images; label tags tag/filter specific bounding boxes inside images." },
            { name: "METADATA · size_bytes", desc: "File size slider bar + Min/Max byte inputs (with automatic B/KB/MB conversion) to isolate corrupted tiny files or large images." },
            { name: "METADATA · mime_type", desc: "Image format/MIME type (e.g. image/jpeg, image/png) for filtering specific file formats." },
            { name: "METADATA · Image Dimensions (W × H)", desc: "Merged Width & Height filter: check multiple W×H dimensions simultaneously, search sizes, click 'Clear all', or set manual W/H min/max." },
            { name: "METADATA · num_channels", desc: "Color channel range bar (1–4) + Min/Max limit inputs & dataset channel indicator (1 = Grayscale, 3 = RGB, 4 = RGBA)." },
            { name: "LABELS · ground_truth", desc: "Checkbox toggles bounding box overlays in grid/viewer; expand to filter by label, confidence, or box attributes." },
            { name: "LABELS · label (Select vs Show)", desc: "Filters bounding boxes by class name; dropdown chooses between 'Select detections' (hide other boxes) vs 'Show samples' (filter images)." },
            { name: "PRIMITIVES · id & filepath", desc: "Unique MongoDB sample ID and full Windows image path on disk—great for finding a specific filename." },
            { name: "PRIMITIVES · created_at / last_modified_at", desc: "Timestamps recording when the sample was imported into FiftyOne and last edited." },
            { name: "PRIMITIVES · split", desc: "Dataset subset (train / val / test); check its box to show a split badge under every thumbnail." },
            { name: "PRIMITIVES · disk_label_path", desc: "Exact .txt (YOLO) or .json/.xml label file path linked on disk for bidirectional sync." },
            { name: "+ ADD GROUP", desc: "Create custom collapsible sidebar groups for your favorite fields." },
          ],
          tip: "Tip: Use 'Reset' inside any expanded field widget to clear only that single field's filter without resetting others.",
          diagram: "sidebar",
        },
        {
          id: "field_visibility",
          priority: "Priority 4 · Sidebar & Card Decluttering",
          title: "4. Field Visibility: Selection Tab & Filter Rule Queries",
          summary:
            "Control which fields and nested attributes appear in the Left Sidebar and sample cards (using non-destructive ExcludeFields stage)—click the (i) icon inside Field Visibility anytime to jump straight here.",
          bullets: [
            "Selection Tab — Manual Toggle: Check/uncheck optional fields (split, source_dataset, reasons, ground_truth, etc.) to show or hide them without deleting any data from database or disk. Core fields (filepath, id, metadata, tags) remain pinned for safety.",
            "Top Switches: 'Show field metadata' reveals each field's schema type (StringField, IntField, Detections, ImageMetadata), owner & description; 'Show nested fields' exposes subfields like ground_truth.detections.label; 'Select all' checks/unchecks all optional fields at once.",
            "Filter Rule Tab — Query Syntax: Search dynamically by field name or metadata and press Enter ↵ before clicking Apply. Supported rules: foo (matches name, description, or info.*), name:ground_truth (by name), owner:foo (by owner), description:foo (by description).",
            "Apply vs Reset: 'Apply' updates visibility immediately; 'Reset' clears exclusions and restores all fields.",
          ],
          tip: "Tip: Combining Filter Rule with 'Include nested fields' lets you surface only annotation subfields (like confidence or label) on dense datasets.",
          diagram: "field_visibility",
        },
        {
          id: "label_vs_class",
          priority: "Priority 5 · Key Concept",
          title: "5. Why Does Sidebar 'label' Differ from Top Bar 'Class'?",
          summary:
            "Sometimes Sidebar ground_truth → label lists only 'person', while the top Quick-Bar Class row (or YAML) shows both 'person' and '2_Wheeler'. Here is exactly why:",
          bullets: [
            "Sidebar 'ground_truth → label' ONLY displays class names that actually appear in ≥ 1 bounding box across images in the current view (e.g. 59,612 boxes of 'person' and 0 boxes of '2_Wheeler').",
            "Top Bar 'Class' (and 'Add class', Annotate dropdown, data.yaml / COCO categories) lists ALL classes defined in the dataset schema—even classes that currently have 0 drawn boxes.",
            "If you see an unused class in the top bar (like '2_Wheeler'), you can either draw boxes with it inside Annotate, delete it via '- Delete class', or sync Disk ⇄ App.",
          ],
          tip: "Tip: Open Dataset Analytics anytime to see unused 0-box classes highlighted automatically under Health Alerts.",
          diagram: "label_vs_class",
        },
        {
          id: "classes",
          priority: "Priority 6 · Class Management",
          title: "6. Adding & Deleting Classes Safely (+ Add Class / - Delete Class)",
          summary:
            "Manage dataset classes directly from the toolbar with automatic data.yaml / COCO category updates and two safe deletion modes.",
          bullets: [
            "'+ Add Class' adds a new class name to the annotation dropdown and appends it to data.yaml / COCO JSON (if Disk Sync is ON).",
            "'- Delete Class' opens a dialog showing exact box & image counts for that class and asks you to pick Mode A or Mode B:",
            "Mode A (Boxes Only): Deletes ONLY boxes of that class, keeps all images and remaining boxes, removes the class from schema/YAML/COCO, and remaps YOLO class IDs cleanly.",
            "Mode B (Images + Labels): Deletes EVERY image and label file containing that class (moved safely to Windows Recycle Bin when Sync is ON).",
          ],
          tip: "Tip: Always review the image count notice inside '- Delete Class' before confirming Mode B.",
          diagram: "classes",
        },
        {
          id: "viewer",
          priority: "Priority 7 · Viewing, Editing & Cropping",
          title: "7. Full-Frame Viewer, Fixed Sequential Order, Clamped Boxes & Crop",
          summary:
            "Every dataset uses a fixed deterministic default order (never shuffles on restart, edit, or crop) and the viewer steps sequentially 1 → 2 → 3 → … without jumping or stopping around image 210.",
          bullets: [
            "Step 1 — Fixed Order & Seamless Next/Prev: Click any thumbnail in the grid; every opened or stepped image fits at 90% centered with margins in Explore and Annotate, displays 'Image X / Y' bottom-left, and steps strictly +1/-1 sequentially across the entire dataset (never stopping at ~210 or jumping across pages).",
            "Step 2 — Enter Edit Mode: Click the orange Pencil button (top-right of image) or switch the right sidebar tab from 'Explore' to 'Annotate'.",
            "Step 3 — Draw / Edit Boxes (Clamped Inside Image): Click & drag to draw boxes or move/resize handles—all boxes, keypoints, and polylines stay strictly inside [0, 1] image bounds without shrinking at edges (enforced both on canvas and backend save).",
            "Step 4 — Crop Image (Crop icon next to Pencil): Opens in Full mode (0, 0, W, H) with all 8 handles clearly visible. Drag handles or type pixel coordinates (X, Y, W, H). Remaining boxes are recomputed accurately, outside boxes auto-delete with a toast, and partial-cut boxes ask Keep or Delete.",
            "Step 5 — Save & Persistent Refresh: Edited or cropped images and updated dimensions/boxes refresh immediately inside the viewer and stay up-to-date across app restarts (with persistent cache-busting and no-store headers).",
          ],
          tip: "Tip: Use Left/Right arrow keys in the opened viewer to step smoothly from image to image while keeping your filters.",
          diagram: "viewer",
        },
        {
          id: "label_toggle",
          priority: "Priority 8 · Clean Visual Inspection & Per-Class Colors",
          title: "8. Label Visibility Toggle & Per-Class Distinct Colors (ON / OFF)",
          summary:
            "Hide or show drawn bounding boxes anytime (non-destructively) and color every class label (e.g. person, bicycle, motorcycle) with its own distinct high-contrast color.",
          bullets: [
            "Per-Class Distinct Colors ('Class Colors: ON / OFF' in Top Bar): When ON, each class automatically receives a unique high-contrast color across Grid thumbnails, Modal Explore, and Modal Annotate—with a matching color dot on every Class filter pill. Click anytime to turn OFF and return all classes to a single uniform color.",
            "Global Label Toggle ('Labels: ON / OFF' in Top Bar): One click hides or shows all label overlays and tags across every image in the grid and viewer simultaneously (no labels are ever deleted).",
            "Per-Image Toggle (Eye Icon Inside Modal): When viewing an image in Explore or Annotate, click the Eye button beside the Crop button to temporarily hide or reveal labels ONLY on that open image.",
            "Auto-Reset on Exit: Leaving the opened image (closing the modal or stepping to Next/Prev image) automatically resets that image back to your current Global default.",
          ],
          tip: "Tip: Combine 'Class Colors: ON' with the Class filter pills to spot mislabeled classes at a glance across large datasets.",
          diagram: "label_toggle",
        },
        {
          id: "duplicates",
          priority: "Priority 9 · Duplicate & Near-Duplicate Detection",
          title: "9. Duplicate & Similar Image Finder (FAST / THINKING / MAX)",
          summary:
            "Scan only the currently selected section/split (e.g. train or val) up to 50,000+ images, view matching groups side by side, and return to your previous view in one click.",
          bullets: [
            "Active Section Scoping & Caching: Select a split (like train) or any filter first, then click 'Duplicates'. Results are cached locally in SQLite so repeat scans are near-instant.",
            "Three Precision Modes + Pre-Scan Time Prediction: Before starting, compare predicted durations across FAST (offline SHA256 + pHash/dHash + Color), THINKING (recommended offline mode adding Flip + Stage-3 SSIM & OpenCV ORB verification), and MAX (Deep AI EfficientNet-B0 1280-D embeddings + Stage-3 verification).",
            "MAX Hardware Check & Auto-Installer: Selecting MAX checks CPU cores, NVIDIA GPU/CUDA status, PyTorch/TorchVision/OpenCV, and model weights (~20.5 MB), explains what is missing, and offers one-click Auto-Install for Windows & Linux with proxy-safe error handling.",
            "Live Progress Bar, ETA & One-Click Exit: Runs in the background without freezing the UI, displaying progress %, processed count, live ETA, Cancel, and Run-in-Background. Matching groups appear side by side with exact counts—click the 'Duplicates · Exit' button again to return cleanly to your previous view.",
          ],
          tip: "Tip: Start with THINKING for fast, offline high precision; switch to MAX when hunting heavily cropped, watermarked, or tough visual duplicates.",
          diagram: "duplicates",
        },
        {
          id: "save_exit",
          priority: "Priority 10 · Safe Save & Clean Shutdown",
          title: "10. Save All / Save & Exit Button, Browser-Close Auto-Save & Ctrl+C Protection",
          summary:
            "Guarantee every annotation, crop, class change, and disk label is persisted cleanly before closing—whether you click Save & Exit, close the browser tab, or press Ctrl+C in CMD/terminal.",
          bullets: [
            "Header 'Save / Exit' Button: Click anytime to inspect sync readiness and predicted save duration, then choose 'Save All Changes' (stay open) or 'Save & Shut Down App' (flushes App DB + Disk if Sync ON, then cleanly shuts down both the web server and CMD).",
            "Automatic Save on Browser Close: Closing the website tab automatically triggers a background save after a short grace window (normal F5 page refreshes do NOT shut down the server), syncing Disk if Sync ON or App DB only if Sync OFF, then closing CMD cleanly.",
            "Safe Ctrl+C in CMD / PowerShell / Linux Terminal: Pressing Ctrl+C intercepts abrupt termination, runs the full save & disk-sync pipeline with a live terminal progress bar and predicted ETA, prints confirmation when complete, and only then exits.",
            "Order-Independent Sync Verification: Comparing App vs Disk labels ignores tiny 6-decimal YOLO rounding noise and box ordering, eliminating false conflict popups when no disk files were modified.",
          ],
          tip: "Tip: Use 'Save & Shut Down App' when you finish a labeling session to watch the live progress bar confirm 100% persistence before closing.",
          diagram: "save_exit",
        },
        {
          id: "analytics",
          priority: "Priority 11 · Quality Audit",
          title: "11. Dataset Analytics: Classes, Dimensions & Min/Avg/Max File Sizes",
          summary:
            "Inspect split ratios, class balance, empty images, per-split image counts by pixel dimensions (W×H), and min/avg/max file sizes across train, val, test & overall.",
          bullets: [
            "KPI cards summarize Total Images, Empty/Background %, Active Classes, Total Boxes, Split Ratio, and Class Balance Ratio.",
            "Image Dimensions, File Sizes & Color Channels sections report Min / Avg / Max / Total file sizes AND exact image counts per W×H resolution and per color channel count (Grayscale / RGB / RGBA) overall and across train / val / test splits.",
            "Click 'Filter' on any resolution row, color channel row, split, or class to jump straight back to Samples filtered to those exact images (integrated cleanly with the merged dimensions and channel slider filters).",
          ],
          tip: "Tip: Switch the 'Inspect Split' tabs inside Analytics to compare train, val, and test side-by-side.",
          diagram: "analytics",
        },
        {
          id: "sync_theme",
          priority: "Priority 12 · Sync, Panels Menu & Local Controls",
          title: "12. Two-Way Disk Sync, Workspace Panels (+), Clean Header & Languages",
          summary:
            "Automatic folder/class mismatch detection on open, multi-panel workspace tabs (+ Curate / Analyze), crisp Light/Dark themes, and full EN / DE / FA language support.",
          bullets: [
            "Auto Conflict Check: Whenever Sync is ON and you open a dataset, FiftyOne checks local files & YAML/COCO classes—letting you Load Disk → App, Apply App → Disk, or turn Sync OFF.",
            "Panels Menu (+): Open Embeddings or Similarity Search (Curate), and Histograms, Analytics, or Model Evaluation (Analyze)—all translated across EN / DE / FA.",
            "Clean 100% Local Header: External Discord & Explore Enterprise clutter have been removed. Use Sun/Moon for Light/Dark mode and EN | DE | FA to translate the entire workspace, Field Visibility, View Bar, and Docs.",
          ],
          tip: "Tip: Closing the conflict modal without picking a direction automatically disables Sync so nothing is overwritten.",
          diagram: "sync_theme",
        },
      ],
    },
  },
  de: {
    dir: "ltr",
    langName: "Deutsch",
    header: {
      addDataset: "+ Datensatz",
      addDatasetTitle: "Datensatz hinzufügen oder wechseln (Startseite)",
      docs: "Doku",
      docsTitle: "Integrierte Anleitung & Dokumentation öffnen",
      lightMode: "Heller Modus",
      darkMode: "Dunkler Modus",
      selectDataset: "Datensatz wählen",
    },
    home: {
      promoBadge: "Lokale Studio-Anleitung",
      promoTitle: "Neu hier? Visuelle Anleitung & Dokumentation entdecken",
      promoDesc:
        "Erfahren Sie, wie Sie YOLO/COCO-Datensätze lokal laden, Splits & Klassen ohne Positionsverlust filtern, Klassen sicher hinzufügen/löschen, den Bildzähler nutzen und Statistiken auswerten.",
      promoBtn: "Dokumentation öffnen",
      promoPills: [
        "100% Lokal & Privat",
        "Papierkorb-Schutz",
        "EN / DE / FA",
      ],
      addTitle: "Lokalen Datensatz hinzufügen",
      addSubtitle:
        "Wählen Sie ein Format und einen lokalen Ordner aus, um die Struktur zu prüfen und Änderungen lokal zu synchronisieren.",
      typeLabel: "Datensatz-Format",
      folderLabel: "Datensatz-Ordner",
      folderPlaceholder: "z. B. /pfad/zum/datensatz oder C:\\datasets\\yolo",
      browseBtn: "Ordner wählen",
      checking: "Ordnerstruktur wird geprüft...",
      invalidFolder: "Nicht unterstützte oder ungültige Datensatzstruktur.",
      detected: "Erkannt",
      samplesWord: "Bilder",
      splitsWord: "Splits",
      classesWord: "Klassen",
      nameLabel: "Datensatzname",
      autoSyncLabel:
        "Auto-Sync mit Festplatte (gelöschte Bilder gehen in den Papierkorb; Boxen & YAML bleiben synchron)",
      overwriteLabel: "Überschreiben, falls Datensatzname bereits existiert",
      errNoFolder: "Bitte wählen Sie einen Datensatz-Ordner.",
      errImport: "Import des Datensatzes fehlgeschlagen.",
      importing: "Importiere...",
      submitBtn: "Hinzufügen & Öffnen",
      datasetsTitle: "Lokale Datensätze",
      samplesCount: "Bilder",
      syncOn: "Sync EIN",
      syncOff: "Sync AUS",
      openBtn: "Öffnen →",
      modalTitle: "Datensatz-Ordner auswählen",
      close: "Schließen",
      up: ".. Hoch",
      loading: "Lädt...",
      noSubfolders: "Keine Unterordner",
      filesPreview: "Dateien im Ordner",
      cancel: "Abbrechen",
      selectFolder: "Diesen Ordner wählen",
      loadingDirs: "Lade Verzeichnisse...",
    },
    quickBar: {
      split: "Split",
      all: "Alle",
      classLabel: "Klasse",
      allClasses: "Alle Klassen",
      clearFilters: "Filter zurücksetzen",
      addClass: "+ Klasse hinzu",
      addClassTitle: "Neue Klasse zu Schema und data.yaml hinzufügen",
      deleteClass: "- Klasse löschen",
      deleteClassTitle: "Klasse löschen (nur Boxen oder alle Bilder + Labels)",
      analytics: "Analytik",
      analyticsTitle: "Datensatz-Analytik öffnen (Verteilung, Balance & Diagramme)",
      syncOn: "Sync: EIN",
      syncOff: "Sync: AUS",
      syncOnTitle: "Disk-Sync ist EIN — klicken zum Verwalten",
      syncOffTitle: "Disk-Sync ist AUS — klicken zum Aktivieren",
      deleteBtn: "Löschen",
      deleteBtnCount: "Löschen",
      deleteBtnTitle: "Zuerst Bilder auswählen",
      deleteSelectedTitle: "Ausgewählte Bilder löschen (bei Sync EIN in den Papierkorb)",
      labelsOn: "Labels: EIN",
      labelsOff: "Labels: AUS",
      labelsOnTitle: "Labels global sichtbar — klicken zum Ausblenden (es werden keine Labels gelöscht)",
      labelsOffTitle: "Labels global ausgeblendet — klicken zum Einblenden (keine Labels wurden gelöscht)",
      classColorsOn: "Klassenfarben: EIN",
      classColorsOff: "Klassenfarben: AUS",
      classColorsOnTitle: "Klassenfarben aktiv — jede Klasse erhält eine eigene Farbe (klicken für einheitliche Farbe)",
      classColorsOffTitle: "Klassenfarben aus — alle Klassen nutzen eine Farbe (klicken für verschiedene Farben pro Klasse)",
      findDuplicates: "Duplikate",
      findDuplicatesTitle: "Doppelte & sehr ähnliche Bilder im aktiven Bereich suchen",
      dupExitBtn: (n) => `Duplikate (${n}) · Zurück`,
      dupExitTitle: "Klicken, um zur normalen Ansicht dieses Bereichs zurückzukehren",
      dupRunningBtn: (p) => `Scan ${p}%`,
    },
    modal: {
      imageOf: (u, o) => `Bild ${u} / ${o}`,
      totalOnly: (o) => `Gesamt: ${o}`,
      titleOf: (u, o) => `Bild ${u} von ${o}`,
      editLabels: "Boxen & Labels bearbeiten (Annotate)",
      doneEditing: "Bearbeitung beenden (Explore)",
      cropImage: "Bild zuschneiden (Boxen automatisch anpassen)",
      hideLabels: "Labels für dieses Bild ausblenden (setzt sich beim Schließen zurück)",
      showLabels: "Labels für dieses Bild anzeigen (setzt sich beim Schließen zurück)",
    },
    duplicates: {
      title: "Duplikat- & Ähnlichkeitssuche",
      subtitle: "Durchsucht nur den aktuell gewählten Bereich/Filter und zeigt ähnliche Gruppen nebeneinander.",
      scopeCount: (n) => `${n.toLocaleString()} Bilder im aktiven Bereich`,
      cachedNote: (n) => `${n.toLocaleString()} im Cache`,
      loadingCaps: "Prüfe aktiven Bereich & Hardware-Status...",
      chooseMode: "Suchmodus wählen",
      recommendedBadge: "Empfohlen",
      readyBadge: "Bereit",
      needsDownloadBadge: "Modell-Download nötig",
      needsInstallBadge: "Einrichtung nötig",
      modeFastName: "FAST",
      modeFastTag: "Schnell · Offline",
      modeFastEngine: "Engine 1 (SHA256 + pHash/dHash + Farbe)",
      modeFastDesc: "Findet exakte Duplikate, Skalierungen, JPEG-Neukompression und leichte Lichtänderungen in Sekunden.",
      modeThinkingName: "THINKING",
      modeThinkingTag: "Ausgewogen · Offline",
      modeThinkingEngine: "Engine 1 + Stufe 3 (SHA256 + Multi-Hash + Flip + SSIM/ORB)",
      modeThinkingDesc: "Ergänzt Spiegelungs-Prüfung sowie strukturelle SSIM- und OpenCV-ORB-Verifikation für hohe Genauigkeit.",
      modeMaxName: "MAX",
      modeMaxTag: "Deep AI · Maximale Präzision",
      modeMaxEngine: "Engine 2 (EfficientNet-B0 1280-D Embeddings + Stufe-3-Prüfung)",
      modeMaxDesc: "Tiefe visuelle Embeddings erkennen Zuschnitte, Drehungen, Wasserzeichen und schwierige Ähnlichkeiten bei jedem Bildtyp.",
      estPrefix: "Geschätzte Dauer:",
      maxPanelTitle: "MAX AI-Engine System- & Hardware-Prüfung",
      hwDevice: "Recheneinheit",
      hwCpuOnly: "CPU-Modus (Keine NVIDIA-GPU erkannt — läuft stabil, aber langsamer als GPU)",
      hwGpuReady: (g) => `GPU-beschleunigt (${g})`,
      hwGpuNoCuda: (g) => `NVIDIA-GPU erkannt (${g}), aber PyTorch ist CPU-only`,
      hwCores: (c) => `${c} CPU-Kerne`,
      pkgReady: "Installiert",
      pkgMissing: "Fehlt",
      weightsReady: "Lokal zwischengespeichert (Offline bereit)",
      weightsMissing: (mb) => `Noch nicht heruntergeladen (~${mb} MB)`,
      whyMaxNotReady: "Für MAX müssen zuerst die oben markierten Komponenten eingerichtet werden.",
      autoInstallBtn: "MAX automatisch installieren & vorbereiten",
      autoInstallRunning: "MAX-Engine wird vorbereitet...",
      autoInstallDone: "MAX AI-Engine ist einsatzbereit!",
      autoInstallRetry: "Installation wiederholen",
      autoInstallHint: "Installiert fehlende Pakete (Windows/Linux) und lädt das Modell mit Proxy-sicherer Fehlerbehandlung.",
      startScanBtn: "Duplikat-Scan starten",
      cancelScanBtn: "Scan abbrechen",
      minimizeBtn: "Im Hintergrund fortsetzen",
      closeBtn: "Schließen",
      reScanBtn: "Neu scannen / Modus",
      exitDupBtn: "Zurück zur vorherigen Ansicht",
      scanningTitle: "Bilder werden auf Duplikate geprüft...",
      processedOf: (d, t) => `${d.toLocaleString()} / ${t.toLocaleString()} Bilder`,
      etaLabel: "Restzeit ca.:",
      elapsedLabel: "Vergangen:",
      calculating: "Wird berechnet...",
      zeroDupTitle: "Keine doppelten oder ähnlichen Bilder gefunden",
      zeroDupDesc: (n, m) => `${n.toLocaleString()} Bilder im Modus ${m.toUpperCase()} geprüft — alle Bilder sind eindeutig.`,
      bannerTitle: (dups, groups, extras) =>
        `${dups.toLocaleString()} ähnliche Bilder in ${groups.toLocaleString()} Gruppen gefunden (${extras.toLocaleString()} zusätzliche Duplikate)`,
      resultHint: "Ähnliche Bilder sind direkt nebeneinander sortiert. Klicken Sie erneut auf Duplikate, um zur normalen Ansicht zurückzukehren.",
      cancelledMsg: "Scan abgebrochen.",
      errorPrefix: "Fehler:",
      minSamplesMsg: "Im aktiven Bereich werden mindestens 2 Bilder benötigt.",
      phases: {
        starting: "Scan wird initialisiert...",
        loading_view: "Lade Bilder des aktiven Bereichs...",
        extracting_signatures: "Lese Bilder & berechne visuelle Signaturen...",
        exact_matching: "Prüfe exakte Byte-Duplikate (SHA256)...",
        indexing_candidates: "Indiziere Hash- & Farbkandidaten...",
        comparing_hashes: "Vergleiche perzeptuelle Hashes & Farbähnlichkeit...",
        verifying_pairs: "Stufe-3 SSIM- & ORB-Verifikation läuft...",
        loading_ai_model: "Lade EfficientNet-B0 KI-Modell...",
        extracting_ai_embeddings: "Extrahiere 1280-D Deep-AI-Vektoren...",
        matching_ai_embeddings: "Suche nächste visuelle Vektoren...",
        clustering: "Gruppiere Duplikat-Cluster...",
        cancelling: "Wird abgebrochen...",
        done: "Abgeschlossen",
      },
    },
    crop: {
      btnLabel: "Zuschneiden",
      btnTitle: "Bild zuschneiden ohne Versatz der Bounding-Boxen",
      title: "Bild zuschneiden & Boxen exakt anpassen",
      subtitle: "Ziehen Sie die Ecken oder geben Sie Pixelmaße ein. Verbleibende Boxen bleiben pixelgenau ausgerichtet.",
      syncOnBadge: "Disk-Sync EIN: Zugeschnittenes Bild & YOLO/COCO-Labels werden auch auf Disk gespeichert",
      syncOffBadge: "Disk-Sync AUS: Originaldateien auf Disk bleiben unverändert (App-Kopie)",
      loading: "Lade Bild & Boxen...",
      xLabel: "X (px)",
      yLabel: "Y (px)",
      wLabel: "Breite (px)",
      hLabel: "Höhe (px)",
      fullReset: "Ganzes Bild",
      cancelBtn: "Abbrechen",
      applyBtn: "Zuschnitt anwenden",
      applying: "Schneide zu...",
      statusIntact: "Vollständig",
      statusPartial: "Teilweise",
      statusOutside: "Außerhalb (Entfernt)",
      liveSummary: (ow, oh, cw, ch, intact, partial, outside) =>
        `Original: ${ow}×${oh} → Zuschnitt: ${cw}×${ch} · Erhalten: ${intact} · Angeschnitten: ${partial} · Außerhalb (entfernt): ${outside}`,
      warnTitle: (n) => `Warnung: Dieser Zuschnitt schneidet ${n} Box(en) teilweise an`,
      warnDesc: "Wählen Sie für jede angeschnittene Box, ob sie angepasst behalten oder gelöscht werden soll:",
      keepAllPartial: "Alle angeschnittenen behalten",
      deleteAllPartial: "Alle angeschnittenen löschen",
      keepOne: "Behalten (anpassen)",
      deleteOne: "Box löschen",
      remPct: (pct) => `${pct}% bleiben im Ausschnitt`,
      outsideAlsoNote: (n) => `${n} Box(en) liegen komplett außerhalb und werden automatisch entfernt.`,
      confirmApplyBtn: "Bestätigen & Zuschneiden",
      backAdjustBtn: "← Zurück zum Rahmen",
      dismiss: "Schließen",
      toastCropped: (w, h) => `Bild zugeschnitten (${w}×${h}) und Box-Koordinaten exakt aktualisiert.`,
      toastOutsideRemoved: (n, labels) =>
        `${n} komplett außerhalb liegende Box(en) wurden entfernt${labels ? ` (${labels})` : ""}.`,
      toastPartialSummary: (kept, del) =>
        `${kept > 0 ? `${kept} angeschnittene Box(en) angepasst` : ""}${kept > 0 && del > 0 ? " · " : ""}${del > 0 ? `${del} angeschnittene Box(en) gelöscht` : ""}`,
      toastDiskSynced: "Disk-Dateien aktualisiert.",
      toastAppOnly: "Originaldateien auf Disk unverändert (Sync AUS).",
    },
    sidebarUi: {
      unsavedView: "Ungespeicherte Ansicht",
      searchViews: "Ansichten suchen...",
      saveViewBtn: "Aktuelle Filter als Ansicht speichern",
      filterMode: "FILTER",
      visibilityMode: "SICHTBARKEIT",
      filterModeTip: "Verwenden Sie die Steuerelemente unten zum Filtern der Daten",
      visibilityModeTip: "Sichtbarkeit von Feldwerten im Raster umschalten",
      toggleToVisibility: "Zur Sichtbarkeitsansicht wechseln",
      toggleToFilter: "Zum Filtermodus wechseln",
      addGroup: "+ Gruppe hinzufügen",
      sortBy: "Sortieren nach",
      minLabel: "Min",
      maxLabel: "Max",
      minGtMax: "Min darf nicht größer als Max sein",
      maxLtMin: "Max darf nicht kleiner als Min sein",
      resetBtn: "Zurücksetzen",
      noResults: "Keine Ergebnisse",
      loading: "Wird geladen...",
      detectionsWord: "Detektionen",
      labelsWord: "Labels",
      selectLabelsWith: (l, c) => `${l} mit ${c} wählen`,
      excludeLabelsWith: (l, c) => `${l} mit ${c} ausschließen`,
      showSamplesWith: (c) => `Bilder mit ${c} zeigen`,
      omitSamplesWith: (c) => `Bilder mit ${c} ausblenden`,
      showItem: (c) => `${c} einblenden`,
      hideItem: (c) => `${c} ausblenden`,
      clearFieldSel: "Feldauswahl zurücksetzen",
      changeFieldVis: "Feldsichtbarkeit ändern",
      clearGroupFilters: (g) => `Filter für ${g} zurücksetzen`,
      clearGroupVisibility: (g) => `Sichtbarkeit für ${g} zurücksetzen`,
      clearGroupShown: (g) => `Auswahl für ${g} löschen`,
      qpEnabledTitle: "Abfrage-Performance ist aktiv",
      qpEnabledDesc: "Felder mit ⚡ sind in MongoDB indiziert und werden deutlich schneller gefiltert.",
      qpAvailableTitle: "Abfrage-Performance verfügbar!",
      qpAvailableDesc: "Indizieren Sie wichtige Felder für schnelleres Laden und Filtern.",
      qpViewDocs: "Dokumentation öffnen",
      qpGotIt: "Verstanden",
      qpDismiss: "Schließen",
      qpIndexed: "Indiziert",
      qpCompoundIndexed: "Zusammengesetzt indiziert",
      qpSidebarGridOpt: "Seitenleiste und Raster optimiert",
      qpGridOpt: "Raster optimiert",
      qpSidebarOpt: "Seitenleiste optimiert",
      dimPresetTitle: "Bildmaße wählen (Mehrfachauswahl B × H)",
      dimAll: "Alle (Alle Abmessungen)",
      dimReset: "Alle löschen",
      dimensionsMerged: "Bildabmessungen (B × H)",
      dimSearchPlaceholder: "Maße suchen (z. B. 640)...",
      dimSelectedCount: (n) => `${n} Maße gewählt`,
      dimRangeToggle: "Manueller B/H-Bereich",
      widthMinLabel: "B Min",
      widthMaxLabel: "B Max",
      heightMinLabel: "H Min",
      heightMaxLabel: "H Max",
      addStage: "+ Stage",
      vbSubmit: "Übernehmen",
      vbViewDocs: "Dokumentation öffnen",
      vbNone: "Keine",
      stageLabels: {
        Concat: "Weitere Ansicht anhängen",
        Exclude: "Bestimmte Sample-IDs ausschließen",
        ExcludeBy: "Nach Feldwerten ausschließen",
        ExcludeFields: "Felder ausblenden",
        ExcludeFrames: "Video-Frames ausschließen",
        ExcludeGroups: "Gruppen ausschließen",
        ExcludeGroupSlices: "Gruppen-Slices ausblenden",
        ExcludeLabels: "Passende Labels ausschließen",
        Exists: "Nur nicht-leere Felder",
        FilterField: "Samples per Ausdruck filtern",
        FilterKeypoints: "Keypoints filtern",
        FilterLabels: "Boxen/Labels filtern",
        Flatten: "Verschachteltes Feld abflachen",
        GeoNear: "Nach Nähe zu Punkt sortieren",
        GeoWithin: "Innerhalb Polygon filtern",
        GroupBy: "Samples nach Feld gruppieren",
        Limit: "Auf erste N Bilder begrenzen",
        LimitLabels: "Max. Labels pro Bild",
        MapLabels: "Klassennamen umbenennen",
        MapValues: "Feldwerte umbenennen",
        Match: "Samples nach Bedingung filtern",
        MatchFrames: "Video-Frames filtern",
        MatchLabels: "Bilder nach Labels filtern",
        MatchTags: "Nach Tags filtern",
        Mongo: "Direkte MongoDB-Pipeline",
        Select: "Sample-IDs auswählen",
        SelectBy: "Nach Werten wählen & sortieren",
        SelectFields: "Nur gewählte Felder zeigen",
        SelectFrames: "Bestimmte Frames wählen",
        SelectGroupSlices: "Gruppen-Slices behalten",
        SelectGroups: "Bestimmte Gruppen behalten",
        SelectLabels: "Nur passende Labels behalten",
        SetField: "Feldwerte setzen/ändern",
        Shuffle: "Zufällige Reihenfolge",
        Skip: "Erste N Bilder überspringen",
        SortBy: "Nach Feld sortieren",
        SortBySimilarity: "Nach Ähnlichkeit sortieren",
        Take: "N Zufallsbilder ziehen",
        ToClips: "Video-Clips extrahieren",
        ToEvaluationPatches: "Auswertungs-Patches zeigen",
        ToFrames: "Frames einzeln anzeigen",
        ToPatches: "Objekt-Ausschnitte zeigen",
        ToTrajectories: "Objekt-Trajektorien zeigen",
      },
      fvTitle: "Feldsichtbarkeit (Field visibility)",
      fvDocsTooltip: "Dokumentation zur Feldsichtbarkeit öffnen",
      fvTabSelection: "Auswahl",
      fvTabFilterRule: "Filterregel",
      fvShowMetadata: "Feld-Metadaten anzeigen",
      fvIncludeNested: "Verschachtelte Felder einbeziehen",
      fvShowNested: "Verschachtelte Felder anzeigen",
      fvSelectAll: "Alle auswählen",
      fvRulePlaceholder: "Nach Feldern und Attributen suchen...",
      fvHitEnter: "Enter drücken für Suchergebnisse!",
      fvEnterKey: "Enter ↵",
      fvExamplesTitle: "Beispiele:",
      fvExAny: 'In Name, Beschreibung und info.* nach „foo“ suchen',
      fvExName: 'Felder wählen, deren Name „ground_truth“ enthält',
      fvExOwner: 'Felder wählen, deren Owner „foo“ enthält',
      fvExDesc: 'Felder wählen, deren Beschreibung „foo“ enthält',
      fvApply: "Anwenden",
      fvReset: "Zurücksetzen",
      channelsInDataset: (vals) => `Im Datensatz: ${vals.join(", ")} Kanäle`,
      channelsSliderRange: (a, b) => `Limit: ${a} – ${b} Kanäle`,
      channelsAll: "Alle Kanäle",
      channelsLimitMin: "Min. Kanäle",
      channelsLimitMax: "Max. Kanäle",
      channelsLegend: ["1 Grau", "2", "3 RGB", "4 RGBA"],
      bytesTotalRange: (a, b) => `Gesamt: ${a} – ${b}`,
      bytesSelectedRange: (a, b) => `Aktiv: ${a} – ${b}`,
      bytesAllSizes: "Alle Dateigrößen",
      bytesMinInput: "Min (Byte)",
      bytesMaxInput: "Max (Byte)",
      groups: {
        TAGS: "TAGS",
        METADATA: "METADATEN",
        LABELS: "LABELS",
        Labels: "Labels",
        PRIMITIVES: "BASISFELDER",
        OTHER: "SONSTIGES",
      },
      fields: {
        "sample tags": "Sample-Tags",
        "label tags": "Label-Tags",
        "temporal tags": "Zeit-Tags",
        "sample tag": "Sample-Tag",
        "label tag": "Label-Tag",
        "temporal tag": "Zeit-Tag",
        size_bytes: "Dateigröße (Bytes)",
        mime_type: "MIME-Typ",
        width: "Breite (px)",
        height: "Höhe (px)",
        num_channels: "Farbkanäle",
        id: "ID",
        filepath: "Dateipfad",
        created_at: "Erstellt am",
        last_modified_at: "Zuletzt geändert",
        split: "Split",
        disk_label_path: "Disk-Label-Pfad",
        ground_truth: "Ground Truth",
        label: "Klassen-Label",
        confidence: "Konfidenz",
        bounding_box: "Bounding-Box",
        index: "Index",
        attributes: "Attribute",
        tags: "Tags",
        _label_tags: "Label-Tags",
        "ground_truth.detections.label": "Klassen-Label",
        "ground_truth.detections.confidence": "Konfidenz",
        "ground_truth.detections.id": "ID",
        "ground_truth.detections.index": "Index",
        source_dataset: "Quell-Datensatz",
        original_split: "Urspr. Split",
        n_persons: "Personen-Anzahl",
      },
      filterBy: (lbl) => `+ filtern nach ${lbl}`,
      visibilityBy: (lbl) => `+ Sichtbarkeit für ${lbl}`,
      units: {
        sample: "Bild",
        samples: "Bilder",
        group: "Gruppe",
        groups: "Gruppen",
        patch: "Ausschnitt",
        patches: "Ausschnitte",
        frame: "Frame",
        frames: "Frames",
        withSlice: " mit Slice",
      },
    },
    panels: {
      newPanelTitle: "Neues Panel",
      noCategory: "Ohne Kategorie",
      closeTabTitle: "Schließen",
      badgeNew: "NEU",
      badgeAlpha: "ALPHA",
      badgeBeta: "BETA",
      categories: {
        import: "Import",
        curate: "Kuratieren (Curate)",
        analyze: "Analysieren (Analyze)",
        custom: "Benutzerdefiniert",
      },
      items: {
        Samples: "Bilder (Samples)",
        Embeddings: "Embeddings",
        "Similarity Search": "Ähnlichkeitssuche",
        Histograms: "Histogramme",
        Analytics: "Datensatz-Analytik",
        "Model Evaluation": "Modellbewertung",
        Map: "Karte",
      },
    },
    syncModal: {
      badge: "Auto-Sync EIN · Abweichung erkannt",
      enableBadge: "Disk-Sync aktivieren · Richtung wählen",
      title: "App und lokaler Ordner sind nicht synchron",
      enableTitle: "Disk-Sync einschalten & Richtung festlegen",
      desc: "Zwischen diesem Datensatz in FiftyOne und dem lokalen Ordner bestehen Abweichungen:",
      enableDesc: "Wählen Sie den Ordner und legen Sie fest, ob Disk in die App geladen oder App auf die Disk geschrieben wird (zukünftige Änderungen bleiben automatisch synchron):",
      folderLabel: "Lokaler Ordnerpfad",
      formatLabel: "Datensatz-Format",
      browseBtn: "Ordner wählen",
      checking: "Prüfe Ordner, Labels & Klassen...",
      countsLine: (a, d) => `App: ${a} Bilder · Disk: ${d} Bilder`,
      inSyncNote: "Bilder, Labels und Klassen stimmen aktuell überein.",
      diskOnly: "Neue Bilder auf Disk (nicht in App)",
      appOnly: "Bilder in App fehlen auf Disk",
      modifiedLabels: "Geänderte Label-Dateien / Boxen",
      classesDiff: "Abweichende Klassenliste (YAML / COCO JSON)",
      diskClassesLabel: "Klassen auf Disk",
      appClassesLabel: "Klassen in App",
      missingFolderErr: "Der verknüpfte Ordner existiert nicht mehr oder ist ungültig:",
      question: "Welche Version soll übernommen werden? Wenn Sie schließen oder abbrechen, bleibt bzw. wird Sync deaktiviert.",
      btnPull: "Disk in App laden (Disk unverändert lassen & künftig syncen)",
      btnPullSub: "Ändert keine Disk-Dateien; lädt Bilder, Labels & YAML/COCO-Klassen von Disk in App.",
      btnPush: "App-Änderungen auf Disk anwenden (App-Stand behalten & Disk syncen)",
      btnPushSub: "Verschiebt in App gelöschte Bilder in Papierkorb und speichert Boxen & YAML/COCO auf Disk.",
      btnDisable: "Keine Aktion — Sync deaktivieren",
      btnCancelOff: "Abbrechen (Sync bleibt AUS)",
      working: "Synchronisation wird ausgeführt...",
      failedPrefix: "Sync-Fehler:",
    },
    analytics: {
      title: "Datensatz-Analytik",
      field: "Feld",
      refresh: "Aktualisieren",
      analyzing: "Analysiere...",
      backToSamples: "Zurück zu Samples",
      computing: "Berechne Datensatz-Statistiken...",
      totalImages: "Bilder gesamt",
      emptyBg: "leer / Hintergrund",
      totalClasses: "Klassen gesamt",
      activeClasses: "aktiv mit ≥ 1 Box",
      totalBoxes: "Boxen / Labels gesamt",
      avgBoxes: "Ø",
      boxesPerImg: "Boxen / Bild",
      splitRatioTitle: "Train / Val / Test Verhältnis",
      splitsVia: "Split(s)",
      via: "über",
      classBalance: "Klassen-Balance",
      imbalanceSub: "Max. Klassen-Boxen / Min. aktive Klassen-Boxen",
      splitRatioBar: "Split-Anteil (Bilder)",
      images: "Bilder",
      boxes: "Boxen",
      thSplit: "Split",
      thImages: "Bilder",
      thImgShare: "Bild-Anteil",
      thTotalBoxes: "Boxen gesamt",
      thBoxShare: "Box-Anteil",
      thMinImg: "Min / Bild",
      thAvgImg: "Ø / Bild",
      thMaxImg: "Max / Bild",
      thEmpty: "Leer (0 Box)",
      thAction: "Aktion",
      viewBtn: "Anzeigen",
      inspectSplit: "Split prüfen:",
      allSplitsCombined: "Alle Splits kombiniert",
      boxesImgsPerClass: "Boxen & Bilder pro Klasse",
      allSplits: "Alle Splits",
      noClasses: "Keine Klassen-Annotationen gefunden.",
      splitSharePerClass: "Split-Anteil pro Klasse (Boxen)",
      densityTitle: "Verteilung der Boxen pro Bild",
      zeroBox: "0 Box",
      scaleTitle: "Box-Größe (S / M / L) & Auflösungen",
      topResolutions: "Häufigste Bildauflösungen",
      perClassBreakdown: "Aufschlüsselung pro Klasse (Alle Splits + Train / Val / Test)",
      perClassSplit: "Aufschlüsselung pro Klasse — Split",
      minAvgMaxNote: "Min / Ø / Max berechnet über Bilder mit ≥ 1 Box dieser Klasse",
      thClass: "Klasse",
      thImgsPct: "Bilder (%)",
      thBoxesPct: "Boxen (%)",
      thMinAvgMax: "Min / Ø / Max",
      thSamples: "Samples",
      thImgsWithClass: "Bilder mit Klasse",
      thZeroBoxImgs: "0-Box-Bilder",
      thBoxShare2: "Box-Anteil",
      thMinPerImg: "Min / Bild",
      thAvgPerImg: "Ø / Bild",
      thMaxPerImg: "Max / Bild",
      filterBtn: "Filtern",
      dimensionsAndSizesTitle: "Bildabmessungen & Dateigrößen (Train / Val / Test & Gesamt)",
      fileSizeStatsTitle: "Dateigröße der Bilder (Min / Ø / Max / Gesamt)",
      minFileSize: "Min. Größe",
      avgFileSize: "Ø Größe",
      maxFileSize: "Max. Größe",
      totalFileSize: "Gesamtgröße",
      overallAll: "Gesamt (Alle Splits)",
      dimensionsDistTitle: "Bildanzahl nach Abmessung (B × H)",
      thResolution: "Abmessung (B × H)",
      thOverallCount: "Gesamt",
      noDimensionsYet: "Noch keine Bildabmessungen verfügbar.",
      filterResolutionTip: "Raster auf genau diese Bildauflösung filtern",
      showAllDims: (n) => `Alle ${n} Auflösungen anzeigen`,
      showTopDims: "Nur Top 10 anzeigen",
      fileSizeKpiTitle: "Bilddateigröße",
      fileSizeKpiSub: (mn, mx) => `Min: ${mn} · Max: ${mx}`,
      channelStatsTitle: "Farbkanal-Verteilung (Train / Val / Test & Gesamt)",
      thColorChannel: "Farbkanäle",
      channelName: (c) =>
        Number(c) === 1
          ? "1 Kanal (Graustufen)"
          : Number(c) === 3
          ? "3 Kanäle (RGB)"
          : Number(c) === 4
          ? "4 Kanäle (RGBA)"
          : `${c} Kanäle`,
      noChannelsYet: "Noch keine Farbkanal-Daten verfügbar.",
      filterChannelTip: "Raster auf genau diese Farbkanal-Anzahl filtern",
      alerts: {
        unusedTitle: (n) => `${n} ungenutzte Klasse(n) mit 0 Boxen`,
        imbalanceTitle: (r) => `Starkes Klassenungleichgewicht (${r}x Max/Min)`,
        imbalanceDetail: "Die häufigste Klasse hat deutlich mehr Boxen als die seltenste.",
        missingSplitTitle: (sp) => `Fehlende Klasse(n) im Split „${sp}“`,
        emptyTitle: (n, pct) => `${n} Hintergrund- / leere Bilder (${pct}%)`,
        emptyDetail: "Bilder ohne jegliche Annotation.",
        tinyTitle: (n) => `${n} winzige Box(en) (<= 0,5 % Breite/Höhe)`,
        tinyDetail: "Deutet oft auf versehentliche Klick-Boxen oder Artefakte hin.",
      },
    },
    docs: {
      tabTitle: "Dokumentation & Benutzerhandbuch",
      backBtn: "← Zurück zum Arbeitsbereich",
      closeBtn: "Schließen",
      heroTitle: "FiftyOne Lokales Datensatz-Studio — Handbuch",
      heroSubtitle:
        "Alles läuft zu 100 % lokal auf Ihrem Windows-PC. Keine Bilder oder Labels werden hochgeladen. Alle Funktionen sind nach Wichtigkeit geordnet.",
      tocLabel: "Direkt zu:",
      sections: [
        {
          id: "import",
          priority: "Priorität 1 · Basis-Workflow",
          title: "1. Lokale Datensätze laden & sicher mit Disk synchronisieren",
          summary:
            "Laden Sie YOLOv5/v8, COCO, Pascal VOC, Klassifikations-Ordner oder reine Bildordner direkt von der Festplatte – ohne Duplikate oder Upload.",
          bullets: [
            "Öffnen Sie die Startseite (FiftyOne-Logo oder '+ Datensatz') und wählen Sie mit 'Ordner wählen' Ihren Datensatz-Ordner aus.",
            "Die Auto-Erkennung prüft data.yaml, images/train|valid|test, labels/ oder COCO-JSON und zeigt vorab die Anzahl an Bildern und Klassen.",
            "Lassen Sie 'Auto-Sync mit Festplatte' aktiv: Gelöschte Bilder wandern sicher in den Windows-Papierkorb und Box-/YAML-Änderungen werden direkt gespeichert.",
          ],
          tip: "Tipp: Bereits geladene Datensätze erscheinen als Karten unter 'Lokale Datensätze' auf der Startseite.",
          diagram: "import",
        },
        {
          id: "filters",
          priority: "Priorität 2 · Tägliche Prüfung & Stages",
          title: "2. Split-/Klassenfilter, View-Bar-Stages (+ Stage) & Erhaltene Position",
          summary:
            "Wechseln Sie per Klick zwischen All / train / val / test, fügen Sie View-Stages (+ Stage / × / ?) hinzu und behalten Sie nach dem Bearbeiten Filter und Scroll-Position.",
          bullets: [
            "Nutzen Sie die Split-Buttons (Alle, train, val, test) und Klassen-Buttons in der oberen Leiste für sofortiges Filtern.",
            "Über '+ Stage' in der View-Bar lassen sich Pipeline-Schritte wie FilterField, FilterLabels, ExcludeFields, SortBy oder Limit hinzufügen; '?' öffnet diese Dokumentation.",
            "Nach dem Löschen, Zuschneiden oder Bearbeiten eines Bildes bleiben Ihre aktiven Filter und die aktuelle Position erhalten.",
          ],
          tip: "Tipp: Mit 'Filter zurücksetzen' setzen Sie alle Filter jederzeit mit einem Klick zurück.",
          diagram: "filters",
        },
        {
          id: "sidebar",
          priority: "Priorität 3 · Linke Seitenleiste, Regler & ⚡",
          title: "3. Parameter der linken Seitenleiste, Schieberegler & ⚡ Query Performance",
          summary:
            "Alle Steuerelemente links verwalten Filter, Overlays oder schnelle Index-Abfragen – inklusive Schieberegler für Dateigröße (Bytes) und Farbkanäle sowie Mehrfachauswahl für Bildabmessungen.",
          bullets: [
            "FILTER vs SICHTBARKEIT (Augensymbol): FILTER reduziert angezeigte Bilder; SICHTBARKEIT lässt alle Bilder da und blendet nur Boxen/Felder ein oder aus.",
            "Bytes- & Farbkanal-Schieberegler: Unter METADATEN → Dateigröße (Bytes) und Farbkanäle stehen interaktive Schieberegler mit Min/Max-Grenzwerten bereit (auch wenn ⚡ aktiv ist).",
            "Kombinierte Bildabmessungen (B × H): Unter METADATEN → Bildabmessungen (B × H) wählen Sie mehrere B×H-Auflösungen gleichzeitig per Häkchen oder setzen alle mit 'Alle löschen' zurück.",
          ],
          sideItems: [
            { name: "Ungespeicherte Ansicht", desc: "Aktuelle Filter & Sortierung als benannte Ansicht speichern oder umschalten." },
            { name: "⚡ Abfrage-Performance", desc: "Kennzeichnet indizierte Datenbankfelder für maximale Filtergeschwindigkeit." },
            { name: "⚙ Feldsichtbarkeit", desc: "Öffnet den Dialog 'Feldsichtbarkeit' (siehe Abschnitt 4 unten) oder löscht aktive Feld-Häkchen." },
            { name: "TAGS · Sample- / Label-Tags", desc: "Sample-Tags filtern ganze Bilder; Label-Tags filtern gezielt einzelne Bounding-Boxen." },
            { name: "METADATEN · Dateigröße (Bytes)", desc: "Dual-Schieberegler + Min/Max-Byte-Felder (inkl. B/KB/MB-Anzeige) für schnelle Größenfilterung." },
            { name: "METADATEN · MIME-Typ", desc: "Bildformat (z. B. image/jpeg, image/png) zur Formatfilterung." },
            { name: "METADATEN · Bildabmessungen (B × H)", desc: "Kombinierter Breiten-/Höhen-Filter: Mehrfachauswahl per Checkbox, 'Alle löschen' und optional Min/Max-Bereich." },
            { name: "METADATEN · Farbkanäle", desc: "Schieberegler (1–4 Kanäle) + Min/Max-Grenzen & Anzeige erkannter Kanäle (1=Grau, 3=RGB, 4=RGBA)." },
            { name: "LABELS · Ground Truth", desc: "Checkbox schaltet Box-Overlays im Raster an/aus; Aufklappen filtert Klassen & Konfidenz." },
            { name: "LABELS · Klassen-Label", desc: "Filtert Boxen per Name; im Modus-Menü wählen Sie 'Detektionen wählen' oder 'Bilder zeigen'." },
            { name: "BASISFELDER · ID & Dateipfad", desc: "Eindeutige MongoDB-ID und voller Windows-Dateipfad des Bildes." },
            { name: "BASISFELDER · Erstellt / Geändert", desc: "Zeitstempel für Importzeitpunkt und letzte Änderung in FiftyOne." },
            { name: "BASISFELDER · Split", desc: "Datensatz-Teilbereich (train / val / test); Häkchen zeigt den Split-Badge auf Bildern." },
            { name: "BASISFELDER · Disk-Label-Pfad", desc: "Verknüpfte .txt- (YOLO) oder JSON-Labeldatei auf der Festplatte." },
            { name: "+ GRUPPE HINZUFÜGEN", desc: "Eigene einklappbare Feldgruppen in der Seitenleiste anlegen." },
          ],
          tip: "Tipp: Mit 'Zurücksetzen' innerhalb eines Feldes löschen Sie gezielt nur diesen einen Filter.",
          diagram: "sidebar",
        },
        {
          id: "field_visibility",
          priority: "Priorität 4 · Seitenleiste aufräumen",
          title: "4. Feldsichtbarkeit (Field visibility): Auswahl & Filterregel im Detail",
          summary:
            "Steuern Sie über die nicht-destruktive Stage 'ExcludeFields', welche Felder in der linken Seitenleiste und in Karten sichtbar sind – Klick auf das (i)-Symbol im Dialog springt direkt hierher.",
          bullets: [
            "Tab 'Auswahl' (Selection): Deaktivieren Sie optionale Felder (split, source_dataset, reasons, ground_truth usw.), um sie auszublenden – Daten bleiben erhalten. Kernfelder (filepath, id, metadata, tags) bleiben fest sichtbar.",
            "Umschalter oben: 'Feld-Metadaten anzeigen' zeigt Typ (StringField, IntField, Detections, ImageMetadata), Owner & Beschreibung; 'Verschachtelte Felder anzeigen' zeigt Unterfelder wie ground_truth.detections.label; 'Alle auswählen' schaltet alles auf einmal um.",
            "Tab 'Filterregel' (Filter rule): Suche per Syntax + Enter ↵ und anschließend 'Anwenden': foo (durchsucht Name, Beschreibung & info.*), name:ground_truth (nach Feldname), owner:foo (nach Owner), description:foo (nach Beschreibung).",
            "Anwenden vs Zurücksetzen: 'Anwenden' aktiviert die Sichtbarkeit sofort; 'Zurücksetzen' blendet wieder alle Felder ein.",
          ],
          tip: "Tipp: Zusammen mit 'Verschachtelte Felder einbeziehen' lassen sich gezielt nur Unterattribute großer Schemas einblenden.",
          diagram: "field_visibility",
        },
        {
          id: "label_vs_class",
          priority: "Priorität 5 · Wichtiger Unterschied",
          title: "5. Warum unterscheidet sich 'label' links von 'Klasse' oben?",
          summary:
            "Manchmal steht links unter Ground Truth → label nur 'person', während oben in der Klassenleiste (oder YAML) 'person' und '2_Wheeler' stehen:",
          bullets: [
            "Das linke Feld 'label' listet NUR Klassen, die aktuell mindestens 1 echte Bounding-Box in den Bildern besitzen (z. B. 59.612× 'person', 0× '2_Wheeler').",
            "Die obere Leiste 'Klasse' (und '+ Klasse hinzu', Annotate-Dropdown sowie YAML/COCO) zeigt ALLE im Schema definierten Klassen – inklusive Klassen mit 0 Boxen.",
            "Ungenutzte Klassen wie '2_Wheeler' können im Annotate-Modus eingezeichnet, per '- Klasse löschen' entfernt oder via Disk-Sync abgeglichen werden.",
          ],
          tip: "Tipp: Im Dashboard 'Analytik' werden Klassen mit 0 Boxen automatisch unter Warnhinweise gemeldet.",
          diagram: "label_vs_class",
        },
        {
          id: "classes",
          priority: "Priorität 6 · Klassenverwaltung",
          title: "6. Klassen hinzufügen & sicher löschen (+ Klasse hinzu / - Klasse löschen)",
          summary:
            "Verwalten Sie Klassen direkt in der Werkzeugleiste inklusive Aktualisierung von data.yaml / COCO-Kategorien und zwei sicheren Löschmodi.",
          bullets: [
            "'+ Klasse hinzu' ergänzt eine neue Klasse im Schema sowie automatisch in data.yaml / COCO JSON (bei aktivem Sync).",
            "'- Klasse löschen' zeigt zuerst an, wie viele Boxen und Bilder betroffen sind, und fragt nach Modus A oder Modus B:",
            "Modus A (Nur Boxen): Entfernt NUR die Boxen dieser Klasse, behält alle Bilder und passt YOLO-Klassen-IDs automatisch an.",
            "Modus B (Bilder + Labels): Löscht JEDES Bild und jede Label-Datei mit dieser Klasse (bei Sync EIN in den Windows-Papierkorb).",
          ],
          tip: "Tipp: Prüfen Sie vor Modus B immer die angezeigte Bildanzahl in der Vorschau.",
          diagram: "classes",
        },
        {
          id: "viewer",
          priority: "Priorität 7 · Vollbild-Viewer, Box-Grenzen & Zuschneiden",
          title: "7. Vollbild-Viewer, feste Reihenfolge, Box-Grenzen & Zuschneiden (Crop)",
          summary:
            "Jeder Datensatz nutzt eine feste deterministische Standard-Reihenfolge (bleibt bei Neustart, Box-Bearbeitung & Crop stabil) und der Viewer blättert exakt 1 → 2 → 3 → … ohne Sprünge oder Stopp bei Bild 210.",
          bullets: [
            "Schritt 1 — Feste Reihenfolge & lückenloses Weiterblättern: Jedes Bild wird zu 90 % zentriert eingepasst, zeigt 'Bild X / Y' unten links und blättert exakt +1/-1 über den gesamten Datensatz weiter (ohne Stopp bei ~210).",
            "Schritt 2 — Bearbeitungsmodus starten: Klicken Sie rechts oben auf das orange Stift-Symbol oder wechseln Sie zum Tab 'Annotate'.",
            "Schritt 3 — Boxen strikt im Bild zeichnen & verschieben: Neue und verschobene Boxen (sowie Keypoints & Polylinien) bleiben im Canvas und beim Speichern im Backend strikt innerhalb von [0, 1], ohne am Rand gestaucht zu werden.",
            "Schritt 4 — Bild zuschneiden (Crop): Startet im Full-Modus (0, 0, B, H) mit allen 8 sichtbaren Ziehpunkten. Boxen außerhalb verschwinden mit Toast-Meldung; angeschnittene Boxen fragen vorab nach Behalten oder Löschen.",
            "Schritt 5 — Persistente Aktualisierung: Zugeschnittene Bilder, Abmessungen und Boxen aktualisieren sich sofort und bleiben auch nach einem Neustart dank Cache-Busting und no-store-Headern aktuell.",
          ],
          tip: "Tipp: Mit den Pfeiltasten Links/Rechts blättern Sie schnell durch die geöffneten Bilder.",
          diagram: "viewer",
        },
        {
          id: "label_toggle",
          priority: "Priorität 8 · Saubere Bildprüfung & Klassenfarben",
          title: "8. Label-Sichtbarkeit & eigene Farben pro Klasse (EIN / AUS)",
          summary:
            "Blenden Sie Boxen jederzeit rein visuell aus/ein und stellen Sie jede Klasse (z. B. Person, Fahrrad, Motorrad) in einer eigenen, klar unterscheidbaren Farbe dar.",
          bullets: [
            "Klassenfarben ('Klassenfarben: EIN / AUS' in der oberen Leiste): Wenn aktiv, erhält jede Klasse automatisch eine eigene Kontrastfarbe in Raster, Explore und Annotate (inkl. passendem Farbpunkt im Klassenfilter). Per Klick jederzeit deaktivierbar.",
            "Globaler Label-Umschalter ('Labels: EIN / AUS' in der oberen Leiste): Blendet mit einem Klick alle Label-Overlays und Tags im gesamten Raster und Viewer aus oder ein (ohne Löschen).",
            "Einzelbild-Umschalter (Augensymbol im Viewer): Schaltet in Explore und Annotate die Labels temporär nur für das aktuell geöffnete Bild um.",
            "Automatisches Zurücksetzen beim Verlassen: Beim Schließen des Bildes oder Wechsel zum nächsten/vorherigen Bild springt die Sichtbarkeit automatisch auf den globalen Standard zurück.",
          ],
          tip: "Tipp: Mit 'Klassenfarben: EIN' erkennen Sie falsch gelabelte Klassen beim Durchblättern sofort auf einen Blick.",
          diagram: "label_toggle",
        },
        {
          id: "duplicates",
          priority: "Priorität 9 · Duplikat- & Ähnlichkeitssuche",
          title: "9. Duplikat- & Ähnlichkeitssuche (FAST / THINKING / MAX)",
          summary:
            "Durchsucht nur den aktuell gewählten Bereich (z. B. train oder val) bis 50.000+ Bilder, zeigt Gruppen nebeneinander und kehrt mit einem Klick zur vorherigen Ansicht zurück.",
          bullets: [
            "Bereichs-genau & mit SQLite-Cache: Wählen Sie zuerst z. B. train oder einen Filter und klicken Sie auf 'Duplikate'. Signaturen und Embeddings werden lokal zwischengespeichert.",
            "Drei Modi inkl. Zeitprognose vorab: Vergleichen Sie vor dem Start die geschätzte Dauer für FAST (Offline SHA256 + pHash/dHash + Farbe), THINKING (empfohlen, Offline inkl. Flip + Stufe-3 SSIM & OpenCV ORB) und MAX (Deep AI EfficientNet-B0 1280-D + Stufe-3-Prüfung).",
            "MAX Hardware-Diagnose & Auto-Installer: Prüft CPU-Kerne, NVIDIA-GPU/CUDA, PyTorch/TorchVision/OpenCV sowie Modellgewichte (~20,5 MB), nennt fehlende Komponenten und bietet eine Ein-Klick-Installation für Windows & Linux.",
            "Live-Fortschrittsbalken, ETA & Ein-Klick-Zurück: Läuft im Hintergrund ohne Einfrieren mit Fortschritt %, Restzeit (ETA), Abbrechen und Hintergrundmodus. Ein erneuter Klick auf 'Duplikate · Zurück' stellt exakt die vorherige Ansicht wieder her.",
          ],
          tip: "Tipp: Nutzen Sie THINKING für schnelle, hochpräzise Offline-Prüfungen und MAX für stark zugeschnittene oder schwierige Ähnlichkeiten.",
          diagram: "duplicates",
        },
        {
          id: "save_exit",
          priority: "Priorität 10 · Sicheres Speichern & Beenden",
          title: "10. Speichern / Beenden-Button, Auto-Save beim Schließen & Strg+C-Schutz",
          summary:
            "Stellt sicher, dass alle Änderungen in der App-Datenbank und (bei aktivem Sync) auf der Festplatte vollständig gespeichert werden – per Button, beim Schließen des Browsers oder bei Strg+C im Terminal.",
          bullets: [
            "Header-Button 'Speichern / Beenden': Zeigt Sync-Status und geschätzte Dauer vorab; wählen Sie 'Alle Änderungen speichern' (geöffnet bleiben) oder 'Speichern & Programm beenden' (speichert alles und beendet Server + CMD sauber).",
            "Automatisches Speichern beim Schließen des Browser-Tabs: Nach einer kurzen Schutzfrist (normales F5-Neuladen schließt den Server NICHT) werden alle Änderungen automatisch gespeichert (mit Sync auf Disk, sonst nur in der App) und CMD sauber beendet.",
            "Sicherer Strg+C-Abbruch in CMD / PowerShell / Linux: Fängt Strg+C ab, speichert zuerst alle Änderungen mit Fortschrittsbalken und geschätzter Restzeit im Terminal und beendet erst nach Bestätigung.",
            "Präziser Sync-Vergleich ohne Fehlalarme: Vergleicht Labels reihenfolgeunabhängig mit Rundungstoleranz, sodass keine falschen Disk-Konflikte mehr erscheinen.",
          ],
          tip: "Tipp: Nutzen Sie am Ende Ihrer Arbeit 'Speichern & Programm beenden', um den 100 %-Speicherstatus live zu sehen.",
          diagram: "save_exit",
        },
        {
          id: "analytics",
          priority: "Priorität 11 · Qualitätskontrolle",
          title: "11. Analytik: Klassen-Balance, Bildabmessungen & Dateigrößen",
          summary:
            "Prüfen Sie Split-Verhältnisse, Klassenungleichgewicht, Bildanzahl nach Auflösung (B×H) sowie Min/Ø/Max-Dateigröße für train, val, test und gesamt.",
          bullets: [
            "KPI-Karten zeigen Gesamtanzahl Bilder, leere Bilder (%), aktive Klassen, Boxen, Split-Verhältnis und Balance-Faktor.",
            "Die Bereiche Bildabmessungen, Dateigrößen & Farbkanäle zeigen Min / Ø / Max der Dateigrößen sowie genaue Bildzähler je Auflösung (B×H) und je Farbkanalanzahl (1/3/4 Kanäle) pro Split und gesamt.",
            "Ein Klick auf 'Filtern' bei einer Auflösung, einem Farbkanal, Split oder einer Klasse springt direkt zu den passenden Bildern im Raster.",
          ],
          tip: "Tipp: Mit den Split-Tabs in der Analytik vergleichen Sie train, val und test getrennt.",
          diagram: "analytics",
        },
        {
          id: "sync_theme",
          priority: "Priorität 12 · Sync, Panels (+), Sauberer Header & Sprachen",
          title: "12. Zwei-Wege-Sync, Panels-Menü (+), Hell/Dunkel & EN / DE / FA",
          summary:
            "Automatische Erkennung manueller Ordner-Änderungen beim Öffnen, mehrsprachiges Panels-Menü (+ Kuratieren / Analysieren), aufgeräumter Header und EN/DE/FA-Unterstützung.",
          bullets: [
            "Auto-Konfliktprüfung: Bei aktiviertem Sync prüft FiftyOne beim Öffnen auf Ordner- oder Klassen-Abweichungen (YAML/COCO) und lässt Sie Disk → App, App → Disk oder Sync AUS wählen.",
            "Panels-Menü (+): Öffnen Sie Embeddings oder Ähnlichkeitssuche (Kuratieren) sowie Histogramme, Analytik oder Modellbewertung (Analysieren) komplett übersetzt.",
            "Aufgeräumter lokaler Header: Discord-Icon & Explore Enterprise wurden entfernt. Sonne/Mond schalten Hell/Dunkel um; EN | DE | FA übersetzen Oberfläche, Feldsichtbarkeit, View-Bar, Panels und Dokumentation.",
          ],
          tip: "Tipp: Wenn Sie den Konflikt-Dialog schließen ohne eine Richtung zu wählen, wird Sync automatisch deaktiviert.",
          diagram: "sync_theme",
        },
      ],
    },
  },
  fa: {
    dir: "rtl",
    langName: "فارسی",
    header: {
      addDataset: "+ افزودن دیتاست",
      addDatasetTitle: "افزودن یا تغییر دیتاست (صفحه اصلی)",
      docs: "راهنما",
      docsTitle: "باز کردن تب راهنما و مستندات کامل",
      lightMode: "تم روشن",
      darkMode: "تم تاریک",
      selectDataset: "انتخاب دیتاست",
    },
    home: {
      promoBadge: "راهنمای استودیوی محلی",
      promoTitle: "آشنایی سریع با امکانات و راهنمای کامل وب‌سایت",
      promoDesc:
        "یاد بگیرید چطور دیتاست‌های YOLO و COCO را بدون آپلود و به‌صورت محلی باز کنید، فیلترهای Split و کلاس را بدون پریدن به عکس اول استفاده کنید، کلاس اضافه/حذف کنید و آمار دیتاست را ببینید.",
      promoBtn: "مشاهده داکیومنت و آموزش",
      promoPills: [
        "۱۰۰٪ محلی و آفلاین",
        "حذف امن به سطل زباله ویندوز",
        "فارسی / EN / DE",
      ],
      addTitle: "افزودن دیتاست محلی",
      addSubtitle:
        "نوع دیتاست و پوشه آن روی سیستم خودتان را انتخاب کنید تا ساختار بررسی و به‌صورت محلی همگام‌سازی شود.",
      typeLabel: "فرمت دیتاست",
      folderLabel: "مسیر پوشه دیتاست",
      folderPlaceholder: "مثلاً C:\\datasets\\yolo یا /path/to/dataset",
      browseBtn: "انتخاب پوشه",
      checking: "در حال بررسی ساختار پوشه دیتاست...",
      invalidFolder: "ساختار پوشه نامعتبر یا پشتیبانی‌نشده است.",
      detected: "فرمت شناسایی‌شده",
      samplesWord: "تعداد تصویر",
      splitsWord: "بخش‌ها",
      classesWord: "کلاس‌ها",
      nameLabel: "نام دیتاست",
      autoSyncLabel:
        "همگام‌سازی خودکار با هارد (فایل‌های حذف‌شده به Recycle Bin ویندوز می‌روند؛ تغییر باکس‌ها و YAML ذخیره می‌شود)",
      overwriteLabel: "جایگزینی در صورت تکراری بودن نام دیتاست",
      errNoFolder: "لطفاً پوشه دیتاست را انتخاب کنید.",
      errImport: "خطا در افزودن دیتاست.",
      importing: "در حال افزودن...",
      submitBtn: "افزودن و باز کردن دیتاست",
      datasetsTitle: "دیتاست‌های موجود",
      samplesCount: "تصویر",
      syncOn: "همگام‌سازی روشن",
      syncOff: "همگام‌سازی خاموش",
      openBtn: "باز کردن ←",
      modalTitle: "انتخاب پوشه دیتاست",
      close: "بستن",
      up: ".. پوشه بالاتر",
      loading: "در حال بارگذاری...",
      noSubfolders: "زیرپوشه‌ای وجود ندارد",
      filesPreview: "فایل‌های داخل پوشه",
      cancel: "انصراف",
      selectFolder: "انتخاب این پوشه",
      loadingDirs: "در حال خواندن پوشه‌ها...",
    },
    quickBar: {
      split: "بخش",
      all: "همه",
      classLabel: "کلاس",
      allClasses: "همه کلاس‌ها",
      clearFilters: "پاک کردن فیلترها",
      addClass: "+ افزودن کلاس",
      addClassTitle: "افزودن کلاس جدید به دیتاست و فایل data.yaml",
      deleteClass: "- حذف کلاس",
      deleteClassTitle: "حذف کلاس (فقط باکس‌ها یا حذف کامل تصاویر و لیبل‌ها)",
      analytics: "تحلیل و آمار",
      analyticsTitle: "باز کردن داشبورد آمار دیتاست (نسبت Split، کلاس‌ها و نمودارها)",
      syncOn: "Sync: روشن",
      syncOff: "Sync: خاموش",
      syncOnTitle: "همگام‌سازی خودکار روشن است — برای تنظیمات کلیک کنید",
      syncOffTitle: "همگام‌سازی خاموش است — برای اتصال به پوشه هارد کلیک کنید",
      deleteBtn: "حذف",
      deleteBtnCount: "حذف",
      deleteBtnTitle: "ابتدا یک یا چند تصویر را انتخاب کنید",
      deleteSelectedTitle: "حذف تصاویر انتخاب‌شده (در صورت روشن بودن Sync به سطل زباله می‌رود)",
      labelsOn: "لیبل‌ها: روشن",
      labelsOff: "لیبل‌ها: خاموش",
      labelsOnTitle: "لیبل‌ها به صورت کلی نمایش داده می‌شوند — برای مخفی کردن موقت کلیک کنید (هیچ لیبلی حذف نمی‌شود)",
      labelsOffTitle: "لیبل‌ها به صورت کلی مخفی هستند — برای نمایش مجدد کلیک کنید (هیچ لیبلی حذف نشده است)",
      classColorsOn: "رنگ کلاس‌ها: روشن",
      classColorsOff: "رنگ کلاس‌ها: خاموش",
      classColorsOnTitle: "رنگ مجزای کلاس‌ها روشن است — هر کلاس با یک رنگ متفاوت نمایش داده می‌شود (برای حالت تک‌رنگ کلیک کنید)",
      classColorsOffTitle: "رنگ مجزای کلاس‌ها خاموش است — همه کلاس‌ها یک‌رنگ هستند (برای نمایش هر کلاس با رنگ جدا کلیک کنید)",
      findDuplicates: "یافتن تکراری‌ها",
      findDuplicatesTitle: "شناسایی عکس‌های تکراری و مشابه در بخش فعلی",
      dupExitBtn: (n) => `تکراری‌ها (${n}) · بازگشت`,
      dupExitTitle: "برای بازگشت به حالت قبلیِ همین بخش (بدون فیلتر تکراری‌ها) کلیک کنید",
      dupRunningBtn: (p) => `در حال بررسی ${p}%`,
    },
    modal: {
      imageOf: (u, o) => `تصویر ${u} از ${o}`,
      totalOnly: (o) => `کل: ${o}`,
      titleOf: (u, o) => `تصویر ${u} از ${o}`,
      editLabels: "ویرایش باکس‌ها و لیبل‌ها (Annotate)",
      doneEditing: "اتمام ویرایش لیبل‌ها (Explore)",
      cropImage: "برش تصویر (تنظیم دقیق خودکار باکس‌ها)",
      hideLabels: "مخفی کردن موقت لیبل روی این تصویر (با خروج به حالت پیش‌فرض برمی‌گردد)",
      showLabels: "نمایش موقت لیبل روی این تصویر (با خروج به حالت پیش‌فرض برمی‌گردد)",
    },
    duplicates: {
      title: "شناسایی تصاویر تکراری و مشابه",
      subtitle: "دقیقاً روی بخش و فیلتر فعلی اجرا می‌شود و عکس‌های مشابه هر گروه را کنار هم نمایش می‌دهد.",
      scopeCount: (n) => `${n.toLocaleString()} تصویر در بخش فعلی`,
      cachedNote: (n) => `${n.toLocaleString()} مورد کش‌شده`,
      loadingCaps: "در حال بررسی بخش فعلی و سخت‌افزار سیستم...",
      chooseMode: "انتخاب حالت جستجو",
      recommendedBadge: "پیشنهادی",
      readyBadge: "آماده",
      needsDownloadBadge: "نیاز به دانلود مدل",
      needsInstallBadge: "نیاز به نصب",
      modeFastName: "FAST",
      modeFastTag: "سریع · آفلاین",
      modeFastEngine: "موتور ۱ (روش ۱ و ۲: SHA256 + pHash/dHash + رنگ)",
      modeFastDesc: "تکراری‌های دقیق، تغییر سایز، فشرده‌سازی مجدد و تغییرات جزئی نور را با سرعت خیلی بالا پیدا می‌کند.",
      modeThinkingName: "THINKING",
      modeThinkingTag: "متعادل و دقیق · آفلاین",
      modeThinkingEngine: "موتور ۱ + تأیید مرحله ۳ (روش ۱ + ۲ + ۳: Multi-Hash + Flip + SSIM/ORB)",
      modeThinkingDesc: "علاوه بر هش و رنگ، حالت آینه‌ای و تأیید ساختاری SSIM و تطبیق نقاط ORB را روی کاندیدها اعمال می‌کند.",
      modeMaxName: "MAX",
      modeMaxTag: "هوش مصنوعی عمیق · بالاترین دقت",
      modeMaxEngine: "موتور ۲ (روش ۴: امبدینگ EfficientNet-B0 با ۱۲۸۰ بُعد + تأیید مرحله ۳)",
      modeMaxDesc: "برای هر نوع تصویری (حتی کراپ، چرخش جزئی، واترمارک و فریم‌های نزدیک) بیشترین دقت را دارد؛ زمان‌برتر است.",
      estPrefix: "زمان تقریبی:",
      maxPanelTitle: "بررسی وضعیت سیستم و پیش‌نیازهای موتور MAX",
      hwDevice: "سخت‌افزار پردازش",
      hwCpuOnly: "حالت CPU (کارت گرافیک NVIDIA شناسایی نشد — قابل اجرا ولی کندتر از GPU)",
      hwGpuReady: (g) => `شتاب‌دهی GPU (${g})`,
      hwGpuNoCuda: (g) => `کارت گرافیک NVIDIA شناسایی شد (${g}) اما PyTorch نسخه CPU است`,
      hwCores: (c) => `${c} هسته CPU`,
      pkgReady: "نصب است",
      pkgMissing: "نصب نیست",
      weightsReady: "در سیستم ذخیره شده (آماده آفلاین)",
      weightsMissing: (mb) => `هنوز دانلود نشده (حدود ${mb} مگابایت)`,
      whyMaxNotReady: "برای اجرای MAX باید موارد نصب‌نشده بالا آماده شوند.",
      autoInstallBtn: "نصب خودکار پیش‌نیازها و آماده‌سازی MAX",
      autoInstallRunning: "در حال نصب و آماده‌سازی MAX...",
      autoInstallDone: "موتور هوش مصنوعی MAX آماده اجراست!",
      autoInstallRetry: "تلاش مجدد نصب خودکار",
      autoInstallHint: "پکیج‌های موردنیاز را روی ویندوز و لینوکس به‌صورت خودکار نصب و مدل را با مدیریت خطا ذخیره می‌کند.",
      startScanBtn: "شروع شناسایی تکراری‌ها",
      cancelScanBtn: "لغو عملیات",
      minimizeBtn: "ادامه در پس‌زمینه",
      closeBtn: "بستن",
      reScanBtn: "اسکن مجدد / تغییر حالت",
      exitDupBtn: "بازگشت به حالت قبل",
      scanningTitle: "در حال پردازش و شناسایی تصاویر مشابه...",
      processedOf: (d, t) => `${d.toLocaleString()} از ${t.toLocaleString()} تصویر`,
      etaLabel: "زمان تقریبی باقی‌مانده:",
      elapsedLabel: "زمان گذشته:",
      calculating: "در حال محاسبه...",
      zeroDupTitle: "هیچ تصویر تکراری یا مشابهی پیدا نشد",
      zeroDupDesc: (n, m) => `تعداد ${n.toLocaleString()} تصویر در حالت ${m.toUpperCase()} بررسی شد و تمام تصاویر یکتا هستند.`,
      bannerTitle: (dups, groups, extras) =>
        `${dups.toLocaleString()} تصویر مشابه در ${groups.toLocaleString()} گروه شناسایی شد (${extras.toLocaleString()} تصویر اضافی)`,
      resultHint: "تصاویر مشابه هر گروه کنار هم چیده شده‌اند. با کلیک مجدد روی دکمه «یافتن تکراری‌ها» به حالت قبلی همین بخش برمی‌گردید.",
      cancelledMsg: "عملیات توسط کاربر لغو شد.",
      errorPrefix: "خطا:",
      minSamplesMsg: "برای بررسی تکراری‌ها حداقل ۲ تصویر در بخش فعلی لازم است.",
      phases: {
        starting: "آماده‌سازی اسکن...",
        loading_view: "خواندن لیست تصاویر بخش فعلی...",
        extracting_signatures: "خواندن تصاویر و استخراج امضای بصری...",
        exact_matching: "بررسی تکراری‌های دقیق (SHA256)...",
        indexing_candidates: "ایندکس‌گذاری کاندیدهای هش و رنگ...",
        comparing_hashes: "مقایسه هش ادراکی و شباهت رنگی...",
        verifying_pairs: "تأیید مرحله ۳ (ساختار SSIM و نقاط کلیدی ORB)...",
        loading_ai_model: "بارگذاری مدل هوش مصنوعی EfficientNet-B0...",
        extracting_ai_embeddings: "استخراج بردارهای ۱۲۸۰ بُعدی هوش مصنوعی...",
        matching_ai_embeddings: "جستجوی نزدیک‌ترین بردارهای بصری...",
        clustering: "گروه‌بندی تصاویر مشابه...",
        cancelling: "در حال لغو...",
        done: "تکمیل شد",
      },
    },
    crop: {
      btnLabel: "برش تصویر",
      btnTitle: "برش تصویر بدون به‌هم‌ریختگی مختصات باکس‌ها و لیبل‌ها",
      title: "برش تصویر و تنظیم دقیق خودکار لیبل‌ها",
      subtitle: "کادر برش را روی تصویر بکشید یا اعداد پیکسلی را وارد کنید؛ تمام باکس‌های باقی‌مانده دقیقاً سر جای خود می‌مانند.",
      syncOnBadge: "همگام‌سازی دیسک روشن است: تصویر برش‌خورده و فایل لیبل (YOLO/COCO) روی هارد هم ذخیره می‌شوند",
      syncOffBadge: "همگام‌سازی دیسک خاموش است: فایل‌های اصلی روی هارد دست‌نخورده می‌مانند (ذخیره در نسخه اپ)",
      loading: "در حال بارگذاری تصویر و باکس‌ها...",
      xLabel: "شروع X (پیکسل)",
      yLabel: "شروع Y (پیکسل)",
      wLabel: "عرض برش (px)",
      hLabel: "ارتفاع برش (px)",
      fullReset: "انتخاب کل تصویر",
      cancelBtn: "انصراف",
      applyBtn: "اعمال برش",
      applying: "در حال برش تصویر...",
      statusIntact: "کامل در کادر",
      statusPartial: "برش جزئی",
      statusOutside: "کاملاً خارج (حذف)",
      liveSummary: (ow, oh, cw, ch, intact, partial, outside) =>
        `اصلی: ${ow}×${oh} ← برش: ${cw}×${ch} · سالم: ${intact} · برش جزئی: ${partial} · خارج از کادر (حذف خودکار): ${outside}`,
      warnTitle: (n) => `هشدار: این برش باعث می‌شود بخشی از ${n} باکس بریده شود!`,
      warnDesc: "مشخص کنید با این برش، هر باکس نیمه‌بریده پاک شود یا با بخش باقی‌مانده تطبیق داده شده و بماند؟",
      keepAllPartial: "همه نیمه‌بریده‌ها بمانند (تطبیق دقیق با برش)",
      deleteAllPartial: "پاک کردن همه نیمه‌بریده‌ها",
      keepOne: "بماند (تطبیق با برش)",
      deleteOne: "پاک شود",
      remPct: (pct) => `${pct}% داخل کادر برش باقی می‌ماند`,
      outsideAlsoNote: (n) => `توجه: ${n} باکس دیگر کاملاً خارج از کادر برش هستند و پس از برش به‌طور خودکار پاک می‌شوند.`,
      confirmApplyBtn: "تأیید و اعمال برش",
      backAdjustBtn: "بازگشت و تنظیم مجدد کادر →",
      dismiss: "بستن",
      toastCropped: (w, h) => `برش تصویر انجام شد (ابعاد جدید: ${w}×${h}) و مختصات باکس‌ها دقیقاً روی تصویر جدید تنظیم شد.`,
      toastOutsideRemoved: (n, labels) =>
        `اعلان: ${n} باکس که کاملاً خارج از کادر برش بودند پاک شد${labels ? ` (${labels})` : ""}.`,
      toastPartialSummary: (kept, del) =>
        `${kept > 0 ? `${kept} باکس نیمه‌بریده حفظ و با برش تطبیق داده شد` : ""}${kept > 0 && del > 0 ? " · " : ""}${del > 0 ? `${del} باکس نیمه‌بریده پاک شد` : ""}`,
      toastDiskSynced: "تغییرات روی فایل دیسک هم اعمال شد.",
      toastAppOnly: "فایل‌های اصلی روی هارد بدون تغییر ماندند (Sync خاموش).",
    },
    sidebarUi: {
      unsavedView: "نمای ذخیره‌نشده",
      searchViews: "جستجوی نماها...",
      saveViewBtn: "ذخیره فیلترهای فعلی به‌عنوان نما",
      filterMode: "فیلتر",
      visibilityMode: "نمایش",
      filterModeTip: "با کنترل‌های زیر، داده‌ها را فیلتر کنید",
      visibilityModeTip: "با کنترل‌های زیر، نمایش مقادیر فیلدها روی تصاویر را روشن/خاموش کنید",
      toggleToVisibility: "تغییر به حالت نمایش",
      toggleToFilter: "تغییر به حالت فیلتر",
      addGroup: "افزودن گروه +",
      sortBy: "مرتب‌سازی",
      minLabel: "حداقل",
      maxLabel: "حداکثر",
      minGtMax: "مقدار حداقل نمی‌تواند بزرگ‌تر از حداکثر باشد",
      maxLtMin: "مقدار حداکثر نمی‌تواند کوچک‌تر از حداقل باشد",
      resetBtn: "بازنشانی",
      noResults: "موردی یافت نشد",
      loading: "در حال بارگذاری...",
      detectionsWord: "باکس‌ها",
      labelsWord: "لیبل‌ها",
      selectLabelsWith: (l, c) => `انتخاب ${l} دارای ${c}`,
      excludeLabelsWith: (l, c) => `حذف ${l} دارای ${c} از دید`,
      showSamplesWith: (c) => `نمایش عکس‌های دارای ${c}`,
      omitSamplesWith: (c) => `حذف عکس‌های دارای ${c}`,
      showItem: (c) => `نمایش ${c}`,
      hideItem: (c) => `مخفی‌کردن ${c}`,
      clearFieldSel: "پاک کردن انتخاب فیلدها",
      changeFieldVis: "تغییر نمایش فیلدها",
      clearGroupFilters: (g) => `پاک کردن فیلترهای ${g}`,
      clearGroupVisibility: (g) => `پاک کردن نمایش ${g}`,
      clearGroupShown: (g) => `پاک کردن موارد انتخاب‌شده ${g}`,
      qpEnabledTitle: "شتاب‌دهنده جست‌وجو (Query Performance) فعال است",
      qpEnabledDesc: "فیلدهای دارای علامت برق ⚡ در دیتابیس ایندکس شده‌اند و سرعت فیلتر بسیار بالایی دارند.",
      qpAvailableTitle: "شتاب‌دهنده جست‌وجو در دسترس است!",
      qpAvailableDesc: "فیلدهای کلیدی را برای بارگذاری و فیلتر سریع‌تر ایندکس کنید.",
      qpViewDocs: "مشاهده راهنمای این بخش",
      qpGotIt: "متوجه شدم",
      qpDismiss: "بستن",
      qpIndexed: "ایندکس‌شده",
      qpCompoundIndexed: "ایندکس ترکیبی",
      qpSidebarGridOpt: "سایدبار و گالری بهینه شده‌اند",
      qpGridOpt: "گالری بهینه شده است",
      qpSidebarOpt: "سایدبار بهینه شده است",
      dimPresetTitle: "انتخاب چندگانه ابعاد (عرض × ارتفاع)",
      dimAll: "همه (انتخاب همه ابعاد)",
      dimReset: "پاک کردن همه انتخاب‌ها",
      dimensionsMerged: "ابعاد تصویر (عرض × ارتفاع)",
      dimSearchPlaceholder: "جستجوی ابعاد مثلاً 640...",
      dimSelectedCount: (n) => `${n} ابعاد انتخاب‌شده`,
      dimRangeToggle: "بازه دستی عرض / ارتفاع",
      widthMinLabel: "حداقل عرض",
      widthMaxLabel: "حداکثر عرض",
      heightMinLabel: "حداقل ارتفاع",
      heightMaxLabel: "حداکثر ارتفاع",
      addStage: "+ مرحله",
      vbSubmit: "اعمال مرحله",
      vbViewDocs: "مشاهده راهنمای فیلتر و مراحل",
      vbNone: "خالی (None)",
      stageLabels: {
        Concat: "اتصال نمای دیگر",
        Exclude: "حذف شناسه‌های انتخابی",
        ExcludeBy: "حذف بر اساس مقدار فیلد",
        ExcludeFields: "مخفی‌کردن فیلدهای خاص",
        ExcludeFrames: "حذف فریم‌های ویدئو",
        ExcludeGroups: "حذف گروه‌ها",
        ExcludeGroupSlices: "مخفی‌کردن برش‌های گروه",
        ExcludeLabels: "حذف باکس/لیبل‌های همسان",
        Exists: "فقط نمونه‌های دارای این فیلد",
        FilterField: "فیلتر شرطی فیلد",
        FilterKeypoints: "فیلتر نقاط کلیدی",
        FilterLabels: "فیلتر باکس‌ها و لیبل‌ها",
        Flatten: "تک‌سطحی‌کردن فیلد تودرتو",
        GeoNear: "مرتب‌سازی بر اساس فاصله جغرافیایی",
        GeoWithin: "فیلتر داخل محدوده جغرافیایی",
        GroupBy: "گروه‌بندی بر اساس فیلد",
        Limit: "نمایش N تصویر اول",
        LimitLabels: "حداکثر تعداد لیبل در تصویر",
        MapLabels: "تغییر نام کلاس‌های لیبل",
        MapValues: "تغییر و نگاشت مقادیر فیلد",
        Match: "فیلتر تصاویر بر اساس شرط",
        MatchFrames: "فیلتر فریم‌های ویدئو",
        MatchLabels: "تطبیق تصاویر با شرط لیبل",
        MatchTags: "فیلتر بر اساس تگ",
        Mongo: "کوئری مستقیم MongoDB",
        Select: "انتخاب شناسه‌های مشخص",
        SelectBy: "انتخاب و ترتیب بر اساس مقدار",
        SelectFields: "نمایش فقط فیلدهای منتخب",
        SelectFrames: "نگهداری فریم‌های مشخص",
        SelectGroupSlices: "نگهداری برش‌های گروه",
        SelectGroups: "نگهداری گروه‌های منتخب",
        SelectLabels: "نگهداری فقط لیبل‌های همسان",
        SetField: "مقداردهی یا تغییر فیلد",
        Shuffle: "مرتب‌سازی تصادفی تصاویر",
        Skip: "رد کردن N تصویر اول",
        SortBy: "مرتب‌سازی بر اساس فیلد",
        SortBySimilarity: "مرتب‌سازی بر اساس شباهت تصویری",
        Take: "انتخاب تصادفی N تصویر",
        ToClips: "استخراج کلیپ‌های ویدئویی",
        ToEvaluationPatches: "نمایش تکه‌های ارزیابی مدل",
        ToFrames: "تبدیل ویدئو به فریم‌ها",
        ToPatches: "استخراج برش باکس‌ها (Patches)",
        ToTrajectories: "استخراج مسیر حرکت اشیا",
      },
      fvTitle: "نمایش فیلدها (Field visibility)",
      fvDocsTooltip: "باز کردن راهنمای کامل بخش نمایش فیلدها",
      fvTabSelection: "انتخاب دستی (Selection)",
      fvTabFilterRule: "قانون جستجو و فیلتر (Filter rule)",
      fvShowMetadata: "نمایش متادیتا و جزئیات فیلدها",
      fvIncludeNested: "شامل فیلدهای تودرتو (Nested)",
      fvShowNested: "نمایش فیلدهای تودرتو (Nested)",
      fvSelectAll: "انتخاب همه فیلدها",
      fvRulePlaceholder: "جستجو بر اساس نام و ویژگی‌های فیلد...",
      fvHitEnter: "برای دیدن نتایج کلید Enter را بزنید!",
      fvEnterKey: "اینتر ↵",
      fvExamplesTitle: "نمونه دستورات فیلتر:",
      fvExAny: 'جستجوی عبارت "foo" در نام فیلد، توضیحات و تمام کلیدهای info.*',
      fvExName: 'یافتن فیلدهایی که نام آن‌ها شامل "ground_truth" است',
      fvExOwner: 'یافتن فیلدهایی که مالک (owner) آن‌ها شامل "foo" است',
      fvExDesc: 'یافتن فیلدهایی که توضیحات (description) آن‌ها شامل "foo" است',
      fvApply: "اعمال تغییرات",
      fvReset: "بازنشانی",
      channelsInDataset: (vals) => `در دیتاست فعلی: ${vals.join("، ")} کانال`,
      channelsSliderRange: (a, b) => `لیمیت کانال: ${a} تا ${b}`,
      channelsAll: "همه کانال‌ها",
      channelsLimitMin: "حداقل کانال",
      channelsLimitMax: "حداکثر کانال",
      channelsLegend: ["۱ خاکستری", "۲", "۳ RGB", "۴ RGBA"],
      bytesTotalRange: (a, b) => `کل بازه: ${a} تا ${b}`,
      bytesSelectedRange: (a, b) => `بازه فعال: ${a} تا ${b}`,
      bytesAllSizes: "همه حجم‌ها",
      bytesMinInput: "حداقل (بایت)",
      bytesMaxInput: "حداکثر (بایت)",
      groups: {
        TAGS: "تگ‌ها",
        METADATA: "متادیتا",
        LABELS: "لیبل‌ها",
        Labels: "لیبل‌ها",
        PRIMITIVES: "فیلدهای پایه",
        OTHER: "سایر",
      },
      fields: {
        "sample tags": "تگ‌های تصویر",
        "label tags": "تگ‌های لیبل",
        "temporal tags": "تگ‌های زمانی",
        "sample tag": "تگ تصویر",
        "label tag": "تگ لیبل",
        "temporal tag": "تگ زمانی",
        size_bytes: "حجم فایل (بایت)",
        mime_type: "نوع فایل (MIME)",
        width: "عرض (پیکسل)",
        height: "ارتفاع (پیکسل)",
        num_channels: "کانال‌های رنگی",
        id: "شناسه (ID)",
        filepath: "مسیر فایل عکس",
        created_at: "زمان ایجاد",
        last_modified_at: "آخرین تغییر",
        split: "بخش (split)",
        disk_label_path: "مسیر لیبل دیسک",
        ground_truth: "لیبل اصلی (ground_truth)",
        label: "برچسب کلاس (label)",
        confidence: "اطمینان (confidence)",
        bounding_box: "مختصات باکس (bounding_box)",
        index: "شماره اندیس (index)",
        attributes: "ویژگی‌ها (attributes)",
        tags: "تگ‌ها",
        _label_tags: "تگ‌های لیبل",
        "ground_truth.detections.label": "برچسب کلاس (label)",
        "ground_truth.detections.confidence": "اطمینان (confidence)",
        "ground_truth.detections.id": "شناسه باکس (id)",
        "ground_truth.detections.index": "شماره اندیس (index)",
        source_dataset: "دیتاست مبدأ",
        original_split: "بخش اولیه",
        n_persons: "تعداد افراد",
      },
      filterBy: (lbl) => `فیلتر بر اساس ${lbl}`,
      visibilityBy: (lbl) => `تنظیم نمایش ${lbl}`,
      units: {
        sample: "تصویر",
        samples: "تصویر",
        group: "گروه",
        groups: "گروه",
        patch: "برش",
        patches: "برش",
        frame: "فریم",
        frames: "فریم",
        withSlice: " با برش",
      },
    },
    panels: {
      newPanelTitle: "افزودن پنل جدید",
      noCategory: "بدون دسته‌بندی",
      closeTabTitle: "بستن تب",
      badgeNew: "جدید",
      badgeAlpha: "آلفا",
      badgeBeta: "بتا",
      categories: {
        import: "ورود دیتا (Import)",
        curate: "مدیریت و پالایش (Curate)",
        analyze: "تحلیل و بررسی (Analyze)",
        custom: "سفارشی",
      },
      items: {
        Samples: "گالری تصاویر (Samples)",
        Embeddings: "بردارهای ویژگی (Embeddings)",
        "Similarity Search": "جستجوی شباهت (Similarity Search)",
        Histograms: "نمودارها (Histograms)",
        Analytics: "تحلیل و آمار (Analytics)",
        "Model Evaluation": "ارزیابی مدل (Model Evaluation)",
        Map: "نقشه (Map)",
      },
    },
    syncModal: {
      badge: "همگام‌سازی روشن · عدم انطباق با دیسک",
      enableBadge: "روشن‌کردن همگام‌سازی با پوشه هارد",
      title: "برنامه و پوشه دیتاست محلی همگام نیستند",
      enableTitle: "روشن‌کردن Sync و انتخاب جهت همگام‌سازی",
      desc: "بین دیتابیس برنامه و پوشه محلی روی هارد تفاوت‌هایی شناسایی شد:",
      enableDesc: "مسیر پوشه محلی را تأیید کنید و مشخص نمایید کدام سمت مبنا باشد (تغییرات آینده به‌صورت خودکار سینک می‌شوند):",
      folderLabel: "مسیر پوشه دیتاست روی هارد",
      formatLabel: "فرمت دیتاست",
      browseBtn: "انتخاب پوشه",
      checking: "در حال بررسی پوشه، لیبل‌ها و کلاس‌ها...",
      countsLine: (a, d) => `برنامه: ${a} نمونه · هارد: ${d} تصویر`,
      inSyncNote: "در حال حاضر تصاویر، لیبل‌ها و کلاس‌ها کاملاً هماهنگ هستند.",
      diskOnly: "تصاویر جدید روی هارد (نبوده در برنامه)",
      appOnly: "تصاویر داخل برنامه که روی هارد نیستند",
      modifiedLabels: "فایل‌های لیبل / باکس تغییریافته",
      classesDiff: "تفاوت در لیست کلاس‌ها (YAML / COCO JSON)",
      diskClassesLabel: "کلاس‌های هارد",
      appClassesLabel: "کلاس‌های برنامه",
      missingFolderErr: "پوشه متصل روی هارد وجود ندارد یا نامعتبر است:",
      question: "کدام سمت ملاک قرار بگیرد؟ اگر هیچ‌کدام را انتخاب نکنید (بستن یا انصراف)، Sync به‌طور خودکار خاموش می‌شود.",
      btnPull: "بارگذاری دیسک در برنامه (پوشه دیسک مبنا شود و تغییرات بعدی سینک شود)",
      btnPullSub: "فایل‌های دیسک دست نمی‌خورند؛ تصاویر، لیبل‌ها و کلاس‌های YAML/COCO دیسک در برنامه لود می‌شوند.",
      btnPush: "اعمال تغییرات برنامه روی دیسک (برنامه مبنا شود و دیسک سینک شود)",
      btnPushSub: "حذف‌های برنامه به سطل زباله ویندوز می‌روند و باکس‌ها و کلاس‌های YAML/COCO روی دیسک ذخیره می‌شوند.",
      btnDisable: "هیچ‌کدام — Sync خاموش بماند",
      btnCancelOff: "انصراف (Sync خاموش بماند)",
      working: "در حال اعمال همگام‌سازی...",
      failedPrefix: "خطای همگام‌سازی:",
    },
    analytics: {
      title: "تحلیل و آمار دیتاست",
      field: "فیلد",
      refresh: "بروزرسانی",
      analyzing: "در حال تحلیل...",
      backToSamples: "بازگشت به تصاویر",
      computing: "در حال محاسبه آمار دیتاست...",
      totalImages: "کل تصاویر",
      emptyBg: "بدون لیبل / پس‌زمینه",
      totalClasses: "تعداد کلاس‌ها",
      activeClasses: "کلاس فعال (دارای باکس)",
      totalBoxes: "کل باکس‌ها / لیبل‌ها",
      avgBoxes: "میانگین",
      boxesPerImg: "باکس در هر تصویر",
      splitRatioTitle: "نسبت Train / Val / Test",
      splitsVia: "بخش",
      via: "از فیلد",
      classBalance: "نسبت تعادل کلاس‌ها",
      imbalanceSub: "پرتکرارترین کلاس تقسیم بر کم‌تکرارترین کلاس فعال",
      splitRatioBar: "نسبت بخش‌ها (بر اساس تصویر)",
      images: "تصویر",
      boxes: "باکس",
      thSplit: "بخش (Split)",
      thImages: "تصاویر",
      thImgShare: "سهم تصویر",
      thTotalBoxes: "کل باکس‌ها",
      thBoxShare: "سهم باکس",
      thMinImg: "حداقل / عکس",
      thAvgImg: "میانگین / عکس",
      thMaxImg: "حداکثر / عکس",
      thEmpty: "خالی (۰ باکس)",
      thAction: "عملیات",
      viewBtn: "نمایش",
      inspectSplit: "بررسی بخش:",
      allSplitsCombined: "همه بخش‌ها با هم",
      boxesImgsPerClass: "تعداد باکس و تصویر هر کلاس",
      allSplits: "همه بخش‌ها",
      noClasses: "هیچ لیبل کلاسی پیدا نشد.",
      splitSharePerClass: "سهم هر بخش برای هر کلاس (باکس)",
      densityTitle: "توزیع تعداد باکس در هر تصویر",
      zeroBox: "۰ باکس",
      scaleTitle: "ابعاد باکس‌ها (کوچک / متوسط / بزرگ) و رزولوشن‌ها",
      topResolutions: "پرتکرارترین ابعاد تصاویر",
      perClassBreakdown: "جدول کامل کلاس‌ها (کل + Train / Val / Test)",
      perClassSplit: "جزئیات کلاس‌ها — بخش",
      minAvgMaxNote: "حداقل / میانگین / حداکثر روی تصاویری محاسبه شده که حداقل ۱ باکس از آن کلاس دارند",
      thClass: "کلاس",
      thImgsPct: "تصاویر (٪)",
      thBoxesPct: "باکس‌ها (٪)",
      thMinAvgMax: "حداقل / میانگین / حداکثر",
      thSamples: "نمایش",
      thImgsWithClass: "تصاویر دارای کلاس",
      thZeroBoxImgs: "تصاویر بدون کلاس",
      thBoxShare2: "سهم باکس",
      thMinPerImg: "حداقل / عکس",
      thAvgPerImg: "میانگین / عکس",
      thMaxPerImg: "حداکثر / عکس",
      filterBtn: "فیلتر",
      dimensionsAndSizesTitle: "تحلیل ابعاد تصاویر و حجم فایل‌ها (آموزش / ولید / تست و کل)",
      fileSizeStatsTitle: "حجم فایل تصاویر (کمترین / میانگین / بیشترین / کل)",
      minFileSize: "کمترین حجم",
      avgFileSize: "میانگین حجم",
      maxFileSize: "بیشترین حجم",
      totalFileSize: "حجم کل",
      overallAll: "کل دیتاست (همه بخش‌ها)",
      dimensionsDistTitle: "تعداد تصاویر در هر ابعاد (عرض × ارتفاع)",
      thResolution: "ابعاد تصویر (عرض × ارتفاع)",
      thOverallCount: "کل",
      noDimensionsYet: "هنوز ابعاد تصاویر ثبت نشده است.",
      filterResolutionTip: "فیلتر تصاویر گالری با همین ابعاد دقیق",
      showAllDims: (n) => `نمایش همه ${n} ابعاد`,
      showTopDims: "فقط ۱۰ ابعاد اول",
      fileSizeKpiTitle: "حجم تصاویر",
      fileSizeKpiSub: (mn, mx) => `کمترین: ${mn} · بیشترین: ${mx}`,
      channelStatsTitle: "تعداد تصاویر بر اساس کانال رنگی (آموزش / ولید / تست و کل)",
      thColorChannel: "کانال رنگی",
      channelName: (c) =>
        Number(c) === 1
          ? "۱ کانال (سیاه‌وسفید / Grayscale)"
          : Number(c) === 3
          ? "۳ کانال (رنگی / RGB)"
          : Number(c) === 4
          ? "۴ کانال (شفاف / RGBA)"
          : `${c} کانال`,
      noChannelsYet: "هنوز اطلاعات کانال رنگی ثبت نشده است.",
      filterChannelTip: "فیلتر تصاویر گالری با همین تعداد کانال رنگی",
      alerts: {
        unusedTitle: (n) => `${n} کلاس بدون باکس (۰ باکس)`,
        imbalanceTitle: (r) => `نامتعادلی شدید کلاس‌ها (${r}x بیشترین به کمترین)`,
        imbalanceDetail: "تعداد باکس‌های پرتکرارترین کلاس بسیار بیشتر از کم‌تکرارترین کلاس است.",
        missingSplitTitle: (sp) => `نبودِ برخی کلاس‌ها در بخش «${sp}»`,
        emptyTitle: (n, pct) => `${n} تصویر بدون باکس / پس‌زمینه (${pct}%)`,
        emptyDetail: "تصاویری که هیچ لیبل یا باکسی ندارند.",
        tinyTitle: (n) => `${n} باکس بسیار ریز (<= 0.5% عرض یا ارتفاع)`,
        tinyDetail: "ممکن است ناشی از کلیک تصادفی یا خطای لیبل‌گذاری باشد.",
      },
    },
    docs: {
      tabTitle: "داکیومنت و راهنمای کامل",
      backBtn: "بازگشت به محیط کار ←",
      closeBtn: "بستن",
      heroTitle: "راهنمای کامل استودیوی محلی FiftyOne",
      heroSubtitle:
        "تمام عملیات ۱۰۰٪ به‌صورت محلی روی سیستم شما انجام می‌شود و هیچ تصویر یا فایلی به بیرون ارسال نمی‌شود. امکانات زیر به ترتیب از مهم‌ترین بخش‌ها تا ابزارهای تکمیلی توضیح داده شده‌اند.",
      tocLabel: "پرش سریع به بخش:",
      sections: [
        {
          id: "import",
          priority: "اولویت ۱ · شروع و ورود دیتا",
          title: "۱. افزودن دیتاست محلی و همگام‌سازی امن با هارد",
          summary:
            "پوشه دیتاست‌های YOLOv5/v8، COCO، Pascal VOC یا پوشه‌های تصویر را مستقیم از هارد اضافه کنید تا بدون کپی‌کردن فایل‌ها نمایش داده شوند.",
          bullets: [
            "در صفحه اصلی (یا با زدن '+ افزودن دیتاست' در نوار بالا) روی «انتخاب پوشه» کلیک کرده و پوشه دیتاست را انتخاب کنید.",
            "تشخیص خودکار به‌صورت آنی فایل data.yaml، پوشه‌های train/valid/test، پوشه labels یا فایل COCO JSON را بررسی و تعداد نمونه‌ها را پیش‌نمایش می‌دهد.",
            "گزینه «همگام‌سازی خودکار با هارد» باعث می‌شود حذف تصاویر به‌صورت امن به Recycle Bin ویندوز منتقل شود و تغییر لیبل‌ها یا YAML مستقیم روی هارد ذخیره گردد.",
          ],
          tip: "نکته: دیتاست‌هایی که قبلاً اضافه کرده‌اید در کارت‌های «دیتاست‌های موجود» در صفحه اصلی دیده می‌شوند و با یک کلیک باز می‌شوند.",
          diagram: "import",
        },
        {
          id: "filters",
          priority: "اولویت ۲ · مرور، فیلتر سریع و مراحل View Bar",
          title: "۲. فیلتر سریع بخش (Split)، کلاس، نوار مراحل (+ مرحله) و حفظ موقعیت",
          summary:
            "با یک کلیک بین train / val / test و کلاس‌ها جابه‌جا شوید، مراحل فیلتر (+ مرحله، ×، ؟) بسازید و مطمئن باشید با ویرایش یا حذف عکس، نه فیلترها می‌پرند و نه صفحه به عکس اول برمی‌گردد.",
          bullets: [
            "در نوار بالای گالری از دکمه‌های Split (همه، train، val، test) و دکمه‌های Class برای فیلتر سریع استفاده کنید.",
            "روی «+ مرحله» کلیک کنید تا مراحل آماده مانند FilterField، FilterLabels، ExcludeFields، SortBy یا Limit را روی نمایش اعمال کنید؛ دکمه × مراحل را پاک و دکمه ؟ این راهنما را باز می‌کند.",
            "پس از ویرایش باکس، برش یا حذف یک عکس، موقعیت فعلی و فیلترهای فعال شما حفظ می‌شوند تا کارتان بدون وقفه ادامه یابد.",
          ],
          tip: "نکته: با دکمه «پاک کردن فیلترها» می‌توانید تمام فیلترهای فعال را یکجا بردارید.",
          diagram: "filters",
        },
        {
          id: "sidebar",
          priority: "اولویت ۳ · راهنمای کامل نوار کناری، نوارهای لغزنده و برق ⚡",
          title: "۳. توضیح تک‌تک پارامترهای نوار کناری، اسلایدر بایت/کانال رنگی و شتاب‌دهنده برق (⚡)",
          summary:
            "تمام گزینه‌های نوار سمت چپ برای فیلتر دقیق، کنترل نمایش روی عکس‌ها و جست‌وجوی سریع طراحی شده‌اند—شامل نوار لغزنده (اسلایدر) حجم بایت، لیمیت و نوار کانال رنگی و انتخاب چندگانه ابعاد.",
          bullets: [
            "تفاوت فیلتر / نمایش (چشم): در حالت «فیلتر»، تصاویر نامرتبط از گالری حذف می‌شوند؛ در حالت «نمایش»، همه عکس‌ها می‌مانند و فقط باکس‌ها یا تگ‌ها مخفی/نمایان می‌شوند.",
            "نوار بایت (size_bytes) و لیمیت/نوار کانال رنگی (num_channels): حتی وقتی آیکون برق ⚡ روشن است، با بازکردن حجم فایل یا کانال‌های رنگی می‌توانید با نوار لغزنده دوطرفه یا کادرهای حداقل/حداکثر، بازه دقیق دلخواه را تنظیم کنید.",
            "بخش ادغام‌شده ابعاد تصویر (عرض × ارتفاع): زیر متادیتا ← ابعاد تصویر می‌توانید هم‌زمان چندین ابعاد مختلف را تیک بزنید و با دکمه «پاک کردن همه انتخاب‌ها» همه تیک‌ها را یکجا بردارید.",
          ],
          sideItems: [
            { name: "نمای ذخیره‌نشده (Unsaved view)", desc: "فیلترها و مرتب‌سازی فعلی را با نام دلخواه ذخیره کنید یا بین نماهای قبلی جابه‌جا شوید." },
            { name: "⚡ شتاب‌دهنده جست‌وجو (Query Performance)", desc: "مشخص‌کننده فیلدهای ایندکس‌شده (شناسه، مسیر فایل، زمان‌ها، بخش، لیبل اصلی) برای سرعت بالای کوئری روی دیتاست‌های بزرگ." },
            { name: "⚙ تنظیمات نمایش فیلدها (Field visibility)", desc: "پنجره انتخاب و پنهان‌سازی فیلدهای سایدبار را باز می‌کند (توضیح کامل در بخش ۴ همین راهنما)." },
            { name: "تگ‌ها · تگ‌های تصویر و تگ‌های لیبل", desc: "تگ‌های تصویر برای دسته‌بندی کل عکس (مثل بررسی‌شده)؛ تگ‌های لیبل فقط روی باکس‌های خاص می‌خورند." },
            { name: "متادیتا · حجم فایل (size_bytes)", desc: "دارای نوار لغزنده دوطرفه + کادرهای حداقل/حداکثر بایت (با نمایش خودکار KB / MB) برای تنظیم سریع بازه حجم تصاویر." },
            { name: "متادیتا · نوع فایل (mime_type)", desc: "نوع و فرمت فایل تصویر مانند image/jpeg یا image/png برای فیلتر بر اساس پسوند/فرمت." },
            { name: "متادیتا · ابعاد تصویر (عرض × ارتفاع)", desc: "بخش یکپارچه عرض و ارتفاع پیکسلی؛ با امکان تیک‌زدن چندگانه هم‌زمان ابعاد، پاک‌کردن یکجا و تعیین بازه دستی." },
            { name: "متادیتا · کانال‌های رنگی (num_channels)", desc: "نوار لغزنده دوطرفه (۱ تا ۴) + کادرهای حداقل و حداکثر لیمیت کانال رنگی + نمایش کانال موجود (۱=خاکستری، ۳=RGB، ۴=RGBA)." },
            { name: "لیبل‌ها · لیبل اصلی (ground_truth)", desc: "تیک کنار آن باکس‌ها را روی تصاویر نشان می‌دهد یا پنهان می‌کند؛ با باز کردن آن به فیلتر برچسب و اطمینان می‌رسید." },
            { name: "لیبل‌ها · برچسب کلاس (label)", desc: "انتخاب کلاس‌های دارای باکس؛ منوی کشویی اجازه می‌دهد فقط باکس‌های یک کلاس انتخاب شوند یا کل عکس‌های دارای آن کلاس." },
            { name: "فیلدهای پایه · شناسه (id) و مسیر فایل عکس (filepath)", desc: "شناسه یکتای MongoDB و مسیر کامل فایل روی هارد ویندوز (مناسب برای پیدا کردن نام یک فایل مشخص)." },
            { name: "فیلدهای پایه · زمان ایجاد و آخرین تغییر", desc: "تاریخ و ساعت دقیق ورود عکس به دیتابیس و آخرین باری که روی آن ویرایش انجام شده است." },
            { name: "فیلدهای پایه · بخش (split)", desc: "مشخص‌کننده پوشه و دسته نمونه (train / val / test)؛ با تیک زدن آن، برچسب بخش روی کارت‌های گالری نمایش داده می‌شود." },
            { name: "فیلدهای پایه · مسیر لیبل دیسک (disk_label_path)", desc: "مسیر دقیق فایل لیبل متناظر روی هارد (.txt یولو یا JSON کوکو) که در زمان همگام‌سازی آپدیت می‌شود." },
            { name: "+ افزودن گروه (ADD GROUP)", desc: "ساخت گروه سفارشی جدید در سایدبار برای کنار هم چیدن فیلدهای پرکاربرد." },
          ],
          tip: "نکته: دکمه «بازنشانی» داخل هر فیلد، فقط فیلتر همان پارامتر را پاک می‌کند و سایر فیلترها دست‌نخورده می‌مانند.",
          diagram: "sidebar",
        },
        {
          id: "field_visibility",
          priority: "اولویت ۴ · مدیریت و مرتب‌سازی فیلدها",
          title: "۴. راهنمای کامل بخش نمایش فیلدها (Field visibility): انتخاب دستی و قوانین فیلتر",
          summary:
            "با ابزار Field visibility (از آیکون چشم/چرخ‌دنده بالای سایدبار) تعیین کنید کدام فیلدها و زیرفیلدها در نوار کناری و کارت عکس‌ها نمایش داده شوند؛ هیچ داده‌ای از دیتابیس یا هارد پاک نمی‌شود (مرحله ExcludeFields). کلیک روی آیکون (i) بالای آن پنجره مستقیماً شما را به همین بخش می‌آورد.",
          bullets: [
            "تب اول — انتخاب دستی (Selection): تیک هر فیلد دلخواه مثل split، source_dataset، reasons، ground_truth یا disk_label_path را بردارید تا از نمای سایدبار و کارت‌ها مخفی شود. چهار فیلد اصلی سیستم (filepath، id، metadata، tags) برای حفظ عملکرد برنامه همیشه قفل و ثابت باقی می‌مانند.",
            "کلیدهای کنترلی بالا: «نمایش متادیتا و جزئیات فیلدها» نوع هر فیلد (مثل StringField، IntField، Detections، ImageMetadata، ListField، DateTimeField)، توضیحات و مالک را نشان می‌دهد؛ «نمایش فیلدهای تودرتو (Nested)» زیرفیلدها مثل ground_truth.detections.label را باز می‌کند؛ و «انتخاب همه فیلدها» همه تیک‌ها را یکجا می‌زند یا برمی‌دارد.",
            "تب دوم — قانون جستجو و فیلتر (Filter rule): یک شرط در کادر بنویسید، کلید Enter ↵ را بزنید تا فیلدهای همسان لیست شوند و سپس «اعمال تغییرات» را کلیک کنید. ۴ دستور اصلی عبارت‌اند از: foo (جستجو در نام، توضیحات و تمام کلیدهای info.*)، name:ground_truth (فیلتر بر اساس نام فیلد)، owner:foo (بر اساس مالک info.owner)، و description:foo (بر اساس متن توضیحات).",
            "دکمه اعمال (Apply) vs بازنشانی (Reset): «اعمال تغییرات» فیلدهای انتخابی را فوراً روی نمایش اعمال می‌کند و «بازنشانی» مخفی‌سازی را لغو و همه فیلدها را برمی‌گرداند.",
          ],
          tip: "نکته: در تب قانون فیلتر، فعال کردن گزینه «شامل فیلدهای تودرتو» باعث می‌شود جستجو به زیرفیلدهای داخل لیبل و متادیتا هم تعمیم پیدا کند.",
          diagram: "field_visibility",
        },
        {
          id: "label_vs_class",
          priority: "اولویت ۵ · مفهوم کلیدی",
          title: "۵. چرا نوار «برچسب (label)» در سایدبار با نوار «کلاس» در بالا متفاوت است؟",
          summary:
            "ممکن است در سایدبار زیر ground_truth → label فقط یک کلاس (مثلاً person) ببینید، اما در نوار بالای صفحه (کلاس‌ها) و فایل YAML دو کلاس (مثلاً person و 2_Wheeler) نمایش داده شود. علت این تفاوت کاملاً طبیعی است:",
          bullets: [
            "بخش «برچسب کلاس (label)» در سایدبار فقط کلاس‌هایی را نشان می‌دهد که در حال حاضر حداقل یک باکس واقعی در عکس‌های دیتاست دارند (مثلاً ۵۹٬۶۱۲ باکس person و ۰ باکس 2_Wheeler).",
            "اما نوار سریع «کلاس» در بالای گالری (و پنجره افزودن/حذف کلاس و منوی Annotate) لیست کامل کلاس‌های تعریف‌شده در ساختار دیتاست و YAML / COCO JSON را نشان می‌دهد؛ حتی کلاس‌هایی که فعلاً ۰ باکس دارند!",
            "بنابراین اگر کلاسی مثل 2_Wheeler در نوار بالا هست ولی در سایدبار نیست، یعنی هنوز هیچ باکسی با آن نام کشیده نشده است (می‌توانید در Annotate باکس بکشید یا با «- حذف کلاس» آن را پاک کنید یا با دیسک سینک کنید).",
          ],
          tip: "نکته: در داشبورد «تحلیل و آمار» اگر کلاسی بدون باکس (۰ باکس) وجود داشته باشد، به‌صورت خودکار در هشدارهای بالای صفحه نمایش داده می‌شود.",
          diagram: "label_vs_class",
        },
        {
          id: "classes",
          priority: "اولویت ۶ · مدیریت کلاس‌ها",
          title: "۶. افزودن و حذف امن کلاس‌ها (+ افزودن کلاس / - حذف کلاس)",
          summary:
            "مدیریت کامل کلاس‌ها از نوار ابزار بالا همراه با آپدیت خودکار data.yaml و COCO JSON و دو حالت مجزا برای حذف کلاس.",
          bullets: [
            "دکمه «+ افزودن کلاس» کلاس جدید را هم به لیست لیبل‌های برنامه (منوی Annotate) و هم در صورت روشن بودن Sync به فایل data.yaml یا categories کوکو اضافه می‌کند.",
            "دکمه «- حذف کلاس» ابتدا آمار دقیق تعداد باکس‌ها و تصاویر دارای آن کلاس را نشان می‌دهد و دو انتخاب به شما می‌دهد:",
            "حالت اول (فقط حذف باکس‌ها): فقط باکس‌های این کلاس را از لیبل‌ها پاک می‌کند، خود عکس‌ها و سایر کلاس‌ها باقی می‌مانند و ID کلاس‌های YOLO به‌صورت خودکار اصلاح می‌شود.",
            "حالت دوم (حذف کامل عکس و لیبل): هر عکس و فایل لیبلی که شامل این کلاس باشد را حذف می‌کند (در حالت Sync روشن به سطل زباله ویندوز می‌رود).",
          ],
          tip: "نکته: قبل از تأیید حالت دوم، خلاصه تعداد تصاویر و باکس‌های نمایش‌داده‌شده در کادر آبی پنجره حذف کلاس را چک کنید.",
          diagram: "classes",
        },
        {
          id: "viewer",
          priority: "اولویت ۷ · نمایش تمام‌کادر، لیبل‌گذاری دقیق و برش تصویر",
          title: "۷. ترتیب ثابت نمایش، پیمایش پیوسته، نمایش تمام‌کادر، قفل لیبل و برش (Crop)",
          summary:
            "ترتیب نمایش پیش‌فرض دیتاست همیشه ثابت است (با بستن برنامه، ویرایش/افزودن/حذف باکس یا برش عکس به‌هم نمی‌ریزد) و جابه‌جایی بین عکس‌ها دقیقاً ۱ ← ۲ ← ۳ ← … بدون پرش و بدون توقف روی تصویر ۲۱۰ انجام می‌شود:",
          bullets: [
            "گام ۱ — ترتیب ثابت و پیمایش پیوسته بدون توقف: با کلیک روی هر عکس، کل تصویر با مقیاس ۹۰٪ وسط‌چین باز می‌شود و با فلش‌های بعدی/قبلی دقیقاً یکی‌یکی از ابتدای دیتاست تا آخرین عکس (بدون پرش از ۱۵۰ به ۲۱۰ و بدون قطع‌شدن فلش جلو) پیش می‌روید.",
            "گام ۲ — ورود به حالت ویرایش: روی دکمه نارنجی مداد (گوشه بالا سمت راست) بزنید یا در پنل سمت راست به تب Annotate بروید.",
            "گام ۳ — کشیدن و ویرایش باکس‌ها (قفل در مرز تصویر): هنگام رسم، جابه‌جایی (بدون کوچک‌شدن باکس در لبه‌ها) و تغییر اندازه باکس‌ها، نقاط کلیدی و چندضلعی‌ها، مختصات هم در مرورگر و هم هنگام ذخیره در بک‌اند دقیقاً در بازه [0, 1] قفل می‌شوند تا لیبل از تصویر خارج نشود.",
            "گام ۴ — برش تصویر (آیکون برش کنار مداد): کادر برش از ابتدا روی حالت Full (تمام تصویر با هر ۸ دستگیره واضح) باز می‌شود. باکس‌های باقی‌مانده دقیق تنظیم می‌شوند، باکس‌های بیرون کادر با اعلان حذف می‌شوند و برای باکس نیمه‌بریده از شما می‌پرسد بماند یا پاک شود.",
            "گام ۵ — ماندگاری کامل پس از خروج و ورود مجدد: تصویر برش‌خورده، ابعاد و باکس‌ها فوراً تازه‌سازی می‌شوند و با ضدکش ماندگار و هدر no-store پس از ری‌استارت برنامه هم دقیقاً نسخه برش‌خورده نمایش داده می‌شود.",
          ],
          tip: "نکته: در حالت باز بودن تصویر، با کلیدهای جهت‌نمای چپ و راست کیبورد به‌سرعت بین تصاویر حرکت کنید بدون اینکه فیلترها از بین بروند.",
          diagram: "viewer",
        },
        {
          id: "label_toggle",
          priority: "اولویت ۸ · بررسی تمیز تصاویر و رنگ مجزای کلاس‌ها",
          title: "۸. نمایش/مخفی کردن لیبل‌ها و رنگ متفاوت برای هر کلاس (روشن / خاموش)",
          summary:
            "هر زمان خواستید لیبل‌ها را بدون حذف مخفی کنید و هر کلاس (مثلاً انسان، موتور، دوچرخه) را با یک رنگ اختصاصی و متمایز ببینید — هر دو قابلیت با یک کلیک فعال یا غیرفعال می‌شوند.",
          bullets: [
            "رنگ مجزای کلاس‌ها (دکمه «رنگ کلاس‌ها: روشن / خاموش» در نوار بالا): در حالت روشن، هر کلاس به‌طور خودکار یک رنگ کاملاً متمایز و پرکنتراست در گالری، مودال Explore و حالت ویرایش Annotate می‌گیرد و کنار نام هر کلاس در نوار بالا هم نقطه هم‌رنگ آن نمایش داده می‌شود؛ با یک کلیک می‌توانید آن را خاموش کنید تا همه کلاس‌ها یک‌رنگ شوند.",
            "حالت کلی نمایش لیبل (دکمه «لیبل‌ها: روشن / خاموش» در نوار بالا): با یک کلیک نمایش تمام باکس‌ها و تگ‌ها را روی کل تصاویر صفحه خاموش یا روشن می‌کند (هیچ لیبلی حذف نمی‌شود).",
            "حالت انتخاب تصویر (دکمه چشم داخل مودال در Explore و Annotate): هنگام باز بودن یک عکس، با زدن آیکون چشم کنار دکمه برش، لیبل فقط برای همان تصویر به‌صورت موقت مخفی یا ظاهر می‌شود.",
            "بازگشت خودکار به حالت پیش‌فرض: به محض بستن عکس یا رفتن به تصویر بعدی/قبلی، وضعیت موقت آن تصویر خودکار پاک می‌شود و به حالت کلی (پیش‌فرض) برمی‌گردد.",
          ],
          tip: "نکته: با روشن بودن «رنگ کلاس‌ها» در دیتاست‌های چندکلاسه، اشتباهات لیبل‌گذاری (مثلاً برچسب موتور به‌جای دوچرخه) در یک نگاه مشخص می‌شوند.",
          diagram: "label_toggle",
        },
        {
          id: "duplicates",
          priority: "اولویت ۹ · شناسایی تصاویر تکراری و مشابه",
          title: "۹. جستجوگر هوشمند تصاویر تکراری و مشابه (FAST / THINKING / MAX)",
          summary:
            "دقیقاً روی بخش انتخاب‌شده (مثلاً train یا val) تا ۵۰,۰۰۰+ تصویر را بررسی می‌کند، زمان تقریبی را قبل و حین اجرا نشان می‌دهد، گروه‌های مشابه را کنار هم می‌چیند و با یک کلیک به حالت قبل برمی‌گردد.",
          bullets: [
            "محدود به بخش فعلی + کش محلی: ابتدا بخش موردنظر (مثل train) یا فیلتر دلخواه را انتخاب کرده و روی «یافتن تکراری‌ها» بزنید. امضای تصاویر در SQLite کش می‌شود تا بررسی‌های بعدی بسیار سریع‌تر انجام شوند.",
            "سه حالت با پیش‌بینی زمان قبل از شروع: FAST (آفلاین؛ روش ۱ و ۲ شامل SHA256 + pHash/dHash + رنگ)، THINKING (پیشنهادی و آفلاین؛ روش ۱ + ۲ + ۳ با بررسی حالت آینه‌ای و تأیید مرحله ۳ شامل SSIM و OpenCV ORB)، و MAX (موتور ۲ هوش مصنوعی عمیق EfficientNet-B0 با ۱۲۸۰ بُعد + تأیید مرحله ۳).",
            "بررسی سخت‌افزار و نصب خودکار MAX: با انتخاب MAX وضعیت CPU، کارت گرافیک NVIDIA/CUDA، پکیج‌های PyTorch/TorchVision/OpenCV و مدل (~۲۰.۵ مگابایت) نشان داده می‌شود؛ اگر چیزی کم باشد دلیلش اعلام می‌شود و با یک کلیک «نصب خودکار و آماده‌سازی MAX» روی ویندوز و لینوکس با مدیریت خطا و پروکسی نصب می‌گردد.",
            "نوار Processing زنده، ETA و بازگشت با یک کلیک: پردازش در پس‌زمینه بدون هنگ رابط کاربری انجام می‌شود (با درصد، تعداد بررسی‌شده، زمان باقی‌مانده ETA، لغو و ادامه در پس‌زمینه). پس از مشاهده گروه‌های تکراری، کلیک مجدد روی همان دکمه «تکراری‌ها · بازگشت» شما را دقیقاً به نمای عادی قبل برمی‌گرداند.",
          ],
          tip: "نکته: برای کار روزمره حالت THINKING بهترین تعادل سرعت و دقت را دارد؛ برای موارد سخت (کراپ شدید، واترمارک یا چرخش جزئی) از MAX استفاده کنید.",
          diagram: "duplicates",
        },
        {
          id: "save_exit",
          priority: "اولویت ۱۰ · ذخیره مطمئن و خروج امن",
          title: "۱۰. دکمه ذخیره / خروج، ذخیره خودکار هنگام بستن مرورگر و محافظت Ctrl+C در CMD",
          summary:
            "مطمئن شوید تمام تغییرات باکس‌ها، برش‌ها و کلاس‌ها قبل از بستن برنامه به‌طور کامل روی برنامه و (در صورت روشن بودن Sync) روی دیسک ثبت می‌شوند — چه با دکمه ذخیره، چه با بستن تب مرورگر و چه با Ctrl+C در CMD.",
          bullets: [
            "دکمه «ذخیره / خروج» در نوار بالا: وضعیت Sync و زمان تقریبی ذخیره را پیش‌بینی می‌کند و دو گزینه دارد: «ذخیره تمام تغییرات» (باقی ماندن در برنامه) یا «ذخیره و بستن کامل برنامه» (ثبت ۱۰۰٪ تغییرات با نوار پیشرفت و ETA و سپس بستن ایمن وب‌سایت و CMD).",
            "ذخیره خودکار هنگام بستن وب‌سایت: وقتی تب مرورگر را ببندید (بدون تداخل با رفرش F5)، در پس‌زمینه تمام تغییرات را ذخیره می‌کند (اگر Sync روشن باشد روی دیسک + برنامه، وگرنه فقط روی برنامه) و سپس سرور و پنجره CMD به‌صورت تمیز بسته می‌شوند.",
            "محافظت Ctrl+C در CMD / PowerShell / لینوکس: با زدن Ctrl+C برنامه ناگهانی بسته نمی‌شود؛ ابتدا نوار پیشرفت زنده همراه با زمان تقریبی باقی‌مانده (ETA) نمایش داده می‌شود و پس از ثبت موفق تغییرات و پیام موفقیت‌آمیز، برنامه به‌صورت امن بسته می‌شود.",
            "مقایسه هوشمند و بدون خطای کاذب Sync: هنگام باز کردن دیتاست، مقایسه لیبل‌های دیسک و برنامه مستقل از ترتیب باکس‌ها و خطای رندشدن ۶ رقم اعشار YOLO انجام می‌شود تا دیگر هشدار تفاوتِ اشتباه نمایش داده نشود.",
          ],
          tip: "نکته: در پایان کار، دکمه «ذخیره و بستن کامل برنامه» بهترین راه برای اطمینان ۱۰۰ درصدی از ثبت تمام تغییرات پیش از خروج است.",
          diagram: "save_exit",
        },
        {
          id: "analytics",
          priority: "اولویت ۱۱ · کنترل کیفیت دیتاست",
          title: "۱۱. داشبورد تحلیل و آمار: کلاس‌ها، ابعاد تصاویر و حجم فایل‌ها (Min / Avg / Max)",
          summary:
            "نمای جامع از سلامت دیتاست شامل نسبت train/val/test، تعادل کلاس‌ها، تعداد تصاویر به تفکیک ابعاد (عرض × ارتفاع) و کمترین/میانگین/بیشترین حجم تصاویر در هر بخش و کل.",
          bullets: [
            "کارت‌های بالای صفحه آمار کل تصاویر، درصد تصاویر خالی، کلاس‌های فعال، کل باکس‌ها و نسبت عدم تعادل کلاس‌ها را نمایش می‌دهند.",
            "بخش‌های «ابعاد، حجم و کانال‌های رنگی تصاویر» تعداد عکس‌ها در هر ابعاد (مثلاً 416×416 یا 640×640)، تعداد تصاویر هر کانال رنگی (۱، ۳ یا ۴ کانال) و کمترین، میانگین، بیشترین و مجموع حجم فایل‌ها را به‌صورت کلی و جداگانه برای train / val / test گزارش می‌دهند.",
            "با زدن دکمه «فیلتر» روبه‌روی هر ابعاد، کانال رنگی، بخش یا کلاس، مستقیم به همان تصاویر در گالری با فیلتر فعال منتقل می‌شوید.",
          ],
          tip: "نکته: در بخش «بررسی بخش» می‌توانید نمودارها، ابعاد، کانال‌های رنگی و حجم فایل‌ها را در train، val و test جداگانه مقایسه کنید.",
          diagram: "analytics",
        },
        {
          id: "sync_theme",
          priority: "اولویت ۱۲ · همگام‌سازی، منوی پنل‌ها (+)، ظاهر و زبان‌ها",
          title: "۱۲. همگام‌سازی دوطرفه، منوی پنل‌ها (+)، تم روشن/تاریک و پشتیبانی کامل ۳ زبان",
          summary:
            "تشخیص خودکار مغایرت پوشه هنگام باز کردن دیتاست، ترجمه منوی پنل‌ها (+ Curate / Analyze)، هدر تمیز محلی (بدون دیسکورد و Explore Enterprise) و پشتیبانی سه‌زبانه در تمام بخش‌ها.",
          bullets: [
            "تشخیص خودکار تغییرات هارد: هر بار که دیتاست با Sync روشن باز شود، تغییرات پوشه (عکس، لیبل و کلاس‌های YAML/COCO) بررسی شده و از شما می‌پرسد دیسک در برنامه لود شود، برنامه روی دیسک اعمال شود یا Sync خاموش گردد.",
            "منوی پنل‌ها (+): بخش‌های Curate (بردارهای ویژگی Embeddings و جستجوی شباهت) و Analyze (نمودارها Histograms، تحلیل و آمار Analytics و ارزیابی مدل Model Evaluation) همراه با تب‌های آن‌ها کاملاً به فارسی، انگلیسی و آلمانی ترجمه شده‌اند.",
            "هدر پاک‌سازی‌شده + زبان و تم: آیکون Discord و دکمه Explore Enterprise برای کار کاملاً محلی حذف شده‌اند؛ از خورشید/ماه برای تم روشن/تاریک و از EN | DE | FA برای تغییر زبان کل برنامه شامل Field visibility، View Bar و داکیومنت استفاده کنید.",
          ],
          tip: "نکته: اگر در پنجره هشدار تغییر پوشه هیچ‌یک از دو جهت سینک را انتخاب نکنید و آن را ببندید، Sync به‌طور خودکار غیرفعال می‌شود.",
          diagram: "sync_theme",
        },
      ],
    },
  },
};

export function getTranslations(lang) {
  return I18N[lang] || I18N.en;
}

export function FoLangSwitcher({ compact = false }) {
  const [lang, changeLang] = useFoLang();
  return h(
    "div",
    {
      className: "fo-lang-switcher",
      "data-cy": "fo-lang-switcher",
      title: "Switch language: English / Deutsch / فارسی",
      style: compact ? { margin: 0 } : undefined,
    },
    [
      { id: "en", label: "EN" },
      { id: "de", label: "DE" },
      { id: "fa", label: "FA" },
    ].map((item) =>
      h(
        "button",
        {
          key: item.id,
          type: "button",
          "data-cy": `lang-btn-${item.id}`,
          className: `fo-lang-btn${lang === item.id ? " is-active" : ""}`,
          onClick: () => changeLang(item.id),
        },
        item.label
      )
    )
  );
}

export function FoDocsHeaderButton() {
  const [lang] = useFoLang();
  const [open, setOpen] = useState(false);
  const t = getTranslations(lang);

  useEffect(() => {
    const onState = (e) => setOpen(Boolean(e?.detail?.open));
    window.addEventListener("fo-docs-state", onState);
    return () => window.removeEventListener("fo-docs-state", onState);
  }, []);

  return h(
    "button",
    {
      type: "button",
      "data-cy": "header-docs-btn",
      title: t.header.docsTitle,
      className: `fo-docs-nav-btn${open ? " is-active" : ""}`,
      onClick: toggleFoDocs,
    },
    h(
      "svg",
      { width: 15, height: 15, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true" },
      h("path", {
        d: "M21 21h-8V6a3 3 0 0 1 3-3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1zm-10 0H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a3 3 0 0 1 3 3v15zm0 0h2v2h-2v-2z",
      })
    ),
    h("span", null, t.header.docs)
  );
}

function renderDocDiagram(type, p, lang) {
  const isRtl = lang === "fa";
  const lbl = {
    en: {
      folder: "Local Folder",
      studio: "FiftyOne Local",
      bin1: "Recycle Bin",
      bin2: "(Windows)",
      safe: "Safe Delete",
      kept: "Filters & scroll position kept!",
      delClass: "- Delete Class",
      optA: "A: Remove Boxes Only",
      optADesc: "Images & other boxes stay",
      optAPill: "YOLO IDs remapped",
      optB: "B: Delete Images + Labels",
      optBDesc: "Moved to Recycle Bin",
      optBPill: "img + .txt → Recycle Bin",
      viewerTitle: "Modal Image Viewer",
      badge: "Image 12 / 350",
      boxEdit: "Edit / Draw Boxes",
      kpi1: "16,644 Imgs",
      kpi2: "2 Classes",
      kpi3: "1.4x Balance",
      chart: "Split & Class Charts",
      sync: "Sync: ON ⇄ Disk",
      theme: "Light / Dark Theme",
      langs: "EN · DE · FA Languages",
      sbC1: "Saved views & Filter / Visibility",
      sbC2: "Sample & Label Tags filter",
      sbC3: "Image size, resolution & RGB",
      sbC4: "Toggle & inspect label boxes",
      sbC5: "split, filepath & disk .txt link",
      sbC6: "Add custom field group",
      lvcLeftTitle: "Sidebar → ground_truth → label",
      lvcLeftSub: "Shows ONLY boxes drawn on images",
      lvcLeftPill: "person (59,612 boxes)",
      lvcRightTitle: "Top Bar Class & data.yaml",
      lvcRightSub: "Shows ALL schema classes (even 0 boxes)",
      lvcRightPill1: "person",
      lvcRightPill2: "2_Wheeler (0 boxes)",
      fvHead: "Field Visibility (ExcludeFields)",
      fvTab1: "Selection",
      fvTab2: "Filter rule",
      fvToggle1: "✓ Metadata / Nested / Select all",
      fvToggle2: "Core fields locked · ✓ Save view",
      fvRule1: "foo  ·  name:ground_truth",
      fvRule2: "owner:foo  ·  description:foo",
      ltGlobal: "Global: Labels ON / OFF",
      ltGlobalSub: "Hides/shows boxes across entire grid",
      ltModal: "Modal Eye Button (Temp)",
      ltModalSub: "Resets to default on exit",
      ltSafe: "Visual only — 0 labels deleted",
      dupTitle: "Duplicate Finder (Active Section)",
      dupFast: "FAST · Offline",
      dupThink: "THINKING · +SSIM/ORB",
      dupMax: "MAX · Deep AI",
      dupProg: "Progress 68% · Live ETA · Cancel",
      dupExit: "Grouped Results ⇄ 1-Click Exit",
      seTitle: "Safe Save & Shutdown Protection",
      seBtn: "Save / Exit Button",
      seTab: "Browser Close Auto-Save",
      seCmd: "CMD Ctrl+C Progress + ETA",
      seOk: "Sync ON → App + Disk  |  Sync OFF → App Only",
    },
    de: {
      folder: "Lokaler Ordner",
      studio: "FiftyOne Lokal",
      bin1: "Papierkorb",
      bin2: "(Windows)",
      safe: "Sicher löschen",
      kept: "Filter & Position bleiben!",
      delClass: "- Klasse löschen",
      optA: "A: Nur Boxen entfernen",
      optADesc: "Bilder & andere Labels bleiben",
      optAPill: "YOLO-IDs aktualisiert",
      optB: "B: Bilder + Labels löschen",
      optBDesc: "In den Papierkorb",
      optBPill: "Bild + .txt → Papierkorb",
      viewerTitle: "Bildbetrachter",
      badge: "Bild 12 / 350",
      boxEdit: "Boxen bearbeiten",
      kpi1: "16.644 Bilder",
      kpi2: "2 Klassen",
      kpi3: "1.4x Balance",
      chart: "Split- & Klassen-Diagramme",
      sync: "Sync: EIN ⇄ Disk",
      theme: "Hell / Dunkel Modus",
      langs: "EN · DE · FA Sprachen",
      sbC1: "Ansichten & Filter / Sichtbarkeit",
      sbC2: "Sample- & Label-Tags",
      sbC3: "Dateigröße, Maße & Kanäle",
      sbC4: "Box-Overlay & Klassenstatistik",
      sbC5: "split, Pfad & Disk-.txt-Link",
      sbC6: "Eigene Feldgruppe anlegen",
      lvcLeftTitle: "Links → ground_truth → label",
      lvcLeftSub: "Nur Klassen mit vorhandenen Boxen",
      lvcLeftPill: "person (59.612 Boxen)",
      lvcRightTitle: "Oben: Klasse & data.yaml",
      lvcRightSub: "Alle Schema-Klassen (auch 0 Boxen)",
      lvcRightPill1: "person",
      lvcRightPill2: "2_Wheeler (0 Boxen)",
      fvHead: "Feldsichtbarkeit (ExcludeFields)",
      fvTab1: "Auswahl",
      fvTab2: "Filterregel",
      fvToggle1: "✓ Metadaten / Nested / Alle",
      fvToggle2: "Kernfelder fixiert · Übernehmen",
      fvRule1: "foo  ·  name:ground_truth",
      fvRule2: "owner:foo  ·  description:foo",
      ltGlobal: "Global: Labels EIN / AUS",
      ltGlobalSub: "Steuert alle Boxen im Raster",
      ltModal: "Viewer-Auge (Temporär)",
      ltModalSub: "Reset beim Schließen",
      ltSafe: "Rein visuell — 0 Labels gelöscht",
      dupTitle: "Duplikat-Suche (Aktiver Bereich)",
      dupFast: "FAST · Offline",
      dupThink: "THINKING · +SSIM/ORB",
      dupMax: "MAX · Deep AI",
      dupProg: "Fortschritt 68% · ETA · Abbrechen",
      dupExit: "Gruppen nebeneinander ⇄ 1-Klick Zurück",
      seTitle: "Sicheres Speichern & Beenden",
      seBtn: "Speichern / Beenden",
      seTab: "Auto-Save beim Tab-Schließen",
      seCmd: "CMD Strg+C Fortschritt + ETA",
      seOk: "Sync EIN → App + Disk  |  Sync AUS → Nur App",
    },
    fa: {
      folder: "پوشه محلی هارد",
      studio: "محیط FiftyOne",
      bin1: "سطل زباله",
      bin2: "ویندوز",
      safe: "حذف امن و قابل بازگشت",
      kept: "فیلتر و موقعیت تصویر حفظ می‌شود!",
      delClass: "- حذف کلاس",
      optA: "الف: فقط حذف باکس‌ها",
      optADesc: "عکس و سایر باکس‌ها می‌مانند",
      optAPill: "اصلاح خودکار ID کلاس‌ها",
      optB: "ب: حذف عکس + لیبل",
      optBDesc: "انتقال به سطل زباله ویندوز",
      optBPill: "انتقال عکس و .txt به زباله",
      viewerTitle: "نمای بازشده تصویر",
      badge: "تصویر ۱۲ از ۳۵۰",
      boxEdit: "ویرایش باکس‌ها",
      kpi1: "۱۶٬۶۴۴ عکس",
      kpi2: "۲ کلاس",
      kpi3: "تعادل ۱.۴x",
      chart: "نمودارهای کلاس و بخش‌ها",
      sync: "همگام‌سازی دوطرفه ⇄ هارد",
      theme: "تم روشن / تم تاریک",
      langs: "پشتیبانی سه‌زبانه: فارسی · EN · DE",
      sbC1: "نماهای ذخیره و حالت فیلتر/نمایش",
      sbC2: "فیلتر تگ عکس و تگ باکس‌ها",
      sbC3: "حجم فایل، ابعاد و کانال رنگی",
      sbC4: "روشن/خاموش باکس‌ها و آمار کلاس",
      sbC5: "بخش (split)، مسیر عکس و فایل لیبل",
      sbC6: "افزودن گروه سفارشی جدید",
      lvcLeftTitle: "سایدبار ← ground_truth ← label",
      lvcLeftSub: "فقط کلاس‌های دارای باکس روی عکس‌ها",
      lvcLeftPill: "person (۵۹٬۶۱۲ باکس)",
      lvcRightTitle: "نوار بالا: کلاس و data.yaml",
      lvcRightSub: "کل کلاس‌های اسکیما (حتی با ۰ باکس)",
      lvcRightPill1: "person",
      lvcRightPill2: "2_Wheeler (۰ باکس)",
      fvHead: "نمایش فیلدها (Field visibility)",
      fvTab1: "انتخاب دستی",
      fvTab2: "قانون فیلتر",
      fvToggle1: "✓ متادیتا / تودرتو / انتخاب همه",
      fvToggle2: "فیلدهای پایه ثابت · دکمه اعمال",
      fvRule1: "foo  ·  name:ground_truth",
      fvRule2: "owner:foo  ·  description:foo",
      ltGlobal: "حالت کلی: لیبل روشن / خاموش",
      ltGlobalSub: "نمایش یا مخفی‌سازی کل صفحه",
      ltModal: "دکمه چشم مودال (موقت)",
      ltModalSub: "بازگشت به پیش‌فرض با خروج",
      ltSafe: "صرفاً نمایشی — بدون حذف هیچ لیبلی",
      dupTitle: "جستجوی تکراری‌ها (روی بخش فعلی)",
      dupFast: "FAST · سریع",
      dupThink: "THINKING · متعادل",
      dupMax: "MAX · هوش مصنوعی",
      dupProg: "پیشرفت ۶۸٪ · زمان تقریبی · لغو",
      dupExit: "نمایش گروهی ⇄ بازگشت با ۱ کلیک",
      seTitle: "ذخیره مطمئن و محافظت هنگام خروج",
      seBtn: "دکمه ذخیره / خروج",
      seTab: "ذخیره خودکار بستن مرورگر",
      seCmd: "نوار پیشرفت Ctrl+C در CMD",
      seOk: "Sync روشن ← برنامه + دیسک  |  خاموش ← فقط برنامه",
    },
  }[lang] || {};

  const fontFam = isRtl ? "Tahoma, Segoe UI, sans-serif" : "inherit";
  const boxProps = {
    viewBox: "0 0 420 192",
    style: {
      width: "100%",
      height: "auto",
      display: "block",
      direction: "ltr",
      borderRadius: 10,
      background: p.svgBg,
      border: `1px solid ${p.border}`,
      fontFamily: fontFam,
    },
  };

  const tRtl = (props, content) =>
    h(
      "text",
      {
        ...props,
        style: isRtl
          ? { direction: "rtl", unicodeBidi: "plaintext", ...(props.style || {}) }
          : { direction: "ltr", ...(props.style || {}) },
      },
      content
    );

  const tLtr = (props, content) =>
    h(
      "text",
      {
        ...props,
        style: { direction: "ltr", unicodeBidi: "embed", ...(props.style || {}) },
      },
      content
    );

  if (type === "import") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 28, width: 122, height: 132, rx: 9, fill: p.svgBox, stroke: p.blueBorder, strokeWidth: 1.5 }),
      tRtl({ x: 75, y: 58, textAnchor: "middle", fill: p.blueText, fontSize: 11.5, fontWeight: 700 }, lbl.folder),
      h("rect", { x: 25, y: 74, width: 100, height: 22, rx: 5, fill: p.blueBg }),
      tLtr({ x: 75, y: 89, textAnchor: "middle", fill: p.text, fontSize: 10, fontWeight: 700 }, "data.yaml"),
      h("rect", { x: 25, y: 104, width: 100, height: 22, rx: 5, fill: p.cardAlt, stroke: p.border }),
      tLtr({ x: 75, y: 119, textAnchor: "middle", fill: p.textMuted, fontSize: 9.5, fontWeight: 600 }, "images / labels"),
      h("path", { d: "M141 84 L167 84 M160 78 L167 84 L160 90 M167 100 L141 100 M148 94 L141 100 L148 106", stroke: p.accent, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" }),
      h("rect", { x: 171, y: 28, width: 114, height: 132, rx: 9, fill: p.svgBox, stroke: p.accentBorder, strokeWidth: 1.5 }),
      tRtl({ x: 228, y: 58, textAnchor: "middle", fill: p.accentText, fontSize: 11.5, fontWeight: 700 }, lbl.studio),
      h("rect", { x: 185, y: 74, width: 38, height: 26, rx: 5, fill: p.accentBg, stroke: p.accentBorder }),
      h("rect", { x: 231, y: 74, width: 38, height: 26, rx: 5, fill: p.blueBg, stroke: p.blueBorder }),
      h("rect", { x: 183, y: 112, width: 90, height: 22, rx: 5, fill: p.greenBg }),
      tLtr({ x: 228, y: 127, textAnchor: "middle", fill: p.greenText, fontSize: 9.5, fontWeight: 700 }, "Auto-Sync ON"),
      h("path", { d: "M289 92 L313 92 M306 86 L313 92 L306 98", stroke: p.green, strokeWidth: 2.2, fill: "none", strokeLinecap: "round" }),
      h("rect", { x: 317, y: 38, width: 90, height: 112, rx: 9, fill: p.svgBox, stroke: p.greenBorder, strokeWidth: 1.5 }),
      tRtl({ x: 362, y: 74, textAnchor: "middle", fill: p.greenText, fontSize: 11, fontWeight: 700 }, lbl.bin1),
      tRtl({ x: 362, y: 92, textAnchor: "middle", fill: p.greenText, fontSize: 10.5, fontWeight: 700 }, lbl.bin2),
      tRtl({ x: 362, y: 122, textAnchor: "middle", fill: p.textSubtle, fontSize: 8.5, fontWeight: 600 }, lbl.safe)
    );
  }

  if (type === "filters") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 14, width: 392, height: 64, rx: 9, fill: p.svgBox, stroke: p.border }),
      h("rect", { x: 24, y: 24, width: 52, height: 20, rx: 5, fill: p.accentBg, stroke: p.accentBorder }),
      tLtr({ x: 50, y: 38, textAnchor: "middle", fill: p.accentText, fontSize: 9.5, fontWeight: 700 }, "test"),
      h("rect", { x: 84, y: 24, width: 74, height: 20, rx: 5, fill: p.cardAlt, stroke: p.border }),
      tLtr({ x: 121, y: 38, textAnchor: "middle", fill: p.textMuted, fontSize: 9.5 }, "train / val"),
      h("rect", { x: 170, y: 24, width: 68, height: 20, rx: 5, fill: p.blueBg, stroke: p.blueBorder }),
      tLtr({ x: 204, y: 38, textAnchor: "middle", fill: p.blueText, fontSize: 9.5, fontWeight: 700 }, "person"),
      h("rect", { x: 246, y: 24, width: 82, height: 20, rx: 5, fill: p.cardAlt, stroke: p.border }),
      tLtr({ x: 287, y: 38, textAnchor: "middle", fill: p.textMuted, fontSize: 9.5 }, "2_Wheeler"),
      tRtl(
        { x: 210, y: 66, textAnchor: "middle", fill: p.greenText, fontSize: 10.5, fontWeight: 700 },
        isRtl ? `${lbl.kept} ✓` : `✓ ${lbl.kept}`
      ),
      [0, 1, 2, 3].map((i) =>
        h(
          "g",
          { key: i },
          h("rect", {
            x: 16 + i * 99,
            y: 92,
            width: 90,
            height: 82,
            rx: 8,
            fill: p.svgBox,
            stroke: i === 1 ? p.accent : p.border,
            strokeWidth: i === 1 ? 2 : 1,
          }),
          h("rect", { x: 28 + i * 99, y: 112, width: 34, height: 44, rx: 3, fill: "none", stroke: p.blue, strokeWidth: 1.7 }),
          h("rect", { x: 26 + i * 99, y: 101, width: 32, height: 12, rx: 2, fill: p.blue }),
          tLtr({ x: 42 + i * 99, y: 110, textAnchor: "middle", fill: "#fff", fontSize: 7.5, fontWeight: 700 }, "person"),
          i === 1 && h("circle", { cx: 88 + i * 99, cy: 108, r: 7.5, fill: p.accent }),
          i === 1 && tLtr({ x: 88 + i * 99, y: 111.5, textAnchor: "middle", fill: "#fff", fontSize: 9, fontWeight: 700 }, "★")
        )
      )
    );
  }

  if (type === "sidebar") {
    const items = [
      { y: 14, hgt: 34, title: "Unsaved view · FILTER ⚡ ⚙", desc: lbl.sbC1, col: p.accent, bg: p.accentBg },
      { y: 52, hgt: 22, title: "TAGS · sample / label tags", desc: lbl.sbC2, col: p.red, bg: p.redBg },
      { y: 78, hgt: 26, title: "METADATA · width / size", desc: lbl.sbC3, col: p.green, bg: p.greenBg },
      { y: 108, hgt: 24, title: "LABELS · ground_truth ✓", desc: lbl.sbC4, col: p.blue, bg: p.blueBg },
      { y: 136, hgt: 26, title: "PRIMITIVES · split / path", desc: lbl.sbC5, col: p.accent, bg: p.amberBg },
      { y: 166, hgt: 16, title: "+ ADD GROUP", desc: lbl.sbC6, col: p.textSubtle, bg: p.cardAlt },
    ];
    return h(
      "svg",
      boxProps,
      h("rect", { x: 10, y: 8, width: 170, height: 176, rx: 8, fill: "#181a1f", stroke: p.border }),
      items.map((it, idx) =>
        h(
          "g",
          { key: idx },
          h("rect", { x: 16, y: it.y, width: 158, height: it.hgt, rx: 4, fill: "#23262e", stroke: "rgba(255,255,255,0.12)" }),
          h("rect", { x: 16, y: it.y, width: 4, height: it.hgt, rx: 2, fill: it.col }),
          tLtr({ x: 96, y: it.y + it.hgt / 2 + 3, textAnchor: "middle", fill: "#e2e8f0", fontSize: 8.1, fontWeight: 700 }, it.title),
          h("path", { d: `M174 ${it.y + it.hgt / 2} L192 ${it.y + it.hgt / 2}`, stroke: it.col, strokeWidth: 1.5, strokeDasharray: "2,2" }),
          h("rect", { x: 194, y: it.y, width: 216, height: it.hgt, rx: 4, fill: p.svgBox, stroke: p.border }),
          tRtl(
            {
              x: 302,
              y: it.y + it.hgt / 2 + 3.5,
              textAnchor: "middle",
              fill: p.text,
              fontSize: isRtl ? 8.4 : 8.8,
              fontWeight: 600,
            },
            it.desc
          )
        )
      )
    );
  }

  if (type === "field_visibility") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 12, width: 392, height: 168, rx: 10, fill: p.svgBox, stroke: p.border }),
      tRtl({ x: 210, y: 33, textAnchor: "middle", fill: p.text, fontSize: 11, fontWeight: 800 }, lbl.fvHead),
      h("rect", { x: 26, y: 44, width: 178, height: 22, rx: 6, fill: p.accentBg, stroke: p.accentBorder }),
      tRtl({ x: 115, y: 59, textAnchor: "middle", fill: p.accentText, fontSize: 9.5, fontWeight: 700 }, lbl.fvTab1),
      h("rect", { x: 216, y: 44, width: 178, height: 22, rx: 6, fill: p.blueBg, stroke: p.blueBorder }),
      tRtl({ x: 305, y: 59, textAnchor: "middle", fill: p.blueText, fontSize: 9.5, fontWeight: 700 }, lbl.fvTab2),
      h("rect", { x: 26, y: 76, width: 178, height: 92, rx: 7, fill: p.cardAlt, stroke: p.border }),
      tRtl({ x: 115, y: 102, textAnchor: "middle", fill: p.text, fontSize: 9.2, fontWeight: 600 }, lbl.fvToggle1),
      h("rect", { x: 38, y: 116, width: 154, height: 18, rx: 4, fill: p.svgBox, stroke: p.border }),
      tLtr({ x: 115, y: 128, textAnchor: "middle", fill: p.textMuted, fontSize: 8.6 }, "☑ split   ☑ ground_truth"),
      tRtl({ x: 115, y: 154, textAnchor: "middle", fill: p.textSubtle, fontSize: 8.8 }, lbl.fvToggle2),
      h("rect", { x: 216, y: 76, width: 178, height: 92, rx: 7, fill: p.cardAlt, stroke: p.border }),
      tLtr({ x: 305, y: 108, textAnchor: "middle", fill: p.blueText, fontSize: 9.2, fontWeight: 700 }, lbl.fvRule1),
      tLtr({ x: 305, y: 132, textAnchor: "middle", fill: p.textMuted, fontSize: 9.0, fontWeight: 600 }, lbl.fvRule2),
      tLtr({ x: 305, y: 156, textAnchor: "middle", fill: p.accentText, fontSize: 8.8, fontWeight: 700 }, "Enter ↵  →  Apply / Reset")
    );
  }

  if (type === "label_vs_class") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 18, width: 184, height: 156, rx: 9, fill: p.svgBox, stroke: p.blueBorder, strokeWidth: 1.5 }),
      tRtl({ x: 106, y: 42, textAnchor: "middle", fill: p.blueText, fontSize: 10, fontWeight: 800 }, lbl.lvcLeftTitle),
      tRtl({ x: 106, y: 62, textAnchor: "middle", fill: p.textMuted, fontSize: 8.8 }, lbl.lvcLeftSub),
      h("rect", { x: 30, y: 84, width: 152, height: 28, rx: 6, fill: p.blueBg, stroke: p.blueBorder }),
      tRtl({ x: 106, y: 102, textAnchor: "middle", fill: p.blueText, fontSize: 10, fontWeight: 700 }, lbl.lvcLeftPill),
      h("text", { x: 210, y: 102, textAnchor: "middle", fill: p.accent, fontSize: 15, fontWeight: 800 }, "≠"),
      h("rect", { x: 222, y: 18, width: 184, height: 156, rx: 9, fill: p.svgBox, stroke: p.accentBorder, strokeWidth: 1.5 }),
      tRtl({ x: 314, y: 42, textAnchor: "middle", fill: p.accentText, fontSize: 10, fontWeight: 800 }, lbl.lvcRightTitle),
      tRtl({ x: 314, y: 62, textAnchor: "middle", fill: p.textMuted, fontSize: 8.8 }, lbl.lvcRightSub),
      h("rect", { x: 238, y: 80, width: 152, height: 26, rx: 6, fill: p.blueBg, stroke: p.blueBorder }),
      tLtr({ x: 314, y: 97, textAnchor: "middle", fill: p.blueText, fontSize: 10, fontWeight: 700 }, lbl.lvcRightPill1),
      h("rect", { x: 238, y: 116, width: 152, height: 26, rx: 6, fill: p.amberBg, stroke: p.amberBorder }),
      tRtl({ x: 314, y: 133, textAnchor: "middle", fill: p.amberText, fontSize: 9.8, fontWeight: 700 }, lbl.lvcRightPill2)
    );
  }

  if (type === "classes") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 130, y: 12, width: 160, height: 28, rx: 7, fill: p.redBg, stroke: p.redBorder }),
      tRtl({ x: 210, y: 30, textAnchor: "middle", fill: p.redText, fontSize: 11.5, fontWeight: 700 }, lbl.delClass),
      h("path", { d: "M170 40 L108 64 M250 40 L312 64", stroke: p.textSubtle, strokeWidth: 1.7, fill: "none" }),
      h("rect", { x: 16, y: 66, width: 184, height: 110, rx: 9, fill: p.svgBox, stroke: p.blueBorder, strokeWidth: 1.5 }),
      tRtl({ x: 108, y: 92, textAnchor: "middle", fill: p.blueText, fontSize: 11, fontWeight: 700 }, lbl.optA),
      tRtl({ x: 108, y: 114, textAnchor: "middle", fill: p.textMuted, fontSize: 9.2 }, lbl.optADesc),
      h("rect", { x: 30, y: 134, width: 156, height: 26, rx: 6, fill: p.blueBg }),
      tRtl({ x: 108, y: 151, textAnchor: "middle", fill: p.blueText, fontSize: 9.2, fontWeight: 700 }, lbl.optAPill),
      h("rect", { x: 220, y: 66, width: 184, height: 110, rx: 9, fill: p.svgBox, stroke: p.redBorder, strokeWidth: 1.5 }),
      tRtl({ x: 312, y: 92, textAnchor: "middle", fill: p.redText, fontSize: 11, fontWeight: 700 }, lbl.optB),
      tRtl({ x: 312, y: 114, textAnchor: "middle", fill: p.textMuted, fontSize: 9.2 }, lbl.optBDesc),
      h("rect", { x: 234, y: 134, width: 156, height: 26, rx: 6, fill: p.redBg }),
      tRtl({ x: 312, y: 151, textAnchor: "middle", fill: p.redText, fontSize: 9.2, fontWeight: 700 }, lbl.optBPill)
    );
  }

  if (type === "viewer") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 18, y: 12, width: 384, height: 166, rx: 10, fill: p.svgBox, stroke: p.border, strokeWidth: 1.5 }),
      tRtl(
        { x: isRtl ? 320 : 104, y: 34, textAnchor: "middle", fill: p.textMuted, fontSize: 10.5, fontWeight: 700 },
        lbl.viewerTitle
      ),
      h("rect", { x: isRtl ? 32 : 272, y: 19, width: 114, height: 24, rx: 6, fill: p.accentBg, stroke: p.accentBorder }),
      tRtl({ x: isRtl ? 89 : 329, y: 35, textAnchor: "middle", fill: p.accentText, fontSize: 9.5, fontWeight: 700 }, lbl.boxEdit),
      h("rect", { x: 96, y: 62, width: 82, height: 74, rx: 3, fill: "none", stroke: p.accent, strokeWidth: 2 }),
      h("rect", { x: 96, y: 49, width: 48, height: 14, rx: 3, fill: p.accent }),
      tLtr({ x: 120, y: 59, textAnchor: "middle", fill: "#fff", fontSize: 8.5, fontWeight: 700 }, "person"),
      h("rect", { x: 224, y: 78, width: 96, height: 58, rx: 3, fill: "none", stroke: p.blue, strokeWidth: 2 }),
      h("rect", { x: 224, y: 65, width: 64, height: 14, rx: 3, fill: p.blue }),
      tLtr({ x: 256, y: 75, textAnchor: "middle", fill: "#fff", fontSize: 8.5, fontWeight: 700 }, "2_Wheeler"),
      h("rect", { x: 30, y: 144, width: 130, height: 24, rx: 6, fill: "#111827", stroke: "#475569" }),
      tRtl({ x: 95, y: 160, textAnchor: "middle", fill: "#f8fafc", fontSize: 10, fontWeight: 700 }, lbl.badge)
    );
  }

  if (type === "label_toggle") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 16, y: 16, width: 184, height: 112, rx: 9, fill: p.svgBox, stroke: p.blueBorder, strokeWidth: 1.5 }),
      h("rect", { x: 30, y: 30, width: 156, height: 28, rx: 6, fill: p.blueBg, stroke: p.blueBorder }),
      tRtl({ x: 108, y: 48, textAnchor: "middle", fill: p.blueText, fontSize: 10, fontWeight: 800 }, lbl.ltGlobal),
      tRtl({ x: 108, y: 80, textAnchor: "middle", fill: p.textMuted, fontSize: 9.2 }, lbl.ltGlobalSub),
      h("rect", { x: 48, y: 94, width: 52, height: 22, rx: 4, fill: "none", stroke: p.accent, strokeWidth: 1.8 }),
      h("rect", { x: 114, y: 94, width: 52, height: 22, rx: 4, fill: "none", stroke: p.border, strokeDasharray: "3 3", strokeWidth: 1.4 }),
      h("rect", { x: 220, y: 16, width: 184, height: 112, rx: 9, fill: p.svgBox, stroke: p.amberBorder, strokeWidth: 1.5 }),
      h("rect", { x: 234, y: 30, width: 156, height: 28, rx: 6, fill: p.amberBg, stroke: p.amberBorder }),
      tRtl({ x: 312, y: 48, textAnchor: "middle", fill: p.amberText, fontSize: 10, fontWeight: 800 }, lbl.ltModal),
      tRtl({ x: 312, y: 80, textAnchor: "middle", fill: p.textMuted, fontSize: 9.2 }, lbl.ltModalSub),
      h("circle", { cx: 312, cy: 104, r: 12, fill: p.amberBg, stroke: p.amberBorder, strokeWidth: 1.6 }),
      h("circle", { cx: 312, cy: 104, r: 4.5, fill: p.amberText }),
      h("rect", { x: 50, y: 142, width: 320, height: 32, rx: 8, fill: p.greenBg, stroke: p.greenBorder }),
      tRtl({ x: 210, y: 162, textAnchor: "middle", fill: p.greenText, fontSize: 10.2, fontWeight: 700 }, lbl.ltSafe)
    );
  }

  if (type === "duplicates") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 10, width: 392, height: 172, rx: 10, fill: p.svgBox, stroke: p.border, strokeWidth: 1.4 }),
      tRtl({ x: 210, y: 31, textAnchor: "middle", fill: p.text, fontSize: 10.5, fontWeight: 800 }, lbl.dupTitle),
      h("rect", { x: 26, y: 44, width: 116, height: 34, rx: 7, fill: p.greenBg, stroke: p.greenBorder }),
      tRtl({ x: 84, y: 65, textAnchor: "middle", fill: p.greenText, fontSize: 9.2, fontWeight: 700 }, lbl.dupFast),
      h("rect", { x: 152, y: 44, width: 116, height: 34, rx: 7, fill: p.accentBg, stroke: p.accentBorder, strokeWidth: 1.6 }),
      tRtl({ x: 210, y: 65, textAnchor: "middle", fill: p.accentText, fontSize: 9.2, fontWeight: 800 }, lbl.dupThink),
      h("rect", { x: 278, y: 44, width: 116, height: 34, rx: 7, fill: p.blueBg, stroke: p.blueBorder }),
      tRtl({ x: 336, y: 65, textAnchor: "middle", fill: p.blueText, fontSize: 9.2, fontWeight: 700 }, lbl.dupMax),
      h("rect", { x: 26, y: 92, width: 368, height: 12, rx: 6, fill: p.trackBg }),
      h("rect", { x: 26, y: 92, width: 250, height: 12, rx: 6, fill: p.accent }),
      tRtl({ x: 210, y: 122, textAnchor: "middle", fill: p.textMuted, fontSize: 9.2, fontWeight: 700 }, lbl.dupProg),
      h("rect", { x: 38, y: 136, width: 344, height: 32, rx: 8, fill: p.accentBg, stroke: p.accentBorder }),
      tRtl({ x: 210, y: 156, textAnchor: "middle", fill: p.accentText, fontSize: 10, fontWeight: 800 }, lbl.dupExit)
    );
  }

  if (type === "save_exit") {
    return h(
      "svg",
      boxProps,
      h("rect", { x: 14, y: 12, width: 392, height: 168, rx: 10, fill: p.svgBox, stroke: p.greenBorder, strokeWidth: 1.5 }),
      tRtl({ x: 210, y: 34, textAnchor: "middle", fill: p.greenText, fontSize: 10.8, fontWeight: 800 }, lbl.seTitle),
      h("rect", { x: 24, y: 48, width: 118, height: 42, rx: 7, fill: p.greenBg, stroke: p.greenBorder }),
      tRtl({ x: 83, y: 73, textAnchor: "middle", fill: p.greenText, fontSize: 8.8, fontWeight: 700 }, lbl.seBtn),
      h("rect", { x: 151, y: 48, width: 118, height: 42, rx: 7, fill: p.blueBg, stroke: p.blueBorder }),
      tRtl({ x: 210, y: 73, textAnchor: "middle", fill: p.blueText, fontSize: 8.8, fontWeight: 700 }, lbl.seTab),
      h("rect", { x: 278, y: 48, width: 118, height: 42, rx: 7, fill: p.accentBg, stroke: p.accentBorder }),
      tRtl({ x: 337, y: 73, textAnchor: "middle", fill: p.accentText, fontSize: 8.8, fontWeight: 700 }, lbl.seCmd),
      h("rect", { x: 28, y: 104, width: 364, height: 12, rx: 6, fill: p.trackBg }),
      h("rect", { x: 28, y: 104, width: 364, height: 12, rx: 6, fill: p.green }),
      h("rect", { x: 28, y: 128, width: 364, height: 36, rx: 8, fill: p.cardAlt, stroke: p.border }),
      tRtl({ x: 210, y: 150, textAnchor: "middle", fill: p.text, fontSize: 9.6, fontWeight: 700 }, lbl.seOk)
    );
  }

  if (type === "analytics") {
    return h(
      "svg",
      boxProps,
      [
        { x: 16, txt: lbl.kpi1, col: p.blue },
        { x: 150, txt: lbl.kpi2, col: p.accent },
        { x: 284, txt: lbl.kpi3, col: p.green },
      ].map((k, idx) =>
        h(
          "g",
          { key: idx },
          h("rect", { x: k.x, y: 14, width: 120, height: 40, rx: 7, fill: p.svgBox, stroke: p.border }),
          h("rect", { x: k.x, y: 14, width: 120, height: 5, rx: 2, fill: k.col }),
          tRtl({ x: k.x + 60, y: 41, textAnchor: "middle", fill: p.text, fontSize: 10.5, fontWeight: 700 }, k.txt)
        )
      ),
      h("rect", { x: 16, y: 66, width: 388, height: 16, rx: 5, fill: p.trackBg }),
      h("rect", { x: 16, y: 66, width: 248, height: 16, rx: 5, fill: p.green }),
      h("rect", { x: 264, y: 66, width: 86, height: 16, fill: p.blue }),
      h("rect", { x: 350, y: 66, width: 54, height: 16, rx: 5, fill: p.accent }),
      h("rect", { x: 16, y: 94, width: 388, height: 80, rx: 8, fill: p.svgBox, stroke: p.border }),
      tRtl(
        { x: 210, y: 115, textAnchor: "middle", fill: p.textMuted, fontSize: 10.5, fontWeight: 700 },
        lbl.chart
      ),
      h("rect", { x: 30, y: 128, width: 260, height: 12, rx: 4, fill: p.accent }),
      h("rect", { x: 30, y: 148, width: 170, height: 12, rx: 4, fill: p.blue })
    );
  }

  return h(
    "svg",
    boxProps,
    h("rect", { x: 16, y: 24, width: 188, height: 58, rx: 9, fill: p.accentBg, stroke: p.accentBorder }),
    tRtl({ x: 110, y: 58, textAnchor: "middle", fill: p.accentText, fontSize: 10.5, fontWeight: 700 }, lbl.sync),
    h("rect", { x: 216, y: 24, width: 188, height: 58, rx: 9, fill: p.svgBox, stroke: p.border }),
    tRtl({ x: 310, y: 58, textAnchor: "middle", fill: p.text, fontSize: 10.5, fontWeight: 700 }, lbl.theme),
    h("rect", { x: 16, y: 100, width: 388, height: 58, rx: 9, fill: p.blueBg, stroke: p.blueBorder }),
    tRtl({ x: 210, y: 134, textAnchor: "middle", fill: p.blueText, fontSize: 11.5, fontWeight: 700 }, lbl.langs)
  );
}

export function FoDocsHost() {
  const [open, setOpen] = useState(false);
  const [targetSection, setTargetSection] = useState(null);
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const t = getTranslations(lang);
  const dt = t.docs;

  useEffect(() => {
    const onOpen = (e) => {
      const next = Boolean(e?.detail?.open);
      const sec = e?.detail?.section || null;
      setOpen(next);
      if (next && sec) setTargetSection(sec);
      window.dispatchEvent(new CustomEvent("fo-docs-state", { detail: { open: next } }));
    };
    const onToggle = () => {
      setOpen((prev) => {
        const next = !prev;
        window.dispatchEvent(new CustomEvent("fo-docs-state", { detail: { open: next } }));
        return next;
      });
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen((prev) => {
          if (prev) {
            window.dispatchEvent(new CustomEvent("fo-docs-state", { detail: { open: false } }));
          }
          return false;
        });
      }
    };
    window.addEventListener("fo-docs-open", onOpen);
    window.addEventListener("fo-docs-toggle", onToggle);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("fo-docs-open", onOpen);
      window.removeEventListener("fo-docs-toggle", onToggle);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!open || !targetSection) return;
    const sec = targetSection;
    const timer = setTimeout(() => {
      const el = document.getElementById(`fo-doc-${sec}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      setTargetSection(null);
    }, 60);
    return () => clearTimeout(timer);
  }, [open, targetSection]);

  if (!open) {
    return h(
      React.Fragment,
      null,
      h(FoSessionLifecycleGuard, null),
      h(FoSaveExitModalHost, null)
    );
  }

  const fontFam = lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit";

  return h(
    "div",
    {
      "data-cy": "fo-docs-tab",
      dir: t.dir,
      style: {
        position: "fixed",
        top: "74px",
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1200,
        background: p.pageBg,
        color: p.text,
        overflowY: "auto",
        fontFamily: fontFam,
      },
    },

    h(
      "div",
      {
        style: {
          position: "sticky",
          top: 0,
          zIndex: 5,
          background: p.cardBg,
          borderBottom: `1px solid ${p.border}`,
          padding: "10px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "10px",
          boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        },
      },
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" } },
        h(
          "button",
          {
            type: "button",
            "data-cy": "docs-back-btn",
            onClick: closeFoDocs,
            style: {
              padding: "6px 12px",
              borderRadius: 7,
              border: `1px solid ${p.accentBorder}`,
              background: p.accentBg,
              color: p.accentText,
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            },
          },
          dt.backBtn
        ),
        h(
          "span",
          { style: { fontSize: 15, fontWeight: 700, color: p.text } },
          dt.tabTitle
        )
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" } },
        h(FoLangSwitcher, { compact: true }),
        h(
          "button",
          {
            type: "button",
            "data-cy": "docs-close-btn",
            onClick: closeFoDocs,
            style: {
              padding: "6px 12px",
              borderRadius: 7,
              border: `1px solid ${p.border}`,
              background: p.cardAlt,
              color: p.text,
              fontWeight: 600,
              fontSize: 12,
              cursor: "pointer",
            },
          },
          dt.closeBtn
        )
      )
    ),

    h(
      "div",
      {
        style: {
          maxWidth: "1040px",
          margin: "0 auto",
          padding: "24px 20px 56px",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        },
      },

      h(
        "div",
        {
          style: {
            background: p.cardBg,
            border: `1px solid ${p.border}`,
            borderTop: `4px solid ${p.accent}`,
            borderRadius: 12,
            padding: "22px 24px",
            boxShadow: p.shadow,
          },
        },
        h("h1", { style: { margin: "0 0 8px", fontSize: 22, fontWeight: 800, color: p.text } }, dt.heroTitle),
        h("p", { style: { margin: "0 0 14px", fontSize: 14, lineHeight: 1.7, color: p.textMuted } }, dt.heroSubtitle),
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
          h("span", { style: { fontSize: 12, fontWeight: 700, color: p.textSubtle } }, dt.tocLabel),
          dt.sections.map((sec) =>
            h(
              "a",
              {
                key: sec.id,
                href: `#fo-doc-${sec.id}`,
                style: {
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: `1px solid ${p.border}`,
                  background: p.cardAlt,
                  color: p.text,
                  fontSize: 12,
                  fontWeight: 600,
                  textDecoration: "none",
                },
              },
              sec.title
            )
          )
        )
      ),

      dt.sections.map((sec) =>
        h(
          "section",
          {
            key: sec.id,
            id: `fo-doc-${sec.id}`,
            style: {
              scrollMarginTop: 74,
              background: p.cardBg,
              border: `1px solid ${p.border}`,
              borderRadius: 12,
              padding: "20px 22px",
              boxShadow: p.shadow,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "20px",
              alignItems: "center",
            },
          },
          h(
            "div",
            null,
            h(
              "span",
              {
                style: {
                  display: "inline-block",
                  padding: "3px 9px",
                  borderRadius: 999,
                  background: p.accentBg,
                  border: `1px solid ${p.accentBorder}`,
                  color: p.accentText,
                  fontSize: 11,
                  fontWeight: 700,
                  marginBottom: 8,
                },
              },
              sec.priority
            ),
            h("h2", { style: { margin: "0 0 8px", fontSize: 17, fontWeight: 700, color: p.text } }, sec.title),
            h("p", { style: { margin: "0 0 10px", fontSize: 13.5, lineHeight: 1.65, color: p.textMuted } }, sec.summary),
            h(
              "ul",
              {
                style: {
                  margin: "0 0 12px",
                  paddingInlineStart: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: p.text,
                },
              },
              sec.bullets.map((b, i) => h("li", { key: i }, b))
            ),
            Array.isArray(sec.sideItems) &&
              sec.sideItems.length > 0 &&
              h(
                "div",
                {
                  style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                    gap: "8px",
                    margin: "0 0 12px",
                  },
                },
                sec.sideItems.map((it, idx) =>
                  h(
                    "div",
                    {
                      key: idx,
                      style: {
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: p.cardAlt,
                        border: `1px solid ${p.border}`,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      },
                    },
                    h(
                      "span",
                      {
                        style: {
                          fontSize: 11.5,
                          fontWeight: 800,
                          color: p.accentText,
                        },
                      },
                      it.name
                    ),
                    h(
                      "span",
                      {
                        style: {
                          fontSize: 12,
                          lineHeight: 1.5,
                          color: p.textMuted,
                        },
                      },
                      it.desc
                    )
                  )
                )
              ),
            sec.tip &&
              h(
                "div",
                {
                  style: {
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: p.blueBg,
                    border: `1px solid ${p.blueBorder}`,
                    color: p.blueText,
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: 1.55,
                  },
                },
                sec.tip
              )
          ),
          h("div", null, renderDocDiagram(sec.diagram, p, lang))
        )
      )
    )
  );
}

function _getSharedSyncCheckPromise(datasetName) {
  if (typeof window === "undefined") {
    return fetch(`/disk-dataset/sync-status?dataset=${encodeURIComponent(datasetName)}`).then((r) =>
      r.ok ? r.json() : null
    );
  }
  window.__foSyncCheckInFlight ||= {};
  if (!window.__foSyncCheckInFlight[datasetName]) {
    window.__foSyncCheckInFlight[datasetName] = fetch(
      `/disk-dataset/sync-status?dataset=${encodeURIComponent(datasetName)}`
    )
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null)
      .finally(() => {
        try {
          if (window.__foSyncCheckInFlight) {
            delete window.__foSyncCheckInFlight[datasetName];
          }
        } catch (_e) {}
      });
  }
  return window.__foSyncCheckInFlight[datasetName];
}

export function FoDiskSyncChecker({
  datasetName,
  syncEnabled,
  facetsReady,
  savedRootDir = "",
  savedFormat = "auto",
  enableOpen = false,
  onCloseEnable,
  onApplied,
}) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const t = getTranslations(lang);
  const sm = t.syncModal;
  const ht = t.home;

  const [conflict, setConflict] = useState(null);
  const [folderPath, setFolderPath] = useState(savedRootDir || "");
  const [datasetType, setDatasetType] = useState(savedFormat || "auto");
  const [formats, setFormats] = useState([]);
  const [preview, setPreview] = useState(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const [browseData, setBrowseData] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [errMsg, setErrMsg] = useState("");

  useEffect(() => {
    if (enableOpen) {
      setFolderPath(savedRootDir || "");
      setDatasetType(savedFormat || "auto");
      setErrMsg("");
      setBrowseOpen(false);
      fetch("/disk-dataset/formats")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (Array.isArray(d?.formats)) setFormats(d.formats);
        })
        .catch(() => {});
    }
  }, [enableOpen, savedRootDir, savedFormat]);

  useEffect(() => {
    if (!enableOpen || !datasetName) return;
    const fp = (folderPath || "").trim();
    if (!fp) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreviewBusy(true);
    const timer = setTimeout(() => {
      const qs = new URLSearchParams({
        dataset: datasetName,
        folder_path: fp,
        dataset_type: datasetType || "auto",
        include_disabled: "1",
      });
      fetch(`/disk-dataset/sync-status?${qs.toString()}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!cancelled) {
            setPreview(data);
            setPreviewBusy(false);
          }
        })
        .catch(() => {
          if (!cancelled) setPreviewBusy(false);
        });
    }, 260);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enableOpen, datasetName, folderPath, datasetType]);

  useEffect(() => {
    if (!datasetName) {
      try {
        window.__foLastSyncCheckedDataset = null;
      } catch (_e) {}
      setConflict(null);
      return;
    }
    if (!facetsReady || !syncEnabled) {
      setConflict(null);
      return;
    }
    let lastChecked = null;
    try {
      lastChecked = window.__foLastSyncCheckedDataset;
    } catch (_e) {}
    if (lastChecked === datasetName) return;

    let cancelled = false;
    _getSharedSyncCheckPromise(datasetName).then((data) => {
      if (!data) return;
      try {
        window.__foLastSyncCheckedDataset = datasetName;
      } catch (_e) {}
      if (cancelled) return;
      if (data.enabled && data.has_changes) {
        setErrMsg("");
        setConflict(data);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [datasetName, facetsReady, syncEnabled]);

  const loadBrowse = useCallback((path) => {
    const q = path ? `?path=${encodeURIComponent(path)}` : "";
    fetch(`/disk-dataset/browse${q}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setBrowseData(d);
      })
      .catch(() => {});
  }, []);

  const runAction = useCallback(
    async (action, opts = {}) => {
      if (!datasetName || busyAction) return;
      setBusyAction(action);
      setErrMsg("");
      try {
        const body = { dataset: datasetName, action };
        if (opts.includeFolder) {
          body.folder_path = (folderPath || "").trim();
          body.dataset_type = datasetType || "auto";
        }
        const res = await fetch("/disk-dataset/sync-apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.ok === false) {
          setErrMsg(`${sm.failedPrefix} ${data.error || res.status}`);
          setBusyAction("");
          return;
        }
        try {
          window.__foLastSyncCheckedDataset = datasetName;
        } catch (_e) {}
        setConflict(null);
        setBusyAction("");
        if (opts.fromEnable && typeof onCloseEnable === "function") {
          onCloseEnable();
        }
        if (typeof onApplied === "function") {
          onApplied(action, data);
        }
      } catch (err) {
        setErrMsg(`${sm.failedPrefix} ${err?.message || String(err)}`);
        setBusyAction("");
      }
    },
    [datasetName, busyAction, folderPath, datasetType, onCloseEnable, onApplied, sm.failedPrefix]
  );

  const isConflictMode = Boolean(conflict) && !enableOpen;
  const isModalOpen = enableOpen || isConflictMode;

  useEffect(() => {
    if (!isModalOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busyAction) {
        if (browseOpen) {
          setBrowseOpen(false);
          return;
        }
        if (enableOpen) {
          onCloseEnable?.();
        } else {
          runAction("disable_sync");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isModalOpen, busyAction, browseOpen, enableOpen, onCloseEnable, runAction]);

  if (!isModalOpen) return null;

  const fontFam = lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit";
  const activeStatus = enableOpen ? preview : conflict;

  const rows = [];
  if (activeStatus?.valid) {
    if (activeStatus.disk_only_count > 0) rows.push([sm.diskOnly, activeStatus.disk_only_count, p.blueText]);
    if (activeStatus.app_only_count > 0) rows.push([sm.appOnly, activeStatus.app_only_count, p.amberText]);
    if (activeStatus.modified_labels_count > 0) rows.push([sm.modifiedLabels, activeStatus.modified_labels_count, p.accentText]);
    if (activeStatus.classes_changed) {
      const dc = (activeStatus.disk_classes || []).join(", ") || "—";
      const ac = (activeStatus.app_classes || []).join(", ") || "—";
      rows.push([
        sm.classesDiff,
        h(
          "span",
          { style: { display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
          h("span", null, `${sm.diskClassesLabel}:`),
          h("code", { dir: "ltr", style: { fontFamily: "monospace", padding: "1px 5px", borderRadius: 4, background: p.cardBg, border: `1px solid ${p.border}` } }, `[${dc}]`),
          h("span", null, "⇄"),
          h("span", null, `${sm.appClassesLabel}:`),
          h("code", { dir: "ltr", style: { fontFamily: "monospace", padding: "1px 5px", borderRadius: 4, background: p.cardBg, border: `1px solid ${p.border}` } }, `[${ac}]`)
        ),
        p.accentText,
      ]);
    }
  }

  const handleClose = () => {
    if (busyAction) return;
    if (enableOpen) {
      onCloseEnable?.();
    } else {
      runAction("disable_sync");
    }
  };

  const canRunSyncActions = enableOpen
    ? Boolean((folderPath || "").trim()) && activeStatus?.valid && !previewBusy
    : Boolean(activeStatus?.valid);

  return h(
    "div",
    {
      "data-cy": "fo-sync-conflict-backdrop",
      dir: t.dir,
      onClick: handleClose,
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 3000,
        background: "rgba(2, 6, 23, 0.68)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        fontFamily: fontFam,
      },
    },
    h(
      "div",
      {
        "data-cy": "fo-sync-conflict-modal",
        onClick: (e) => e.stopPropagation(),
        style: {
          width: "min(620px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          background: p.cardBg,
          color: p.text,
          border: `1px solid ${p.border}`,
          borderTop: `4px solid ${enableOpen ? p.blue : p.accent}`,
          borderRadius: 14,
          boxShadow: p.shadow,
          padding: "20px 22px",
          display: "flex",
          flexDirection: "column",
          gap: 13,
        },
      },
      h(
        "div",
        { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } },
        h(
          "span",
          {
            style: {
              padding: "3px 10px",
              borderRadius: 999,
              fontSize: 11,
              fontWeight: 700,
              background: enableOpen ? p.blueBg : p.amberBg,
              border: `1px solid ${enableOpen ? p.blueBorder : p.amberBorder}`,
              color: enableOpen ? p.blueText : p.amberText,
            },
          },
          enableOpen ? sm.enableBadge : sm.badge
        ),
        h(
          "button",
          {
            type: "button",
            "data-cy": "fo-sync-conflict-close",
            disabled: Boolean(busyAction),
            onClick: handleClose,
            title: enableOpen ? sm.btnCancelOff : sm.btnDisable,
            style: {
              width: 28,
              height: 28,
              borderRadius: 7,
              border: `1px solid ${p.border}`,
              background: p.cardAlt,
              color: p.text,
              fontSize: 15,
              fontWeight: 700,
              cursor: busyAction ? "wait" : "pointer",
            },
          },
          "×"
        )
      ),
      h(
        "h2",
        { style: { margin: 0, fontSize: 17, fontWeight: 800, color: p.text } },
        enableOpen ? sm.enableTitle : sm.title
      ),
      h(
        "div",
        { style: { fontSize: 13, lineHeight: 1.6, color: p.textMuted } },
        enableOpen ? sm.enableDesc : sm.desc,
        !enableOpen &&
          activeStatus?.root_dir &&
          h(
            "div",
            {
              dir: "ltr",
              style: {
                marginTop: 6,
                padding: "6px 10px",
                borderRadius: 6,
                background: p.cardAlt,
                border: `1px solid ${p.border}`,
                fontSize: 11.5,
                fontFamily: "monospace",
                color: p.text,
                wordBreak: "break-all",
              },
            },
            activeStatus.root_dir
          )
      ),
      enableOpen &&
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 10 } },
          h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 5 } },
            h("label", { style: { fontSize: 12, fontWeight: 700, color: p.text } }, sm.folderLabel),
            h(
              "div",
              { style: { display: "flex", gap: 8 } },
              h("input", {
                type: "text",
                dir: "ltr",
                "data-cy": "fo-sync-folder-input",
                value: folderPath,
                placeholder: ht.folderPlaceholder,
                onChange: (e) => setFolderPath(e.target.value),
                style: {
                  flex: 1,
                  padding: "8px 10px",
                  borderRadius: 7,
                  border: `1px solid ${p.border}`,
                  background: p.inputBg,
                  color: p.text,
                  fontSize: 12.5,
                  fontFamily: "monospace",
                },
              }),
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "fo-sync-browse-btn",
                  onClick: () => {
                    const nxt = !browseOpen;
                    setBrowseOpen(nxt);
                    if (nxt) loadBrowse(folderPath || "");
                  },
                  style: {
                    padding: "8px 12px",
                    borderRadius: 7,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  },
                },
                sm.browseBtn
              )
            )
          ),
          browseOpen &&
            browseData &&
            h(
              "div",
              {
                style: {
                  padding: 10,
                  borderRadius: 8,
                  background: p.cardAlt,
                  border: `1px solid ${p.border}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 7,
                },
              },
              h(
                "div",
                { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                h("code", { dir: "ltr", style: { fontSize: 11, color: p.textMuted, wordBreak: "break-all" } }, browseData.current_path),
                h(
                  "div",
                  { style: { display: "flex", gap: 6 } },
                  browseData.parent_path &&
                    h(
                      "button",
                      {
                        type: "button",
                        onClick: () => loadBrowse(browseData.parent_path),
                        style: {
                          padding: "4px 8px",
                          borderRadius: 5,
                          border: `1px solid ${p.border}`,
                          background: p.cardBg,
                          color: p.text,
                          fontSize: 11,
                          cursor: "pointer",
                        },
                      },
                      ht.up
                    ),
                  h(
                    "button",
                    {
                      type: "button",
                      onClick: () => {
                        setFolderPath(browseData.current_path);
                        setBrowseOpen(false);
                      },
                      style: {
                        padding: "4px 10px",
                        borderRadius: 5,
                        border: `1px solid ${p.accentBorder}`,
                        background: p.accentBg,
                        color: p.accentText,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      },
                    },
                    ht.selectFolder
                  )
                )
              ),
              h(
                "div",
                { dir: "ltr", style: { maxHeight: 150, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 } },
                (browseData.directories || []).length === 0
                  ? h("div", { style: { fontSize: 11.5, color: p.textSubtle } }, ht.noSubfolders)
                  : (browseData.directories || []).map((d) =>
                      h(
                        "button",
                        {
                          key: d.path,
                          type: "button",
                          onClick: () => loadBrowse(d.path),
                          style: {
                            textAlign: "left",
                            padding: "5px 8px",
                            borderRadius: 5,
                            border: `1px solid ${p.borderSoft}`,
                            background: p.cardBg,
                            color: p.text,
                            fontSize: 12,
                            cursor: "pointer",
                          },
                        },
                        `📁 ${d.name}`
                      )
                    )
              )
            ),
          h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 5 } },
            h("label", { style: { fontSize: 12, fontWeight: 700, color: p.text } }, sm.formatLabel),
            h(
              "select",
              {
                "data-cy": "fo-sync-format-select",
                value: datasetType,
                onChange: (e) => setDatasetType(e.target.value),
                style: {
                  padding: "8px 10px",
                  borderRadius: 7,
                  border: `1px solid ${p.border}`,
                  background: p.inputBg,
                  color: p.text,
                  fontSize: 12.5,
                },
              },
              (formats.length > 0
                ? formats
                : [
                    { id: "auto", label: "Auto-detect" },
                    { id: "yolo", label: "YOLOv5 / YOLOv8 Detection" },
                    { id: "coco", label: "COCO Detection" },
                    { id: "voc", label: "Pascal VOC" },
                    { id: "classification_tree", label: "Classification Tree" },
                    { id: "image_dir", label: "Plain Image Directory" },
                  ]
              ).map((f) => h("option", { key: f.id, value: f.id }, f.label))
            )
          ),
          previewBusy &&
            h("div", { style: { fontSize: 12, color: p.textSubtle } }, sm.checking)
        ),
      activeStatus &&
        !activeStatus.valid &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              background: p.redBg,
              border: `1px solid ${p.redBorder}`,
              color: p.redText,
              fontSize: 12.5,
              fontWeight: 600,
            },
          },
          `${sm.missingFolderErr} ${activeStatus.error || ""}`
        ),
      activeStatus?.valid &&
        h(
          "div",
          {
            style: {
              display: "flex",
              flexDirection: "column",
              gap: 7,
              padding: "10px 12px",
              borderRadius: 8,
              background: p.cardAlt,
              border: `1px solid ${p.border}`,
            },
          },
          h(
            "div",
            { style: { fontSize: 12, fontWeight: 700, color: p.text } },
            sm.countsLine(activeStatus.app_count ?? 0, activeStatus.disk_count ?? 0)
          ),
          rows.length === 0
            ? h("div", { style: { fontSize: 12, fontWeight: 600, color: p.greenText } }, `✓ ${sm.inSyncNote}`)
            : rows.map(([label, val, col], idx) =>
                h(
                  "div",
                  {
                    key: idx,
                    style: {
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      flexWrap: "wrap",
                      fontSize: 12.5,
                    },
                  },
                  h("span", { style: { color: p.textMuted, fontWeight: 600 } }, label),
                  h("span", { style: { color: col, fontWeight: 800 } }, typeof val === "number" || typeof val === "string" ? String(val) : val)
                )
              )
        ),
      !enableOpen && h("div", { style: { fontSize: 12.5, fontWeight: 700, color: p.text } }, sm.question),
      errMsg &&
        h(
          "div",
          {
            style: {
              padding: "8px 10px",
              borderRadius: 7,
              background: p.redBg,
              border: `1px solid ${p.redBorder}`,
              color: p.redText,
              fontSize: 12,
              fontWeight: 600,
            },
          },
          errMsg
        ),
      h(
        "div",
        { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 4 } },
        canRunSyncActions &&
          h(
            "button",
            {
              type: "button",
              "data-cy": "fo-sync-btn-pull",
              disabled: Boolean(busyAction),
              onClick: () => runAction("pull_disk_to_app", { includeFolder: enableOpen, fromEnable: enableOpen }),
              style: {
                padding: "10px 14px",
                borderRadius: 8,
                border: `1px solid ${p.blueBorder}`,
                background: p.blueBg,
                color: p.blueText,
                cursor: busyAction ? "wait" : "pointer",
                textAlign: t.dir === "rtl" ? "right" : "left",
                display: "flex",
                flexDirection: "column",
                gap: 3,
              },
            },
            h("span", { style: { fontSize: 13, fontWeight: 800 } }, busyAction === "pull_disk_to_app" ? sm.working : sm.btnPull),
            h("span", { style: { fontSize: 11.5, fontWeight: 500, opacity: 0.9 } }, sm.btnPullSub)
          ),
        canRunSyncActions &&
          !activeStatus?.missing_folder &&
          h(
            "button",
            {
              type: "button",
              "data-cy": "fo-sync-btn-push",
              disabled: Boolean(busyAction),
              onClick: () => runAction("push_app_to_disk", { includeFolder: enableOpen, fromEnable: enableOpen }),
              style: {
                padding: "10px 14px",
                borderRadius: 8,
                border: `1px solid ${p.accentBorder}`,
                background: p.accentBg,
                color: p.accentText,
                cursor: busyAction ? "wait" : "pointer",
                textAlign: t.dir === "rtl" ? "right" : "left",
                display: "flex",
                flexDirection: "column",
                gap: 3,
              },
            },
            h("span", { style: { fontSize: 13, fontWeight: 800 } }, busyAction === "push_app_to_disk" ? sm.working : sm.btnPush),
            h("span", { style: { fontSize: 11.5, fontWeight: 500, opacity: 0.9 } }, sm.btnPushSub)
          ),
        h(
          "button",
          {
            type: "button",
            "data-cy": "fo-sync-btn-disable",
            disabled: Boolean(busyAction),
            onClick: handleClose,
            style: {
              padding: "9px 14px",
              borderRadius: 8,
              border: `1px solid ${p.border}`,
              background: p.cardAlt,
              color: p.textMuted,
              fontSize: 12.5,
              fontWeight: 700,
              cursor: busyAction ? "wait" : "pointer",
              textAlign: t.dir === "rtl" ? "right" : "left",
            },
          },
          busyAction === "disable_sync"
            ? sm.working
            : enableOpen
            ? sm.btnCancelOff
            : sm.btnDisable
        )
      )
    )
  );
}

function _classifyCropBoxes(detections, crop, imgW, imgH) {
  if (!Array.isArray(detections) || !imgW || !imgH) return [];
  const cx1 = crop.x;
  const cy1 = crop.y;
  const cx2 = crop.x + crop.w;
  const cy2 = crop.y + crop.h;
  const eps = 1.5;

  return detections.map((det, idx) => {
    const [bx = 0, by = 0, bw = 0, bh = 0] = det.bounding_box || [];
    const x1 = bx * imgW;
    const y1 = by * imgH;
    const x2 = (bx + bw) * imgW;
    const y2 = (by + bh) * imgH;
    const area = Math.max(0, (x2 - x1) * (y2 - y1));

    const ix1 = Math.max(x1, cx1);
    const iy1 = Math.max(y1, cy1);
    const ix2 = Math.min(x2, cx2);
    const iy2 = Math.min(y2, cy2);
    const iw = Math.max(0, ix2 - ix1);
    const ih = Math.max(0, iy2 - iy1);
    const inter = iw * ih;

    let status = "intact";
    let pct = 100;
    if (iw < 2 || ih < 2 || inter <= 0 || (area > 0 && inter / area < 0.01)) {
      status = "outside";
      pct = 0;
    } else if (x1 < cx1 - eps || y1 < cy1 - eps || x2 > cx2 + eps || y2 > cy2 + eps) {
      status = "partial";
      pct = Math.max(1, Math.min(99.9, Math.round((inter / Math.max(area, 1e-6)) * 1000) / 10));
    }

    return {
      ...det,
      idx,
      status,
      pct,
      px: { x1, y1, x2, y2 },
      interPx: { ix1, iy1, ix2, iy2 },
    };
  });
}

function _clampCropRect(next, imgW, imgH) {
  const minS = Math.min(8, imgW, imgH);
  let x = Math.round(Number(next.x) || 0);
  let y = Math.round(Number(next.y) || 0);
  let w = Math.round(Number(next.w) || imgW);
  let hVal = Math.round(Number(next.h) || imgH);
  if (w < minS) w = minS;
  if (hVal < minS) hVal = minS;
  if (x < 0) x = 0;
  if (y < 0) y = 0;
  if (x > imgW - minS) x = Math.max(0, imgW - minS);
  if (y > imgH - minS) y = Math.max(0, imgH - minS);
  if (x + w > imgW) w = imgW - x;
  if (y + hVal > imgH) hVal = imgH - y;
  return { x, y, w: Math.max(minS, w), h: Math.max(minS, hVal) };
}

export function FoCropToastBanner({ toast, onDismiss }) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const ct = tr.crop;
  if (!toast) return null;

  const hasWarn = (toast.outside_deleted_count || 0) > 0 || (toast.partial_deleted_count || 0) > 0;
  const removedNames = Array.isArray(toast.removed_boxes)
    ? [...new Set(toast.removed_boxes.map((b) => b.label).filter(Boolean))].join(", ")
    : "";

  return h(
    "div",
    {
      "data-cy": "crop-notification-toast",
      dir: tr.dir,
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      style: {
        position: "absolute",
        top: 52,
        right: 12,
        maxWidth: 420,
        zIndex: 35,
        background: mode === "dark" ? "rgba(15, 23, 42, 0.96)" : "rgba(255, 255, 255, 0.97)",
        color: p.text,
        border: `1px solid ${hasWarn ? p.amberBorder : p.greenBorder}`,
        borderRadius: 10,
        padding: "10px 13px",
        boxShadow: "0 10px 28px rgba(0,0,0,0.35)",
        fontFamily: lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit",
        display: "flex",
        flexDirection: "column",
        gap: 5,
        fontSize: 12,
      },
    },
    h(
      "div",
      { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } },
      h(
        "span",
        { style: { fontWeight: 800, color: p.greenText } },
        `✓ ${ct.toastCropped(toast.new_width, toast.new_height)}`
      ),
      h(
        "button",
        {
          type: "button",
          "data-cy": "crop-toast-dismiss",
          onClick: onDismiss,
          style: {
            border: "none",
            background: "transparent",
            color: p.textSubtle,
            fontWeight: 800,
            fontSize: 14,
            cursor: "pointer",
            padding: "0 4px",
          },
        },
        "×"
      )
    ),
    (toast.outside_deleted_count || 0) > 0 &&
      h(
        "div",
        {
          "data-cy": "crop-toast-outside-notice",
          style: {
            padding: "5px 8px",
            borderRadius: 6,
            background: p.redBg,
            border: `1px solid ${p.redBorder}`,
            color: p.redText,
            fontWeight: 700,
          },
        },
        ct.toastOutsideRemoved(toast.outside_deleted_count, removedNames)
      ),
    ((toast.partial_kept_count || 0) > 0 || (toast.partial_deleted_count || 0) > 0) &&
      h(
        "div",
        { style: { color: p.amberText, fontWeight: 700 } },
        ct.toastPartialSummary(toast.partial_kept_count || 0, toast.partial_deleted_count || 0)
      ),
    h(
      "div",
      { style: { fontSize: 11, color: p.textSubtle, fontWeight: 600 } },
      toast.disk_updated ? ct.toastDiskSynced : ct.toastAppOnly
    )
  );
}

export function FoCropModalHost({ open, onClose, datasetName, sampleId, onCropped }) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const ct = tr.crop;
  const fontFam = lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit";

  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0, w: 100, h: 100 });
  const [step, setStep] = useState("adjust");
  const [partialDecisions, setPartialDecisions] = useState({});
  const [busy, setBusy] = useState(false);
  const [imgNonce, setImgNonce] = useState(() => Date.now());
  const stageRef = useRef(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!open || !datasetName || !sampleId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStep("adjust");
    setPartialDecisions({});
    setImgNonce(Date.now());
    fetch(
      `/disk-dataset/sample-info?dataset=${encodeURIComponent(datasetName)}&sample_id=${encodeURIComponent(sampleId)}`
    )
      .then((r) => r.json().then((b) => ({ ok: r.ok, b })))
      .then(({ ok, b }) => {
        if (cancelled) return;
        if (!ok || b?.error || !b?.width || !b?.height) {
          setError(b?.error || "Failed to load sample metadata.");
          return;
        }
        setInfo(b);
        setCrop({
          x: 0,
          y: 0,
          w: Math.max(4, b.width),
          h: Math.max(4, b.height),
        });
      })
      .catch((e) => !cancelled && setError(e?.message || "Failed to load sample."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, datasetName, sampleId]);

  useEffect(() => {
    if (!open) return;
    const onMove = (ev) => {
      const d = dragRef.current;
      const el = stageRef.current;
      if (!d || !el || !info) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const W = info.width;
      const H = info.height;
      const curPxX = Math.max(0, Math.min(W, ((ev.clientX - rect.left) / rect.width) * W));
      const curPxY = Math.max(0, Math.min(H, ((ev.clientY - rect.top) / rect.height) * H));
      const dx = curPxX - d.startPxX;
      const dy = curPxY - d.startPxY;
      const s = d.startCrop;
      const minS = Math.min(12, W, H);

      if (d.mode === "move") {
        let nx = Math.round(s.x + dx);
        let ny = Math.round(s.y + dy);
        nx = Math.max(0, Math.min(W - s.w, nx));
        ny = Math.max(0, Math.min(H - s.h, ny));
        setCrop({ x: nx, y: ny, w: s.w, h: s.h });
        return;
      }
      if (d.mode === "draw") {
        const ax = Math.min(d.startPxX, curPxX);
        const ay = Math.min(d.startPxY, curPxY);
        const bx = Math.max(d.startPxX, curPxX);
        const by = Math.max(d.startPxY, curPxY);
        setCrop(_clampCropRect({ x: ax, y: ay, w: Math.max(minS, bx - ax), h: Math.max(minS, by - ay) }, W, H));
        return;
      }

      let x1 = s.x;
      let y1 = s.y;
      let x2 = s.x + s.w;
      let y2 = s.y + s.h;
      if (d.mode.includes("w")) x1 = Math.max(0, Math.min(x2 - minS, s.x + dx));
      if (d.mode.includes("e")) x2 = Math.min(W, Math.max(x1 + minS, s.x + s.w + dx));
      if (d.mode.includes("n")) y1 = Math.max(0, Math.min(y2 - minS, s.y + dy));
      if (d.mode.includes("s")) y2 = Math.min(H, Math.max(y1 + minS, s.y + s.h + dy));
      setCrop(_clampCropRect({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 }, W, H));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [open, info]);

  if (!open) return null;

  const imgW = info?.width || 1;
  const imgH = info?.height || 1;
  const classified = _classifyCropBoxes(info?.detections || [], crop, imgW, imgH);
  const intactList = classified.filter((b) => b.status === "intact");
  const partialList = classified.filter((b) => b.status === "partial");
  const outsideList = classified.filter((b) => b.status === "outside");

  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const maxDispW = Math.min(760, Math.max(280, vw - 110));
  const maxDispH = Math.min(460, Math.max(220, vh - 330));
  const scale = Math.min(maxDispW / imgW, maxDispH / imgH);
  const dispW = Math.max(120, Math.round(imgW * scale));
  const dispH = Math.max(120, Math.round(imgH * scale));

  const startDrag = (modeName, ev) => {
    ev.stopPropagation();
    ev.preventDefault();
    const el = stageRef.current;
    if (!el || !info) return;
    const rect = el.getBoundingClientRect();
    const startPxX = Math.max(0, Math.min(info.width, ((ev.clientX - rect.left) / rect.width) * info.width));
    const startPxY = Math.max(0, Math.min(info.height, ((ev.clientY - rect.top) / rect.height) * info.height));
    dragRef.current = {
      mode: modeName,
      startPxX,
      startPxY,
      startCrop: { ...crop },
    };
  };

  const submitCrop = async (decisionsMap) => {
    if (!info || busy) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch("/disk-dataset/crop-sample", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dataset: datasetName,
          sample_id: sampleId,
          crop_x: crop.x,
          crop_y: crop.y,
          crop_w: crop.w,
          crop_h: crop.h,
          partial_decisions: decisionsMap || {},
        }),
      });
      const body = await resp.json();
      if (!resp.ok || !body?.ok) {
        setError(body?.error || "Crop failed.");
        return;
      }
      if (body.requires_confirmation) {
        const initDec = {};
        (body.partial_boxes || []).forEach((pb) => {
          initDec[pb.id] = "keep";
        });
        setPartialDecisions(initDec);
        setStep("confirm_partial");
        return;
      }
      onCropped?.(body);
      onClose?.();
    } catch (err) {
      setError(err?.message || "Crop request failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleApplyClick = () => {
    if (partialList.length > 0 && step === "adjust") {
      const init = {};
      partialList.forEach((b) => {
        init[b.id] = partialDecisions[b.id] || "keep";
      });
      setPartialDecisions(init);
      setStep("confirm_partial");
      return;
    }
    submitCrop(partialDecisions);
  };

  const leftPct = (crop.x / imgW) * 100;
  const topPct = (crop.y / imgH) * 100;
  const wPct = (crop.w / imgW) * 100;
  const hPct = (crop.h / imgH) * 100;

  const handleCoords = [
    { key: "nw", top: "0%", left: "0%", cursor: "nwse-resize" },
    { key: "n", top: "0%", left: "50%", cursor: "ns-resize" },
    { key: "ne", top: "0%", left: "100%", cursor: "nesw-resize" },
    { key: "e", top: "50%", left: "100%", cursor: "ew-resize" },
    { key: "se", top: "100%", left: "100%", cursor: "nwse-resize" },
    { key: "s", top: "100%", left: "50%", cursor: "ns-resize" },
    { key: "sw", top: "100%", left: "0%", cursor: "nesw-resize" },
    { key: "w", top: "50%", left: "0%", cursor: "ew-resize" },
  ];

  return h(
    "div",
    {
      "data-cy": "fo-crop-modal",
      dir: tr.dir,
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      onKeyDown: (e) => e.stopPropagation(),
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 100050,
        background: "rgba(2, 6, 23, 0.78)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        fontFamily: fontFam,
      },
    },
    h(
      "div",
      {
        style: {
          width: "min(860px, 95vw)",
          maxHeight: "93vh",
          overflowY: "auto",
          background: p.cardBg,
          color: p.text,
          border: `1px solid ${p.border}`,
          borderRadius: 12,
          padding: 16,
          boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
          display: "flex",
          flexDirection: "column",
          gap: 12,
        },
      },

      h(
        "div",
        { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 } },
        h(
          "div",
          null,
          h("div", { style: { fontSize: 16, fontWeight: 800, color: p.text } }, ct.title),
          h("div", { style: { fontSize: 12, color: p.textMuted, marginTop: 3 } }, ct.subtitle)
        ),
        h(
          "button",
          {
            type: "button",
            "data-cy": "crop-close-btn",
            onClick: onClose,
            style: {
              border: `1px solid ${p.border}`,
              background: p.cardAlt,
              color: p.text,
              borderRadius: 7,
              padding: "4px 10px",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: 12,
            },
          },
          ct.cancelBtn
        )
      ),
      info &&
        h(
          "div",
          {
            style: {
              padding: "7px 10px",
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 700,
              background: info.disk_sync_enabled ? p.greenBg : p.amberBg,
              border: `1px solid ${info.disk_sync_enabled ? p.greenBorder : p.amberBorder}`,
              color: info.disk_sync_enabled ? p.greenText : p.amberText,
            },
          },
          info.disk_sync_enabled ? ct.syncOnBadge : ct.syncOffBadge
        ),
      error &&
        h(
          "div",
          {
            style: {
              padding: "8px 10px",
              borderRadius: 7,
              background: p.redBg,
              border: `1px solid ${p.redBorder}`,
              color: p.redText,
              fontSize: 12,
              fontWeight: 700,
            },
          },
          error
        ),
      loading
        ? h("div", { style: { padding: 40, textAlign: "center", color: p.textSubtle } }, ct.loading)
        : info && step === "adjust"
        ? h(
            "div",
            { style: { display: "flex", flexDirection: "column", gap: 10, alignItems: "center" } },

            h(
              "div",
              { style: { padding: "20px 12px 10px", display: "flex", justifyContent: "center" } },
              h(
                "div",
                {
                  ref: stageRef,
                  "data-cy": "crop-canvas-stage",
                  onPointerDown: (e) => startDrag("draw", e),
                  style: {
                    position: "relative",
                    width: dispW,
                    height: dispH,
                    userSelect: "none",
                    touchAction: "none",
                    borderRadius: 6,
                    overflow: "visible",
                    border: `1px solid ${p.border}`,
                    background: "#0f172a",
                    cursor: "crosshair",
                  },
                },
                h("img", {
                  src: `/media?filepath=${encodeURIComponent(info.filepath)}&cb=${imgNonce}`,
                  alt: "Crop target",
                  draggable: false,
                  style: { width: "100%", height: "100%", display: "block", borderRadius: 5, pointerEvents: "none" },
                }),

              classified.map((b) => {
                const col =
                  b.status === "outside"
                    ? "#ef4444"
                    : b.status === "partial"
                    ? "#f59e0b"
                    : "#22c55e";
                const [bx = 0, by = 0, bw = 0, bh = 0] = b.bounding_box || [];
                const statusTxt =
                  b.status === "outside"
                    ? `${b.label} · ${ct.statusOutside}`
                    : b.status === "partial"
                    ? `${b.label} · ${ct.statusPartial} (${b.pct}%)`
                    : b.label;
                return h(
                  "div",
                  {
                    key: b.id || b.idx,
                    style: {
                      position: "absolute",
                      left: `${bx * 100}%`,
                      top: `${by * 100}%`,
                      width: `${bw * 100}%`,
                      height: `${bh * 100}%`,
                      border: `2px ${b.status === "intact" ? "solid" : "dashed"} ${col}`,
                      opacity: b.status === "outside" ? 0.55 : 0.95,
                      boxSizing: "border-box",
                      pointerEvents: "none",
                    },
                  },
                  h(
                    "span",
                    {
                      style: {
                        position: "absolute",
                        top: -17,
                        left: -1,
                        background: col,
                        color: "#fff",
                        fontSize: 10,
                        fontWeight: 700,
                        padding: "1px 5px",
                        borderRadius: 3,
                        whiteSpace: "nowrap",
                      },
                    },
                    statusTxt
                  )
                );
              }),

              h("div", {
                style: {
                  position: "absolute",
                  left: 0,
                  top: 0,
                  right: 0,
                  height: `${topPct}%`,
                  background: "rgba(0,0,0,0.52)",
                  pointerEvents: "none",
                },
              }),
              h("div", {
                style: {
                  position: "absolute",
                  left: 0,
                  top: `${topPct + hPct}%`,
                  right: 0,
                  bottom: 0,
                  background: "rgba(0,0,0,0.52)",
                  pointerEvents: "none",
                },
              }),
              h("div", {
                style: {
                  position: "absolute",
                  left: 0,
                  top: `${topPct}%`,
                  width: `${leftPct}%`,
                  height: `${hPct}%`,
                  background: "rgba(0,0,0,0.52)",
                  pointerEvents: "none",
                },
              }),
              h("div", {
                style: {
                  position: "absolute",
                  left: `${leftPct + wPct}%`,
                  top: `${topPct}%`,
                  right: 0,
                  height: `${hPct}%`,
                  background: "rgba(0,0,0,0.52)",
                  pointerEvents: "none",
                },
              }),

              h(
                "div",
                {
                  "data-cy": "crop-selection-rect",
                  onPointerDown: (e) => startDrag("move", e),
                  style: {
                    position: "absolute",
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    width: `${wPct}%`,
                    height: `${hPct}%`,
                    border: "2px solid #ff6d04",
                    boxShadow: "0 0 0 1px rgba(255,255,255,0.6) inset",
                    boxSizing: "border-box",
                    cursor: "move",
                  },
                },
                handleCoords.map((hc) =>
                  h("div", {
                    key: hc.key,
                    "data-cy": `crop-handle-${hc.key}`,
                    onPointerDown: (e) => startDrag(hc.key, e),
                    style: {
                      position: "absolute",
                      top: hc.top,
                      left: hc.left,
                      width: 11,
                      height: 11,
                      marginTop: -6,
                      marginLeft: -6,
                      borderRadius: "50%",
                      background: "#ff6d04",
                      border: "2px solid #ffffff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.6)",
                      cursor: hc.cursor,
                    },
                  })
                )
              )
            )
            ),

            h(
              "div",
              {
                "data-cy": "crop-live-summary",
                style: {
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 8,
                  background: p.cardAlt,
                  border: `1px solid ${p.border}`,
                  fontSize: 12,
                  fontWeight: 700,
                  textAlign: "center",
                },
              },
              ct.liveSummary(
                imgW,
                imgH,
                crop.w,
                crop.h,
                intactList.length,
                partialList.length,
                outsideList.length
              )
            ),

            h(
              "div",
              {
                style: {
                  width: "100%",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
                  gap: 8,
                  alignItems: "end",
                },
              },
              [
                ["x", ct.xLabel, crop.x, 0, Math.max(0, imgW - 4)],
                ["y", ct.yLabel, crop.y, 0, Math.max(0, imgH - 4)],
                ["w", ct.wLabel, crop.w, 4, imgW],
                ["h", ct.hLabel, crop.h, 4, imgH],
              ].map(([k, lbl, val, mn, mx]) =>
                h(
                  "label",
                  { key: k, style: { display: "flex", flexDirection: "column", gap: 3, fontSize: 11, fontWeight: 700, color: p.textMuted } },
                  lbl,
                  h("input", {
                    type: "number",
                    "data-cy": `crop-input-${k}`,
                    min: mn,
                    max: mx,
                    value: val,
                    onChange: (ev) => {
                      const v = Number(ev.target.value);
                      if (!Number.isFinite(v)) return;
                      setCrop((prev) => _clampCropRect({ ...prev, [k]: v }, imgW, imgH));
                    },
                    style: {
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: `1px solid ${p.border}`,
                      background: p.inputBg,
                      color: p.text,
                      fontSize: 12.5,
                      fontWeight: 700,
                    },
                  })
                )
              ),
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-reset-full-btn",
                  onClick: () => setCrop({ x: 0, y: 0, w: imgW, h: imgH }),
                  style: {
                    padding: "7px 10px",
                    borderRadius: 6,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                ct.fullReset
              )
            ),

            h(
              "div",
              { style: { width: "100%", display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 } },
              h(
                "button",
                {
                  type: "button",
                  onClick: onClose,
                  style: {
                    padding: "8px 14px",
                    borderRadius: 7,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                ct.cancelBtn
              ),
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-apply-btn",
                  disabled: busy,
                  onClick: handleApplyClick,
                  style: {
                    padding: "8px 18px",
                    borderRadius: 7,
                    border: "1px solid #ff6d04",
                    background: "#ff6d04",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: busy ? "wait" : "pointer",
                  },
                },
                busy ? ct.applying : ct.applyBtn
              )
            )
          )
        : info && step === "confirm_partial"
        ? h(
            "div",
            {
              "data-cy": "crop-partial-warning",
              style: { display: "flex", flexDirection: "column", gap: 12 },
            },
            h(
              "div",
              {
                style: {
                  padding: "12px 14px",
                  borderRadius: 9,
                  background: p.amberBg,
                  border: `1px solid ${p.amberBorder}`,
                  color: p.amberText,
                },
              },
              h("div", { style: { fontSize: 14, fontWeight: 800 } }, `⚠️ ${ct.warnTitle(partialList.length)}`),
              h("div", { style: { fontSize: 12.5, fontWeight: 600, marginTop: 4 } }, ct.warnDesc)
            ),
            h(
              "div",
              { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-partial-keep-all",
                  onClick: () => {
                    const m = {};
                    partialList.forEach((b) => {
                      m[b.id] = "keep";
                    });
                    setPartialDecisions(m);
                  },
                  style: {
                    padding: "6px 12px",
                    borderRadius: 7,
                    border: `1px solid ${p.greenBorder}`,
                    background: p.greenBg,
                    color: p.greenText,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                ct.keepAllPartial
              ),
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-partial-delete-all",
                  onClick: () => {
                    const m = {};
                    partialList.forEach((b) => {
                      m[b.id] = "delete";
                    });
                    setPartialDecisions(m);
                  },
                  style: {
                    padding: "6px 12px",
                    borderRadius: 7,
                    border: `1px solid ${p.redBorder}`,
                    background: p.redBg,
                    color: p.redText,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                ct.deleteAllPartial
              )
            ),
            h(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: 8, maxHeight: 240, overflowY: "auto" } },
              partialList.map((b, i) => {
                const dec = partialDecisions[b.id] || "keep";
                return h(
                  "div",
                  {
                    key: b.id || i,
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 10,
                      padding: "9px 12px",
                      borderRadius: 8,
                      background: p.cardAlt,
                      border: `1px solid ${p.border}`,
                    },
                  },
                  h(
                    "div",
                    null,
                    h("div", { style: { fontSize: 13, fontWeight: 800, color: p.text } }, `#${i + 1} · ${b.label}`),
                    h("div", { style: { fontSize: 11.5, color: p.textMuted } }, ct.remPct(b.pct))
                  ),
                  h(
                    "div",
                    { style: { display: "flex", gap: 6 } },
                    h(
                      "button",
                      {
                        type: "button",
                        "data-cy": `crop-partial-keep-${i}`,
                        onClick: () => setPartialDecisions((prev) => ({ ...prev, [b.id]: "keep" })),
                        style: {
                          padding: "5px 10px",
                          borderRadius: 6,
                          border: `1px solid ${dec === "keep" ? "#22c55e" : p.border}`,
                          background: dec === "keep" ? p.greenBg : p.cardBg,
                          color: dec === "keep" ? p.greenText : p.textMuted,
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        },
                      },
                      ct.keepOne
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        "data-cy": `crop-partial-del-${i}`,
                        onClick: () => setPartialDecisions((prev) => ({ ...prev, [b.id]: "delete" })),
                        style: {
                          padding: "5px 10px",
                          borderRadius: 6,
                          border: `1px solid ${dec === "delete" ? "#ef4444" : p.border}`,
                          background: dec === "delete" ? p.redBg : p.cardBg,
                          color: dec === "delete" ? p.redText : p.textMuted,
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        },
                      },
                      ct.deleteOne
                    )
                  )
                );
              })
            ),
            outsideList.length > 0 &&
              h(
                "div",
                {
                  style: {
                    padding: "8px 10px",
                    borderRadius: 7,
                    background: p.redBg,
                    border: `1px solid ${p.redBorder}`,
                    color: p.redText,
                    fontSize: 12,
                    fontWeight: 700,
                  },
                },
                ct.outsideAlsoNote(outsideList.length)
              ),
            h(
              "div",
              { style: { display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginTop: 4 } },
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-back-adjust-btn",
                  onClick: () => setStep("adjust"),
                  style: {
                    padding: "8px 14px",
                    borderRadius: 7,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                ct.backAdjustBtn
              ),
              h(
                "button",
                {
                  type: "button",
                  "data-cy": "crop-confirm-apply-btn",
                  disabled: busy,
                  onClick: () => submitCrop(partialDecisions),
                  style: {
                    padding: "8px 18px",
                    borderRadius: 7,
                    border: "1px solid #ff6d04",
                    background: "#ff6d04",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: busy ? "wait" : "pointer",
                  },
                },
                busy ? ct.applying : ct.confirmApplyBtn
              )
            )
          )
        : null
    )
  );
}

function _formatBytesCompact(val) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return "0 B";
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function _useNumericFieldBounds(datasetName) {
  const [data, setData] = useState(() => {
    if (typeof window !== "undefined" && datasetName && window.__foNumBoundsCache?.[datasetName]) {
      return window.__foNumBoundsCache[datasetName];
    }
    return null;
  });

  useEffect(() => {
    if (!datasetName) return;
    let cancelled = false;
    const cached = typeof window !== "undefined" && window.__foNumBoundsCache?.[datasetName];
    if (cached) {
      setData(cached);
      return;
    }
    fetch(`/disk-dataset/numeric-bounds?dataset=${encodeURIComponent(datasetName)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (cancelled || !res?.ok) return;
        if (typeof window !== "undefined") {
          window.__foNumBoundsCache ??= {};
          window.__foNumBoundsCache[datasetName] = res;
        }
        setData(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [datasetName]);

  return data;
}

function FoDualRangeSlider({
  min,
  max,
  step = 1,
  value,
  color = "#ff6d04",
  onCommit,
  dataCyPrefix = "fo-slider",
  formatTick,
}) {
  const trackRef = useRef(null);
  const lo = Math.max(min, Math.min(max, Number.isFinite(value?.[0]) ? value[0] : min));
  const hi = Math.max(lo, Math.min(max, Number.isFinite(value?.[1]) ? value[1] : max));
  const [draft, setDraft] = useState([lo, hi]);
  const [dragging, setDragging] = useState(null);

  useEffect(() => {
    if (!dragging) {
      setDraft([lo, hi]);
    }
  }, [lo, hi, dragging]);

  const span = Math.max(step, max - min);
  const clampSnap = useCallback(
    (raw) => {
      const snapped = min + Math.round((raw - min) / step) * step;
      return Math.max(min, Math.min(max, snapped));
    },
    [min, max, step]
  );

  const clientXToVal = useCallback(
    (clientX) => {
      const el = trackRef.current;
      if (!el) return min;
      const rect = el.getBoundingClientRect();
      const ratio = rect.width > 0 ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) : 0;
      return clampSnap(min + ratio * (max - min));
    },
    [min, max, clampSnap]
  );

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const v = clientXToVal(e.clientX);
      setDraft((prev) => {
        if (dragging === "min") return [Math.min(v, prev[1]), prev[1]];
        return [prev[0], Math.max(v, prev[0])];
      });
    };
    const onUp = (e) => {
      const v = clientXToVal(e.clientX);
      setDraft((prev) => {
        const next = dragging === "min" ? [Math.min(v, prev[1]), prev[1]] : [prev[0], Math.max(v, prev[0])];
        setDragging(null);
        onCommit?.(next);
        return next;
      });
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, clientXToVal, onCommit]);

  const dLo = dragging ? draft[0] : lo;
  const dHi = dragging ? draft[1] : hi;
  const pctLo = ((dLo - min) / span) * 100;
  const pctHi = ((dHi - min) / span) * 100;
  const accent = color || "#ff6d04";

  return h(
    "div",
    { dir: "ltr", style: { display: "flex", flexDirection: "column", gap: 4, width: "100%", padding: "4px 2px" } },
    h(
      "div",
      {
        ref: trackRef,
        "data-cy": `${dataCyPrefix}-track`,
        onMouseDown: (e) => e.stopPropagation(),
        onPointerDown: (e) => {
          e.stopPropagation();
          const clickedVal = clientXToVal(e.clientX);
          const distLo = Math.abs(clickedVal - dLo);
          const distHi = Math.abs(clickedVal - dHi);
          const pick = distLo <= distHi ? "min" : "max";
          setDragging(pick);
          setDraft((prev) => (pick === "min" ? [Math.min(clickedVal, prev[1]), prev[1]] : [prev[0], Math.max(clickedVal, prev[0])]));
        },
        style: {
          position: "relative",
          height: 22,
          display: "flex",
          alignItems: "center",
          cursor: "pointer",
          touchAction: "none",
          userSelect: "none",
        },
      },
      h("div", {
        style: {
          position: "absolute",
          left: 0,
          right: 0,
          height: 6,
          borderRadius: 999,
          background: "var(--fo-palette-background-level3, rgba(148,163,184,0.35))",
        },
      }),
      h("div", {
        style: {
          position: "absolute",
          left: `${pctLo}%`,
          width: `${Math.max(0, pctHi - pctLo)}%`,
          height: 6,
          borderRadius: 999,
          background: accent,
        },
      }),
      h("div", {
        "data-cy": `${dataCyPrefix}-thumb-min`,
        role: "slider",
        "aria-valuemin": min,
        "aria-valuemax": dHi,
        "aria-valuenow": dLo,
        onPointerDown: (e) => {
          e.stopPropagation();
          setDragging("min");
        },
        style: {
          position: "absolute",
          left: `${pctLo}%`,
          transform: "translate(-50%, 0)",
          width: 15,
          height: 15,
          borderRadius: "50%",
          background: accent,
          border: "2px solid #ffffff",
          boxShadow: "0 1px 4px rgba(0,0,0,0.45)",
          cursor: "ew-resize",
          zIndex: dragging === "min" ? 4 : 2,
        },
      }),
      h("div", {
        "data-cy": `${dataCyPrefix}-thumb-max`,
        role: "slider",
        "aria-valuemin": dLo,
        "aria-valuemax": max,
        "aria-valuenow": dHi,
        onPointerDown: (e) => {
          e.stopPropagation();
          setDragging("max");
        },
        style: {
          position: "absolute",
          left: `${pctHi}%`,
          transform: "translate(-50%, 0)",
          width: 15,
          height: 15,
          borderRadius: "50%",
          background: accent,
          border: "2px solid #ffffff",
          boxShadow: "0 1px 4px rgba(0,0,0,0.45)",
          cursor: "ew-resize",
          zIndex: dragging === "max" ? 4 : 3,
        },
      })
    ),
    formatTick &&
      h(
        "div",
        {
          style: {
            display: "flex",
            justifyContent: "space-between",
            fontSize: 10.5,
            color: "var(--fo-palette-text-secondary)",
          },
        },
        h("span", null, formatTick(dLo)),
        h("span", null, formatTick(dHi))
      )
  );
}

function _SidebarNumericRangeInputs({ minPlaceholder, maxPlaceholder, curLo, curHi, step = 1, absMin, absMax, onApply, prefix }) {
  const [loTxt, setLoTxt] = useState(curLo == null ? "" : String(curLo));
  const [hiTxt, setHiTxt] = useState(curHi == null ? "" : String(curHi));

  useEffect(() => {
    setLoTxt(curLo == null ? "" : String(curLo));
    setHiTxt(curHi == null ? "" : String(curHi));
  }, [curLo, curHi]);

  const commit = (rawLo, rawHi) => {
    let nLo = rawLo === "" ? null : Number(rawLo);
    let nHi = rawHi === "" ? null : Number(rawHi);
    if (nLo !== null && (!Number.isFinite(nLo) || nLo < absMin)) nLo = absMin;
    if (nHi !== null && (!Number.isFinite(nHi) || nHi > absMax)) nHi = absMax;
    if (nLo !== null && nHi !== null && nLo > nHi) {
      nHi = nLo;
    }
    onApply([nLo, nHi]);
  };

  const inpStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "4px 6px",
    borderRadius: 4,
    fontSize: "0.78rem",
    background: "var(--fo-palette-background-level1)",
    color: "var(--fo-palette-text-primary)",
    border: "1px solid var(--fo-palette-divider)",
  };

  return h(
    "div",
    { dir: "ltr", style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, width: "100%" } },
    h("input", {
      type: "number",
      step,
      min: absMin,
      max: absMax,
      "data-cy": `${prefix}-min-input`,
      placeholder: minPlaceholder,
      value: loTxt,
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      onKeyDown: (e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit(loTxt, hiTxt);
      },
      onChange: (e) => setLoTxt(e.target.value),
      onBlur: () => commit(loTxt, hiTxt),
      style: inpStyle,
    }),
    h("input", {
      type: "number",
      step,
      min: absMin,
      max: absMax,
      "data-cy": `${prefix}-max-input`,
      placeholder: maxPlaceholder,
      value: hiTxt,
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      onKeyDown: (e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit(loTxt, hiTxt);
      },
      onChange: (e) => setHiTxt(e.target.value),
      onBlur: () => commit(loTxt, hiTxt),
      style: inpStyle,
    })
  );
}

export function FoSidebarChannelsFilter({ datasetName, value, bounds, color, onChange, onReset }) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const su = tr.sidebarUi;
  const fetched = _useNumericFieldBounds(datasetName);

  const dMin = Number.isFinite(bounds?.[0]) ? bounds[0] : fetched?.num_channels?.min;
  const dMax = Number.isFinite(bounds?.[1]) ? bounds[1] : fetched?.num_channels?.max;
  const chVals = fetched?.num_channels?.values?.length
    ? fetched.num_channels.values
    : Number.isFinite(dMin)
    ? [dMin]
    : [3];

  const sliderMin = Math.min(1, Number.isFinite(dMin) ? dMin : 1);
  const sliderMax = Math.max(4, Number.isFinite(dMax) ? dMax : 4);
  const curLo = Number.isFinite(value?.[0]) ? value[0] : null;
  const curHi = Number.isFinite(value?.[1]) ? value[1] : null;
  const isFiltered = curLo !== null || curHi !== null;
  const effLo = curLo ?? sliderMin;
  const effHi = curHi ?? sliderMax;

  const commitRange = useCallback(
    ([nextLo, nextHi]) => {
      if (
        (nextLo === null || nextLo <= sliderMin) &&
        (nextHi === null || nextHi >= sliderMax)
      ) {
        onChange([null, null]);
        return;
      }
      onChange([nextLo ?? sliderMin, nextHi ?? sliderMax]);
    },
    [onChange, sliderMin, sliderMax]
  );

  return h(
    "div",
    {
      dir: tr.dir,
      "data-cy": "sidebar-channels-filter",
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
        padding: "4px 2px",
        fontFamily: lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit",
      },
    },
    h(
      "div",
      { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" } },
      h(
        "span",
        { style: { fontSize: 11, fontWeight: 700, color: p.textMuted } },
        su.channelsInDataset(chVals)
      ),
      h(
        "span",
        {
          "data-cy": "sidebar-channels-status",
          style: {
            fontSize: 11,
            fontWeight: 800,
            color: isFiltered ? p.accentText : p.textSubtle,
            padding: "1px 6px",
            borderRadius: 999,
            background: isFiltered ? p.accentBg : "transparent",
            border: isFiltered ? `1px solid ${p.accentBorder}` : "1px solid transparent",
          },
        },
        isFiltered ? su.channelsSliderRange(effLo, effHi) : su.channelsAll
      )
    ),
    h(FoDualRangeSlider, {
      min: sliderMin,
      max: sliderMax,
      step: 1,
      value: [effLo, effHi],
      color,
      dataCyPrefix: "sidebar-channels-slider",
      onCommit: commitRange,
    }),
    h(
      "div",
      {
        dir: "ltr",
        style: {
          display: "flex",
          justifyContent: "space-between",
          fontSize: 10,
          color: p.textSubtle,
          marginTop: -2,
        },
      },
      (su.channelsLegend || ["1 Gray", "2", "3 RGB", "4 RGBA"]).map((lbl, idx) =>
        h("span", { key: idx }, lbl)
      )
    ),
    h(_SidebarNumericRangeInputs, {
      minPlaceholder: su.channelsLimitMin,
      maxPlaceholder: su.channelsLimitMax,
      curLo,
      curHi,
      step: 1,
      absMin: sliderMin,
      absMax: sliderMax,
      onApply: commitRange,
      prefix: "sidebar-channels",
    }),
    isFiltered &&
      h(
        "button",
        {
          type: "button",
          "data-cy": "sidebar-channels-reset",
          onClick: (e) => {
            e.stopPropagation();
            onReset?.();
          },
          style: {
            marginTop: 2,
            padding: "4px 8px",
            borderRadius: 5,
            border: `1px solid ${p.border}`,
            background: p.cardAlt,
            color: p.text,
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
          },
        },
        su.resetBtn
      )
  );
}

export function FoSidebarBytesFilter({ datasetName, value, bounds, color, onChange, onReset }) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const su = tr.sidebarUi;
  const fetched = _useNumericFieldBounds(datasetName);

  const rawMin = Number.isFinite(bounds?.[0]) ? bounds[0] : fetched?.size_bytes?.min;
  const rawMax = Number.isFinite(bounds?.[1]) ? bounds[1] : fetched?.size_bytes?.max;
  const hasReal = Number.isFinite(rawMin) && Number.isFinite(rawMax);
  const bMin = hasReal ? Math.max(0, Math.floor(rawMin)) : 0;
  const bMax = hasReal ? Math.max(bMin + 1, Math.ceil(rawMax)) : 1000000;
  const step = Math.max(1, Math.round((bMax - bMin) / 200));

  const curLo = Number.isFinite(value?.[0]) ? value[0] : null;
  const curHi = Number.isFinite(value?.[1]) ? value[1] : null;
  const isFiltered = curLo !== null || curHi !== null;
  const effLo = curLo ?? bMin;
  const effHi = curHi ?? bMax;

  const commitRange = useCallback(
    ([nextLo, nextHi]) => {
      if (
        (nextLo === null || nextLo <= bMin) &&
        (nextHi === null || nextHi >= bMax)
      ) {
        onChange([null, null]);
        return;
      }
      onChange([nextLo ?? bMin, nextHi ?? bMax]);
    },
    [onChange, bMin, bMax]
  );

  return h(
    "div",
    {
      dir: tr.dir,
      "data-cy": "sidebar-bytes-filter",
      onMouseDown: (e) => e.stopPropagation(),
      onClick: (e) => e.stopPropagation(),
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 6,
        padding: "4px 2px",
        fontFamily: lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit",
      },
    },
    h(
      "div",
      { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, flexWrap: "wrap" } },
      h(
        "span",
        { style: { fontSize: 11, fontWeight: 700, color: p.textMuted } },
        hasReal ? su.bytesTotalRange(_formatBytesCompact(bMin), _formatBytesCompact(bMax)) : su.loading
      ),
      h(
        "span",
        {
          "data-cy": "sidebar-bytes-status",
          style: {
            fontSize: 11,
            fontWeight: 800,
            color: isFiltered ? p.accentText : p.textSubtle,
            padding: "1px 6px",
            borderRadius: 999,
            background: isFiltered ? p.accentBg : "transparent",
            border: isFiltered ? `1px solid ${p.accentBorder}` : "1px solid transparent",
          },
        },
        isFiltered
          ? su.bytesSelectedRange(_formatBytesCompact(effLo), _formatBytesCompact(effHi))
          : su.bytesAllSizes
      )
    ),
    hasReal &&
      h(FoDualRangeSlider, {
        min: bMin,
        max: bMax,
        step,
        value: [effLo, effHi],
        color,
        dataCyPrefix: "sidebar-bytes-slider",
        formatTick: _formatBytesCompact,
        onCommit: commitRange,
      }),
    h(_SidebarNumericRangeInputs, {
      minPlaceholder: su.bytesMinInput,
      maxPlaceholder: su.bytesMaxInput,
      curLo,
      curHi,
      step: 1,
      absMin: 0,
      absMax: Math.max(bMax, 1000000000),
      onApply: commitRange,
      prefix: "sidebar-bytes",
    }),
    isFiltered &&
      h(
        "button",
        {
          type: "button",
          "data-cy": "sidebar-bytes-reset",
          onClick: (e) => {
            e.stopPropagation();
            onReset?.();
          },
          style: {
            marginTop: 2,
            padding: "4px 8px",
            borderRadius: 5,
            border: `1px solid ${p.border}`,
            background: p.cardAlt,
            color: p.text,
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
          },
        },
        su.resetBtn
      )
  );
}


function _formatDurationHuman(sec, lang) {
  if (sec == null || !Number.isFinite(sec) || sec < 0) return "";
  const s = Math.max(1, Math.round(sec));
  if (s < 60) {
    if (lang === "fa") return `${s} ثانیه`;
    if (lang === "de") return `${s} Sek.`;
    return `${s}s`;
  }
  const mins = Math.floor(s / 60);
  const remS = s % 60;
  if (mins < 60) {
    if (lang === "fa") return remS > 0 ? `${mins} دقیقه و ${remS} ثانیه` : `${mins} دقیقه`;
    if (lang === "de") return remS > 0 ? `${mins} Min. ${remS} Sek.` : `${mins} Min.`;
    return remS > 0 ? `${mins}m ${remS}s` : `${mins}m`;
  }
  const hrs = Math.floor(mins / 60);
  const remM = mins % 60;
  if (lang === "fa") return remM > 0 ? `${hrs} ساعت و ${remM} دقیقه` : `${hrs} ساعت`;
  if (lang === "de") return remM > 0 ? `${hrs} Std. ${remM} Min.` : `${hrs} Std.`;
  return remM > 0 ? `${hrs}h ${remM}m` : `${hrs}h`;
}

function _stripDupStage(stages) {
  if (!Array.isArray(stages)) return null;
  const cleaned = stages.filter((st) => st?._uuid !== "fo_dup_filter_stage");
  return cleaned.length > 0 ? cleaned : null;
}

export function FoDuplicateResultBanner({ dupResult, onReopen, onExit }) {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const d = tr.duplicates;
  if (!dupResult || !dupResult.duplicate_sample_count) return null;

  return h(
    "div",
    {
      dir: tr.dir,
      "data-cy": "dup-result-banner",
      style: {
        width: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 10,
        padding: "7px 12px",
        borderRadius: 8,
        border: `1px solid ${p.accentBorder}`,
        background: p.accentBg,
        color: p.text,
        fontSize: 12.5,
        fontFamily: lang === "fa" ? "Tahoma, Vazirmatn, sans-serif" : "inherit",
      },
    },
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: 2 } },
      h(
        "div",
        { style: { fontWeight: 800, color: p.accentText, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
        h("span", null, d.bannerTitle(dupResult.duplicate_sample_count, dupResult.group_count, dupResult.extra_duplicate_count)),
        h(
          "span",
          {
            style: {
              fontSize: 10.5,
              fontWeight: 700,
              padding: "1px 7px",
              borderRadius: 99,
              border: `1px solid ${p.accentBorder}`,
              background: p.cardBg,
              color: p.accentText,
            },
          },
          String(dupResult.mode || "thinking").toUpperCase()
        )
      ),
      h("div", { style: { fontSize: 11.5, color: p.textMuted } }, d.resultHint)
    ),
    h(
      "div",
      { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
      h(
        "button",
        {
          type: "button",
          "data-cy": "dup-banner-rescan",
          onClick: onReopen,
          style: {
            padding: "5px 10px",
            borderRadius: 6,
            border: `1px solid ${p.border}`,
            background: p.cardBg,
            color: p.text,
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
          },
        },
        d.reScanBtn
      ),
      h(
        "button",
        {
          type: "button",
          "data-cy": "dup-banner-exit",
          onClick: onExit,
          style: {
            padding: "5px 11px",
            borderRadius: 6,
            border: `1px solid ${p.accentBorder}`,
            background: p.accent,
            color: "#ffffff",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
          },
        },
        d.exitDupBtn
      )
    )
  );
}

export function FoDuplicateModalHost({
  open,
  onClose,
  datasetName,
  viewStages,
  filters,
  savedViewSlug,
  activeJob,
  onJobChange,
  onAppliedResult,
}) {
  const [lang] = useFoLang();
  const themeMode = useFoThemeMode();
  const p = getFoPalette(themeMode);
  const tr = getTranslations(lang);
  const d = tr.duplicates;

  const [selectedMode, setSelectedMode] = useState("thinking");
  const [caps, setCaps] = useState(null);
  const [capsLoading, setCapsLoading] = useState(false);
  const [capsError, setCapsError] = useState(null);
  const [setupJob, setSetupJob] = useState(null);
  const [zeroDupInfo, setZeroDupInfo] = useState(null);

  const loadCapabilities = useCallback(() => {
    if (!datasetName) return;
    setCapsLoading(true);
    setCapsError(null);
    const body = {
      dataset: datasetName,
      view: _stripDupStage(viewStages),
      filters: filters || null,
      saved_view_slug: savedViewSlug || null,
    };
    fetch("/disk-dataset/duplicates/capabilities", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data || data.ok === false) {
          setCapsError(data?.error || "Failed to inspect capabilities");
          return;
        }
        setCaps(data);
        if (data.setup_job && data.setup_job.status === "running") {
          setSetupJob(data.setup_job);
        }
      })
      .catch((err) => setCapsError(String(err)))
      .finally(() => setCapsLoading(false));
  }, [datasetName, viewStages, filters, savedViewSlug]);

  useEffect(() => {
    if (!open) return;
    setZeroDupInfo(null);
    loadCapabilities();
  }, [open, loadCapabilities]);

  useEffect(() => {
    if (!setupJob || setupJob.status !== "running") return;
    let alive = true;
    const timer = setInterval(() => {
      fetch("/disk-dataset/duplicates/setup-max-status")
        .then((r) => r.json())
        .then((data) => {
          if (!alive || !data?.job) return;
          setSetupJob(data.job);
          if (data.job.status === "completed") {
            loadCapabilities();
          }
        })
        .catch(() => {});
    }, 900);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [setupJob?.status, loadCapabilities]);

  useEffect(() => {
    if (!activeJob || !activeJob.job_id || activeJob.status !== "running") return;
    let alive = true;
    const timer = setInterval(() => {
      fetch(`/disk-dataset/duplicates/status?job_id=${encodeURIComponent(activeJob.job_id)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!alive || !data || data.ok === false) return;
          onJobChange(data);
          if (data.status === "completed" && data.result) {
            if (data.result.duplicate_sample_count > 0) {
              onAppliedResult(data.result);
              onClose();
            } else {
              setZeroDupInfo(data.result);
            }
          }
        })
        .catch(() => {});
    }, 350);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [activeJob?.job_id, activeJob?.status, onJobChange, onAppliedResult, onClose]);

  const handleStartScan = () => {
    if (!datasetName) return;
    setZeroDupInfo(null);
    const body = {
      dataset: datasetName,
      mode: selectedMode,
      view: _stripDupStage(viewStages),
      filters: filters || null,
      saved_view_slug: savedViewSlug || null,
    };
    fetch("/disk-dataset/duplicates/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data || data.ok === false) {
          onJobChange({ status: "failed", error: data?.error || "Failed to start scan" });
          return;
        }
        onJobChange(data);
      })
      .catch((err) => onJobChange({ status: "failed", error: String(err) }));
  };

  const handleCancelScan = () => {
    if (!activeJob?.job_id) return;
    fetch("/disk-dataset/duplicates/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_id: activeJob.job_id }),
    }).catch(() => {});
  };

  const handleSetupMax = () => {
    fetch("/disk-dataset/duplicates/setup-max", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ install_opencv: !caps?.packages?.cv2 }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.job) setSetupJob(data.job);
      })
      .catch((err) => setSetupJob({ status: "failed", error: String(err) }));
  };

  if (!open) return null;

  const isRunning = activeJob?.status === "running";
  const sampleCount = caps?.sample_count ?? 0;
  const maxEngine = caps?.max_engine || {};
  const hw = caps?.hardware || {};
  const pkgs = caps?.packages || {};
  const ests = caps?.estimates || {};

  const modeCards = [
    {
      id: "fast",
      name: d.modeFastName,
      tag: d.modeFastTag,
      engine: d.modeFastEngine,
      desc: d.modeFastDesc,
      est: ests.fast,
      badge: d.readyBadge,
      badgeTone: "green",
      recommended: false,
    },
    {
      id: "thinking",
      name: d.modeThinkingName,
      tag: d.modeThinkingTag,
      engine: d.modeThinkingEngine,
      desc: d.modeThinkingDesc,
      est: ests.thinking,
      badge: d.recommendedBadge,
      badgeTone: "blue",
      recommended: true,
    },
    {
      id: "max",
      name: d.modeMaxName,
      tag: d.modeMaxTag,
      engine: d.modeMaxEngine,
      desc: d.modeMaxDesc,
      est: ests.max,
      badge: maxEngine.ready
        ? d.readyBadge
        : maxEngine.can_run
        ? d.needsDownloadBadge
        : d.needsInstallBadge,
      badgeTone: maxEngine.ready ? "green" : maxEngine.can_run ? "amber" : "red",
      recommended: false,
    },
  ];

  const canStart =
    !isRunning &&
    !capsLoading &&
    sampleCount >= 2 &&
    (selectedMode !== "max" || Boolean(maxEngine.can_run)) &&
    setupJob?.status !== "running";

  const pct = Math.max(0, Math.min(100, Math.round(activeJob?.progress || 0)));
  const phaseLabel =
    d.phases?.[activeJob?.phase] || activeJob?.phase || d.phases.starting;

  const toneStyle = (tone) => {
    if (tone === "green") return { bg: p.greenBg, bd: p.greenBorder, fg: p.greenText };
    if (tone === "blue") return { bg: p.blueBg, bd: p.blueBorder, fg: p.blueText };
    if (tone === "amber") return { bg: p.amberBg, bd: p.amberBorder, fg: p.amberText };
    return { bg: p.redBg, bd: p.redBorder, fg: p.redText };
  };

  return h(
    "div",
    {
      "data-cy": "dup-modal-backdrop",
      onClick: (ev) => {
        if (ev.target === ev.currentTarget && !isRunning) onClose();
      },
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "rgba(0,0,0,0.62)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      },
    },
    h(
      "div",
      {
        dir: tr.dir,
        "data-cy": "dup-modal-dialog",
        onClick: (ev) => ev.stopPropagation(),
        style: {
          width: "min(760px, 96vw)",
          maxHeight: "90vh",
          overflowY: "auto",
          borderRadius: 14,
          border: `1px solid ${p.border}`,
          background: p.cardBg,
          color: p.text,
          boxShadow: p.shadow,
          padding: "18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          fontFamily: lang === "fa" ? "Tahoma, Vazirmatn, sans-serif" : "inherit",
        },
      },
      h(
        "div",
        { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 } },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 4 } },
          h("div", { style: { fontSize: 17, fontWeight: 800 } }, d.title),
          h("div", { style: { fontSize: 12.5, color: p.textMuted } }, d.subtitle)
        ),
        !isRunning &&
          h(
            "button",
            {
              type: "button",
              "data-cy": "dup-modal-close",
              onClick: onClose,
              style: {
                width: 30,
                height: 30,
                borderRadius: 8,
                border: `1px solid ${p.border}`,
                background: p.cardAlt,
                color: p.text,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
                flexShrink: 0,
              },
            },
            "×"
          )
      ),
      capsLoading &&
        h(
          "div",
          {
            style: {
              padding: "12px 14px",
              borderRadius: 10,
              border: `1px solid ${p.borderSoft}`,
              background: p.cardAlt,
              fontSize: 13,
              color: p.textMuted,
            },
          },
          d.loadingCaps
        ),
      capsError &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${p.redBorder}`,
              background: p.redBg,
              color: p.redText,
              fontSize: 12.5,
            },
          },
          `${d.errorPrefix} ${capsError}`
        ),
      caps &&
        h(
          "div",
          { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
          h(
            "span",
            {
              "data-cy": "dup-scope-badge",
              style: {
                padding: "4px 10px",
                borderRadius: 99,
                border: `1px solid ${p.blueBorder}`,
                background: p.blueBg,
                color: p.blueText,
                fontSize: 12,
                fontWeight: 700,
              },
            },
            d.scopeCount(sampleCount)
          ),
          (selectedMode === "max" ? caps.cached_max_count : caps.cached_fast_count) > 0 &&
            h(
              "span",
              {
                style: {
                  padding: "4px 10px",
                  borderRadius: 99,
                  border: `1px solid ${p.greenBorder}`,
                  background: p.greenBg,
                  color: p.greenText,
                  fontSize: 12,
                  fontWeight: 700,
                },
              },
              d.cachedNote(selectedMode === "max" ? caps.cached_max_count : caps.cached_fast_count)
            ),
          h(
            "span",
            {
              style: {
                padding: "4px 10px",
                borderRadius: 99,
                border: `1px solid ${p.border}`,
                background: p.cardAlt,
                color: p.textMuted,
                fontSize: 11.5,
                fontWeight: 600,
              },
            },
            `${hw.cuda_available ? hw.gpu_name : d.hwCores(hw.cpu_cores || 4)}`
          )
        ),
      !isRunning &&
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 10 } },
          h("div", { style: { fontSize: 13, fontWeight: 700, color: p.textMuted } }, d.chooseMode),
          h(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                gap: 10,
              },
            },
            modeCards.map((mc) => {
              const active = selectedMode === mc.id;
              const ts = toneStyle(mc.badgeTone);
              return h(
                "button",
                {
                  key: mc.id,
                  type: "button",
                  "data-cy": `dup-mode-${mc.id}`,
                  onClick: () => setSelectedMode(mc.id),
                  style: {
                    textAlign: "start",
                    padding: "12px 13px",
                    borderRadius: 11,
                    border: active ? `2px solid ${p.accent}` : `1px solid ${p.border}`,
                    background: active ? p.accentBg : p.cardAlt,
                    color: p.text,
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    transition: "border-color 0.15s ease, background 0.15s ease",
                  },
                },
                h(
                  "div",
                  { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 } },
                  h("span", { style: { fontSize: 15, fontWeight: 900, letterSpacing: "0.02em" } }, mc.name),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: "2px 7px",
                        borderRadius: 99,
                        border: `1px solid ${ts.bd}`,
                        background: ts.bg,
                        color: ts.fg,
                      },
                    },
                    mc.badge
                  )
                ),
                h("div", { style: { fontSize: 11.5, fontWeight: 700, color: p.accentText } }, mc.tag),
                h("div", { style: { fontSize: 11, color: p.textSubtle } }, mc.engine),
                h("div", { style: { fontSize: 12, color: p.textMuted, lineHeight: 1.45 } }, mc.desc),
                mc.est &&
                  h(
                    "div",
                    {
                      "data-cy": `dup-est-${mc.id}`,
                      style: {
                        marginTop: "auto",
                        paddingTop: 6,
                        borderTop: `1px dashed ${p.border}`,
                        fontSize: 12,
                        fontWeight: 800,
                        color: p.text,
                      },
                    },
                    `${d.estPrefix} ~${_formatDurationHuman(mc.est.est_sec, lang)}`
                  )
              );
            })
          )
        ),
      !isRunning &&
        selectedMode === "max" &&
        caps &&
        h(
          "div",
          {
            "data-cy": "dup-max-diagnostics",
            style: {
              padding: "12px 14px",
              borderRadius: 10,
              border: `1px solid ${maxEngine.ready ? p.greenBorder : p.amberBorder}`,
              background: maxEngine.ready ? p.greenBg : p.amberBg,
              display: "flex",
              flexDirection: "column",
              gap: 8,
              fontSize: 12,
            },
          },
          h("div", { style: { fontWeight: 800, fontSize: 13 } }, d.maxPanelTitle),
          h(
            "div",
            { style: { color: p.text } },
            `${d.hwDevice}: `,
            h(
              "strong",
              null,
              hw.cuda_available
                ? d.hwGpuReady(hw.gpu_name || "CUDA")
                : hw.has_nvidia_gpu
                ? d.hwGpuNoCuda(hw.gpu_name || "NVIDIA")
                : d.hwCpuOnly
            )
          ),
          h(
            "div",
            { style: { display: "flex", flexWrap: "wrap", gap: 6 } },
            [
              { label: "PyTorch", ok: Boolean(pkgs.torch), info: pkgs.torch || d.pkgMissing },
              { label: "TorchVision", ok: Boolean(pkgs.torchvision), info: pkgs.torchvision || d.pkgMissing },
              { label: "OpenCV", ok: Boolean(pkgs.cv2), info: pkgs.cv2 || d.pkgMissing },
              {
                label: maxEngine.model_name || "EfficientNet-B0",
                ok: Boolean(maxEngine.weights_cached),
                info: maxEngine.weights_cached
                  ? d.weightsReady
                  : d.weightsMissing(maxEngine.model_size_mb || 20.5),
              },
            ].map((item) =>
              h(
                "span",
                {
                  key: item.label,
                  style: {
                    padding: "3px 8px",
                    borderRadius: 6,
                    border: `1px solid ${item.ok ? p.greenBorder : p.redBorder}`,
                    background: p.cardBg,
                    color: item.ok ? p.greenText : p.redText,
                    fontSize: 11.5,
                    fontWeight: 700,
                  },
                },
                `${item.ok ? "✓" : "✗"} ${item.label}: ${item.info}`
              )
            )
          ),
          !maxEngine.ready &&
            h(
              "div",
              { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 2 } },
              !maxEngine.can_run && h("div", { style: { color: p.redText, fontWeight: 700 } }, d.whyMaxNotReady),
              h("div", { style: { fontSize: 11.5, color: p.textMuted } }, d.autoInstallHint),
              setupJob?.status === "running"
                ? h(
                    "div",
                    { style: { display: "flex", flexDirection: "column", gap: 6 } },
                    h(
                      "div",
                      { style: { fontWeight: 700, color: p.blueText } },
                      `${d.autoInstallRunning} (${Math.round(setupJob.progress || 0)}%) — ${setupJob.message || ""}`
                    ),
                    h(
                      "div",
                      { style: { width: "100%", height: 8, borderRadius: 99, background: p.trackBg, overflow: "hidden" } },
                      h("div", {
                        style: {
                          width: `${Math.max(4, Math.min(100, setupJob.progress || 0))}%`,
                          height: "100%",
                          background: p.blue,
                          transition: "width 0.3s ease",
                        },
                      })
                    )
                  )
                : h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
                    h(
                      "button",
                      {
                        type: "button",
                        "data-cy": "dup-setup-max-btn",
                        onClick: handleSetupMax,
                        style: {
                          padding: "7px 13px",
                          borderRadius: 8,
                          border: `1px solid ${p.blueBorder}`,
                          background: p.blue,
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        },
                      },
                      setupJob?.status === "failed" ? d.autoInstallRetry : d.autoInstallBtn
                    ),
                    setupJob?.status === "completed" &&
                      h("span", { style: { color: p.greenText, fontWeight: 700 } }, d.autoInstallDone)
                  ),
              setupJob?.status === "failed" &&
                setupJob.error &&
                h(
                  "pre",
                  {
                    style: {
                      margin: 0,
                      padding: 8,
                      borderRadius: 6,
                      background: p.cardBg,
                      border: `1px solid ${p.redBorder}`,
                      color: p.redText,
                      fontSize: 11,
                      whiteSpace: "pre-wrap",
                      maxHeight: 110,
                      overflowY: "auto",
                    },
                  },
                  setupJob.error
                )
            )
        ),
      isRunning &&
        h(
          "div",
          {
            "data-cy": "dup-progress-panel",
            style: {
              padding: "16px",
              borderRadius: 12,
              border: `1px solid ${p.blueBorder}`,
              background: p.cardAlt,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            },
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
            h("div", { style: { fontSize: 14, fontWeight: 800, color: p.blueText } }, d.scanningTitle),
            h("div", { "data-cy": "dup-progress-pct", style: { fontSize: 16, fontWeight: 900 } }, `${pct}%`)
          ),
          h(
            "div",
            { style: { width: "100%", height: 12, borderRadius: 99, background: p.trackBg, overflow: "hidden" } },
            h("div", {
              className: "fo-dup-pulse",
              style: {
                width: `${Math.max(3, pct)}%`,
                height: "100%",
                borderRadius: 99,
                background: `linear-gradient(90deg, ${p.blue}, ${p.accent})`,
                transition: "width 0.25s ease",
              },
            })
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 12 } },
            h("span", { style: { fontWeight: 700, color: p.text } }, phaseLabel),
            activeJob?.total > 0 &&
              h("span", { style: { color: p.textMuted } }, d.processedOf(activeJob.processed || 0, activeJob.total))
          ),
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, fontSize: 12, color: p.textMuted } },
            h(
              "span",
              { "data-cy": "dup-progress-eta" },
              `${d.etaLabel} `,
              h(
                "strong",
                { style: { color: p.text } },
                activeJob?.eta_sec != null ? _formatDurationHuman(activeJob.eta_sec, lang) : d.calculating
              )
            ),
            h(
              "span",
              null,
              `${d.elapsedLabel} `,
              h("strong", { style: { color: p.text } }, _formatDurationHuman(activeJob?.elapsed_sec || 0, lang))
            )
          )
        ),
      !isRunning &&
        activeJob?.status === "failed" &&
        activeJob.error &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${p.redBorder}`,
              background: p.redBg,
              color: p.redText,
              fontSize: 12.5,
            },
          },
          `${d.errorPrefix} ${activeJob.error}`
        ),
      !isRunning &&
        activeJob?.status === "cancelled" &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${p.amberBorder}`,
              background: p.amberBg,
              color: p.amberText,
              fontSize: 12.5,
              fontWeight: 700,
            },
          },
          d.cancelledMsg
        ),
      !isRunning &&
        zeroDupInfo &&
        h(
          "div",
          {
            "data-cy": "dup-zero-result",
            style: {
              padding: "12px 14px",
              borderRadius: 10,
              border: `1px solid ${p.greenBorder}`,
              background: p.greenBg,
              color: p.greenText,
              display: "flex",
              flexDirection: "column",
              gap: 3,
            },
          },
          h("div", { style: { fontWeight: 800, fontSize: 13.5 } }, d.zeroDupTitle),
          h("div", { style: { fontSize: 12 } }, d.zeroDupDesc(zeroDupInfo.sample_count || sampleCount, zeroDupInfo.mode || selectedMode))
        ),
      !isRunning &&
        caps &&
        sampleCount < 2 &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${p.amberBorder}`,
              background: p.amberBg,
              color: p.amberText,
              fontSize: 12.5,
            },
          },
          d.minSamplesMsg
        ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", paddingTop: 4 } },
        isRunning
          ? [
              h(
                "button",
                {
                  key: "min",
                  type: "button",
                  onClick: onClose,
                  style: {
                    padding: "8px 13px",
                    borderRadius: 8,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                d.minimizeBtn
              ),
              h(
                "button",
                {
                  key: "cancel",
                  type: "button",
                  "data-cy": "dup-cancel-btn",
                  onClick: handleCancelScan,
                  style: {
                    padding: "8px 14px",
                    borderRadius: 8,
                    border: `1px solid ${p.redBorder}`,
                    background: p.red,
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                d.cancelScanBtn
              ),
            ]
          : [
              h(
                "button",
                {
                  key: "close",
                  type: "button",
                  onClick: onClose,
                  style: {
                    padding: "8px 14px",
                    borderRadius: 8,
                    border: `1px solid ${p.border}`,
                    background: p.cardAlt,
                    color: p.text,
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  },
                },
                d.closeBtn
              ),
              h(
                "button",
                {
                  key: "start",
                  type: "button",
                  "data-cy": "dup-start-btn",
                  disabled: !canStart,
                  onClick: handleStartScan,
                  style: {
                    padding: "8px 18px",
                    borderRadius: 8,
                    border: `1px solid ${canStart ? p.accentBorder : p.border}`,
                    background: canStart ? p.accent : p.cardAlt,
                    color: canStart ? "#ffffff" : p.textSubtle,
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: canStart ? "pointer" : "not-allowed",
                    opacity: canStart ? 1 : 0.65,
                  },
                },
                d.startScanBtn
              ),
            ]
      )
    )
  );
}


const SAVE_EXIT_I18N = {
  en: {
    headerBtn: "Save / Exit",
    headerTitle: "Save all changes to App & Disk (if Sync ON) or cleanly shut down app & terminal",
    title: "Save Changes & Safe Exit",
    subtitle: "Guarantees all database edits and disk labels (when Sync is ON) are completely written before closing.",
    loadingPlan: "Inspecting datasets & sync state...",
    estPrefix: "Estimated save time:",
    syncOnBadge: "Sync ON · App + Disk",
    syncOffBadge: "Sync OFF · App Only",
    dirtyCount: (n) => `${n} unsynced label file(s)`,
    allClean: "Up to date",
    saveOnlyBtn: "Save All Changes",
    saveExitBtn: "Save & Shut Down App",
    closeBtn: "Close",
    savingTitle: "Saving & Verifying All Changes...",
    etaLabel: "Est. remaining:",
    savedSuccessTitle: "All changes saved successfully!",
    savedSuccessDesc: (n, sec) => `Verified database persistence and synced ${n} disk label file(s) in ${sec}s.`,
    shutdownDoneTitle: "All changes saved — Application closed safely",
    shutdownDoneDesc: "The local server and CMD/terminal have shut down cleanly. You may now close this browser tab.",
    autoCloseNote: "Note: Closing this browser tab directly or pressing Ctrl+C in CMD also automatically saves all changes before exiting.",
    errorPrefix: "Save error:",
  },
  de: {
    headerBtn: "Speichern / Beenden",
    headerTitle: "Alle Änderungen in App & Disk (falls Sync EIN) speichern oder App & Terminal sauber beenden",
    title: "Änderungen speichern & sicher beenden",
    subtitle: "Stellt sicher, dass alle Datenbank- und Disk-Änderungen (bei aktivem Sync) vor dem Schließen vollständig geschrieben sind.",
    loadingPlan: "Prüfe Datensätze & Sync-Status...",
    estPrefix: "Geschätzte Dauer:",
    syncOnBadge: "Sync EIN · App + Disk",
    syncOffBadge: "Sync AUS · Nur App",
    dirtyCount: (n) => `${n} geänderte Label-Datei(en)`,
    allClean: "Aktuell",
    saveOnlyBtn: "Alle Änderungen speichern",
    saveExitBtn: "Speichern & Programm beenden",
    closeBtn: "Schließen",
    savingTitle: "Änderungen werden gespeichert & geprüft...",
    etaLabel: "Restzeit ca.:",
    savedSuccessTitle: "Alle Änderungen erfolgreich gespeichert!",
    savedSuccessDesc: (n, sec) => `Datenbank geprüft und ${n} Disk-Label-Datei(en) in ${sec} Sek. synchronisiert.`,
    shutdownDoneTitle: "Gespeichert — Programm sicher beendet",
    shutdownDoneDesc: "Der lokale Server und das Terminal wurden sauber beendet. Sie können diesen Tab jetzt schließen.",
    autoCloseNote: "Hinweis: Beim Schließen dieses Tabs oder bei Strg+C im Terminal werden Änderungen ebenfalls automatisch vor dem Beenden gespeichert.",
    errorPrefix: "Speicherfehler:",
  },
  fa: {
    headerBtn: "ذخیره / خروج",
    headerTitle: "ذخیره مطمئن تمام تغییرات در برنامه و دیسک (در صورت روشن بودن Sync) یا بستن ایمن برنامه و CMD",
    title: "ذخیره تمام تغییرات و خروج امن",
    subtitle: "اطمینان می‌دهد پیش از بستن برنامه، تمام تغییرات در برنامه و (در صورت روشن بودن Sync) روی فایل‌های دیسک به‌طور کامل ثبت شوند.",
    loadingPlan: "در حال بررسی دیتاست‌ها و وضعیت همگام‌سازی...",
    estPrefix: "زمان تقریبی ذخیره:",
    syncOnBadge: "Sync روشن · برنامه + دیسک",
    syncOffBadge: "Sync خاموش · فقط برنامه",
    dirtyCount: (n) => `${n} فایل لیبل در انتظار ثبت`,
    allClean: "به‌روز است",
    saveOnlyBtn: "ذخیره تمام تغییرات",
    saveExitBtn: "ذخیره و بستن کامل برنامه",
    closeBtn: "بستن",
    savingTitle: "در حال ثبت و تأیید تمام تغییرات...",
    etaLabel: "زمان تقریبی باقی‌مانده:",
    savedSuccessTitle: "تمام تغییرات با موفقیت ذخیره شد!",
    savedSuccessDesc: (n, sec) => `پایگاه‌داده تأیید و ${n} فایل لیبل روی دیسک در ${sec} ثانیه ثبت شد.`,
    shutdownDoneTitle: "تمام تغییرات با موفقیت ذخیره شد — برنامه بسته شد",
    shutdownDoneDesc: "سرور محلی و پنجره CMD به‌صورت امن بسته شدند. اکنون می‌توانید این تب مرورگر را ببندید.",
    autoCloseNote: "نکته: در صورت بستن مستقیم تب مرورگر یا زدن Ctrl+C در CMD نیز تمام تغییرات قبل از خروج به‌صورت خودکار ذخیره می‌شوند.",
    errorPrefix: "خطا در ذخیره‌سازی:",
  },
};

function _getActiveDatasetFromUrl() {
  try {
    const m = window.location.pathname.match(/^\/datasets\/([^/?#]+)/);
    if (m && m[1]) return decodeURIComponent(m[1]);
  } catch (_e) {}
  return null;
}

function _getOrCreateTabId() {
  try {
    let tid = window.sessionStorage.getItem("fo_studio_tab_id");
    if (!tid) {
      tid = `tab_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem("fo_studio_tab_id", tid);
    }
    return tid;
  } catch (_e) {
    return `tab_${Date.now().toString(36)}`;
  }
}

export function FoSessionLifecycleGuard() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.__foLifecycleGuardMounted) return;
    window.__foLifecycleGuardMounted = true;

    const tabId = _getOrCreateTabId();
    const sendHeartbeat = () => {
      if (window.__foShutdownDone) return;
      const ds = _getActiveDatasetFromUrl();
      fetch("/disk-dataset/client/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tab_id: tabId, dataset: ds }),
        keepalive: true,
      }).catch(() => {});
    };

    sendHeartbeat();
    const timer = setInterval(sendHeartbeat, 12000);

    const onCloseSignal = () => {
      if (window.__foShutdownDone) return;
      const ds = _getActiveDatasetFromUrl();
      const payload = JSON.stringify({ tab_id: tabId, dataset: ds });
      try {
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/disk-dataset/client/tab-close", blob);
          return;
        }
      } catch (_e) {}
      try {
        fetch("/disk-dataset/client/tab-close", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          keepalive: true,
        }).catch(() => {});
      } catch (_e) {}
    };

    window.addEventListener("pagehide", onCloseSignal);
    window.addEventListener("beforeunload", onCloseSignal);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", onCloseSignal);
      window.removeEventListener("beforeunload", onCloseSignal);
      window.__foLifecycleGuardMounted = false;
    };
  }, []);

  return null;
}

export function FoSaveExitHeaderButton() {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = SAVE_EXIT_I18N[lang] || SAVE_EXIT_I18N.en;

  return h(
    "button",
    {
      type: "button",
      "data-cy": "header-save-exit-btn",
      title: tr.headerTitle,
      onClick: () => window.dispatchEvent(new CustomEvent("fo-save-exit-open")),
      style: {
        height: 32,
        padding: "0 11px",
        borderRadius: 8,
        border: `1px solid ${p.greenBorder}`,
        background: p.greenBg,
        color: p.greenText,
        fontSize: 12,
        fontWeight: 800,
        cursor: "pointer",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        whiteSpace: "nowrap",
        marginInlineEnd: 6,
        fontFamily: lang === "fa" ? "Tahoma, Vazirmatn, sans-serif" : "inherit",
      },
    },
    h(
      "svg",
      { width: 14, height: 14, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true" },
      h("path", {
        d: "M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-5 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z",
      })
    ),
    tr.headerBtn
  );
}

export function FoSaveExitModalHost() {
  const [open, setOpen] = useState(false);
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const baseTr = getTranslations(lang);
  const tr = SAVE_EXIT_I18N[lang] || SAVE_EXIT_I18N.en;

  const [plan, setPlan] = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [job, setJob] = useState(null);
  const [shutdownDone, setShutdownDone] = useState(false);

  const loadPlan = useCallback(() => {
    setPlanLoading(true);
    fetch("/disk-dataset/save-plan")
      .then((r) => r.json())
      .then((data) => {
        if (data && data.ok) setPlan(data);
      })
      .catch(() => {})
      .finally(() => setPlanLoading(false));
  }, []);

  useEffect(() => {
    const onOpen = () => {
      setJob(null);
      setShutdownDone(false);
      setOpen(true);
      loadPlan();
    };
    window.addEventListener("fo-save-exit-open", onOpen);
    return () => window.removeEventListener("fo-save-exit-open", onOpen);
  }, [loadPlan]);

  useEffect(() => {
    if (!job || !job.job_id || job.status !== "running") return;
    let alive = true;
    const timer = setInterval(() => {
      fetch(`/disk-dataset/save-status?job_id=${encodeURIComponent(job.job_id)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!alive || !data || !data.ok) return;
          setJob(data);
          if (data.status === "completed") {
            if (data.shutdown_scheduled) {
              window.__foShutdownDone = true;
              setShutdownDone(true);
              setTimeout(() => {
                try {
                  window.open("", "_self");
                  window.close();
                } catch (_e) {}
              }, 450);
            } else {
              loadPlan();
            }
          }
        })
        .catch(() => {});
    }, 280);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [job?.job_id, job?.status, loadPlan]);

  const startSave = (shutdownAfter) => {
    setJob({ status: "running", progress: 4, eta_sec: plan?.est_sec ?? 1.0, message: tr.savingTitle });
    fetch("/disk-dataset/save-start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataset: null, shutdown_after: Boolean(shutdownAfter) }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data || !data.ok) {
          setJob({ status: "failed", error: data?.error || "Failed to start save" });
          return;
        }
        setJob(data);
      })
      .catch((err) => setJob({ status: "failed", error: String(err) }));
  };

  if (!open) return null;

  const isRunning = job?.status === "running";
  const pct = Math.max(0, Math.min(100, Math.round(job?.progress || 0)));

  return h(
    "div",
    {
      "data-cy": "save-exit-backdrop",
      onClick: (ev) => {
        if (ev.target === ev.currentTarget && !isRunning && !shutdownDone) setOpen(false);
      },
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 100000,
        background: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(3px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      },
    },
    h(
      "div",
      {
        dir: baseTr.dir,
        "data-cy": "save-exit-dialog",
        onClick: (ev) => ev.stopPropagation(),
        style: {
          width: "min(580px, 95vw)",
          maxHeight: "88vh",
          overflowY: "auto",
          borderRadius: 14,
          border: `1px solid ${p.border}`,
          background: p.cardBg,
          color: p.text,
          boxShadow: p.shadow,
          padding: "18px 20px",
          display: "flex",
          flexDirection: "column",
          gap: 13,
          fontFamily: lang === "fa" ? "Tahoma, Vazirmatn, sans-serif" : "inherit",
        },
      },
      h(
        "div",
        { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 } },
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 4 } },
          h("div", { style: { fontSize: 16.5, fontWeight: 800 } }, tr.title),
          h("div", { style: { fontSize: 12.2, color: p.textMuted } }, tr.subtitle)
        ),
        !isRunning &&
          !shutdownDone &&
          h(
            "button",
            {
              type: "button",
              "data-cy": "save-exit-close",
              onClick: () => setOpen(false),
              style: {
                width: 30,
                height: 30,
                borderRadius: 8,
                border: `1px solid ${p.border}`,
                background: p.cardAlt,
                color: p.text,
                fontSize: 16,
                fontWeight: 700,
                cursor: "pointer",
              },
            },
            "×"
          )
      ),
      planLoading &&
        !isRunning &&
        h("div", { style: { fontSize: 12.5, color: p.textMuted } }, tr.loadingPlan),
      plan &&
        !shutdownDone &&
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 7 } },
          h(
            "div",
            { style: { fontSize: 12.5, fontWeight: 800, color: p.blueText } },
            `${tr.estPrefix} ~${_formatDurationHuman(plan.est_sec || 1, lang)}`
          ),
          (plan.datasets || []).map((ds) =>
            h(
              "div",
              {
                key: ds.name,
                style: {
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 6,
                  padding: "7px 10px",
                  borderRadius: 8,
                  border: `1px solid ${p.borderSoft}`,
                  background: p.cardAlt,
                  fontSize: 12,
                },
              },
              h("span", { style: { fontWeight: 700 } }, ds.name),
              h(
                "div",
                { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } },
                h(
                  "span",
                  {
                    style: {
                      padding: "2px 7px",
                      borderRadius: 99,
                      border: `1px solid ${ds.sync_enabled ? p.greenBorder : p.border}`,
                      background: ds.sync_enabled ? p.greenBg : p.cardBg,
                      color: ds.sync_enabled ? p.greenText : p.textMuted,
                      fontSize: 11,
                      fontWeight: 700,
                    },
                  },
                  ds.sync_enabled ? tr.syncOnBadge : tr.syncOffBadge
                ),
                ds.sync_enabled &&
                  h(
                    "span",
                    {
                      style: {
                        fontSize: 11,
                        fontWeight: 700,
                        color: ds.modified_labels_count > 0 ? p.amberText : p.greenText,
                      },
                    },
                    ds.modified_labels_count > 0 ? tr.dirtyCount(ds.modified_labels_count) : tr.allClean
                  )
              )
            )
          )
        ),
      isRunning &&
        h(
          "div",
          {
            "data-cy": "save-progress-panel",
            style: {
              padding: "13px 14px",
              borderRadius: 10,
              border: `1px solid ${p.blueBorder}`,
              background: p.cardAlt,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            },
          },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
            h("span", { style: { fontSize: 13.5, fontWeight: 800, color: p.blueText } }, tr.savingTitle),
            h("span", { style: { fontSize: 14.5, fontWeight: 900 } }, `${pct}%`)
          ),
          h(
            "div",
            { style: { width: "100%", height: 10, borderRadius: 99, background: p.trackBg, overflow: "hidden" } },
            h("div", {
              className: "fo-dup-pulse",
              style: {
                width: `${Math.max(4, pct)}%`,
                height: "100%",
                borderRadius: 99,
                background: `linear-gradient(90deg, ${p.green}, ${p.blue})`,
                transition: "width 0.2s ease",
              },
            })
          ),
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 6, fontSize: 11.8, color: p.textMuted } },
            h("span", null, job.message || ""),
            h("span", null, `${tr.etaLabel} ${_formatDurationHuman(job.eta_sec ?? 0, lang)}`)
          )
        ),
      job?.status === "completed" &&
        !shutdownDone &&
        h(
          "div",
          {
            "data-cy": "save-success-banner",
            style: {
              padding: "11px 13px",
              borderRadius: 10,
              border: `1px solid ${p.greenBorder}`,
              background: p.greenBg,
              color: p.greenText,
              display: "flex",
              flexDirection: "column",
              gap: 3,
            },
          },
          h("div", { style: { fontWeight: 800, fontSize: 13.5 } }, `✓ ${tr.savedSuccessTitle}`),
          h(
            "div",
            { style: { fontSize: 12 } },
            tr.savedSuccessDesc(job.result?.synced_label_files ?? 0, job.result?.elapsed_sec ?? 0)
          )
        ),
      shutdownDone &&
        h(
          "div",
          {
            "data-cy": "save-shutdown-done",
            style: {
              padding: "14px 16px",
              borderRadius: 10,
              border: `1px solid ${p.greenBorder}`,
              background: p.greenBg,
              color: p.greenText,
              display: "flex",
              flexDirection: "column",
              gap: 5,
            },
          },
          h("div", { style: { fontWeight: 900, fontSize: 14.5 } }, `✓ ${tr.shutdownDoneTitle}`),
          h("div", { style: { fontSize: 12.5 } }, tr.shutdownDoneDesc)
        ),
      job?.status === "failed" &&
        h(
          "div",
          {
            style: {
              padding: "10px 12px",
              borderRadius: 8,
              border: `1px solid ${p.redBorder}`,
              background: p.redBg,
              color: p.redText,
              fontSize: 12.5,
            },
          },
          `${tr.errorPrefix} ${job.error}`
        ),
      !shutdownDone &&
        h("div", { style: { fontSize: 11.5, color: p.textSubtle } }, tr.autoCloseNote),
      !isRunning &&
        !shutdownDone &&
        h(
          "div",
          { style: { display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap", paddingTop: 4 } },
          h(
            "button",
            {
              type: "button",
              onClick: () => setOpen(false),
              style: {
                padding: "8px 13px",
                borderRadius: 8,
                border: `1px solid ${p.border}`,
                background: p.cardAlt,
                color: p.text,
                fontSize: 12.5,
                fontWeight: 700,
                cursor: "pointer",
              },
            },
            tr.closeBtn
          ),
          h(
            "button",
            {
              type: "button",
              "data-cy": "save-only-btn",
              onClick: () => startSave(false),
              style: {
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${p.blueBorder}`,
                background: p.blue,
                color: "#ffffff",
                fontSize: 12.5,
                fontWeight: 800,
                cursor: "pointer",
              },
            },
            tr.saveOnlyBtn
          ),
          h(
            "button",
            {
              type: "button",
              "data-cy": "save-and-exit-btn",
              onClick: () => startSave(true),
              style: {
                padding: "8px 16px",
                borderRadius: 8,
                border: `1px solid ${p.greenBorder}`,
                background: p.green,
                color: "#ffffff",
                fontSize: 12.5,
                fontWeight: 800,
                cursor: "pointer",
              },
            },
            tr.saveExitBtn
          )
        )
    )
  );
}


export const FO_CLASS_COLOR_PALETTE = [
  "#22c55e",
  "#38bdf8",
  "#f43f5e",
  "#facc15",
  "#a855f7",
  "#fb923c",
  "#14b8a6",
  "#ec4899",
  "#84cc16",
  "#6366f1",
  "#ef4444",
  "#06b6d4",
  "#f59e0b",
  "#8b5cf6",
  "#10b981",
  "#e879f9",
  "#3b82f6",
  "#f97316",
  "#eab308",
  "#2dd4bf",
];

export function getFoClassColor(classes, className) {
  if (!className) return FO_CLASS_COLOR_PALETTE[0];
  const idx = Array.isArray(classes) ? classes.indexOf(className) : -1;
  if (idx >= 0) return FO_CLASS_COLOR_PALETTE[idx % FO_CLASS_COLOR_PALETTE.length];
  let hash = 0;
  const s = String(className);
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash + s.charCodeAt(i)) | 0;
  }
  return FO_CLASS_COLOR_PALETTE[Math.abs(hash) % FO_CLASS_COLOR_PALETTE.length];
}
