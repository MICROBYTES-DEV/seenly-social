const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./EditPage-B-7K2dRu.js","./index-CEL9S8Ui.js","./index-B5hI47hX.css","./InspectorPanel-Dk4__EnW.js","./ErrorBoundary-Bu9tPNsK.js","./compression-DIAvPqrU.js","./Icon-Dt_DtKfO.js","./ShaderPreviewBrowser-BRnkIeEE.js","./particle-presets-BTTfrv3S.js","./MotionPage-B3XNINGs.js","./MotionCreatorApp-Oa4NjBWb.js","./composition-selection-DwQbq81T.js","./host-singleton-DJu-NOMz.js","./pencil-VFKYMqm9.js","./models-DYjjFvu5.js","./motion-optical-flow-B3ks7JSx.js","./skip-forward-Cem3ZR_1.js","./lightbulb-C3j2xWG7.js","./magnet-DZ6T4Tl7.js"])))=>i.map(i=>d[i]);
import { ki as reactExports, le as cn, kg as jsxRuntimeExports, kw as ToolcraftIconButton, l9 as useEngineStore, lf as initializeMediaBridge, km as useProjectStore, lg as initializeEffectsBridge, lh as initializeTransitionBridge, la as useUIStore, kk as __vitePreload, li as checkForRecovery, kj as ToolcraftText, lj as ToolcraftSelectableCard, lk as Film, kx as Square, ld as Monitor, ll as Smartphone, lm as ToolcraftClickableCard, l5 as ToolcraftCard, s as setEncoderBackendFactory, W as WebCodecsBackend, ln as NativeFFmpegBackend, kq as ToolcraftButton, g as getExportEngine, lo as useGpuJobPoller, lp as autoSaveManager, lq as Settings } from './index-CEL9S8Ui.js';
import { I as Icon, W as WorkspaceModeTabs, B as Box, b as useExportRunner, e as extForFormat, c as exportFilename, u as useSettingsStore } from './Icon-Dt_DtKfO.js';
import { i as initializePlaybackBridge, a as initializeRenderBridge, T as ToolcraftBadge, E as ExportDialog, d as deriveSourceExportMatch, b as ErrorBoundary, c as SettingsDialog } from './ErrorBoundary-Bu9tPNsK.js';
import { ah as toMcpTools, a7 as isDestructive, a8 as isExpensive, ag as runExclusive, aa as executeTool, ad as getLiveEditorHost, a9 as getTool, ai as useMotionStore, aj as renderMotionCompositionFrameToDataUrl } from './host-singleton-DJu-NOMz.js';
import { r as resolveMotionCreatorPreviewTime } from './composition-selection-DwQbq81T.js';
import './compression-DIAvPqrU.js';

function ToolcraftHeading({
  children,
  className,
  color = "primary",
  level = 2,
  ...props
}) {
  const Component = `h${level}`;
  return reactExports.createElement(
    Component,
    {
      className: cn(
        "font-semibold tracking-normal",
        headingLevelClassName[level],
        headingColorClassName[color] ?? headingColorClassName.primary,
        className
      ),
      ...props
    },
    children
  );
}
const headingLevelClassName = {
  1: "text-xl leading-7",
  2: "text-base leading-6",
  3: "text-sm leading-5",
  4: "text-sm leading-5",
  5: "text-xs leading-4",
  6: "text-xs leading-4"
};
const headingColorClassName = {
  primary: "text-fg",
  secondary: "text-fg-2"
};

function WindowControls({ platform }) {
  if (platform === "darwin") return null;
  const api = typeof window !== "undefined" ? window.seenly-editor?.win : void 0;
  if (!api) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center", style: { WebkitAppRegion: "no-drag" }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftIconButton,
      {
        label: "Minimize",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "minus", size: 14 }),
        variant: "ghost",
        size: "lg",
        className: "grid h-10 w-11 place-items-center text-fg-2 hover:bg-hover",
        onClick: () => void api.minimize()
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftIconButton,
      {
        label: "Maximize",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "square.on.square", size: 13 }),
        variant: "ghost",
        size: "lg",
        className: "grid h-10 w-11 place-items-center text-fg-2 hover:bg-hover",
        onClick: () => void api.toggleMaximize()
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftIconButton,
      {
        label: "Close",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "xmark", size: 14 }),
        variant: "ghost",
        size: "lg",
        className: "grid h-10 w-11 place-items-center text-fg-2 hover:bg-red-600 hover:text-white",
        onClick: () => void api.close()
      }
    )
  ] });
}

