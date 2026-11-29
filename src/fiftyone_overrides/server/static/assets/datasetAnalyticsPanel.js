import { o as __toESM } from "./rolldown-runtime-DAXXjFlN.js";
import { t as _react } from "./react-BS-zz9yQ.js";
import {
  om as useRecoilValue,
  um as useSetRecoilState,
  ed as datasetNameAtom,
  yl as refresherAtom,
  Td as stringSelectedValuesAtom,
  wf as filterAtom,
} from "./classnames-BPLRyHx5.js?v=fo1221_fix26";
import {
  o as registerComponent,
  i as PluginComponentType,
  r as Categories,
  bn as useOperatorExecutor,
} from "./src-CMTdsiVv.js?v=fo1221_fix26";
import {
  useFoLang,
  useFoThemeMode,
  getFoPalette,
  getTranslations,
} from "./foUiEnhancements.js?v=fo1221_fix26";

const React = __toESM(_react());
const { useState, useEffect, useMemo, useCallback, createElement: h } = React;

const PALETTE = [
  "#ff6d04",
  "#499cef",
  "#30a46c",
  "#a78bfa",
  "#f5a623",
  "#e5484d",
  "#2ec4b6",
  "#ff85c0",
];

const SPLIT_COLORS = {
  train: "#30a46c",
  val: "#499cef",
  valid: "#499cef",
  test: "#ff6d04",
  unassigned: "#7a7a7a",
  all: "#499cef",
};

function splitColor(sp, idx) {
  const k = String(sp || "").toLowerCase();
  return SPLIT_COLORS[k] || PALETTE[idx % PALETTE.length];
}

function fmtNum(v) {
  return Number(v || 0).toLocaleString();
}

function fmtBytes(b) {
  const n = Number(b || 0);
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatAnalyticsAlert(al, at) {
  const aMap = at?.alerts;
  const p = al?.params || {};
  if (aMap && al?.code) {
    if (al.code === "unused_classes") {
      return {
        title: aMap.unusedTitle(p.count ?? 0),
        detail: Array.isArray(p.classes) ? p.classes.join(", ") : al.detail,
      };
    }
    if (al.code === "class_imbalance") {
      return {
        title: aMap.imbalanceTitle(p.ratio ?? 1),
        detail: aMap.imbalanceDetail,
      };
    }
    if (al.code === "missing_split_class") {
      return {
        title: aMap.missingSplitTitle(p.split ?? ""),
        detail: Array.isArray(p.classes) ? p.classes.join(", ") : al.detail,
      };
    }
    if (al.code === "empty_images") {
      return {
        title: aMap.emptyTitle(p.count ?? 0, p.pct ?? 0),
        detail: aMap.emptyDetail,
      };
    }
    if (al.code === "tiny_boxes") {
      return {
        title: aMap.tinyTitle(p.count ?? 0),
        detail: aMap.tinyDetail,
      };
    }
  }
  return { title: al?.title || "", detail: al?.detail || "" };
}

function AnalyticsIcon() {
  return h(
    "svg",
    {
      width: 18,
      height: 18,
      viewBox: "0 0 24 24",
      fill: "currentColor",
      "aria-hidden": "true",
    },
    h("path", {
      d: "M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z",
    })
  );
}

function KpiCard({ title, value, sub, accent, p }) {
  return h(
    "div",
    {
      style: {
        background: p.cardBg,
        border: `1px solid ${p.border}`,
        borderTop: accent ? `3px solid ${accent}` : `1px solid ${p.border}`,
        borderRadius: 10,
        padding: "14px 16px",
        minWidth: 165,
        flex: "1 1 165px",
        boxShadow: p.shadow,
      },
    },
    h(
      "div",
      {
        style: {
          fontSize: 11,
          textTransform: "uppercase",
          letterSpacing: 0.5,
          color: p.textSubtle,
          fontWeight: 700,
          marginBottom: 6,
        },
      },
      title
    ),
    h(
      "div",
      { style: { fontSize: 22, fontWeight: 700, color: p.text, lineHeight: 1.15 } },
      value
    ),
    sub &&
      h(
        "div",
        { style: { fontSize: 12, color: p.textMuted, marginTop: 6, lineHeight: 1.35 } },
        sub
      )
  );
}

function SplitRatioBar({ splits, p, at }) {
  if (!splits || !splits.length) return null;
  const ratioStr = splits.map((s) => `${s.split}: ${s.image_pct}%`).join("  |  ");

  return h(
    "div",
    { style: { marginBottom: 14 } },
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 8,
          gap: 12,
          flexWrap: "wrap",
        },
      },
      h("span", { style: { fontSize: 13.5, fontWeight: 700, color: p.text } }, at.splitRatioBar),
      h(
        "span",
        {
          "data-cy": "analytics-split-ratio-text",
          style: { fontSize: 12, color: p.textMuted, fontWeight: 700 },
        },
        ratioStr
      )
    ),
    h(
      "div",
      {
        style: {
          display: "flex",
          height: 18,
          borderRadius: 7,
          overflow: "hidden",
          background: p.trackBg,
          border: `1px solid ${p.border}`,
        },
      },
      splits.map((s, idx) =>
        h("div", {
          key: s.split,
          title: `${s.split}: ${fmtNum(s.images)} ${at.images} (${s.image_pct}%), ${fmtNum(s.boxes)} ${at.boxes}`,
          style: {
            width: `${Math.max(s.image_pct, s.images > 0 ? 1.5 : 0)}%`,
            background: splitColor(s.split, idx),
            transition: "width 0.2s ease",
          },
        })
      )
    ),
    h(
      "div",
      { style: { display: "flex", gap: 14, flexWrap: "wrap", marginTop: 8 } },
      splits.map((s, idx) =>
        h(
          "div",
          {
            key: s.split,
            style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: p.text },
          },
          h("span", {
            style: {
              width: 10,
              height: 10,
              borderRadius: 2,
              background: splitColor(s.split, idx),
              display: "inline-block",
            },
          }),
          h("strong", null, s.split),
          h(
            "span",
            { style: { color: p.textMuted } },
            `${fmtNum(s.images)} ${at.images} (${s.image_pct}%) · ${fmtNum(s.boxes)} ${at.boxes} (${s.box_pct}%)`
          )
        )
      )
    )
  );
}

