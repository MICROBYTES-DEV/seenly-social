const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./Preview-C-4fa3OY.js","./index-DXMqAQce.js","./index-GXGTFKWS.css","./ErrorBoundary-D6mHIV-g.js","./compression-C5lL3E1R.js","./Icon-DVVdjQU3.js","./particle-presets-BTTfrv3S.js","./InspectorPanel-Cn_VNogs.js","./ShaderPreviewBrowser-it_lr6XO.js","./skip-forward-DdtUnTOE.js","./magnet-By_YOr6Z.js","./Timeline-DMcPaHYC.js","./pencil-wsBiIvWj.js"])))=>i.map(i=>d[i]);
import { ki as reactExports, kg as jsxRuntimeExports, kj as ToolcraftText, kk as __vitePreload } from './index-DXMqAQce.js';
import { A as AssetsPanel, I as InspectorPanel } from './InspectorPanel-Cn_VNogs.js';
import { P as PanelErrorBoundary } from './ErrorBoundary-D6mHIV-g.js';
import { I as Icon } from './Icon-DVVdjQU3.js';
import './ShaderPreviewBrowser-it_lr6XO.js';
import './particle-presets-BTTfrv3S.js';
import './compression-C5lL3E1R.js';

function clampSize(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
function readInitial(opts) {
  if (!opts.storageKey || typeof window === "undefined") {
    return clampSize(opts.initial, opts.min, opts.max);
  }
  try {
    const raw = window.localStorage.getItem(opts.storageKey);
    if (raw === null) return clampSize(opts.initial, opts.min, opts.max);
    const parsed = Number.parseFloat(raw);
    if (!Number.isFinite(parsed)) return clampSize(opts.initial, opts.min, opts.max);
    return clampSize(parsed, opts.min, opts.max);
  } catch {
    return clampSize(opts.initial, opts.min, opts.max);
  }
}
function persist(storageKey, value) {
  if (!storageKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey, String(value));
  } catch {
    return;
  }
}
function useResizable(opts) {
  const [value, setValue] = reactExports.useState(() => readInitial(opts));
  const valueRef = reactExports.useRef(value);
  valueRef.current = value;
  const onHandlePointerDown = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      const target = e.currentTarget;
      const pointerId = e.pointerId;
      const startCoord = opts.axis === "x" ? e.clientX : e.clientY;
      const startValue = valueRef.current;
      let nextValue = startValue;
      try {
        target.setPointerCapture(pointerId);
      } catch {
        return;
      }
      const onMove = (ev) => {
        if (ev.pointerId !== pointerId) return;
        const coord = opts.axis === "x" ? ev.clientX : ev.clientY;
        const delta = (coord - startCoord) * opts.direction;
        nextValue = clampSize(startValue + delta, opts.min, opts.max);
        valueRef.current = nextValue;
        setValue(nextValue);
      };
      const onUp = (ev) => {
        if (ev.pointerId !== pointerId) return;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
        try {
          target.releasePointerCapture(pointerId);
        } catch {
        }
        persist(opts.storageKey, nextValue);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [opts.axis, opts.direction, opts.min, opts.max, opts.storageKey]
  );
  return { value, setValue, onHandlePointerDown };
}

const Preview = reactExports.lazy(
  () => __vitePreload(() => import('./Preview-C-4fa3OY.js'),true?__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10]):void 0,import.meta.url).then((m) => ({ default: m.Preview }))
);
const Timeline = reactExports.lazy(
  () => __vitePreload(() => import('./Timeline-DMcPaHYC.js'),true?__vite__mapDeps([11,1,2,8,3,4,5,7,6,12,10]):void 0,import.meta.url).then((m) => ({ default: m.Timeline }))
);
function PanelLoading() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-full place-items-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", className: "text-xs", children: "Loading…" }) });
}
function DockRegion({
  label,
  name,
  area,
  icon,
  className,
  children
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: `relative flex min-h-0 min-w-0 flex-col overflow-hidden ${className ?? "bg-bg-1"}`,
      style: { gridArea: area },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-7 shrink-0 items-center gap-1.5 border-b border-border bg-bg-1 px-3 text-[11px] font-medium uppercase tracking-wide text-fg-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: icon, size: 12, className: "text-fg-muted" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", weight: "medium", className: "text-[11px] uppercase tracking-wide", children: label })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-0 flex-1 overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(PanelErrorBoundary, { name, children }) })
      ]
    }
  );
}
function ColumnHandle({
  edge,
  onPointerDown
}) {
  const position = edge === "left" ? "left-0" : "right-0";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "separator",
      "aria-orientation": "vertical",
      onPointerDown,
      className: `absolute top-0 ${position} z-10 h-full w-1.5 cursor-col-resize bg-border transition-colors hover:bg-accent/40`
    }
  );
}
function RowHandle({
  onPointerDown
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "div",
    {
      role: "separator",
      "aria-orientation": "horizontal",
      onPointerDown,
      className: "absolute left-0 top-0 z-10 h-1.5 w-full cursor-row-resize bg-border transition-colors hover:bg-accent/40"
    }
  );
}
function EditPage() {
  const mediaW = useResizable({
    initial: 320,
    min: 220,
    max: 520,
    axis: "x",
    direction: 1,
    storageKey: "seenly-editor-desktop-media-w"
  });
  const inspectorW = useResizable({
    initial: 340,
    min: 260,
    max: 560,
    axis: "x",
    direction: -1,
    storageKey: "seenly-editor-desktop-inspector-w"
  });
  const timelineH = useResizable({
    initial: 320,
    min: 160,
    max: 640,
    axis: "y",
    direction: -1,
    storageKey: "seenly-editor-desktop-timeline-h"
  });
  const gridStyle = {
    gridTemplateColumns: `${mediaW.value}px 1fr ${inspectorW.value}px`,
    gridTemplateRows: `1fr ${timelineH.value}px`,
    gridTemplateAreas: "'media stage inspector' 'timeline timeline timeline'"
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid h-full min-h-0 w-full gap-px overflow-hidden bg-border", style: gridStyle, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DockRegion, { label: "Media", name: "Media", area: "media", icon: "photo.on.rectangle", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(AssetsPanel, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ColumnHandle, { edge: "right", onPointerDown: mediaW.onHandlePointerDown })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(DockRegion, { label: "Viewer", name: "Viewer", area: "stage", icon: "play.fill", className: "bg-stage-bg", children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(PanelLoading, {}), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Preview, {}) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DockRegion, { label: "Inspector", name: "Inspector", area: "inspector", icon: "slider.horizontal.3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(InspectorPanel, {}),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ColumnHandle, { edge: "left", onPointerDown: inspectorW.onHandlePointerDown })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DockRegion, { label: "Timeline", name: "Timeline", area: "timeline", icon: "rectangle.split.3x1", className: "bg-tl-bg", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx(PanelLoading, {}), children: /* @__PURE__ */ jsxRuntimeExports.jsx(Timeline, {}) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(RowHandle, { onPointerDown: timelineH.onHandlePointerDown })
    ] })
  ] });
}

export { EditPage, EditPage as default };