const VIEWBOX$1 = 64;
const CENTER$1 = VIEWBOX$1 / 2;
const SPOKE_INNER$1 = 15;
const SPOKE_OUTER$1 = 24;
const SPOKE_ANGLES$1 = [0, 45, 90, 135, 180, 225, 270, 315];
function buildSpokes$1() {
  return SPOKE_ANGLES$1.map((angle) => {
    const radians = angle * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return {
      x1: CENTER$1 + SPOKE_INNER$1 * cos,
      y1: CENTER$1 + SPOKE_INNER$1 * sin,
      x2: CENTER$1 + SPOKE_OUTER$1 * cos,
      y2: CENTER$1 + SPOKE_OUTER$1 * sin
    };
  });
}
const SPOKES$1 = buildSpokes$1();
function SeenlyEditorMark$1({
  size = 24,
  className
}) {
  const dimension = Number.isFinite(size) && size > 0 ? size : 24;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      width: dimension,
      height: dimension,
      viewBox: `0 0 ${VIEWBOX$1} ${VIEWBOX$1}`,
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg",
      className,
      role: "img",
      "aria-label": "Seenly Editor",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: CENTER$1,
            cy: CENTER$1,
            r: 22,
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 2,
            opacity: 0.2
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("g", { stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round", children: SPOKES$1.map((spoke, index) => /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: spoke.x1, y1: spoke.y1, x2: spoke.x2, y2: spoke.y2 }, index)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: CENTER$1, cy: CENTER$1, r: 9, fill: "currentColor" })
      ]
    }
  );
}

function DesktopTitleBar({ platform, children }) {
  const isMac = platform === "darwin";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "header",
    {
      className: "flex h-10 shrink-0 items-center justify-between border-b border-border bg-bg-1 text-fg",
      style: { WebkitAppRegion: "drag" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", style: { paddingLeft: isMac ? 76 : 12 }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(SeenlyEditorMark$1, { size: 16, className: "text-accent" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold tracking-wide text-fg-2", children: "Seenly Editor" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center", style: { WebkitAppRegion: "no-drag" }, children }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(WindowControls, { platform })
      ]
    }
  );
}

const VIEWBOX = 64;
const CENTER = VIEWBOX / 2;
const SPOKE_INNER = 15;
const SPOKE_OUTER = 24;
const SPOKE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
function buildSpokes() {
  return SPOKE_ANGLES.map((angle) => {
    const radians = angle * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    return {
      x1: CENTER + SPOKE_INNER * cos,
      y1: CENTER + SPOKE_INNER * sin,
      x2: CENTER + SPOKE_OUTER * cos,
      y2: CENTER + SPOKE_OUTER * sin
    };
  });
}
const SPOKES = buildSpokes();
function SeenlyEditorMark({
  size = 24,
  className
}) {
  const dimension = Number.isFinite(size) && size > 0 ? size : 24;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      width: dimension,
      height: dimension,
      viewBox: `0 0 ${VIEWBOX} ${VIEWBOX}`,
      fill: "none",
      xmlns: "http://www.w3.org/2000/svg",
      className,
      role: "img",
      "aria-label": "Seenly Editor",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: CENTER,
            cy: CENTER,
            r: 22,
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 2,
            opacity: 0.2
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("g", { stroke: "currentColor", strokeWidth: 4, strokeLinecap: "round", children: SPOKES.map((spoke, index) => /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: spoke.x1, y1: spoke.y1, x2: spoke.x2, y2: spoke.y2 }, index)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: CENTER, cy: CENTER, r: 9, fill: "currentColor" })
      ]
    }
  );
}

let bootstrapPromise = null;
const waitForEngine = () => {
  const state = useEngineStore.getState();
  if (state.initialized) {
    return Promise.resolve();
  }
  if (state.initError) {
    return Promise.reject(new Error(state.initError));
  }
  return new Promise((resolve, reject) => {
    const unsubscribe = useEngineStore.subscribe((next) => {
      if (next.initialized) {
        unsubscribe();
        resolve();
      } else if (next.initError) {
        unsubscribe();
        reject(new Error(next.initError));
      }
    });
  });
};
const runBootstrap = async () => {
  const engineState = useEngineStore.getState();
  if (!engineState.initialized && !engineState.initializing) {
    await engineState.initialize();
  } else if (engineState.initializing) {
    await waitForEngine();
  }
  const settledEngine = useEngineStore.getState();
  if (!settledEngine.initialized) {
    throw new Error(settledEngine.initError || "Engine initialization failed");
  }
  await initializeMediaBridge();
  await initializePlaybackBridge();
  await initializeRenderBridge();
  const { width, height } = useProjectStore.getState().project.settings;
  try {
    await initializeEffectsBridge(width, height);
  } catch (effectsError) {
    console.error(
      "[useDesktopEditorBootstrap] EffectsBridge initialization failed:",
      effectsError
    );
  }
  try {
    initializeTransitionBridge(width, height);
  } catch (transitionError) {
    console.error(
      "[useDesktopEditorBootstrap] TransitionBridge initialization failed:",
      transitionError
    );
  }
  try {
    await useProjectStore.getState().initializeAutoSave();
  } catch (autoSaveError) {
    console.error(
      "[useDesktopEditorBootstrap] AutoSave initialization failed:",
      autoSaveError
    );
  }
};
const ensureBootstrap = () => {
  if (!bootstrapPromise) {
    bootstrapPromise = runBootstrap().catch((error) => {
      bootstrapPromise = null;
      throw error instanceof Error ? error : new Error(String(error));
    });
  }
  return bootstrapPromise;
};
function useDesktopEditorBootstrap() {
  const [ready, setReady] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  reactExports.useEffect(() => {
    let isMounted = true;
    ensureBootstrap().then(() => {
      if (isMounted) {
        setReady(true);
      }
    }).catch((bootstrapError) => {
      if (isMounted) {
        setError(
          bootstrapError instanceof Error ? bootstrapError : new Error(String(bootstrapError))
        );
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);
  return { ready, error };
}

function EditorBootstrapGate({
  children
}) {
  const { ready, error } = useDesktopEditorBootstrap();
  if (error) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid h-full place-items-center bg-bg p-4 text-sm text-red-300", children: [
      "Editor failed to start: ",
      error.message
    ] });
  }
  if (!ready) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-full place-items-center bg-bg", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        SeenlyEditorMark,
        {
          size: 48,
          className: "animate-spin text-accent"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm text-fg-muted", children: "Loading editor…" })
    ] }) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children });
}