function ClassBarsChart({ classes, activeSplit, p, at }) {
  if (!classes || !classes.length) {
    return h("div", { style: { color: p.textSubtle, fontSize: 13 } }, at.noClasses);
  }

  const rows = classes.map((c, idx) => {
    const src =
      activeSplit === "ALL"
        ? c
        : c.by_split?.[activeSplit] || {
            images: 0,
            boxes: 0,
            min_per_image: 0,
            avg_per_image: 0,
            max_per_image: 0,
          };
    return {
      name: c.name,
      images: src.images || 0,
      boxes: src.boxes || 0,
      min: src.min_per_image || 0,
      avg: src.avg_per_image || 0,
      max: src.max_per_image || 0,
      color: PALETTE[idx % PALETTE.length],
    };
  });

  const maxBoxes = Math.max(1, ...rows.map((r) => r.boxes));
  const maxImgs = Math.max(1, ...rows.map((r) => r.images));

  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: 10 } },
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        },
      },
      h(
        "span",
        { style: { fontSize: 13.5, fontWeight: 700, color: p.text } },
        `${at.boxesImgsPerClass} (${activeSplit === "ALL" ? at.allSplits : activeSplit})`
      ),
      h(
        "div",
        { style: { display: "flex", gap: 12, fontSize: 11, color: p.textMuted, fontWeight: 600 } },
        h(
          "span",
          { style: { display: "inline-flex", alignItems: "center", gap: 5 } },
          h("span", {
            style: { width: 10, height: 8, background: "#ff6d04", borderRadius: 2, display: "inline-block" },
          }),
          at.boxes
        ),
        h(
          "span",
          { style: { display: "inline-flex", alignItems: "center", gap: 5 } },
          h("span", {
            style: { width: 10, height: 8, background: "#499cef", borderRadius: 2, display: "inline-block" },
          }),
          at.images
        )
      )
    ),
    rows.map((r) => {
      const boxPctW = Math.round((100 * r.boxes) / maxBoxes);
      const imgPctW = Math.round((100 * r.images) / maxImgs);
      return h(
        "div",
        { key: r.name, style: { display: "flex", flexDirection: "column", gap: 4 } },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", fontSize: 12, color: p.text } },
          h("span", { style: { fontWeight: 700 } }, r.name),
          h(
            "span",
            { style: { color: p.textMuted, fontSize: 11 } },
            `${at.boxes}: ${fmtNum(r.boxes)} · ${at.images}: ${fmtNum(r.images)} · Min/Avg/Max: ${r.min} / ${r.avg} / ${r.max}`
          )
        ),
        h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 3 } },
          h(
            "div",
            {
              title: `${r.name} ${at.boxes}: ${fmtNum(r.boxes)}`,
              style: { height: 8, borderRadius: 4, background: p.trackBg, overflow: "hidden" },
            },
            h("div", {
              style: {
                height: "100%",
                width: `${r.boxes > 0 ? Math.max(2, boxPctW) : 0}%`,
                background: "#ff6d04",
                borderRadius: 4,
              },
            })
          ),
          h(
            "div",
            {
              title: `${r.name} ${at.images}: ${fmtNum(r.images)}`,
              style: { height: 7, borderRadius: 4, background: p.trackBg, overflow: "hidden" },
            },
            h("div", {
              style: {
                height: "100%",
                width: `${r.images > 0 ? Math.max(2, imgPctW) : 0}%`,
                background: "#499cef",
                borderRadius: 4,
              },
            })
          )
        )
      );
    })
  );
}

function ClassSplitCoverageChart({ classes, splits, p, at }) {
  if (!classes || !classes.length || !splits || !splits.length) return null;

  return h(
    "div",
    { style: { display: "flex", flexDirection: "column", gap: 10 } },
    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
        },
      },
      h("span", { style: { fontSize: 13.5, fontWeight: 700, color: p.text } }, at.splitSharePerClass),
      h(
        "div",
        { style: { display: "flex", gap: 10, fontSize: 11, color: p.textMuted, fontWeight: 600 } },
        splits.map((s, idx) =>
          h(
            "span",
            { key: s.split, style: { display: "inline-flex", alignItems: "center", gap: 4 } },
            h("span", {
              style: {
                width: 9,
                height: 9,
                borderRadius: 2,
                background: splitColor(s.split, idx),
                display: "inline-block",
              },
            }),
            s.split
          )
        )
      )
    ),
    classes.map((c) => {
      const totalB = Math.max(0, c.boxes || 0);
      return h(
        "div",
        { key: c.name, style: { display: "flex", flexDirection: "column", gap: 4 } },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", fontSize: 12, color: p.text } },
          h("span", { style: { fontWeight: 700 } }, c.name),
          h(
            "span",
            { style: { fontSize: 11, color: p.textMuted } },
            splits
              .map((sp) => {
                const sb = c.by_split?.[sp.split]?.boxes || 0;
                const spPct = totalB ? ((100 * sb) / totalB).toFixed(1) : "0.0";
                return `${sp.split}: ${fmtNum(sb)} (${spPct}%)`;
              })
              .join(" · ")
          )
        ),
        h(
          "div",
          {
            style: {
              display: "flex",
              height: 11,
              borderRadius: 5,
              overflow: "hidden",
              background: p.trackBg,
            },
          },
          splits.map((sp, idx) => {
            const sb = c.by_split?.[sp.split]?.boxes || 0;
            const w = totalB > 0 ? (100 * sb) / totalB : 0;
            return h("div", {
              key: sp.split,
              title: `${c.name} in ${sp.split}: ${fmtNum(sb)} ${at.boxes}`,
              style: {
                width: `${w}%`,
                background: splitColor(sp.split, idx),
              },
            });
          })
        )
      );
    })
  );
}

