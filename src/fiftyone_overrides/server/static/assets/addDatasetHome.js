import { o as __toESM } from "./rolldown-runtime-DAXXjFlN.js";
import { t as _react } from "./react-BS-zz9yQ.js";
import {
  useFoLang,
  useFoThemeMode,
  getFoPalette,
  getTranslations,
  openFoDocs,
  FoLangSwitcher,
} from "./foUiEnhancements.js?v=fo1221_fix23";

const React = __toESM(_react());
const { useState, useEffect, useCallback, createElement: h } = React;

const FORMAT_LABELS = {
  en: {
    auto: "Auto-detect (YOLO / COCO / VOC / Classification / Images)",
    yolo: "YOLOv5 / YOLOv8 Detection (data.yaml + images/labels)",
    coco: "COCO Detection (JSON + images)",
    voc: "Pascal VOC Detection (XML + images)",
    classification_tree: "Classification Directory Tree",
    image_dir: "Image Directory (Images Only)",
  },
  de: {
    auto: "Auto-Erkennung (YOLO / COCO / VOC / Klassifikation / Bilder)",
    yolo: "YOLOv5 / YOLOv8 Detection (data.yaml + images/labels)",
    coco: "COCO Detection (JSON + Bilder)",
    voc: "Pascal VOC Detection (XML + Bilder)",
    classification_tree: "Klassifikations-Ordnerbaum",
    image_dir: "Bildordner (nur Bilder)",
  },
  fa: {
    auto: "تشخیص خودکار (YOLO / COCO / VOC / دسته‌بندی / تصاویر)",
    yolo: "YOLOv5 / YOLOv8 Detection (data.yaml + images/labels)",
    coco: "COCO Detection (فایل JSON + تصاویر)",
    voc: "Pascal VOC Detection (فایل XML + تصاویر)",
    classification_tree: "ساختار پوشه دسته‌بندی (Classification)",
    image_dir: "پوشه تصاویر (فقط تصویر بدون لیبل)",
  },
};

const DEFAULT_FORMATS = [
  { id: "auto", label: FORMAT_LABELS.en.auto },
  { id: "yolo", label: FORMAT_LABELS.en.yolo },
  { id: "coco", label: FORMAT_LABELS.en.coco },
  { id: "voc", label: FORMAT_LABELS.en.voc },
  { id: "classification_tree", label: FORMAT_LABELS.en.classification_tree },
  { id: "image_dir", label: FORMAT_LABELS.en.image_dir },
];

function basenameFromPath(p) {
  const cleaned = (p || "").replace(/[\\/]+$/, "");
  if (!cleaned) return "";
  const parts = cleaned.split(/[\\/]/);
  return parts[parts.length - 1] || "";
}