const EditPage = reactExports.lazy(
  () => __vitePreload(() => import('./EditPage-B-7K2dRu.js'),true?__vite__mapDeps([0,1,2,3,4,5,6,7,8]):void 0,import.meta.url).then((module) => ({ default: module.EditPage }))
);
const MotionPage = reactExports.lazy(
  () => __vitePreload(() => import('./MotionPage-B3XNINGs.js'),true?__vite__mapDeps([9,1,2,10,11,6,12,7,13,14,15,16,17,18]):void 0,import.meta.url).then((module) => ({ default: module.MotionPage }))
);
function Workspace() {
  const desktopPage = useUIStore((state) => state.desktopPage);
  const setDesktopPage = useUIStore((state) => state.setDesktopPage);
  const activePage = desktopPage === "motion" ? "motion" : "edit";
  const activeMode = activePage === "motion" ? "motion" : "video";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex h-full min-h-0 flex-col bg-bg text-fg", "data-testid": "desktop-workspace", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-10 shrink-0 items-center justify-center border-b border-border bg-bg-1 px-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      WorkspaceModeTabs,
      {
        activeMode,
        ariaLabel: "Desktop workspaces",
        accessibleLabels: {
          video: "Video Editing",
          motion: "Motion Creation"
        },
        onSelectMode: (mode) => setDesktopPage(mode === "motion" ? "motion" : "edit")
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(EditorBootstrapGate, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid h-full place-items-center text-sm text-fg-muted", children: "Loading…" }), children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-0 flex-1", children: activePage === "motion" ? /* @__PURE__ */ jsxRuntimeExports.jsx(MotionPage, {}) : /* @__PURE__ */ jsxRuntimeExports.jsx(EditPage, {}) }) }) })
  ] });
}

const DESKTOP_FORMATS = [
  { id: "vertical", label: "Vertical", width: 1080, height: 1920, frameRate: 30 },
  { id: "horizontal", label: "Horizontal", width: 1920, height: 1080, frameRate: 30 },
  { id: "square", label: "Square", width: 1080, height: 1080, frameRate: 30 }
];
function startNewProject(format) {
  useProjectStore.getState().createNewProject(format.label, {
    width: format.width,
    height: format.height,
    frameRate: format.frameRate
  });
}
function startNewMotionProject(format) {
  useProjectStore.getState().createNewProject(`${format.label} Motion Creator`, {
    width: format.width,
    height: format.height,
    frameRate: format.frameRate
  });
}
async function listRecentProjects() {
  const saves = await checkForRecovery();
  const latestByProject = /* @__PURE__ */ new Map();
  for (const save of saves) {
    if (!latestByProject.has(save.projectId)) {
      latestByProject.set(save.projectId, save);
    }
  }
  return Array.from(latestByProject.values()).sort((a, b) => b.timestamp - a.timestamp).slice(0, 10).map((save) => ({
    id: save.id,
    name: save.projectName,
    savedAt: save.timestamp
  }));
}
async function openRecentProject(saveId) {
  return useProjectStore.getState().recoverFromAutoSave(saveId);
}