function DensitySvgChart({ buckets, p, at }) {
  if (!buckets || !buckets.length) return null;
  const maxC = Math.max(1, ...buckets.map((b) => b.count || 0));
  const w = 380;
  const height = 148;
  const barW = 42;
  const gap = 16;

  return h(
    "div",
    null,
    h(
      "div",
      { style: { fontSize: 13.5, fontWeight: 700, color: p.text, marginBottom: 8 } },
      at.densityTitle
    ),
    h(
      "svg",
      {
        viewBox: `0 0 ${w} ${height}`,
        style: { width: "100%", maxWidth: 460, height: 150, display: "block" },
      },
      buckets.map((b, idx) => {
        const x = 14 + idx * (barW + gap);
        const barH = b.count > 0 ? Math.max(4, Math.round((92 * b.count) / maxC)) : 0;
        const y = 114 - barH;
        return h(
          "g",
          { key: b.label },
          h("rect", {
            x,
            y: 20,
            width: barW,
            height: 94,
            rx: 4,
            fill: p.trackBg,
          }),
          barH > 0 &&
            h("rect", {
              x,
              y,
              width: barW,
              height: barH,
              rx: 4,
              fill: b.label === "0" ? "#e5484d" : "#499cef",
            }),
          h(
            "text",
            {
              x: x + barW / 2,
              y: Math.max(12, y - 5),
              textAnchor: "middle",
              fill: p.text,
              fontSize: 10,
              fontWeight: 700,
            },
            fmtNum(b.count)
          ),
          h(
            "text",
            {
              x: x + barW / 2,
              y: 134,
              textAnchor: "middle",
              fill: p.textMuted,
              fontSize: 11,
              fontWeight: 600,
            },
            b.label === "0" ? at.zeroBox : b.label
          )
        );
      })
    )
  );
}