export function AddDatasetHome() {
  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const ht = tr.home;
  const fmtMap = FORMAT_LABELS[lang] || FORMAT_LABELS.en;
  const fontFam = lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit";

  const [formats, setFormats] = useState(DEFAULT_FORMATS);
  const [datasetType, setDatasetType] = useState("auto");
  const [folderPath, setFolderPath] = useState("");
  const [datasetName, setDatasetName] = useState("");
  const [nameEdited, setNameEdited] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [overwrite, setOverwrite] = useState(false);

  const [inspectResult, setInspectResult] = useState(null);
  const [inspecting, setInspecting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [datasets, setDatasets] = useState([]);
  const [hoveredCard, setHoveredCard] = useState(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [browseData, setBrowseData] = useState(null);
  const [browseLoading, setBrowseLoading] = useState(false);

  const styles = {
    container: {
      width: "100%",
      maxWidth: "980px",
      margin: "22px auto",
      padding: "0 20px 44px",
      boxSizing: "border-box",
      color: p.text,
      fontFamily: fontFam,
    },
    promoCard: {
      background: p.isLight
        ? "linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)"
        : "linear-gradient(135deg, #1e2026 0%, #27211d 100%)",
      border: `1px solid ${p.accentBorder}`,
      borderRadius: "12px",
      padding: "18px 22px",
      marginBottom: "18px",
      boxShadow: p.shadow,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "16px",
    },
    card: {
      background: p.cardBg,
      border: `1px solid ${p.border}`,
      borderRadius: "12px",
      padding: "22px 24px",
      marginBottom: "20px",
      boxShadow: p.shadow,
    },
    headerRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "wrap",
      gap: "10px",
      marginBottom: "16px",
    },
    title: {
      margin: 0,
      fontSize: "20px",
      fontWeight: 700,
      color: p.text,
    },
    subtitle: {
      margin: "4px 0 0",
      fontSize: "13px",
      lineHeight: 1.55,
      color: p.textMuted,
    },
    field: {
      marginBottom: "14px",
    },
    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: 600,
      marginBottom: "6px",
      color: p.textMuted,
    },
    inputRow: {
      display: "flex",
      gap: "8px",
      alignItems: "center",
    },
    input: {
      flex: 1,
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 12px",
      borderRadius: "8px",
      border: `1px solid ${p.border}`,
      background: p.inputBg,
      color: p.text,
      fontSize: "14px",
      outline: "none",
    },
    select: {
      width: "100%",
      boxSizing: "border-box",
      padding: "10px 12px",
      borderRadius: "8px",
      border: `1px solid ${p.border}`,
      background: p.inputBg,
      color: p.text,
      fontSize: "14px",
      outline: "none",
    },
    primaryBtn: {
      padding: "10px 20px",
      borderRadius: "8px",
      border: "none",
      background: "#ff6d04",
      color: "#ffffff",
      fontWeight: 700,
      fontSize: "14px",
      cursor: "pointer",
      boxShadow: "0 2px 8px rgba(255, 109, 4, 0.28)",
    },
    secondaryBtn: {
      padding: "10px 15px",
      borderRadius: "8px",
      border: `1px solid ${p.border}`,
      background: p.cardAlt,
      color: p.text,
      fontWeight: 600,
      fontSize: "13px",
      cursor: "pointer",
      whiteSpace: "nowrap",
    },
    checkboxRow: {
      display: "flex",
      gap: "18px",
      flexWrap: "wrap",
      marginBottom: "16px",
      fontSize: "13px",
      color: p.textMuted,
    },
    checkboxLabel: {
      display: "inline-flex",
      alignItems: "center",
      gap: "7px",
      cursor: "pointer",
    },
    statusOk: {
      padding: "10px 13px",
      borderRadius: "8px",
      background: p.greenBg,
      border: `1px solid ${p.greenBorder}`,
      color: p.greenText,
      fontSize: "13px",
      fontWeight: 600,
      marginBottom: "14px",
      lineHeight: 1.55,
    },
    statusErr: {
      padding: "10px 13px",
      borderRadius: "8px",
      background: p.redBg,
      border: `1px solid ${p.redBorder}`,
      color: p.redText,
      fontSize: "13px",
      fontWeight: 600,
      marginBottom: "14px",
      lineHeight: 1.55,
    },
    modalOverlay: {
      position: "fixed",
      inset: 0,
      background: "rgba(0, 0, 0, 0.6)",
      zIndex: 9999,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "16px",
    },
    modalBox: {
      width: "100%",
      maxWidth: "700px",
      maxHeight: "82vh",
      display: "flex",
      flexDirection: "column",
      background: p.cardBg,
      border: `1px solid ${p.border}`,
      borderRadius: "12px",
      padding: "18px 20px",
      boxShadow: p.shadow,
      color: p.text,
    },
    folderList: {
      flex: 1,
      overflowY: "auto",
      border: `1px solid ${p.border}`,
      borderRadius: "8px",
      background: p.inputBg,
      minHeight: "220px",
      maxHeight: "340px",
      margin: "10px 0",
    },
    folderRow: {
      padding: "9px 13px",
      borderBottom: `1px solid ${p.borderSoft}`,
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      gap: "8px",
      fontSize: "13px",
      fontWeight: 500,
      color: p.text,
    },
    chipRow: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      marginTop: "6px",
    },
    chipBtn: {
      padding: "4px 10px",
      borderRadius: "6px",
      border: `1px solid ${p.border}`,
      background: p.cardAlt,
      color: p.text,
      fontSize: "12px",
      fontWeight: 600,
      cursor: "pointer",
    },
    datasetGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
      gap: "14px",
    },
  };

  const refreshDatasets = useCallback(async () => {
    try {
      const resp = await fetch("/disk-dataset/datasets");
      if (resp.ok) {
        const data = await resp.json();
        setDatasets(data.datasets || []);
      }
    } catch (_err) {}
  }, []);

  useEffect(() => {
    refreshDatasets();
    fetch("/disk-dataset/formats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.formats) && d.formats.length > 0) {
          setFormats(d.formats);
        }
      })
      .catch(() => {});
  }, [refreshDatasets]);

  const runInspect = useCallback(async (path, type) => {
    const trimmed = (path || "").trim();
    if (!trimmed) {
      setInspectResult(null);
      return null;
    }
    setInspecting(true);
    try {
      const resp = await fetch("/disk-dataset/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder_path: trimmed, dataset_type: type }),
      });
      const data = await resp.json();
      setInspectResult(data);
      return data;
    } catch (err) {
      const errObj = { valid: false, error: String(err) };
      setInspectResult(errObj);
      return errObj;
    } finally {
      setInspecting(false);
    }
  }, []);

  useEffect(() => {
    if (!folderPath.trim()) {
      setInspectResult(null);
      return;
    }
    const timer = setTimeout(() => {
      runInspect(folderPath, datasetType);
    }, 250);
    return () => clearTimeout(timer);
  }, [folderPath, datasetType, runInspect]);

  const loadBrowse = useCallback(async (targetPath) => {
    setBrowseLoading(true);
    try {
      const q = targetPath ? `?path=${encodeURIComponent(targetPath)}` : "";
      const resp = await fetch(`/disk-dataset/browse${q}`);
      if (resp.ok) {
        const data = await resp.json();
        setBrowseData(data);
      }
    } finally {
      setBrowseLoading(false);
    }
  }, []);

  const openPicker = () => {
    setPickerOpen(true);
    loadBrowse(folderPath.trim() || "");
  };

  const applyFolderSelection = (selectedPath) => {
    setFolderPath(selectedPath);
    setSubmitError("");
    if (!nameEdited || !datasetName.trim()) {
      setDatasetName(basenameFromPath(selectedPath));
    }
    setPickerOpen(false);
  };

  const handleImport = async (ev) => {
    ev.preventDefault();
    setSubmitError("");
    const trimmedFolder = folderPath.trim();
    if (!trimmedFolder) {
      setSubmitError(ht.errNoFolder);
      return;
    }

    setImporting(true);
    try {
      const resp = await fetch("/disk-dataset/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder_path: trimmedFolder,
          dataset_type: datasetType,
          dataset_name: datasetName.trim() || undefined,
          auto_sync: autoSync,
          overwrite,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setSubmitError(data.error || data.detail || ht.errImport);
        return;
      }
      window.location.assign(`/datasets/${encodeURIComponent(data.dataset_name)}`);
    } catch (err) {
      setSubmitError(String(err));
    } finally {
      setImporting(false);
    }
  };

  const renderInspectSummary = () => {
    if (inspecting) {
      return h(
        "div",
        { style: { ...styles.subtitle, marginBottom: 12 }, "data-cy": "dataset-inspect-status" },
        ht.checking
      );
    }
    if (!inspectResult) return null;
    if (!inspectResult.valid) {
      return h(
        "div",
        { style: styles.statusErr, "data-cy": "dataset-inspect-status" },
        inspectResult.error || ht.invalidFolder
      );
    }

    const parts = [
      `${ht.detected}: ${inspectResult.format_label}`,
      `${ht.samplesWord}: ${(inspectResult.sample_count || 0).toLocaleString()}`,
    ];
    if (inspectResult.splits) {
      const splitSummary = Object.entries(inspectResult.splits)
        .map(([k, v]) => `${k}: ${v.image_count}`)
        .join(", ");
      if (splitSummary) parts.push(`${ht.splitsWord}: ${splitSummary}`);
    }
    if (inspectResult.classes && inspectResult.classes.length) {
      parts.push(
        `${ht.classesWord} (${inspectResult.classes.length}): ${inspectResult.classes.join(", ")}`
      );
    }

    return h(
      "div",
      { style: styles.statusOk, "data-cy": "dataset-inspect-status" },
      parts.join("  |  ")
    );
  };

  return h(
    "div",
    { style: styles.container, dir: tr.dir },


    h(
      "div",
      { style: styles.promoCard, "data-cy": "home-docs-promo" },
      h(
        "div",
        { style: { flex: "1 1 420px" } },
        h(
          "div",
          {
            style: {
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
              marginBottom: "8px",
            },
          },
          h(
            "span",
            {
              style: {
                padding: "3px 10px",
                borderRadius: "999px",
                background: p.accentBg,
                border: `1px solid ${p.accentBorder}`,
                color: p.accentText,
                fontSize: "11px",
                fontWeight: 700,
              },
            },
            ht.promoBadge
          ),
          (ht.promoPills || []).map((pill, idx) =>
            h(
              "span",
              {
                key: idx,
                style: {
                  padding: "3px 9px",
                  borderRadius: "999px",
                  background: p.cardAlt,
                  border: `1px solid ${p.border}`,
                  color: p.textMuted,
                  fontSize: "11px",
                  fontWeight: 600,
                },
              },
              pill
            )
          )
        ),
        h(
          "h2",
          { style: { margin: "0 0 6px", fontSize: "18px", fontWeight: 700, color: p.text } },
          ht.promoTitle
        ),
        h(
          "p",
          { style: { margin: 0, fontSize: "13px", lineHeight: 1.6, color: p.textMuted } },
          ht.promoDesc
        )
      ),
      h(
        "div",
        {
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: lang === "fa" ? "flex-start" : "flex-end",
            gap: "10px",
          },
        },
        h(FoLangSwitcher, { compact: true }),
        h(
          "button",
          {
            type: "button",
            "data-cy": "home-open-docs-btn",
            onClick: openFoDocs,
            style: {
              ...styles.primaryBtn,
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            },
          },
          h(
            "svg",
            { width: 16, height: 16, viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true" },
            h("path", {
              d: "M21 21h-8V6a3 3 0 0 1 3-3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1zm-10 0H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a3 3 0 0 1 3 3v15zm0 0h2v2h-2v-2z",
            })
          ),
          ht.promoBtn
        )
      )
    ),


    datasets.length > 0
      ? h(
          "div",
          { style: styles.card, "data-cy": "existing-datasets-panel" },
          h(
            "div",
            { style: styles.headerRow },
            h(
              "h3",
              { style: { ...styles.title, fontSize: "17px" } },
              `${ht.datasetsTitle} (${datasets.length})`
            )
          ),
          h(
            "div",
            { style: styles.datasetGrid },
            datasets.map((ds) => {
              const isHov = hoveredCard === ds.name;
              const syncOn = Boolean(ds.disk_sync?.enabled);
              return h(
                "a",
                {
                  key: ds.name,
                  href: `/datasets/${encodeURIComponent(ds.name)}`,
                  onMouseEnter: () => setHoveredCard(ds.name),
                  onMouseLeave: () => setHoveredCard(null),
                  style: {
                    padding: "16px",
                    borderRadius: "10px",
                    border: `1px solid ${isHov ? p.accent : p.border}`,
                    background: p.cardAlt,
                    cursor: "pointer",
                    textDecoration: "none",
                    color: p.text,
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    transition: "border-color 0.15s ease, transform 0.12s ease, box-shadow 0.15s ease",
                    transform: isHov ? "translateY(-1px)" : "none",
                    boxShadow: isHov ? p.shadow : "none",
                  },
                },
                h(
                  "div",
                  {
                    style: {
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    },
                  },
                  h(
                    "span",
                    { style: { fontWeight: 700, fontSize: "15.5px", color: p.text } },
                    ds.name
                  ),
                  h(
                    "span",
                    {
                      style: {
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "6px",
                        background: p.accentBg,
                        color: p.accentText,
                        whiteSpace: "nowrap",
                      },
                    },
                    ht.openBtn
                  )
                ),
                h(
                  "div",
                  { style: { display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" } },
                  h(
                    "span",
                    {
                      style: {
                        fontSize: "12px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "5px",
                        background: p.cardBg,
                        border: `1px solid ${p.border}`,
                        color: p.textMuted,
                      },
                    },
                    `${(ds.sample_count || 0).toLocaleString()} ${ht.samplesCount}`
                  ),
                  ds.disk_sync
                    ? h(
                        "span",
                        {
                          style: {
                            fontSize: "11px",
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: "5px",
                            background: syncOn ? p.greenBg : p.cardBg,
                            border: `1px solid ${syncOn ? p.greenBorder : p.border}`,
                            color: syncOn ? p.greenText : p.textSubtle,
                          },
                        },
                        syncOn ? ht.syncOn : ht.syncOff
                      )
                    : null,
                  ds.disk_sync?.format_label || ds.disk_sync?.format
                    ? h(
                        "span",
                        {
                          style: {
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "2px 8px",
                            borderRadius: "5px",
                            background: p.blueBg,
                            border: `1px solid ${p.blueBorder}`,
                            color: p.blueText,
                          },
                        },
                        ds.disk_sync.format_label || ds.disk_sync.format
                      )
                    : null
                ),
                ds.disk_sync?.root_dir
                  ? h(
                      "div",
                      {
                        dir: "ltr",
                        style: {
                          fontSize: "11.5px",
                          color: p.textMuted,
                          wordBreak: "break-all",
                          fontFamily: "monospace",
                          background: p.cardBg,
                          padding: "5px 8px",
                          borderRadius: "6px",
                          border: `1px solid ${p.borderSoft}`,
                        },
                      },
                      ds.disk_sync.root_dir
                    )
                  : null
              );
            })
          )
        )
      : null,


    h(
      "form",
      {
        style: styles.card,
        onSubmit: handleImport,
        "data-cy": "add-dataset-panel",
      },
      h(
        "div",
        { style: styles.headerRow },
        h(
          "div",
          null,
          h("h2", { style: styles.title }, ht.addTitle),
          h("p", { style: styles.subtitle }, ht.addSubtitle)
        )
      ),
      h(
        "div",
        { style: styles.field },
        h("label", { style: styles.label }, ht.typeLabel),
        h(
          "select",
          {
            style: styles.select,
            value: datasetType,
            "data-cy": "add-dataset-type",
            onChange: (e) => {
              setDatasetType(e.target.value);
              setSubmitError("");
            },
          },
          formats.map((f) => h("option", { key: f.id, value: f.id }, fmtMap[f.id] || f.label))
        )
      ),
      h(
        "div",
        { style: styles.field },
        h("label", { style: styles.label }, ht.folderLabel),
        h(
          "div",
          { style: styles.inputRow },
          h("input", {
            type: "text",
            dir: "ltr",
            style: styles.input,
            value: folderPath,
            placeholder: ht.folderPlaceholder,
            "data-cy": "add-dataset-folder",
            onChange: (e) => {
              const val = e.target.value;
              setFolderPath(val);
              setSubmitError("");
              if (!nameEdited || !datasetName.trim()) {
                setDatasetName(basenameFromPath(val));
              }
            },
          }),
          h(
            "button",
            {
              type: "button",
              style: styles.secondaryBtn,
              "data-cy": "browse-folder-btn",
              onClick: openPicker,
            },
            ht.browseBtn
          )
        )
      ),
      renderInspectSummary(),
      h(
        "div",
        { style: styles.field },
        h("label", { style: styles.label }, ht.nameLabel),
        h("input", {
          type: "text",
          dir: "ltr",
          style: styles.input,
          value: datasetName,
          placeholder: "dataset-name",
          "data-cy": "add-dataset-name",
          onChange: (e) => {
            setDatasetName(e.target.value);
            setNameEdited(true);
            setSubmitError("");
          },
        })
      ),
      h(
        "div",
        { style: styles.checkboxRow },
        h(
          "label",
          { style: styles.checkboxLabel },
          h("input", {
            type: "checkbox",
            checked: autoSync,
            "data-cy": "add-dataset-autosync",
            onChange: (e) => setAutoSync(e.target.checked),
          }),
          ht.autoSyncLabel
        ),
        h(
          "label",
          { style: styles.checkboxLabel },
          h("input", {
            type: "checkbox",
            checked: overwrite,
            "data-cy": "add-dataset-overwrite",
            onChange: (e) => setOverwrite(e.target.checked),
          }),
          ht.overwriteLabel
        )
      ),
      submitError
        ? h("div", { style: styles.statusErr, "data-cy": "add-dataset-error" }, submitError)
        : null,
      h(
        "div",
        { style: { display: "flex", gap: "10px", alignItems: "center" } },
        h(
          "button",
          {
            type: "submit",
            style: {
              ...styles.primaryBtn,
              opacity: importing ? 0.65 : 1,
            },
            disabled: importing,
            "data-cy": "add-dataset-submit",
          },
          importing ? ht.importing : ht.submitBtn
        )
      )
    ),

    pickerOpen
      ? h(
          "div",
          {
            style: styles.modalOverlay,
            "data-cy": "folder-browser-modal",
            onClick: (e) => {
              if (e.target === e.currentTarget) setPickerOpen(false);
            },
          },
          h(
            "div",
            { style: styles.modalBox, dir: tr.dir },
            h(
              "div",
              { style: styles.headerRow },
              h("h3", { style: { ...styles.title, fontSize: "16px" } }, ht.modalTitle),
              h(
                "button",
                {
                  type: "button",
                  style: styles.secondaryBtn,
                  onClick: () => setPickerOpen(false),
                },
                ht.close
              )
            ),
            browseData
              ? h(
                  React.Fragment,
                  null,
                  h(
                    "div",
                    { style: styles.chipRow },
                    (browseData.drives || []).map((drv) =>
                      h(
                        "button",
                        {
                          key: drv,
                          type: "button",
                          style: styles.chipBtn,
                          onClick: () => loadBrowse(drv),
                        },
                        drv
                      )
                    ),
                    (browseData.shortcuts || []).map((sc) =>
                      h(
                        "button",
                        {
                          key: sc.path,
                          type: "button",
                          style: styles.chipBtn,
                          onClick: () => loadBrowse(sc.path),
                        },
                        sc.label
                      )
                    )
                  ),
                  h(
                    "div",
                    {
                      style: {
                        display: "flex",
                        gap: "8px",
                        alignItems: "center",
                        marginTop: "10px",
                      },
                    },
                    browseData.parent_path
                      ? h(
                          "button",
                          {
                            type: "button",
                            style: styles.secondaryBtn,
                            onClick: () => loadBrowse(browseData.parent_path),
                          },
                          ht.up
                        )
                      : null,
                    h(
                      "div",
                      {
                        dir: "ltr",
                        style: {
                          ...styles.input,
                          fontSize: "12px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        },
                        "data-cy": "folder-browser-current",
                      },
                      browseData.current_path
                    )
                  ),
                  h(
                    "div",
                    { style: styles.folderList, dir: "ltr" },
                    browseLoading
                      ? h("div", { style: { padding: "14px", fontSize: "13px", color: p.textMuted } }, ht.loading)
                      : (browseData.directories || []).length === 0
                      ? h("div", { style: { padding: "14px", fontSize: "13px", color: p.textSubtle } }, ht.noSubfolders)
                      : browseData.directories.map((d) =>
                          h(
                            "div",
                            {
                              key: d.path,
                              style: styles.folderRow,
                              "data-cy": "folder-browser-item",
                              onClick: () => loadBrowse(d.path),
                            },
                            `📁 ${d.name}`
                          )
                        )
                  ),
                  browseData.files_preview && browseData.files_preview.length
                    ? h(
                        "div",
                        { style: { fontSize: "11.5px", color: p.textSubtle, marginBottom: "10px" } },
                        `${ht.filesPreview}: ${browseData.files_preview.join(", ")}`
                      )
                    : null,
                  h(
                    "div",
                    { style: { display: "flex", justifyContent: "flex-end", gap: "8px" } },
                    h(
                      "button",
                      {
                        type: "button",
                        style: styles.secondaryBtn,
                        onClick: () => setPickerOpen(false),
                      },
                      ht.cancel
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        style: styles.primaryBtn,
                        "data-cy": "folder-browser-select",
                        onClick: () => applyFolderSelection(browseData.current_path),
                      },
                      ht.selectFolder
                    )
                  )
                )
              : h("div", { style: { padding: "20px", color: p.textMuted } }, ht.loadingDirs)
          )
        )
      : null
  );
}