const FORMAT_ICONS = {
  vertical: Smartphone,
  horizontal: Monitor,
  square: Square
};
function formatDimensions(format) {
  return `${format.width} × ${format.height} · ${format.frameRate}fps`;
}
function formatSavedAt(savedAt) {
  const date = new Date(savedAt);
  const diffDays = Math.floor((Date.now() - savedAt) / (1e3 * 60 * 60 * 24));
  if (diffDays <= 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString();
}
function DesktopStartScreen() {
  const [recents, setRecents] = reactExports.useState([]);
  const [loadingRecents, setLoadingRecents] = reactExports.useState(true);
  const [openingId, setOpeningId] = reactExports.useState(null);
  const [projectMode, setProjectMode] = reactExports.useState("edit");
  const setDesktopPage = useUIStore((state) => state.setDesktopPage);
  reactExports.useEffect(() => {
    let active = true;
    listRecentProjects().then((entries) => {
      if (active) setRecents(entries);
    }).catch(() => {
      if (active) setRecents([]);
    }).finally(() => {
      if (active) setLoadingRecents(false);
    });
    return () => {
      active = false;
    };
  }, []);
  const handleOpenRecent = reactExports.useCallback(async (saveId) => {
    setOpeningId(saveId);
    try {
      setDesktopPage("edit");
      await openRecentProject(saveId);
    } finally {
      setOpeningId(null);
    }
  }, [setDesktopPage]);
  const handleStartProject = reactExports.useCallback((format) => {
    if (projectMode === "motion") {
      setDesktopPage("motion");
      startNewMotionProject(format);
      return;
    }
    setDesktopPage("edit");
    startNewProject(format);
  }, [projectMode, setDesktopPage]);
  const formatModeLabel = projectMode === "motion" ? "Motion Creator" : "Video Editor";
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full overflow-y-auto bg-bg text-fg", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto flex max-w-4xl flex-col gap-10 px-8 py-12", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SeenlyEditorMark, { size: 28, className: "text-accent" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftHeading, { level: 1, children: "New Project" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "mt-1", children: "Choose a workspace and format. You can change this later." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftSelectableCard,
          {
            label: "Video Editor",
            isSelected: projectMode === "edit",
            onChange: () => setProjectMode("edit"),
            padding: 5,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-11 w-11 items-center justify-center rounded-md bg-accent-soft text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 22, "aria-hidden": true }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "large", weight: "bold", display: "block", children: "Video Editor" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "mt-1", children: "Cut, trim, caption, color, and export quickly." })
              ] })
            ] })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftSelectableCard,
          {
            label: "Motion Creator",
            isSelected: projectMode === "motion",
            onChange: () => setProjectMode("motion"),
            padding: 5,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-11 w-11 items-center justify-center rounded-md bg-accent text-accent-fg", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Box, { size: 22, "aria-hidden": true }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "large", weight: "bold", display: "block", children: "Motion Creator" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "mt-1", children: "Design animated ads, lower thirds, app demos, and scene graphics." })
              ] })
            ] })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3", children: DESKTOP_FORMATS.map((format) => {
        const FormatIcon = FORMAT_ICONS[format.id] ?? Film;
        return /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftClickableCard,
          {
            label: `${format.label} ${formatModeLabel}`,
            onClick: () => handleStartProject(format),
            padding: 5,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex flex-col items-start gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Icon,
                {
                  name: "plus.square",
                  size: 16,
                  ariaHidden: true,
                  className: "absolute right-0 top-0 text-fg-muted"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-11 w-11 items-center justify-center rounded-md bg-accent-soft text-accent", children: /* @__PURE__ */ jsxRuntimeExports.jsx(FormatIcon, { size: 22, "aria-hidden": true }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "large", weight: "bold", display: "block", children: format.label }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "code", color: "secondary", display: "block", children: formatDimensions(format) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftBadge, { variant: "success", label: formatModeLabel })
            ] })
          },
          format.id
        );
      }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("section", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftHeading, { level: 2, color: "secondary", children: "Recent" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftCard, { className: "mt-3", padding: 0, children: loadingRecents ? /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "px-4 py-6", children: "Loading recent projects..." }) : recents.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "px-4 py-6", children: "No recent projects yet. Start a new project above." }) : /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "divide-y divide-border", children: recents.map((entry) => /* @__PURE__ */ jsxRuntimeExports.jsx("li", { className: "p-1.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftClickableCard,
        {
          label: `Open ${entry.name}`,
          isDisabled: openingId === entry.id,
          onClick: () => handleOpenRecent(entry.id),
          padding: 2,
          variant: "transparent",
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "clock", size: 14, ariaHidden: true, className: "text-fg-muted" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "flex h-9 w-9 items-center justify-center rounded-md bg-bg-3 text-fg-muted", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 16, "aria-hidden": true }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "min-w-0 flex-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "body", weight: "bold", display: "block", maxLines: 1, children: entry.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", display: "block", className: "mt-0.5", children: formatSavedAt(entry.savedAt) })
            ] })
          ] })
        }
      ) }, entry.id)) }) })
    ] })
  ] }) });
}