function DatasetAnalyticsPanel() {
  const dataset = useRecoilValue(datasetNameAtom);
  const refresher = useRecoilValue(refresherAtom);
  const { execute: openPanel } = useOperatorExecutor("open_panel");

  const [lang] = useFoLang();
  const mode = useFoThemeMode();
  const p = getFoPalette(mode);
  const tr = getTranslations(lang);
  const at = tr.analytics;
  const fontFam = lang === "fa" ? "Tahoma, Segoe UI, sans-serif" : "inherit";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeSplit, setActiveSplit] = useState("ALL");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [showAllDims, setShowAllDims] = useState(false);

  const splitPath = data?.split_field || "__none_split__";
  const labelFilterPath =
    data?.label_field && data?.label_type
      ? data.label_type === "Detections"
        ? `${data.label_field}.detections.label`
        : data.label_type === "Polylines"
        ? `${data.label_field}.polylines.label`
        : data.label_type === "Classifications"
        ? `${data.label_field}.classifications.label`
        : `${data.label_field}.label`
      : "__none_label__";

  const setSplitFilter = useSetRecoilState(
    stringSelectedValuesAtom({ modal: false, path: splitPath })
  );
  const setClassFilter = useSetRecoilState(
    stringSelectedValuesAtom({ modal: false, path: labelFilterPath })
  );
  const setWidthFilter = useSetRecoilState(
    filterAtom({ modal: false, path: "metadata.width" })
  );
  const setHeightFilter = useSetRecoilState(
    filterAtom({ modal: false, path: "metadata.height" })
  );
  const setChannelsFilter = useSetRecoilState(
    filterAtom({ modal: false, path: "metadata.num_channels" })
  );

  useEffect(() => {
    if (!dataset) {
      setData(null);
      return;
    }
    const ac = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/disk-dataset/analytics?dataset=${encodeURIComponent(dataset)}`, {
      signal: ac.signal,
    })
      .then((res) => res.json().then((body) => ({ ok: res.ok, body })))
      .then(({ ok, body }) => {
        if (ac.signal.aborted) return;
        if (!ok || body?.error) {
          setError(body?.error || "Failed to compute dataset analytics.");
        } else {
          setData(body);
          setActiveSplit((prev) =>
            prev !== "ALL" && !body.splits?.some((s) => s.split === prev) ? "ALL" : prev
          );
        }
      })
      .catch((err) => {
        if (!ac.signal.aborted) setError(err?.message || "Failed to load analytics.");
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
    return () => ac.abort();
  }, [dataset, refresher, reloadNonce]);

  const jumpToSamples = useCallback(
    (splitVal, classVal) => {
      if (data?.split_field && setSplitFilter) {
        setSplitFilter(splitVal ? [splitVal] : []);
      }
      if (labelFilterPath !== "__none_label__" && setClassFilter) {
        setClassFilter(classVal ? [classVal] : []);
      }
      openPanel({ name: "Samples", isActive: true });
    },
    [data, labelFilterPath, setSplitFilter, setClassFilter, openPanel]
  );

  const jumpToResolution = useCallback(
    (w, hVal, splitScope) => {
      if (data?.split_field && setSplitFilter) {
        if (splitScope && splitScope !== "ALL" && splitScope !== "all") {
          setSplitFilter(splitScope === "unassigned" ? [] : [splitScope]);
        } else {
          setSplitFilter([]);
        }
      }
      setWidthFilter({
        dimensions: [[Number(w), Number(hVal)]],
        range: [null, null],
        heightRange: [null, null],
        none: true,
        nan: true,
        inf: true,
        ninf: true,
        exclude: false,
        isMatching: true,
      });
      setHeightFilter(null);
      openPanel({ name: "Samples", isActive: true });
    },
    [data, setSplitFilter, setWidthFilter, setHeightFilter, openPanel]
  );

  const jumpToChannel = useCallback(
    (chVal, splitScope) => {
      if (data?.split_field && setSplitFilter) {
        if (splitScope && splitScope !== "ALL" && splitScope !== "all") {
          setSplitFilter(splitScope === "unassigned" ? [] : [splitScope]);
        } else {
          setSplitFilter([]);
        }
      }
      setChannelsFilter({
        range: [Number(chVal), Number(chVal)],
        none: true,
        nan: true,
        inf: true,
        ninf: true,
        exclude: false,
        isMatching: true,
      });
      openPanel({ name: "Samples", isActive: true });
    },
    [data, setSplitFilter, setChannelsFilter, openPanel]
  );

  const summary = data?.summary || {};
  const splits = data?.splits || [];
  const classes = data?.classes || [];
  const splitNames = splits.map((s) => s.split);

  const ratioSummary = useMemo(() => {
    if (!splits.length) return "—";
    return splits.map((s) => `${s.split} ${s.image_pct}%`).join(" / ");
  }, [splits]);

  const cardStyle = {
    background: p.cardBg,
    border: `1px solid ${p.border}`,
    borderRadius: 10,
    padding: "16px 18px",
    boxShadow: p.shadow,
  };

  const thStyle = {
    textAlign: lang === "fa" ? "right" : "left",
    padding: "6px 7px",
    fontSize: 10.5,
    fontWeight: 700,
    color: p.textSubtle,
    borderBottom: `1px solid ${p.border}`,
    whiteSpace: "nowrap",
  };
  const tdStyle = {
    padding: "6px 7px",
    fontSize: 11.5,
    color: p.text,
    borderBottom: `1px solid ${p.borderSoft}`,
    whiteSpace: "nowrap",
  };
  const actionBtnStyle = {
    padding: "3px 9px",
    fontSize: 11,
    fontWeight: 600,
    borderRadius: 5,
    cursor: "pointer",
    border: `1px solid ${p.border}`,
    background: p.cardAlt,
    color: p.text,
  };

  return h(
    "div",
    {
      "data-cy": "dataset-analytics-panel",
      dir: tr.dir,
      style: {
        height: "100%",
        overflowY: "auto",
        padding: "16px 20px 28px",
        background: p.pageBg,
        color: p.text,
        boxSizing: "border-box",
        fontFamily: fontFam,
      },
    },

    h(
      "div",
      {
        style: {
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 16,
          paddingBottom: 12,
          borderBottom: `1px solid ${p.border}`,
        },
      },
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
        h("h2", { style: { margin: 0, fontSize: 18, fontWeight: 700, color: p.text } }, at.title),
        dataset &&
          h(
            "span",
            {
              style: {
                fontSize: 12,
                padding: "3px 9px",
                borderRadius: 6,
                background: p.accentBg,
                color: p.accentText,
                border: `1px solid ${p.accentBorder}`,
                fontWeight: 700,
              },
            },
            dataset
          ),
        data?.label_field &&
          h(
            "span",
            { style: { fontSize: 12, color: p.textMuted } },
            `${at.field}: ${data.label_field}${data.label_type ? ` (${data.label_type})` : ""}`
          )
      ),
      h(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
        h(
          "button",
          {
            type: "button",
            "data-cy": "analytics-refresh-btn",
            onClick: () => setReloadNonce((n) => n + 1),
            disabled: loading,
            style: {
              padding: "6px 13px",
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 600,
              cursor: loading ? "wait" : "pointer",
              border: `1px solid ${p.border}`,
              background: p.cardBg,
              color: p.text,
            },
          },
          loading ? at.analyzing : at.refresh
        ),
        h(
          "button",
          {
            type: "button",
            "data-cy": "analytics-back-samples-btn",
            onClick: () => openPanel({ name: "Samples", isActive: true }),
            style: {
              padding: "6px 13px",
              borderRadius: 7,
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              border: `1px solid ${p.blueBorder}`,
              background: p.blueBg,
              color: p.blueText,
            },
          },
          at.backToSamples
        )
      )
    ),
    error &&
      h(
        "div",
        {
          style: {
            padding: "10px 14px",
            borderRadius: 8,
            background: p.redBg,
            border: `1px solid ${p.redBorder}`,
            color: p.redText,
            marginBottom: 14,
            fontSize: 13,
            fontWeight: 600,
          },
        },
        error
      ),
    !data && loading
      ? h("div", { style: { color: p.textMuted, fontSize: 14, padding: 20 } }, at.computing)
      : !data
      ? null
      : h(
          "div",
          { style: { display: "flex", flexDirection: "column", gap: 16 } },

          h(
            "div",
            { style: { display: "flex", gap: 12, flexWrap: "wrap" } },
            h(KpiCard, {
              p,
              title: at.totalImages,
              value: fmtNum(summary.total_images),
              sub: `${fmtNum(summary.empty_images)} ${at.emptyBg} (${summary.empty_pct}%)`,
              accent: "#499cef",
            }),
            h(KpiCard, {
              p,
              title: at.totalClasses,
              value: fmtNum(summary.total_classes),
              sub: `${fmtNum(summary.active_classes)} ${at.activeClasses}`,
              accent: "#ff6d04",
            }),
            h(KpiCard, {
              p,
              title: at.totalBoxes,
              value: fmtNum(summary.total_boxes),
              sub: `${at.avgBoxes} ${summary.avg_boxes_per_image} ${at.boxesPerImg}`,
              accent: "#30a46c",
            }),
            h(KpiCard, {
              p,
              title: at.splitRatioTitle,
              value: ratioSummary,
              sub: `${splits.length} ${at.splitsVia}${data.split_field ? ` (${at.via} '${data.split_field}')` : ""}`,
              accent: "#a78bfa",
            }),
            h(KpiCard, {
              p,
              title: at.classBalance,
              value: `${summary.imbalance_ratio}x`,
              sub: at.imbalanceSub,
              accent: summary.imbalance_ratio >= 5 ? "#e5484d" : "#2ec4b6",
            }),
            summary.file_size?.sized_images > 0 &&
              h(KpiCard, {
                p,
                title: at.fileSizeKpiTitle,
                value: fmtBytes(summary.file_size.avg_bytes),
                sub: at.fileSizeKpiSub(fmtBytes(summary.file_size.min_bytes), fmtBytes(summary.file_size.max_bytes)),
                accent: "#f5a623",
              })
          ),

          data.alerts?.length > 0 &&
            h(
              "div",
              { style: { display: "flex", gap: 10, flexWrap: "wrap" } },
              data.alerts.map((al, i) => {
                const trAl = formatAnalyticsAlert(al, at);
                return h(
                  "div",
                  {
                    key: i,
                    style: {
                      padding: "10px 14px",
                      borderRadius: 8,
                      fontSize: 12,
                      flex: "1 1 260px",
                      background: al.level === "warning" ? p.amberBg : p.blueBg,
                      border: `1px solid ${al.level === "warning" ? p.amberBorder : p.blueBorder}`,
                      color: al.level === "warning" ? p.amberText : p.blueText,
                    },
                  },
                  h("div", { style: { fontWeight: 700, marginBottom: 3 } }, trAl.title),
                  h("div", { style: { opacity: 0.92 } }, trAl.detail)
                );
              })
            ),

          h(
            "div",
            { style: cardStyle },
            h(SplitRatioBar, { splits, p, at }),
            h(
              "div",
              { style: { overflowX: "auto" } },
              h(
                "table",
                { style: { width: "100%", borderCollapse: "collapse" } },
                h(
                  "thead",
                  null,
                  h(
                    "tr",
                    null,
                    h("th", { style: thStyle }, at.thSplit),
                    h("th", { style: thStyle }, at.thImages),
                    h("th", { style: thStyle }, at.thImgShare),
                    h("th", { style: thStyle }, at.thTotalBoxes),
                    h("th", { style: thStyle }, at.thBoxShare),
                    h("th", { style: thStyle }, at.thMinImg),
                    h("th", { style: thStyle }, at.thAvgImg),
                    h("th", { style: thStyle }, at.thMaxImg),
                    h("th", { style: thStyle }, at.thEmpty),
                    data.split_field && h("th", { style: thStyle }, at.thAction)
                  )
                ),
                h(
                  "tbody",
                  null,
                  splits.map((s, idx) =>
                    h(
                      "tr",
                      { key: s.split },
                      h(
                        "td",
                        { style: { ...tdStyle, fontWeight: 700 } },
                        h("span", {
                          style: {
                            display: "inline-block",
                            width: 8,
                            height: 8,
                            borderRadius: 2,
                            background: splitColor(s.split, idx),
                            marginInlineEnd: 7,
                          },
                        }),
                        s.split
                      ),
                      h("td", { style: tdStyle }, fmtNum(s.images)),
                      h("td", { style: tdStyle }, `${s.image_pct}%`),
                      h("td", { style: tdStyle }, fmtNum(s.boxes)),
                      h("td", { style: tdStyle }, `${s.box_pct}%`),
                      h("td", { style: tdStyle }, fmtNum(s.min_boxes_nonzero)),
                      h("td", { style: tdStyle }, s.avg_boxes_per_image),
                      h("td", { style: tdStyle }, fmtNum(s.max_boxes_in_img)),
                      h("td", { style: tdStyle }, `${fmtNum(s.empty_images)} (${s.empty_pct}%)`),
                      data.split_field &&
                        h(
                          "td",
                          { style: tdStyle },
                          h(
                            "button",
                            {
                              type: "button",
                              onClick: () => jumpToSamples(s.split === "unassigned" ? null : s.split, null),
                              style: actionBtnStyle,
                            },
                            at.viewBtn
                          )
                        )
                    )
                  )
                )
              )
            )
          ),

          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
            h("span", { style: { fontSize: 12, color: p.textMuted, fontWeight: 700 } }, at.inspectSplit),
            ["ALL", ...splitNames].map((sp) => {
              const active = activeSplit === sp;
              return h(
                "button",
                {
                  key: sp,
                  type: "button",
                  "data-cy": `analytics-split-tab-${sp}`,
                  onClick: () => setActiveSplit(sp),
                  style: {
                    padding: "5px 12px",
                    borderRadius: 7,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    border: `1px solid ${active ? p.accentBorder : p.border}`,
                    background: active ? p.accentBg : p.cardBg,
                    color: active ? p.accentText : p.text,
                  },
                },
                sp === "ALL" ? at.allSplitsCombined : sp
              );
            })
          ),

          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 14 } },
            h("div", { style: cardStyle }, h(ClassBarsChart, { classes, activeSplit, p, at })),
            h("div", { style: cardStyle }, h(ClassSplitCoverageChart, { classes, splits, p, at }))
          ),

          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 14 } },
            h("div", { style: cardStyle }, h(DensitySvgChart, { buckets: data.density_buckets, p, at })),
            h(
              "div",
              { style: cardStyle },
              h("div", { style: { fontSize: 13.5, fontWeight: 700, color: p.text, marginBottom: 10 } }, at.scaleTitle),
              classes.some((c) => c.boxes > 0) &&
                h(
                  "div",
                  { style: { display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 } },
                  classes
                    .filter((c) => c.boxes > 0)
                    .map((c) =>
                      h(
                        "div",
                        {
                          key: c.name,
                          style: {
                            fontSize: 12,
                            color: p.text,
                            display: "flex",
                            justifyContent: "space-between",
                            gap: 8,
                            flexWrap: "wrap",
                          },
                        },
                        h("span", { style: { fontWeight: 700 } }, c.name),
                        h(
                          "span",
                          { style: { color: p.textMuted, fontSize: 11 } },
                          `Small(<1%): ${fmtNum(c.size_small)} · Med(1-9%): ${fmtNum(c.size_medium)} · Large(>=9%): ${fmtNum(c.size_large)} · Avg: ${c.avg_area_pct}%`
                        )
                      )
                    )
                ),
              data.resolutions?.length > 0 &&
                h(
                  "div",
                  { style: { borderTop: `1px solid ${p.borderSoft}`, paddingTop: 10 } },
                  h(
                    "div",
                    {
                      style: {
                        fontSize: 11,
                        color: p.textSubtle,
                        fontWeight: 700,
                        marginBottom: 6,
                        textTransform: "uppercase",
                      },
                    },
                    at.topResolutions
                  ),
                  h(
                    "div",
                    { style: { display: "flex", gap: 8, flexWrap: "wrap" } },
                    data.resolutions.slice(0, 8).map((r) =>
                      h(
                        "button",
                        {
                          type: "button",
                          key: r.label,
                          title: at.filterResolutionTip,
                          onClick: () => jumpToResolution(r.width, r.height, activeSplit),
                          style: {
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: 5,
                            background: p.cardAlt,
                            border: `1px solid ${p.border}`,
                            color: p.text,
                            cursor: "pointer",
                          },
                        },
                        `${r.label}: ${fmtNum(r.count)} (${r.pct}%)`
                      )
                    )
                  )
                )
            )
          ),

          h(
            "div",
            { style: cardStyle, "data-cy": "analytics-dimensions-sizes-card" },
            h(
              "div",
              { style: { fontSize: 14, fontWeight: 700, color: p.text, marginBottom: 12 } },
              at.dimensionsAndSizesTitle
            ),
            h(
              "div",
              { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 16 } },

              h(
                "div",
                { style: { overflowX: "auto" } },
                h(
                  "div",
                  { style: { fontSize: 12.5, fontWeight: 700, color: p.textMuted, marginBottom: 8 } },
                  at.fileSizeStatsTitle
                ),
                h(
                  "table",
                  { "data-cy": "analytics-filesize-table", style: { width: "100%", borderCollapse: "collapse" } },
                  h(
                    "thead",
                    null,
                    h(
                      "tr",
                      null,
                      h("th", { style: thStyle }, at.thSplit),
                      h("th", { style: thStyle }, at.thImages),
                      h("th", { style: thStyle }, at.minFileSize),
                      h("th", { style: thStyle }, at.avgFileSize),
                      h("th", { style: thStyle }, at.maxFileSize),
                      h("th", { style: thStyle }, at.totalFileSize)
                    )
                  ),
                  h(
                    "tbody",
                    null,
                    [
                      {
                        key: "ALL",
                        label: at.overallAll,
                        images: summary.total_images || 0,
                        fs: summary.file_size || {},
                        color: p.accent,
                      },
                      ...splits.map((s, idx) => ({
                        key: s.split,
                        label: s.split,
                        images: s.images || 0,
                        fs: s.file_size || {},
                        color: splitColor(s.split, idx),
                      })),
                    ].map((row) => {
                      const isSel = activeSplit === row.key;
                      return h(
                        "tr",
                        {
                          key: row.key,
                          style: isSel ? { background: p.accentBg } : undefined,
                        },
                        h(
                          "td",
                          { style: { ...tdStyle, fontWeight: 700 } },
                          h("span", {
                            style: {
                              display: "inline-block",
                              width: 8,
                              height: 8,
                              borderRadius: 2,
                              background: row.color,
                              marginInlineEnd: 7,
                            },
                          }),
                          row.label
                        ),
                        h("td", { style: tdStyle }, fmtNum(row.images)),
                        h("td", { style: tdStyle }, fmtBytes(row.fs.min_bytes)),
                        h("td", { style: { ...tdStyle, fontWeight: 700 } }, fmtBytes(row.fs.avg_bytes)),
                        h("td", { style: tdStyle }, fmtBytes(row.fs.max_bytes)),
                        h("td", { style: tdStyle }, fmtBytes(row.fs.total_bytes))
                      );
                    })
                  )
                )
              ),

              h(
                "div",
                { style: { overflowX: "auto" } },
                h(
                  "div",
                  { style: { fontSize: 12.5, fontWeight: 700, color: p.textMuted, marginBottom: 8 } },
                  at.dimensionsDistTitle
                ),
                !data.resolutions?.length
                  ? h("div", { style: { fontSize: 12, color: p.textSubtle, padding: "8px 0" } }, at.noDimensionsYet)
                  : h(
                      "table",
                      { "data-cy": "analytics-dimensions-table", style: { width: "100%", borderCollapse: "collapse" } },
                      h(
                        "thead",
                        null,
                        h(
                          "tr",
                          null,
                          h("th", { style: thStyle }, at.thResolution),
                          h("th", { style: thStyle }, at.thOverallCount),
                          splitNames.map((sp) =>
                            h("th", { key: sp, style: { ...thStyle, borderInlineStart: `1px solid ${p.borderSoft}` } }, sp)
                          ),
                          h("th", { style: thStyle }, at.thAction)
                        )
                      ),
                      h(
                        "tbody",
                        null,
                        (showAllDims ? data.resolutions : data.resolutions.slice(0, 10)).map((r) =>
                          h(
                            "tr",
                            { key: r.label },
                            h("td", { style: { ...tdStyle, fontWeight: 700, direction: "ltr" } }, r.label),
                            h("td", { style: tdStyle }, `${fmtNum(r.count)} (${r.pct}%)`),
                            splitNames.map((sp) => {
                              const sd = r.by_split?.[sp] || { count: 0, pct_in_split: 0 };
                              return h(
                                "td",
                                {
                                  key: sp,
                                  style: {
                                    ...tdStyle,
                                    borderInlineStart: `1px solid ${p.borderSoft}`,
                                    color: sd.count === 0 ? p.textSubtle : p.text,
                                  },
                                },
                                `${fmtNum(sd.count)} (${sd.pct_in_split}%)`
                              );
                            }),
                            h(
                              "td",
                              { style: tdStyle },
                              h(
                                "button",
                                {
                                  type: "button",
                                  "data-cy": `analytics-dim-filter-${r.width}x${r.height}`,
                                  title: at.filterResolutionTip,
                                  onClick: () => jumpToResolution(r.width, r.height, activeSplit),
                                  style: actionBtnStyle,
                                },
                                at.filterBtn
                              )
                            )
                          )
                        )
                      )
                    ),
                    data.resolutions?.length > 10 &&
                      h(
                        "div",
                        { style: { marginTop: 8, display: "flex", justifyContent: "flex-end" } },
                        h(
                          "button",
                          {
                            type: "button",
                            "data-cy": "analytics-toggle-all-dims",
                            onClick: () => setShowAllDims((v) => !v),
                            style: actionBtnStyle,
                          },
                          showAllDims ? at.showTopDims : at.showAllDims(data.resolutions.length)
                        )
                      )
              )
            )
          ),

          h(
            "div",
            { style: cardStyle, "data-cy": "analytics-channels-card" },
            h(
              "div",
              { style: { fontSize: 14, fontWeight: 700, color: p.text, marginBottom: 10 } },
              at.channelStatsTitle
            ),
            !data.color_channels?.length
              ? h("div", { style: { fontSize: 12, color: p.textSubtle, padding: "4px 0" } }, at.noChannelsYet)
              : h(
                  "div",
                  { style: { overflowX: "auto" } },
                  h(
                    "table",
                    { "data-cy": "analytics-channels-table", style: { width: "100%", borderCollapse: "collapse" } },
                    h(
                      "thead",
                      null,
                      h(
                        "tr",
                        null,
                        h("th", { style: thStyle }, at.thColorChannel),
                        h(
                          "th",
                          {
                            style: {
                              ...thStyle,
                              ...(activeSplit === "ALL" ? { background: p.accentBg, color: p.accentText } : {}),
                            },
                          },
                          at.thOverallCount
                        ),
                        splitNames.map((sp) =>
                          h(
                            "th",
                            {
                              key: sp,
                              style: {
                                ...thStyle,
                                borderInlineStart: `1px solid ${p.borderSoft}`,
                                ...(activeSplit === sp ? { background: p.accentBg, color: p.accentText } : {}),
                              },
                            },
                            sp
                          )
                        ),
                        h("th", { style: thStyle }, at.thAction)
                      )
                    ),
                    h(
                      "tbody",
                      null,
                      data.color_channels.map((chRow) =>
                        h(
                          "tr",
                          { key: chRow.channels },
                          h("td", { style: { ...tdStyle, fontWeight: 700 } }, at.channelName(chRow.channels)),
                          h(
                            "td",
                            {
                              style: {
                                ...tdStyle,
                                fontWeight: 700,
                                ...(activeSplit === "ALL" ? { background: p.accentBg } : {}),
                              },
                            },
                            `${fmtNum(chRow.count)} (${chRow.pct}%)`
                          ),
                          splitNames.map((sp) => {
                            const sc = chRow.by_split?.[sp] || { count: 0, pct_in_split: 0 };
                            const isSel = activeSplit === sp;
                            return h(
                              "td",
                              {
                                key: sp,
                                style: {
                                  ...tdStyle,
                                  borderInlineStart: `1px solid ${p.borderSoft}`,
                                  color: sc.count === 0 ? p.textSubtle : p.text,
                                  ...(isSel ? { background: p.accentBg, fontWeight: 700 } : {}),
                                },
                              },
                              `${fmtNum(sc.count)} (${sc.pct_in_split}%)`
                            );
                          }),
                          h(
                            "td",
                            { style: tdStyle },
                            h(
                              "button",
                              {
                                type: "button",
                                "data-cy": `analytics-ch-filter-${chRow.channels}`,
                                title: at.filterChannelTip,
                                onClick: () => jumpToChannel(chRow.channels, activeSplit),
                                style: actionBtnStyle,
                              },
                              at.filterBtn
                            )
                          )
                        )
                      )
                    )
                  )
                )
          ),

          h(
            "div",
            { style: cardStyle },
            h(
              "div",
              {
                style: {
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                  flexWrap: "wrap",
                  gap: 8,
                },
              },
              h(
                "span",
                { style: { fontSize: 14, fontWeight: 700, color: p.text } },
                activeSplit === "ALL" ? at.perClassBreakdown : `${at.perClassSplit}: '${activeSplit}'`
              ),
              h("span", { style: { fontSize: 11, color: p.textSubtle } }, at.minAvgMaxNote)
            ),
            h(
              "div",
              { style: { overflowX: "auto" } },
              h(
                "table",
                { "data-cy": "analytics-class-table", style: { width: "100%", borderCollapse: "collapse" } },
                h(
                  "thead",
                  null,
                  activeSplit === "ALL"
                    ? h(
                        "tr",
                        null,
                        h("th", { style: thStyle }, at.thClass),
                        h("th", { style: thStyle }, at.thImgsPct),
                        h("th", { style: thStyle }, at.thBoxesPct),
                        h("th", { style: thStyle }, at.thMinAvgMax),
                        splitNames.map((sp) =>
                          h(
                            "th",
                            { key: sp, style: { ...thStyle, borderInlineStart: `1px solid ${p.borderSoft}` } },
                            `${sp} (Imgs · Boxes · Min/Max)`
                          )
                        ),
                        labelFilterPath !== "__none_label__" && h("th", { style: thStyle }, at.thSamples)
                      )
                    : h(
                        "tr",
                        null,
                        h("th", { style: thStyle }, at.thClass),
                        h("th", { style: thStyle }, at.thImgsWithClass),
                        h("th", { style: thStyle }, at.thZeroBoxImgs),
                        h("th", { style: thStyle }, at.thTotalBoxes),
                        h("th", { style: thStyle }, at.thBoxShare2),
                        h("th", { style: thStyle }, at.thMinPerImg),
                        h("th", { style: thStyle }, at.thAvgPerImg),
                        h("th", { style: thStyle }, at.thMaxPerImg),
                        labelFilterPath !== "__none_label__" && h("th", { style: thStyle }, at.thSamples)
                      )
                ),
                h(
                  "tbody",
                  null,
                  classes.map((c, idx) => {
                    if (activeSplit === "ALL") {
                      return h(
                        "tr",
                        { key: c.name },
                        h(
                          "td",
                          { style: { ...tdStyle, fontWeight: 700 } },
                          h("span", {
                            style: {
                              display: "inline-block",
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: PALETTE[idx % PALETTE.length],
                              marginInlineEnd: 7,
                            },
                          }),
                          c.name
                        ),
                        h("td", { style: tdStyle }, `${fmtNum(c.images)} (${c.image_pct}%)`),
                        h("td", { style: tdStyle }, `${fmtNum(c.boxes)} (${c.box_pct}%)`),
                        h("td", { style: tdStyle }, `${c.min_per_image} / ${c.avg_per_image} / ${c.max_per_image}`),
                        splitNames.map((sp) => {
                          const sd = c.by_split?.[sp] || { images: 0, boxes: 0, min_per_image: 0, max_per_image: 0 };
                          return h(
                            "td",
                            {
                              key: sp,
                              style: {
                                ...tdStyle,
                                borderInlineStart: `1px solid ${p.borderSoft}`,
                                color: sd.boxes === 0 ? p.textSubtle : p.text,
                              },
                            },
                            `${fmtNum(sd.images)} · ${fmtNum(sd.boxes)} · ${sd.min_per_image}–${sd.max_per_image}`
                          );
                        }),
                        labelFilterPath !== "__none_label__" &&
                          h(
                            "td",
                            { style: tdStyle },
                            h(
                              "button",
                              {
                                type: "button",
                                onClick: () => jumpToSamples(null, c.name),
                                style: actionBtnStyle,
                              },
                              at.filterBtn
                            )
                          )
                      );
                    }
                    const sd = c.by_split?.[activeSplit] || {
                      images: 0,
                      image_pct_in_split: 0,
                      zero_box_images: 0,
                      boxes: 0,
                      box_pct_in_split: 0,
                      min_per_image: 0,
                      avg_per_image: 0,
                      max_per_image: 0,
                    };
                    return h(
                      "tr",
                      { key: c.name },
                      h(
                        "td",
                        { style: { ...tdStyle, fontWeight: 700 } },
                        h("span", {
                          style: {
                            display: "inline-block",
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: PALETTE[idx % PALETTE.length],
                            marginInlineEnd: 7,
                          },
                        }),
                        c.name
                      ),
                      h("td", { style: tdStyle }, `${fmtNum(sd.images)} (${sd.image_pct_in_split}%)`),
                      h("td", { style: tdStyle }, fmtNum(sd.zero_box_images)),
                      h("td", { style: tdStyle }, fmtNum(sd.boxes)),
                      h("td", { style: tdStyle }, `${sd.box_pct_in_split}%`),
                      h("td", { style: tdStyle }, fmtNum(sd.min_per_image)),
                      h("td", { style: tdStyle }, sd.avg_per_image),
                      h("td", { style: tdStyle }, fmtNum(sd.max_per_image)),
                      labelFilterPath !== "__none_label__" &&
                        h(
                          "td",
                          { style: tdStyle },
                          h(
                            "button",
                            {
                              type: "button",
                              onClick: () =>
                                jumpToSamples(activeSplit === "unassigned" ? null : activeSplit, c.name),
                              style: actionBtnStyle,
                            },
                            at.filterBtn
                          )
                        )
                    );
                  })
                )
              )
            )
          )
        )
  );
}

registerComponent({
  name: "DatasetAnalytics",
  label: "Analytics",
  component: DatasetAnalyticsPanel,
  type: PluginComponentType.Panel,
  Icon: AnalyticsIcon,
  activator: () => true,
  panelOptions: {
    category: Categories.Analyze,
  },
});