const NO_DRAG = { WebkitAppRegion: "no-drag" };
const resolveExportOutputPath = () => window.__seenly-editorExportPath ?? "";
const NOOP_WRITABLE = {
  async seek() {
  },
  async write() {
  },
  async close() {
  },
  async abort() {
  },
  async truncate() {
  }
};
function shouldUseWebCodecs(settings) {
  const hasWebCodecs = typeof globalThis.VideoEncoder !== "undefined";
  const mode = settings.encodeMode ?? "balanced";
  return hasWebCodecs && (settings.codec === "h264" || settings.codec === "h265") && (mode === "fast" || mode === "balanced");
}
function DesktopExportButton() {
  const project = useProjectStore((state2) => state2.project);
  const [isDialogOpen, setIsDialogOpen] = reactExports.useState(false);
  const {
    state,
    runExport,
    showSavePicker,
    beginExport,
    finishExportSoon,
    failExport,
    cancel,
    resetError
  } = useExportRunner({ project });
  reactExports.useEffect(() => {
    const open = () => setIsDialogOpen(true);
    window.addEventListener("seenly-editor:menu:export", open);
    return () => window.removeEventListener("seenly-editor:menu:export", open);
  }, []);
  const handleExport = reactExports.useCallback(
    async (settings) => {
      setIsDialogOpen(false);
      try {
        const ext = extForFormat(settings.format, settings.codec);
        const useWebCodecs = shouldUseWebCodecs(settings);
        const writable = await showSavePicker(
          exportFilename(project.name, ext),
          ext,
          { streamToFile: useWebCodecs }
        );
        beginExport();
        const needsUpscaling = settings.width > project.settings.width || settings.height > project.settings.height;
        const exportSettings = {
          ...settings,
          upscaling: settings.upscaling?.enabled && needsUpscaling ? settings.upscaling : void 0
        };
        if (useWebCodecs) {
          const videoCodec = settings.codec === "h265" ? "hevc" : "avc";
          setEncoderBackendFactory(
            (mediabunny) => mediabunny ? new WebCodecsBackend(mediabunny, {
              hardwareAcceleration: "prefer-hardware",
              videoCodecs: [videoCodec],
              // Desktop streams frames to disk and uses the hardware encoder,
              // so export at the full (matched) resolution — no browser clamp.
              clampResolution: false
            }) : new NativeFFmpegBackend(resolveExportOutputPath)
          );
          try {
            await runExport(exportSettings, ext, writable);
          } catch (webCodecsError) {
            console.warn(
              "[Export] WebCodecs export failed; falling back to native ffmpeg:",
              webCodecsError
            );
            try {
              await writable.abort?.();
            } catch {
            }
            setEncoderBackendFactory(
              () => new NativeFFmpegBackend(resolveExportOutputPath)
            );
            await runExport(exportSettings, ext, NOOP_WRITABLE);
          }
        } else {
          setEncoderBackendFactory(
            () => new NativeFFmpegBackend(resolveExportOutputPath)
          );
          await runExport(exportSettings, ext, writable);
        }
        finishExportSoon();
      } catch (error) {
        failExport(error);
      }
    },
    [project, runExport, showSavePicker, beginExport, finishExportSoon, failExport]
  );
  if (state.isExporting) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftButton,
      {
        label: `${Math.round(state.progress)}%`,
        variant: "secondary",
        size: "sm",
        style: NO_DRAG,
        onClick: cancel,
        className: "mr-2",
        "aria-label": "Cancel export"
      }
    );
  }
  if (state.error) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftButton,
      {
        label: state.error,
        variant: "destructive",
        size: "sm",
        style: NO_DRAG,
        onClick: resetError,
        className: "mr-2 max-w-[200px] truncate",
        "aria-label": "Dismiss export error"
      }
    );
  }
  if (state.complete) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftButton,
      {
        label: "Saved!",
        variant: "secondary",
        size: "sm",
        style: NO_DRAG,
        className: "mr-2",
        isDisabled: true
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ToolcraftButton,
      {
        label: "Export",
        variant: "primary",
        size: "sm",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { name: "square.and.arrow.up", size: 15, ariaHidden: true }),
        style: NO_DRAG,
        onClick: () => setIsDialogOpen(true),
        className: "mr-2"
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      ExportDialog,
      {
        isOpen: isDialogOpen,
        onClose: () => setIsDialogOpen(false),
        onExport: handleExport,
        duration: project?.timeline?.duration ?? 0,
        projectWidth: project?.settings?.width ?? 1920,
        projectHeight: project?.settings?.height ?? 1080,
        frameRate: project?.settings?.frameRate ?? 30,
        sourceMatch: deriveSourceExportMatch(project)
      }
    )
  ] });
}

function UpdateBanner() {
  const [status, setStatus] = reactExports.useState(null);
  const [dismissed, setDismissed] = reactExports.useState(false);
  reactExports.useEffect(() => {
    const updater = window.seenly-editor?.updater;
    if (!updater) return;
    return updater.onStatus((next) => {
      setStatus(next);
      if (next.state === "available" || next.state === "downloaded") {
        setDismissed(false);
      }
    });
  }, []);
  if (!status || dismissed) return null;
  const visible = status.state === "available" || status.state === "downloading" || status.state === "downloaded";
  if (!visible) return null;
  const card = "fixed bottom-4 right-4 z-50 w-80 rounded-xl border border-border bg-bg-elev p-4 text-fg shadow-2xl";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: card, role: "status", "aria-live": "polite", children: [
    status.state === "available" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "body", weight: "bold", display: "block", className: "text-sm", children: [
        "Update ",
        status.version,
        " available"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", display: "block", className: "mt-1 text-xs", children: "A new version of Seenly Editor is ready to download." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Download",
            variant: "primary",
            size: "sm",
            onClick: () => void window.seenly-editor?.updater.download()
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Later",
            variant: "ghost",
            size: "sm",
            onClick: () => setDismissed(true)
          }
        )
      ] })
    ] }),
    status.state === "downloading" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "body", weight: "bold", display: "block", className: "text-sm", children: "Downloading update…" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 h-1.5 w-full overflow-hidden rounded-full bg-border", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "h-full bg-accent transition-all",
          style: { width: `${status.percent}%` }
        }
      ) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "supporting", color: "secondary", display: "block", className: "mt-1 text-xs", children: [
        status.percent,
        "%"
      ] })
    ] }),
    status.state === "downloaded" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(ToolcraftText, { type: "body", weight: "bold", display: "block", className: "text-sm", children: [
        "Update ",
        status.version,
        " ready"
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", display: "block", className: "mt-1 text-xs", children: "Restart to install — you’ll be asked to save any unsaved changes first." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-3 flex gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Restart & Install",
            variant: "primary",
            size: "sm",
            onClick: () => void window.seenly-editor?.updater.install()
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftButton,
          {
            label: "Later",
            variant: "ghost",
            size: "sm",
            onClick: () => setDismissed(true)
          }
        )
      ] })
    ] })
  ] });
}

const DEDUPE_MS = 5e3;
const recent = /* @__PURE__ */ new Map();
function reportRendererCrash(input) {
  try {
    const crash = window.seenly-editor?.crash;
    if (!crash) return;
    const message = input.message?.slice(0, 8e3);
    if (!message) return;
    const type = input.type ?? "renderer-error";
    const key = `${type}:${message}`;
    const now = Date.now();
    const last = recent.get(key);
    if (last && now - last < DEDUPE_MS) return;
    recent.set(key, now);
    crash.report({ message, stack: input.stack, type, context: input.context });
  } catch {
  }
}
function installRendererCrashHandlers() {
  const onError = (event) => {
    const error = event.error;
    reportRendererCrash({
      type: "window-error",
      message: event.message || error?.message || "window error",
      stack: error?.stack,
      context: { filename: event.filename, lineno: event.lineno, colno: event.colno }
    });
  };
  const onRejection = (event) => {
    const reason = event.reason;
    reportRendererCrash({
      type: "unhandledrejection",
      message: reason?.message ?? String(event.reason),
      stack: reason?.stack
    });
  };
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  return () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  };
}

function asRecord(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
function optionalString(value) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
function optionalNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
function firstKeyframeTime(value) {
  if (!Array.isArray(value)) return null;
  for (const item of value) {
    const time = optionalNumber(asRecord(item)?.time);
    if (time !== null) return time;
  }
  return null;
}
function getResultDataRecord(result) {
  return asRecord(result.data);
}
function getMotionCompositionId(args, result) {
  const data = getResultDataRecord(result);
  const composition = asRecord(data?.composition);
  const syncedCompositionIds = data?.syncedCompositionIds;
  return optionalString(data?.compositionId) ?? optionalString(data?.syncedCompositionId) ?? optionalString(composition?.id) ?? (Array.isArray(syncedCompositionIds) ? optionalString(syncedCompositionIds[0]) : null) ?? optionalString(args.compositionId);
}
function getMotionComposition(result) {
  const composition = asRecord(getResultDataRecord(result)?.composition);
  if (!composition || !optionalString(composition.id) || !optionalNumber(composition.duration) || !Array.isArray(composition.layers)) {
    return null;
  }
  return composition;
}
function getMotionFocusTime(args) {
  return optionalNumber(args.timeSeconds) ?? optionalNumber(args.startTime) ?? firstKeyframeTime(args.position) ?? firstKeyframeTime(args.rotation) ?? firstKeyframeTime(args.scale) ?? firstKeyframeTime(args.opacity) ?? firstKeyframeTime(args.lidAngle) ?? firstKeyframeTime(args.target) ?? firstKeyframeTime(args.fov);
}
function getMotionLayerId(result) {
  const data = getResultDataRecord(result);
  const layerIds = data?.layerIds;
  const createdLayerIds = data?.createdLayerIds;
  if (Array.isArray(createdLayerIds)) {
    return optionalString(createdLayerIds[0]);
  }
  if (Array.isArray(layerIds)) {
    return optionalString(layerIds[0]);
  }
  const keyedLayerIds = asRecord(layerIds);
  return optionalString(data?.layerId) ?? optionalString(data?.syncedLayerId) ?? optionalString(data?.groupId) ?? optionalString(keyedLayerIds ? Object.values(keyedLayerIds)[0] : void 0);
}
function insertedMotionIntoEditor(name, args, result) {
  if (name === "insert_motion_into_editor") return true;
  const data = getResultDataRecord(result);
  return optionalString(data?.insertedInstanceId) !== null || optionalString(data?.insertedClipId) !== null || args.insertIntoEditor === true && optionalString(data?.instanceId) !== null;
}
function followMcpMotionResult(name, args, result) {
  if (!result.ok || getTool(name)?.domain !== "motion") return;
  const compositionId = getMotionCompositionId(args, result);
  if (!compositionId) return;
  useUIStore.getState().setDesktopPage(insertedMotionIntoEditor(name, args, result) ? "edit" : "motion");
  const motion = useMotionStore.getState();
  const activeChanged = motion.activeCompositionId !== compositionId;
  if (motion.activeCompositionId !== compositionId) {
    motion.setActiveCompositionId(compositionId);
  }
  const focusTime = getMotionFocusTime(args);
  if (focusTime !== null) {
    motion.setPlayhead(Math.max(0, focusTime));
  } else if (activeChanged) {
    const composition = getMotionComposition(result);
    if (composition) {
      motion.setPlayhead(resolveMotionCreatorPreviewTime(composition));
    }
  }
  const layerId = getMotionLayerId(result);
  if (layerId) {
    motion.selectLayer(layerId);
  }
}
async function handleMcpBridgeRequest(req) {
  try {
    if (req.kind === "listTools") {
      return { ok: true, result: toMcpTools() };
    }
    if (req.kind === "callTool") {
      const name = req.name;
      if (!name) return { ok: false, error: "Missing tool name" };
      const autoAllow = useSettingsStore.getState().mcpAutoAllowTrustedLocal;
      if (!autoAllow && (isDestructive(name) || isExpensive(name))) {
        const blocked = {
          ok: false,
          summary: "Confirmation required",
          error: {
            code: "CONFIRMATION_REQUIRED",
            message: `'${name}' is destructive or expensive. Enable "Trusted local — auto-allow" in Settings → MCP to permit it.`
          }
        };
        return { ok: true, result: blocked };
      }
      const args = req.args ?? {};
      const result = await runExclusive(
        () => Promise.resolve(executeTool(name, args, getLiveEditorHost()))
      );
      followMcpMotionResult(name, args, result);
      return { ok: true, result };
    }
    return { ok: false, error: `Unknown MCP bridge kind: ${req.kind}` };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error)
    };
  }
}
function installMcpListener() {
  const mcp = window.seenly-editor?.mcp;
  if (!mcp) return () => {
  };
  return mcp.onRequest(handleMcpBridgeRequest);
}

const VIDEO_FORMATS = /* @__PURE__ */ new Set(["mp4", "webm", "mov"]);
const AUDIO_FORMATS = /* @__PURE__ */ new Set(["mp3", "wav", "aac", "flac", "ogg"]);
const VIDEO_MIME = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime"
};
const AUDIO_MIME = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  flac: "audio/flac",
  ogg: "audio/ogg"
};
function videoSettings(format, project) {
  const fmt = VIDEO_FORMATS.has(format) ? format : "mp4";
  const codec = fmt === "webm" ? "vp9" : fmt === "mov" ? "h265" : "h264";
  return {
    format: fmt,
    codec,
    width: project.settings.width,
    height: project.settings.height,
    frameRate: project.settings.frameRate,
    bitrate: 12e3,
    bitrateMode: "vbr",
    quality: 85,
    keyframeInterval: 2
  };
}
function audioSettings(format) {
  const fmt = AUDIO_FORMATS.has(format) ? format : "wav";
  return { format: fmt, sampleRate: 48e3, bitDepth: 16, bitrate: 192e3, channels: 2 };
}
async function drainExport(gen) {
  let step = await gen.next();
  while (!step.done) {
    step = await gen.next();
  }
  return step.value;
}
function toUint8(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (ArrayBuffer.isView(data)) {
    const view = data;
    return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  }
  throw new Error("Unsupported chunk type written to export stream");
}
function createMemoryWritable() {
  const parts = [];
  let position = 0;
  let size = 0;
  const writeChunk = (u8) => {
    parts.push({ pos: position, data: u8 });
    position += u8.byteLength;
    if (position > size) size = position;
  };
  const sink = {
    async seek(pos) {
      position = pos;
    },
    async truncate(next) {
      size = next;
    },
    async close() {
    },
    async abort() {
    },
    async write(chunk) {
      if (chunk && typeof chunk === "object" && "type" in chunk) {
        const cmd = chunk;
        if (cmd.type === "seek") {
          if (typeof cmd.position === "number") position = cmd.position;
          return;
        }
        if (cmd.type === "truncate") {
          if (typeof cmd.size === "number") size = cmd.size;
          return;
        }
        if (cmd.type === "write") {
          if (typeof cmd.position === "number") position = cmd.position;
          writeChunk(toUint8(cmd.data));
          return;
        }
      }
      writeChunk(toUint8(chunk));
    }
  };
  return {
    writable: sink,
    getBlob(type) {
      const buffer = new Uint8Array(size);
      for (const part of parts) buffer.set(part.data, part.pos);
      return new Blob([buffer], { type });
    }
  };
}
function sanitizeName(name) {
  const base = (name ?? "export").replace(/[^a-z0-9._-]+/gi, "_").replace(/^_+|_+$/g, "");
  return base.slice(0, 60) || "export";
}
function nativeBackendFactory() {
  return new NativeFFmpegBackend(
    () => window.__seenly-editorExportPath ?? ""
  );
}
async function uploadExport(blob, projectName, ext, contentType) {
  const bridge = window.seenly-editor?.gpu?.uploadExport;
  if (typeof bridge !== "function") {
    return { ok: false, error: "Export upload is only available in the desktop app" };
  }
  const filename = `${sanitizeName(projectName)}-${Date.now()}.${ext}`;
  const bytes = await blob.arrayBuffer();
  const { mediaKey, downloadUrl } = await bridge({ bytes, filename, contentType });
  if (!downloadUrl) {
    return {
      ok: false,
      error: `Export uploaded (key ${mediaKey}) but the broker returned no download URL`
    };
  }
  return {
    ok: true,
    data: {
      url: downloadUrl,
      mediaKey,
      filename,
      bytes: blob.size,
      format: ext,
      contentType,
      expiresInSec: 900
    }
  };
}
function createExportJobRunner() {
  return async (kind, params) => {
    try {
      const project = useProjectStore.getState().project;
      const engine = getExportEngine();
      if (kind === "exportVideo") {
        const format = typeof params.format === "string" ? params.format : "mp4";
        const ext = VIDEO_FORMATS.has(format) ? format : "mp4";
        const settings = videoSettings(format, project);
        const videoCodec = settings.codec === "h265" ? "hevc" : "avc";
        setEncoderBackendFactory(
          (mediabunny) => mediabunny ? new WebCodecsBackend(mediabunny, {
            hardwareAcceleration: "prefer-hardware",
            videoCodecs: [videoCodec],
            clampResolution: false
          }) : nativeBackendFactory()
        );
        const sink = createMemoryWritable();
        let result;
        try {
          result = await drainExport(engine.exportVideo(project, settings, sink.writable));
        } finally {
          setEncoderBackendFactory(() => nativeBackendFactory());
        }
        if (!result.success) {
          return { ok: false, error: result.error?.message ?? "Video export failed" };
        }
        const contentType = VIDEO_MIME[ext];
        const blob = result.blob ?? sink.getBlob(contentType);
        if (blob.size === 0) {
          return { ok: false, error: "Video export produced no data" };
        }
        return await uploadExport(blob, project.name, ext, blob.type || contentType);
      }
      if (kind === "exportAudio") {
        const format = typeof params.format === "string" ? params.format : "wav";
        const result = await drainExport(engine.exportAudio(project, audioSettings(format)));
        if (!result.success || !result.blob) {
          return { ok: false, error: result.error?.message ?? "Audio export failed" };
        }
        const ext = AUDIO_FORMATS.has(format) ? format : "wav";
        return await uploadExport(result.blob, project.name, ext, result.blob.type || AUDIO_MIME[ext]);
      }
      if (kind === "exportFrame") {
        const compositionId = typeof params.compositionId === "string" ? params.compositionId : "";
        if (!compositionId) {
          return { ok: false, error: "exportFrame requires a compositionId" };
        }
        const composition = (project.motionCompositions ?? []).find(
          (candidate) => candidate.id === compositionId
        );
        if (!composition) {
          return {
            ok: false,
            error: `Motion composition not found: ${compositionId}`
          };
        }
        const timeSeconds = typeof params.timeSeconds === "number" && Number.isFinite(params.timeSeconds) ? params.timeSeconds : 0;
        const scale = typeof params.scale === "number" && Number.isFinite(params.scale) ? params.scale : void 0;
        const frame = await renderMotionCompositionFrameToDataUrl({
          composition,
          time: timeSeconds,
          compositionLibrary: project.motionCompositions ?? [composition],
          mediaItems: project.mediaLibrary.items,
          creation: project.creation,
          scale
        });
        return {
          ok: true,
          data: {
            dataUrl: frame.dataUrl,
            width: frame.width,
            height: frame.height
          }
        };
      }
      return { ok: false, error: `Job '${kind}' is not supported by the export runner` };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  };
}

function detectPlatform() {
  if (typeof navigator !== "undefined" && /Mac/i.test(navigator.platform)) return "darwin";
  if (typeof navigator !== "undefined" && /Win/i.test(navigator.platform)) return "win32";
  return "linux";
}
function DesktopApp() {
  const platform = detectPlatform();
  const hasProject = useProjectStore((state) => state.hasOpenProject);
  const desktopPage = useUIStore((state) => state.desktopPage);
  const isVideoEditing = desktopPage !== "motion";
  useGpuJobPoller();
  reactExports.useEffect(() => {
    const bridge = window.seenly-editor;
    if (!bridge?.onMenuAction) return;
    return bridge.onMenuAction((id) => {
      switch (id) {
        case "undo":
          void useProjectStore.getState().undo();
          break;
        case "redo":
          void useProjectStore.getState().redo();
          break;
        case "newProject":
        case "open":
        case "export":
          window.dispatchEvent(new CustomEvent(`seenly-editor:menu:${id}`));
          break;
        case "settings":
          useSettingsStore.getState().openSettings();
          break;
      }
    });
  }, []);
  reactExports.useEffect(() => installRendererCrashHandlers(), []);
  reactExports.useEffect(() => {
    getLiveEditorHost().setJobRunner(createExportJobRunner());
    return installMcpListener();
  }, []);
  reactExports.useEffect(() => {
    const lifecycle = window.seenly-editor?.lifecycle;
    if (!lifecycle) return;
    const offQuery = lifecycle.onQueryUnsaved(
      () => autoSaveManager.hasUnsavedChanges(useProjectStore.getState().getFullProject())
    );
    const offFlush = lifecycle.onFlush(
      () => useProjectStore.getState().forceSave()
    );
    return () => {
      offQuery();
      offFlush();
    };
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "seenly-editor-desktop isolate flex h-screen w-screen flex-col overflow-hidden bg-bg text-fg", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(DesktopTitleBar, { platform, children: [
      hasProject && isVideoEditing ? /* @__PURE__ */ jsxRuntimeExports.jsx(DesktopExportButton, {}) : null,
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        ToolcraftButton,
        {
          label: "Settings",
          variant: "secondary",
          size: "sm",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings, { size: 15, "aria-hidden": true }),
          onClick: () => useSettingsStore.getState().openSettings(),
          className: "mr-2"
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-h-0 flex-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      ErrorBoundary,
      {
        onError: (error, info) => reportRendererCrash({
          type: "react-error",
          message: error.message,
          stack: error.stack,
          context: { componentStack: info.componentStack }
        }),
        children: hasProject ? /* @__PURE__ */ jsxRuntimeExports.jsx(EditorBootstrapGate, { children: /* @__PURE__ */ jsxRuntimeExports.jsx(Workspace, {}) }) : /* @__PURE__ */ jsxRuntimeExports.jsx(DesktopStartScreen, {})
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(UpdateBanner, {}),
    /* @__PURE__ */ jsxRuntimeExports.jsx(SettingsDialog, {})
  ] });
}

export { DesktopApp };
