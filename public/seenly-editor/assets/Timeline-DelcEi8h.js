import { kh as createLucideIcon, m1 as Layers, m2 as Type, m3 as Image, lk as Film, kg as jsxRuntimeExports, ki as reactExports, km as useProjectStore, l0 as React, kz as Trash2, m4 as ToolcraftContextMenu, lN as ToolcraftTextInputControl, lO as Eye, la as useUIStore, lx as Music, lv as Copy, k_ as getTransitionBridge, lS as toast, m5 as FileCode, k3 as EASING_FUNCTIONS, m6 as reactDomExports, kw as ToolcraftIconButton, ks as X, kq as ToolcraftButton, l9 as useEngineStore, m7 as ToolcraftDropdownMenu, lz as ChevronDown, kj as ToolcraftText, m8 as ChevronUp } from './index-D54wqBQf.js';
import { S as Shapes, b as Volume2, T as TextAlignStart, V as VolumeX, c as Scissors, d as ToolcraftPopover, e as ZoomOut, Z as ZoomIn } from './ShaderPreviewBrowser-CObvKnms.js';
import { u as useTimelineStore, Z as ZOOM_PRESETS, M as Minimize2, e as getPlaybackBridge } from './ErrorBoundary-8FKRahqZ.js';
import { g as getTimelineTrackSelection, p as parseEditorEffectDropPayload, E as EFFECT_DRAG_MIME, a as TRANSITION_DRAG_MIME, S as Smile, b as getSplittableTimelineItemIds, s as splitTimelineItem, d as deleteTimelineItem, c as duplicateTimelineItem, t as trimTimelineItemToPlayhead, e as getTimelineMarqueeSelection, m as moveLinkedCaptions, f as trimLinkedCaptions, M as Maximize2, h as getTimelineItemRanges } from './InspectorPanel-BGgx_C9D.js';
import { e as getBeatDetectionEngine } from './particle-presets-BTTfrv3S.js';
import { P as Pencil, L as Link2, a as ListChecks, F as Flag, C as CornerDownLeft, b as CornerDownRight, D as Delete } from './pencil-CiEgPJUY.js';
import { E as EyeOff, L as Lock, a as Sparkles, B as Box, U as Undo2, g as Redo2, P as Plus, f as LockOpen } from './Icon-CdlTmDkF.js';
import { M as Magnet } from './magnet-D4Ar66vi.js';
import './compression-CJ8sFvs0.js';

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$3 = [
  ["path", { d: "M3 19V5", key: "rwsyhb" }],
  ["path", { d: "m13 6-6 6 6 6", key: "1yhaz7" }],
  ["path", { d: "M7 12h14", key: "uoisry" }]
];
const ArrowLeftToLine = createLucideIcon("arrow-left-to-line", __iconNode$3);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$2 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M3 12h18", key: "1i2n21" }]
];
const Rows2 = createLucideIcon("rows-2", __iconNode$2);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode$1 = [
  ["rect", { width: "18", height: "18", x: "3", y: "3", rx: "2", key: "afitv7" }],
  ["path", { d: "M21 9H3", key: "1338ky" }],
  ["path", { d: "M21 15H3", key: "9uk58r" }]
];
const Rows3 = createLucideIcon("rows-3", __iconNode$1);

/**
 * @license lucide-react v0.555.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */


const __iconNode = [
  [
    "path",
    {
      d: "m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71",
      key: "yqzxt4"
    }
  ],
  [
    "path",
    {
      d: "m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71",
      key: "4qinb0"
    }
  ],
  ["line", { x1: "8", x2: "8", y1: "2", y2: "5", key: "1041cp" }],
  ["line", { x1: "2", x2: "5", y1: "8", y2: "8", key: "14m1p5" }],
  ["line", { x1: "16", x2: "16", y1: "19", y2: "22", key: "rzdirn" }],
  ["line", { x1: "19", x2: "22", y1: "16", y2: "16", key: "ox905f" }]
];
const Unlink = createLucideIcon("unlink", __iconNode);

const DEFAULT_BEAT_SYNC_OPTIONS = {
  snapToBeats: true,
  snapThreshold: 0.1,
  autoZoomOnBeats: false,
  zoomIntensity: 1.1,
  autoCutOnBeats: false,
  beatsPerCut: 4
};
class BeatSyncBridge {
  engine;
  state = {
    isAnalyzing: false,
    progress: 0,
    error: null,
    beatMarkers: [],
    beatAnalysis: null
  };
  options = { ...DEFAULT_BEAT_SYNC_OPTIONS };
  listeners = /* @__PURE__ */ new Set();
  constructor() {
    this.engine = getBeatDetectionEngine();
  }
  getState() {
    return { ...this.state };
  }
  getOptions() {
    return { ...this.options };
  }
  setOptions(options) {
    this.options = { ...this.options, ...options };
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  notifyListeners() {
    const state = this.getState();
    this.listeners.forEach((listener) => listener(state));
  }
  updateState(updates) {
    this.state = { ...this.state, ...updates };
    this.notifyListeners();
  }
  async analyzeAudioFromBlob(blob, sourceClipId) {
    this.updateState({
      isAnalyzing: true,
      progress: 0,
      error: null
    });
    try {
      this.updateState({ progress: 10 });
      const result = await this.engine.analyzeFromBlob(blob);
      this.updateState({ progress: 80 });
      const beatMarkers = this.convertToBeatMarkers(
        result.beats,
        result.downbeats
      );
      const beatAnalysis = {
        bpm: result.bpm,
        confidence: result.confidence,
        sourceClipId,
        analyzedAt: Date.now()
      };
      this.updateState({
        isAnalyzing: false,
        progress: 100,
        beatMarkers,
        beatAnalysis
      });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Beat analysis failed";
      this.updateState({
        isAnalyzing: false,
        progress: 0,
        error: errorMessage
      });
      throw error;
    }
  }
  async analyzeAudioFromUrl(url, sourceClipId) {
    this.updateState({
      isAnalyzing: true,
      progress: 0,
      error: null
    });
    try {
      this.updateState({ progress: 10 });
      const result = await this.engine.analyzeFromUrl(url);
      this.updateState({ progress: 80 });
      const beatMarkers = this.convertToBeatMarkers(
        result.beats,
        result.downbeats
      );
      const beatAnalysis = {
        bpm: result.bpm,
        confidence: result.confidence,
        sourceClipId,
        analyzedAt: Date.now()
      };
      this.updateState({
        isAnalyzing: false,
        progress: 100,
        beatMarkers,
        beatAnalysis
      });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Beat analysis failed";
      this.updateState({
        isAnalyzing: false,
        progress: 0,
        error: errorMessage
      });
      throw error;
    }
  }
  async analyzeAudioBuffer(audioBuffer, sourceClipId) {
    this.updateState({
      isAnalyzing: true,
      progress: 0,
      error: null
    });
    try {
      this.updateState({ progress: 10 });
      const result = await this.engine.analyzeAudioBuffer(audioBuffer);
      this.updateState({ progress: 80 });
      const beatMarkers = this.convertToBeatMarkers(
        result.beats,
        result.downbeats
      );
      const beatAnalysis = {
        bpm: result.bpm,
        confidence: result.confidence,
        sourceClipId,
        analyzedAt: Date.now()
      };
      this.updateState({
        isAnalyzing: false,
        progress: 100,
        beatMarkers,
        beatAnalysis
      });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Beat analysis failed";
      this.updateState({
        isAnalyzing: false,
        progress: 0,
        error: errorMessage
      });
      throw error;
    }
  }
  convertToBeatMarkers(beats, downbeats) {
    const downbeatSet = new Set(downbeats);
    return beats.map((beat) => ({
      time: beat.time,
      strength: beat.strength,
      index: beat.index,
      isDownbeat: downbeatSet.has(beat.time) || beat.index % 4 === 0
    }));
  }
  generateManualBeatMarkers(bpm, duration, offset = 0) {
    const beats = this.engine.generateBeatMarkersAtInterval(
      bpm,
      duration,
      offset
    );
    const beatMarkers = beats.map((beat) => ({
      time: beat.time,
      strength: beat.strength,
      index: beat.index,
      isDownbeat: beat.index % 4 === 0
    }));
    const beatAnalysis = {
      bpm,
      confidence: 1,
      analyzedAt: Date.now()
    };
    this.updateState({
      beatMarkers,
      beatAnalysis
    });
    return beatMarkers;
  }
  snapTimeToNearestBeat(time) {
    if (!this.options.snapToBeats || this.state.beatMarkers.length === 0) {
      return time;
    }
    const beats = this.state.beatMarkers.map((bm) => ({
      time: bm.time,
      strength: bm.strength,
      index: bm.index
    }));
    return this.engine.snapTimeToNearestBeat(
      time,
      beats,
      this.options.snapThreshold
    );
  }
  getBeatsInRange(startTime, endTime) {
    return this.state.beatMarkers.filter(
      (bm) => bm.time >= startTime && bm.time <= endTime
    );
  }
  getNearestBeat(time) {
    if (this.state.beatMarkers.length === 0) return null;
    let nearest = this.state.beatMarkers[0];
    let minDist = Math.abs(nearest.time - time);
    for (const beat of this.state.beatMarkers) {
      const dist = Math.abs(beat.time - time);
      if (dist < minDist) {
        minDist = dist;
        nearest = beat;
      }
    }
    return nearest;
  }
  getNextBeat(time) {
    for (const beat of this.state.beatMarkers) {
      if (beat.time > time) {
        return beat;
      }
    }
    return null;
  }
  getPreviousBeat(time) {
    let prev = null;
    for (const beat of this.state.beatMarkers) {
      if (beat.time >= time) break;
      prev = beat;
    }
    return prev;
  }
  generateCutPointsForClips(_clips, beatsPerCut = 4) {
    const cutPoints = [];
    const downbeats = this.state.beatMarkers.filter((bm) => bm.isDownbeat);
    for (let i = beatsPerCut; i < downbeats.length; i += beatsPerCut) {
      cutPoints.push(downbeats[i].time);
    }
    return cutPoints;
  }
  clearBeatMarkers() {
    this.updateState({
      beatMarkers: [],
      beatAnalysis: null,
      error: null
    });
  }
  setBeatMarkers(beatMarkers, beatAnalysis) {
    this.updateState({
      beatMarkers,
      beatAnalysis
    });
  }
}
let beatSyncBridgeInstance = null;
function getBeatSyncBridge() {
  if (!beatSyncBridgeInstance) {
    beatSyncBridgeInstance = new BeatSyncBridge();
  }
  return beatSyncBridgeInstance;
}

const calculateSnap = (rawTime, clipId, tracks, playheadPosition, snapSettings, pixelsPerSecond, clipDuration) => {
  if (!snapSettings.enabled) {
    return { time: rawTime, snapped: false };
  }
  const thresholdSeconds = snapSettings.snapThreshold / pixelsPerSecond;
  const snapPoints = [];
  if (snapSettings.snapToClips) {
    for (const track of tracks) {
      for (const clip of track.clips) {
        if (clip.id === clipId) continue;
        snapPoints.push({ time: clip.startTime, type: "clip-start" });
        snapPoints.push({
          time: clip.startTime + clip.duration,
          type: "clip-end"
        });
      }
    }
  }
  if (snapSettings.snapToPlayhead) {
    snapPoints.push({ time: playheadPosition, type: "playhead" });
  }
  if (snapSettings.snapToGrid) {
    const nearestGrid = Math.round(rawTime / snapSettings.gridSize) * snapSettings.gridSize;
    snapPoints.push({ time: nearestGrid, type: "grid" });
    if (clipDuration) {
      const endTime = rawTime + clipDuration;
      const nearestEndGrid = Math.round(endTime / snapSettings.gridSize) * snapSettings.gridSize;
      snapPoints.push({ time: nearestEndGrid, type: "grid" });
    }
  }
  const priorityOrder = {
    "clip-start": 0,
    "clip-end": 0,
    "playhead": 1,
    "grid": 2
  };
  let closestPoint;
  let closestDistance = Infinity;
  let closestPriority = Infinity;
  let snapFromEnd = false;
  for (const point of snapPoints) {
    const pointPriority = priorityOrder[point.type] ?? 2;
    const startDistance = Math.abs(point.time - rawTime);
    if (startDistance < thresholdSeconds) {
      const isBetter = pointPriority < closestPriority || pointPriority === closestPriority && startDistance < closestDistance;
      if (isBetter) {
        closestDistance = startDistance;
        closestPriority = pointPriority;
        closestPoint = point;
        snapFromEnd = false;
      }
    }
    if (clipDuration) {
      const clipEndTime = rawTime + clipDuration;
      const endDistance = Math.abs(point.time - clipEndTime);
      if (endDistance < thresholdSeconds) {
        const isBetter = pointPriority < closestPriority || pointPriority === closestPriority && endDistance < closestDistance;
        if (isBetter) {
          closestDistance = endDistance;
          closestPriority = pointPriority;
          closestPoint = point;
          snapFromEnd = true;
        }
      }
    }
  }
  if (closestPoint) {
    const snappedTime = snapFromEnd ? closestPoint.time - (clipDuration ?? 0) : closestPoint.time;
    return {
      time: Math.max(0, snappedTime),
      snapped: true,
      snapPoint: { ...closestPoint, time: closestPoint.time }
    };
  }
  return { time: rawTime, snapped: false };
};
const formatTimecode = (timeInSeconds, frameRate = 30) => {
  if (!isFinite(timeInSeconds) || isNaN(timeInSeconds) || timeInSeconds < 0) {
    return "00:00:00:00";
  }
  const hours = Math.floor(timeInSeconds / 3600);
  const minutes = Math.floor(timeInSeconds % 3600 / 60);
  const seconds = Math.floor(timeInSeconds % 60);
  const frames = Math.floor(timeInSeconds % 1 * frameRate);
  return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}:${frames.toString().padStart(2, "0")}`;
};
const getTrackInfo = (track, index) => {
  switch (track.type) {
    case "video":
      return {
        label: `V${index + 1}`,
        icon: Film,
        color: "bg-primary",
        textColor: "text-primary",
        bgLight: "bg-primary/20"
      };
    case "audio":
      return {
        label: `A${index + 1}`,
        icon: Volume2,
        color: "bg-blue-500",
        textColor: "text-blue-400",
        bgLight: "bg-blue-500/20"
      };
    case "image":
      return {
        label: `I${index + 1}`,
        icon: Image,
        color: "bg-primary",
        textColor: "text-primary",
        bgLight: "bg-primary/20"
      };
    case "text":
      return {
        label: `T${index + 1}`,
        icon: Type,
        color: "bg-amber-500",
        textColor: "text-amber-400",
        bgLight: "bg-amber-500/20"
      };
    case "graphics":
      return {
        label: `G${index + 1}`,
        icon: Shapes,
        color: "bg-green-500",
        textColor: "text-green-400",
        bgLight: "bg-green-500/20"
      };
    default:
      return {
        label: `?${index + 1}`,
        icon: Layers,
        color: "bg-gray-500",
        textColor: "text-gray-400",
        bgLight: "bg-gray-500/20"
      };
  }
};
const getClipStyle = (trackType) => {
  switch (trackType) {
    case "video":
      return {
        bg: "bg-[linear-gradient(160deg,#bcd3e8,#5d7a93)]",
        border: "border-transparent",
        text: "text-white",
        selectedText: "text-white"
      };
    case "audio":
      return {
        bg: "bg-[#e6f4ea]",
        border: "border-[#cfe8d6]",
        text: "text-[#4a7a55]",
        selectedText: "text-[#4a7a55]"
      };
    case "image":
      return {
        bg: "bg-[linear-gradient(160deg,#c3b1e8,#6a4aa0)]",
        border: "border-transparent",
        text: "text-white",
        selectedText: "text-white"
      };
    default:
      return {
        bg: "bg-[linear-gradient(160deg,#cdd4e0,#8a93a8)]",
        border: "border-transparent",
        text: "text-white",
        selectedText: "text-white"
      };
  }
};

const Playhead = ({
  position,
  pixelsPerSecond,
  scrollX,
  headerOffset
}) => {
  const pixelPosition = position * pixelsPerSecond - scrollX;
  if (pixelPosition < 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "absolute top-0 bottom-0 z-50 pointer-events-none",
      style: {
        left: headerOffset,
        transform: `translateX(${pixelPosition}px)`,
        willChange: "transform"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute",
            style: {
              top: 0,
              left: -7,
              width: 15,
              height: 13,
              background: "#1d1d1f",
              borderRadius: "3px 3px 0 0",
              clipPath: "polygon(0 0,100% 0,100% 65%,50% 100%,0 65%)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute",
            style: {
              top: 0,
              bottom: 0,
              left: 0,
              width: "1px",
              background: "#1d1d1f"
            }
          }
        )
      ]
    }
  );
};

const TimeRuler = ({
  pixelsPerSecond,
  scrollX,
  viewportWidth,
  onSeek,
  onScrubStart,
  onScrubEnd,
  snapPoints
}) => {
  const rulerRef = reactExports.useRef(null);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [beatState, setBeatState] = reactExports.useState(
    () => getBeatSyncBridge().getState()
  );
  reactExports.useEffect(() => {
    const bridge = getBeatSyncBridge();
    const unsubscribe = bridge.subscribe(setBeatState);
    return unsubscribe;
  }, []);
  const safePixelsPerSecond = pixelsPerSecond > 0 ? pixelsPerSecond : 100;
  const visibleStart = scrollX / safePixelsPerSecond;
  const visibleEnd = (scrollX + viewportWidth) / safePixelsPerSecond;
  const visibleBeatMarkers = reactExports.useMemo(() => {
    if (beatState.beatMarkers.length === 0) return [];
    const buffer = 1;
    return beatState.beatMarkers.filter(
      (marker) => marker.time >= visibleStart - buffer && marker.time <= visibleEnd + buffer
    );
  }, [beatState.beatMarkers, visibleStart, visibleEnd]);
  const getTickConfig = () => {
    if (safePixelsPerSecond > 500) {
      return { minor: 0.01, major: 0.1, labelEvery: 0.5 };
    }
    if (safePixelsPerSecond > 200) {
      return { minor: 0.05, major: 0.5, labelEvery: 1 };
    }
    if (safePixelsPerSecond > 100) {
      return { minor: 0.1, major: 1, labelEvery: 1 };
    }
    if (safePixelsPerSecond > 50) {
      return { minor: 0.5, major: 1, labelEvery: 5 };
    }
    if (safePixelsPerSecond > 20) {
      return { minor: 1, major: 5, labelEvery: 5 };
    }
    return { minor: 5, major: 10, labelEvery: 10 };
  };
  const tickConfig = getTickConfig();
  const rawStartTick = Math.floor(visibleStart / tickConfig.minor) * tickConfig.minor;
  const startTick = Math.max(0, rawStartTick);
  const ticks = [];
  for (let t = startTick; t <= visibleEnd + tickConfig.minor; t += tickConfig.minor) {
    if (t < 0) continue;
    const roundedTime = Math.round(t * 1e4) / 1e4;
    if (!isFinite(roundedTime) || isNaN(roundedTime)) continue;
    const isMajor = roundedTime === 0 || Math.abs(roundedTime % tickConfig.major) < 1e-4;
    const showLabel = roundedTime === 0 || Math.abs(roundedTime % tickConfig.labelEvery) < 1e-4;
    ticks.push({ time: roundedTime, isMajor, showLabel });
  }
  const scrollXRef = reactExports.useRef(scrollX);
  scrollXRef.current = scrollX;
  const getTimeFromEvent = reactExports.useCallback(
    (e) => {
      const grandparent = rulerRef.current?.parentElement?.parentElement;
      if (!grandparent) return 0;
      const rect = grandparent.getBoundingClientRect();
      const x = e.clientX - rect.left + scrollXRef.current;
      return Math.max(0, x / safePixelsPerSecond);
    },
    [safePixelsPerSecond]
  );
  const handleMouseDown = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      onScrubStart?.();
      const time = getTimeFromEvent(e);
      onSeek(time);
    },
    [getTimeFromEvent, onSeek, onScrubStart]
  );
  const snapPointsRef = reactExports.useRef(snapPoints);
  snapPointsRef.current = snapPoints;
  reactExports.useEffect(() => {
    if (!isDragging) return;
    let rafId = null;
    let latestTime = null;
    let prevTime = null;
    let prevTimestamp = 0;
    let velocity = 0;
    const SNAP_THRESHOLD_PX = 8;
    const SLOW_VELOCITY_THRESHOLD = 150;
    const applySnap = (rawTime) => {
      const points = snapPointsRef.current;
      if (!points || points.length === 0) return rawTime;
      if (velocity > SLOW_VELOCITY_THRESHOLD) return rawTime;
      const thresholdSec = SNAP_THRESHOLD_PX / safePixelsPerSecond;
      let bestDist = Infinity;
      let snapped = rawTime;
      for (const point of points) {
        const dist = Math.abs(rawTime - point);
        if (dist < thresholdSec && dist < bestDist) {
          bestDist = dist;
          snapped = point;
        }
      }
      return snapped;
    };
    const handleMouseMove = (e) => {
      e.preventDefault();
      const rawTime = getTimeFromEvent(e);
      const now = performance.now();
      if (prevTime !== null && now - prevTimestamp > 0) {
        const dt = (now - prevTimestamp) / 1e3;
        const pixelDelta = Math.abs(rawTime - prevTime) * safePixelsPerSecond;
        velocity = pixelDelta / dt;
      }
      prevTime = rawTime;
      prevTimestamp = now;
      latestTime = applySnap(rawTime);
      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          if (latestTime !== null) {
            onSeek(latestTime);
          }
        });
      }
    };
    const handleMouseUp = (e) => {
      e.preventDefault();
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (latestTime !== null) onSeek(latestTime);
      setIsDragging(false);
      onScrubEnd?.();
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, getTimeFromEvent, onSeek, onScrubEnd, safePixelsPerSecond]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: rulerRef,
      className: `h-[34px] border-b border-border relative bg-bg-1 select-none ${isDragging ? "cursor-grabbing" : "cursor-pointer"}`,
      onMouseDown: handleMouseDown,
      style: { cursor: isDragging ? "grabbing" : "pointer" },
      children: [
        ticks.map(
          (tick) => tick.showLabel && tick.time >= 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "absolute top-[9px] text-[11px] font-medium text-fg-muted whitespace-nowrap pointer-events-none",
              style: { left: `${tick.time * safePixelsPerSecond + 6}px` },
              children: formatTimecode(Math.max(0, tick.time)).slice(3, 8)
            },
            `tick-${tick.time}`
          ) : null
        ),
        visibleBeatMarkers.map((marker) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `absolute bottom-0 pointer-events-none ${marker.isDownbeat ? "w-[2px] h-5 bg-orange-500" : "w-px h-3 bg-orange-400/50"}`,
            style: { left: `${marker.time * safePixelsPerSecond}px` }
          },
          `beat-ruler-${marker.index}`
        )),
        beatState.beatAnalysis && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5 bg-orange-500/20 px-2 py-0.5 rounded text-[9px] text-orange-400 font-medium pointer-events-none", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-70", children: "♪" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
            beatState.beatAnalysis.bpm,
            " BPM"
          ] })
        ] })
      ]
    }
  );
};

const TrackHeader = ({
  track,
  index,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd
}) => {
  const {
    lockTrack,
    hideTrack,
    muteTrack,
    soloTrack,
    removeTrack,
    renameTrack,
    consolidateTrack,
    groupTracks,
    project
  } = useProjectStore();
  const { getTrackHeight } = useTimelineStore();
  const [isRenaming, setIsRenaming] = reactExports.useState(false);
  const [renameValue, setRenameValue] = reactExports.useState(track.name);
  const inputRef = reactExports.useRef(null);
  const trackInfo = getTrackInfo(track, index);
  const isVisual = track.type === "video" || track.type === "image" || track.type === "text" || track.type === "graphics";
  const isAudio = track.type === "audio";
  const hasSoloedAudioTrack = project.timeline.tracks.some(
    (candidate) => candidate.type === "audio" && candidate.solo
  );
  const effectivelyMuted = isAudio && (track.muted || hasSoloedAudioTrack && !track.solo);
  const groupCandidates = project.timeline.tracks.filter(
    (candidate) => candidate.id !== track.id && candidate.groupId !== track.groupId && (track.type === "text" ? candidate.type !== "text" && candidate.type !== "graphics" : candidate.type === "text")
  );
  const handleRemoveTrack = async () => {
    await removeTrack(track.id);
  };
  const handleRemoveGaps = async () => {
    await consolidateTrack(track.id);
  };
  const hasGaps = React.useMemo(() => {
    if (track.clips.length === 0) return false;
    const sorted = [...track.clips].sort((a, b) => a.startTime - b.startTime);
    if (sorted[0].startTime > 1e-4) return true;
    for (let i = 1; i < sorted.length; i++) {
      const prevEnd = sorted[i - 1].startTime + sorted[i - 1].duration;
      if (sorted[i].startTime - prevEnd > 1e-4) return true;
    }
    return false;
  }, [track.clips]);
  const startRename = () => {
    setRenameValue(track.name);
    setIsRenaming(true);
  };
  const commitRename = () => {
    renameTrack(track.id, renameValue || track.name);
    setIsRenaming(false);
  };
  const cancelRename = () => {
    setRenameValue(track.name);
    setIsRenaming(false);
  };
  reactExports.useEffect(() => {
    if (isRenaming) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isRenaming]);
  const menuItems = [
    {
      label: "Rename Track",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 14, "aria-hidden": true }),
      onClick: startRename
    },
    {
      label: "Remove Gaps",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TextAlignStart, { size: 14, "aria-hidden": true }),
      isDisabled: !hasGaps,
      onClick: handleRemoveGaps
    },
    ...track.groupId ? [
      {
        label: "Ungroup Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Unlink, { size: 14, "aria-hidden": true }),
        onClick: () => groupTracks(track.id)
      }
    ] : [],
    ...groupCandidates.length > 0 ? [
      {
        type: "section",
        title: "Move & trim together",
        items: groupCandidates.map((candidate) => ({
          label: `Group with ${candidate.name}`,
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 14, "aria-hidden": true }),
          onClick: () => groupTracks(track.id, candidate.id)
        }))
      }
    ] : [],
    { type: "divider" },
    {
      label: "Delete Track",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14, "aria-hidden": true }),
      onClick: handleRemoveTrack
    }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftContextMenu, { items: menuItems, menuWidth: 180, size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      draggable: !isRenaming,
      onDragStart: (e) => onDragStart(e, track.id),
      onDragOver,
      onDrop: (e) => onDrop(e, track.id),
      onDragEnd,
      style: { height: getTrackHeight(track.id, track.type) },
      className: `border-b border-border flex items-center gap-2.5 px-4 relative group transition-colors cursor-grab active:cursor-grabbing ${track.hidden || effectivelyMuted ? "opacity-60" : ""} ${track.locked ? "bg-bg-2/50" : "bg-bg-1"}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "min-w-0 flex-1", children: isRenaming ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          ToolcraftTextInputControl,
          {
            ref: inputRef,
            label: "Track name",
            isLabelHidden: true,
            size: "sm",
            width: "100%",
            value: renameValue,
            onChange: setRenameValue,
            onBlur: commitRename,
            onKeyDown: (e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") cancelRename();
              e.stopPropagation();
            },
            onClick: (e) => e.stopPropagation()
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: "block truncate text-[13px] font-semibold text-fg-2 cursor-grab active:cursor-grabbing",
            onDoubleClick: startRename,
            children: track.name || trackInfo.label
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 shrink-0", children: [
          track.groupId && /* @__PURE__ */ jsxRuntimeExports.jsx(
            Link2,
            {
              size: 13,
              className: "text-accent",
              "aria-label": "Track is grouped"
            }
          ),
          isVisual && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "aria-label": track.hidden ? "Show track" : "Hide track",
              className: "text-fg-muted hover:text-fg-2 transition-colors",
              onClick: (e) => {
                e.stopPropagation();
                hideTrack(track.id, !track.hidden);
              },
              children: track.hidden ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 15, strokeWidth: 1.7, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 15, strokeWidth: 1.7, "aria-hidden": true })
            }
          ),
          isAudio && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                "aria-label": track.muted ? `Unmute ${track.name}` : `Mute ${track.name}`,
                "aria-pressed": track.muted,
                title: track.muted ? "Unmute track" : "Mute track",
                className: `transition-colors ${track.muted ? "text-destructive" : "text-fg-muted hover:text-fg-2"}`,
                onClick: (e) => {
                  e.stopPropagation();
                  muteTrack(track.id, !track.muted);
                },
                children: track.muted ? /* @__PURE__ */ jsxRuntimeExports.jsx(VolumeX, { size: 15, strokeWidth: 1.7, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 15, strokeWidth: 1.7, "aria-hidden": true })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                "aria-label": track.solo ? `Clear solo ${track.name}` : `Solo ${track.name}`,
                "aria-pressed": track.solo,
                title: track.solo ? "Clear solo" : "Solo track",
                className: `flex h-[18px] min-w-[18px] items-center justify-center rounded px-1 text-[9px] font-black transition-colors ${track.solo ? "bg-status-warning text-black" : "text-fg-muted hover:bg-hover hover:text-fg-2"}`,
                onClick: (e) => {
                  e.stopPropagation();
                  soloTrack(track.id, !track.solo);
                },
                children: "S"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              "aria-label": track.locked ? "Unlock" : "Lock",
              className: `transition-colors ${track.locked ? "text-fg-2" : "text-fg-muted hover:text-fg-2"}`,
              onClick: (e) => {
                e.stopPropagation();
                lockTrack(track.id, !track.locked);
              },
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 13, strokeWidth: 1.8, "aria-hidden": true })
            }
          )
        ] })
      ]
    }
  ) });
};

function useClipContextMenuItems({
  clip,
  track,
  onClose
}) {
  const {
    copyClips,
    duplicateClip,
    removeClip,
    rippleDeleteClip,
    splitClip,
    separateAudio,
    getMediaItem,
    copyEffects,
    pasteEffects,
    copiedEffects,
    closeGapBeforeClip
  } = useProjectStore();
  const { playheadPosition } = useTimelineStore();
  const selectMultiple = useUIStore((state) => state.selectMultiple);
  const isPlayheadOnClip = playheadPosition >= clip.startTime && playheadPosition <= clip.startTime + clip.duration;
  const hasGapBeforeClip = React.useMemo(() => {
    const sorted = [...track.clips].sort((a, b) => a.startTime - b.startTime);
    const idx = sorted.findIndex((c) => c.id === clip.id);
    if (idx < 0) return false;
    const prev = idx > 0 ? sorted[idx - 1] : null;
    const target = prev ? prev.startTime + prev.duration : 0;
    return clip.startTime - target > 1e-4;
  }, [track.clips, clip.id, clip.startTime]);
  const mediaItem = getMediaItem(clip.mediaId);
  const isVideo = track.type === "video";
  const isAudio = track.type === "audio";
  const isImage = track.type === "image";
  const isVideoWithAudio = isVideo && mediaItem?.type === "video" && mediaItem?.metadata?.channels && mediaItem.metadata.channels > 0;
  const hasEffects = clip.effects && clip.effects.length > 0;
  const hasCopiedEffects = copiedEffects && copiedEffects.length > 0;
  const handleCopy = () => {
    copyClips([clip.id]);
    onClose?.();
  };
  const handleDuplicate = async () => {
    await duplicateClip(clip.id);
    onClose?.();
  };
  const handleSelectTrackClips = () => {
    const project = useProjectStore.getState().project;
    selectMultiple(getTimelineTrackSelection(project, track.id));
    onClose?.();
  };
  const handleDelete = async () => {
    await removeClip(clip.id);
    onClose?.();
  };
  const handleRippleDelete = async () => {
    await rippleDeleteClip(clip.id);
    onClose?.();
  };
  const handleSplit = async () => {
    if (isPlayheadOnClip) {
      await splitClip(clip.id, playheadPosition);
    }
    onClose?.();
  };
  const handleCloseGap = async () => {
    await closeGapBeforeClip(clip.id);
    onClose?.();
  };
  const handleSeparateAudio = async () => {
    await separateAudio(clip.id);
    onClose?.();
  };
  const handleCopyEffects = () => {
    copyEffects(clip.id);
    onClose?.();
  };
  const handlePasteEffects = async () => {
    await pasteEffects(clip.id);
    onClose?.();
  };
  const getClipTypeLabel = () => {
    if (isVideo) return "Video Clip";
    if (isAudio) return "Audio Clip";
    if (isImage) return "Image Clip";
    return "Clip";
  };
  const getClipTypeIcon = () => {
    if (isVideo) return /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 14, className: "text-primary", "aria-hidden": true });
    if (isAudio) return /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 14, className: "text-blue-400", "aria-hidden": true });
    if (isImage) return /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 14, className: "text-primary", "aria-hidden": true });
    return null;
  };
  const items = [
    {
      type: "section",
      title: getClipTypeLabel(),
      items: [
        {
          label: getClipTypeLabel(),
          icon: getClipTypeIcon() ?? void 0,
          isDisabled: true
        }
      ]
    },
    { type: "divider" },
    {
      label: "Copy Clip",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 14, "aria-hidden": true }),
      onClick: handleCopy
    },
    {
      label: "Duplicate",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 14, "aria-hidden": true }),
      onClick: handleDuplicate
    },
    {
      label: "Select All Clips on Track",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ListChecks, { size: 14, "aria-hidden": true }),
      onClick: handleSelectTrackClips
    },
    { type: "divider" },
    {
      label: "Split at Playhead",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Scissors, { size: 14, "aria-hidden": true }),
      isDisabled: !isPlayheadOnClip,
      onClick: handleSplit
    },
    {
      label: "Close Gap to Previous",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeftToLine, { size: 14, "aria-hidden": true }),
      isDisabled: !hasGapBeforeClip,
      onClick: handleCloseGap
    }
  ];
  if (isVideo || isImage) {
    items.push({
      type: "section",
      title: "Effects",
      items: [
        {
          label: "Copy Effects",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 14, "aria-hidden": true }),
          isDisabled: !hasEffects,
          onClick: handleCopyEffects
        },
        {
          label: "Paste Effects",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 14, "aria-hidden": true }),
          isDisabled: !hasCopiedEffects,
          onClick: handlePasteEffects
        }
      ]
    });
  }
  if (isVideoWithAudio) {
    items.push({
      label: "Separate Audio",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Music, { size: 14, "aria-hidden": true }),
      onClick: handleSeparateAudio
    });
  }
  if (isAudio) {
    items.push({
      type: "section",
      title: "Audio",
      items: [
        {
          label: "Copy Audio Effects",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 14, "aria-hidden": true }),
          isDisabled: !hasEffects,
          onClick: handleCopyEffects
        },
        {
          label: "Paste Audio Effects",
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 14, "aria-hidden": true }),
          isDisabled: !hasCopiedEffects,
          onClick: handlePasteEffects
        }
      ]
    });
  }
  items.push(
    { type: "divider" },
    {
      label: "Ripple Delete",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14, "aria-hidden": true }),
      onClick: handleRippleDelete
    },
    {
      label: "Delete",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14, "aria-hidden": true }),
      onClick: handleDelete
    }
  );
  return items;
}

const AUTO_SCROLL_THRESHOLD = 80;
const AUTO_SCROLL_SPEED = 10;
const DRAG_THRESHOLD = 5;
const ClipComponent = ({
  clip,
  track,
  allTracks,
  pixelsPerSecond,
  isSelected,
  trackHeights,
  timelineRef,
  onSelect,
  onMoveClip,
  onSnapIndicator,
  onTrimClip
}) => {
  const { getMediaItem } = useProjectStore();
  const { snapSettings } = useUIStore();
  const effectApplicationClipId = useUIStore(
    (state) => state.effectApplicationClipId
  );
  const effectApplicationLabel = useUIStore(
    (state) => state.effectApplicationLabel
  );
  const { playheadPosition } = useTimelineStore();
  const mediaItem = getMediaItem(clip.mediaId);
  const motionCompositionId = typeof clip.metadata?.motionCompositionId === "string" ? clip.metadata.motionCompositionId : void 0;
  const motionComposition = useProjectStore(
    (state) => motionCompositionId ? (state.project.motionCompositions ?? []).find(
      (composition) => composition.id === motionCompositionId
    ) : void 0
  );
  const compoundClipId = typeof clip.metadata?.compoundClipId === "string" ? clip.metadata.compoundClipId : void 0;
  const isCompoundClip = Boolean(compoundClipId);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [isPendingDrag, setIsPendingDrag] = reactExports.useState(false);
  const [dragOffset, setDragOffset] = reactExports.useState(0);
  const [dragYOffset, setDragYOffset] = reactExports.useState(0);
  const [isInvalidDrop, setIsInvalidDrop] = reactExports.useState(false);
  const [isTrimming, setIsTrimming] = reactExports.useState(false);
  const [trimEdge, setTrimEdge] = reactExports.useState(null);
  const multiDragSnapshotRef = reactExports.useRef([]);
  const trimStartRef = reactExports.useRef({
    mouseX: 0,
    startTime: clip.startTime,
    duration: clip.duration
  });
  const dragStartRef = reactExports.useRef({
    mouseY: 0,
    clipY: 0,
    scrollTop: 0
  });
  const mousePositionRef = reactExports.useRef({ x: 0, y: 0 });
  const pendingDropRef = reactExports.useRef({ time: 0 });
  const dragPendingRef = reactExports.useRef({
    active: false,
    startX: 0,
    startY: 0
  });
  const clipRef = reactExports.useRef(null);
  const contextMenuItems = useClipContextMenuItems({ clip, track });
  const moveCommitRafRef = reactExports.useRef(null);
  const pendingCommitRef = reactExports.useRef(null);
  const [dragHover, setDragHover] = reactExports.useState(null);
  const left = clip.startTime * pixelsPerSecond;
  const width = clip.duration * pixelsPerSecond;
  const isVideo = track.type === "video";
  const isAudio = track.type === "audio";
  const isImage = track.type === "image";
  const isMotionClip = Boolean(clip.metadata?.motionClip);
  const clipStyle = getClipStyle(track.type);
  const handleClick = (e) => {
    if (e.button !== 0) return;
    if (isDragging || isPendingDrag) return;
    e.stopPropagation();
    onSelect(clip.id, e.shiftKey || e.metaKey);
  };
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (track.locked || isTrimming) return;
    e.stopPropagation();
    const rect = clipRef.current?.parentElement?.getBoundingClientRect();
    const clipRect = clipRef.current?.getBoundingClientRect();
    if (!rect || !clipRect) return;
    const clickX = e.clientX - rect.left;
    const clipStartX = clip.startTime * pixelsPerSecond;
    setDragOffset(clickX - clipStartX);
    dragStartRef.current = {
      mouseY: e.clientY,
      clipY: clipRect.top - rect.top,
      scrollTop: timelineRef.current?.scrollTop || 0
    };
    mousePositionRef.current = { x: e.clientX, y: e.clientY };
    dragPendingRef.current = { active: true, startX: e.clientX, startY: e.clientY };
    setDragYOffset(0);
    setIsInvalidDrop(false);
    setIsPendingDrag(true);
    const selectedIds = useUIStore.getState().getSelectedClipIds();
    if (selectedIds.length > 1 && selectedIds.includes(clip.id)) {
      const snapshot = [];
      for (const t of allTracks) {
        for (const c of t.clips) {
          if (c.id === clip.id) continue;
          if (!selectedIds.includes(c.id)) continue;
          if (t.locked) continue;
          snapshot.push({ clipId: c.id, startTime: c.startTime, trackId: t.id });
        }
      }
      multiDragSnapshotRef.current = snapshot;
    } else {
      multiDragSnapshotRef.current = [];
    }
  };
  const readDragKind = (e) => {
    const types = e.dataTransfer.types;
    if (types.includes(EFFECT_DRAG_MIME)) return "effect";
    if (types.includes(TRANSITION_DRAG_MIME)) return "transition";
    if (types.includes("text/plain")) {
      return null;
    }
    return null;
  };
  const computeTransitionEdge = reactExports.useCallback(
    (e) => {
      const rect = clipRef.current?.getBoundingClientRect();
      if (!rect) return "transition-right";
      const ratio = (e.clientX - rect.left) / rect.width;
      return ratio < 0.5 ? "transition-left" : "transition-right";
    },
    []
  );
  const handleDragOver = reactExports.useCallback(
    (e) => {
      const kind = readDragKind(e);
      if (kind === null) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
      if (kind === "effect") {
        setDragHover("effect");
      } else {
        setDragHover(computeTransitionEdge(e));
      }
    },
    [computeTransitionEdge]
  );
  const handleDragLeave = reactExports.useCallback((e) => {
    const related = e.relatedTarget;
    if (!related || !clipRef.current?.contains(related)) {
      setDragHover(null);
    }
  }, []);
  const applyTransitionAt = reactExports.useCallback(
    (transitionType, edge, transitionParams) => {
      const projectState = useProjectStore.getState();
      const tracks = projectState.project.timeline.tracks;
      const owningTrack = tracks.find(
        (t) => t.clips.some((c) => c.id === clip.id)
      );
      if (!owningTrack) return;
      const sortedClips = [...owningTrack.clips].sort((a, b) => {
        if (a.startTime !== b.startTime) return a.startTime - b.startTime;
        return a.id.localeCompare(b.id);
      });
      const idx = sortedClips.findIndex((c) => c.id === clip.id);
      const previousClip = idx > 0 ? sortedClips[idx - 1] : void 0;
      const nextClip = idx < sortedClips.length - 1 ? sortedClips[idx + 1] : void 0;
      const clipA = edge === "left" ? previousClip : sortedClips[idx];
      const clipB = edge === "left" ? sortedClips[idx] : nextClip;
      const bridge = getTransitionBridge();
      if (!bridge.isInitialized()) {
        toast.error("Transition engine not ready", "Try again in a moment.");
        return;
      }
      const defaultParams = {
        ...bridge.getDefaultParams(transitionType),
        ...transitionParams
      };
      const result = clipA && clipB ? bridge.createTransition(
        clipA,
        clipB,
        transitionType,
        1,
        defaultParams
      ) : bridge.createClipEdgeTransition(
        sortedClips[idx],
        edge === "left" ? "in" : "out",
        transitionType,
        1,
        defaultParams
      );
      if (result.success && result.transitionId) {
        const transition = bridge.getTransition(result.transitionId);
        if (transition) {
          projectState.addClipTransition(transition);
          toast.success(
            transition.edge === "in" ? "Intro transition applied" : transition.edge === "out" ? "Outro transition applied" : "Transition applied",
            `${transitionType} • ${transition.duration.toFixed(1)}s`
          );
          return;
        }
      }
      toast.error(
        "Transition failed",
        result.error || "Could not create transition"
      );
    },
    [clip.id]
  );
  const handleDrop = reactExports.useCallback(
    async (e) => {
      setDragHover(null);
      const tryParse = (s) => {
        if (!s) return null;
        try {
          return JSON.parse(s);
        } catch {
          return null;
        }
      };
      const text = e.dataTransfer.getData("text/plain");
      const effectPayload = parseEditorEffectDropPayload(
        e.dataTransfer.getData(EFFECT_DRAG_MIME) || null,
        text
      );
      const transitionPayload = tryParse(
        e.dataTransfer.getData(TRANSITION_DRAG_MIME) || null
      );
      const isTransitionByText = text.startsWith("transition:");
      const effectType = effectPayload?.effectType ?? null;
      const transitionType = transitionPayload?.transitionType ?? (isTransitionByText ? text.slice(11) : null);
      if (!effectType && !transitionType) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (effectType) {
        const result = await useProjectStore.getState().addVideoEffect(clip.id, effectType, effectPayload?.effectParams);
        if (result) {
          toast.success("Effect applied", `${effectType} added`);
          useUIStore.getState().select({ id: clip.id, type: "clip" });
        } else {
          toast.error("Effect failed", "Could not apply effect");
        }
        return;
      }
      if (transitionType) {
        const edge = computeTransitionEdge(e).endsWith("left") ? "left" : "right";
        applyTransitionAt(
          transitionType,
          edge,
          transitionPayload?.transitionParams
        );
      }
    },
    [clip.id, applyTransitionAt, computeTransitionEdge]
  );
  const handleTrimMouseDown = (edge) => (e) => {
    if (e.button !== 0) return;
    if (track.locked || !onTrimClip) return;
    e.stopPropagation();
    setIsTrimming(true);
    setTrimEdge(edge);
    trimStartRef.current = {
      mouseX: e.clientX,
      startTime: clip.startTime,
      duration: clip.duration
    };
    document.body.style.cursor = "ew-resize";
  };
  reactExports.useEffect(() => {
    if (!isPendingDrag) return;
    const handlePendingMouseMove = (e) => {
      const dx = e.clientX - dragPendingRef.current.startX;
      const dy = e.clientY - dragPendingRef.current.startY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance >= DRAG_THRESHOLD) {
        dragPendingRef.current.active = false;
        setIsPendingDrag(false);
        setIsDragging(true);
      }
    };
    const handlePendingMouseUp = (e) => {
      dragPendingRef.current.active = false;
      setIsPendingDrag(false);
      onSelect(clip.id, e.shiftKey || e.metaKey);
    };
    window.addEventListener("mousemove", handlePendingMouseMove);
    window.addEventListener("mouseup", handlePendingMouseUp);
    return () => {
      window.removeEventListener("mousemove", handlePendingMouseMove);
      window.removeEventListener("mouseup", handlePendingMouseUp);
    };
  }, [isPendingDrag, clip.id, onSelect]);
  reactExports.useEffect(() => {
    if (!isDragging) return;
    const projectStore = useProjectStore.getState();
    projectStore.beginHistoryGroup(
      multiDragSnapshotRef.current.length > 0 ? "Move clips" : "Move clip"
    );
    let animationFrameId = null;
    const scrollLoop = () => {
      if (!timelineRef.current) {
        animationFrameId = requestAnimationFrame(scrollLoop);
        return;
      }
      const timeline = timelineRef.current;
      const timelineRect = timeline.getBoundingClientRect();
      const mouseY = mousePositionRef.current.y;
      const timelineTop = timelineRect.top;
      const timelineBottom = timelineRect.bottom;
      const canScrollUp = timeline.scrollTop > 0;
      const canScrollDown = timeline.scrollTop < timeline.scrollHeight - timeline.clientHeight;
      const distanceFromTop = mouseY - timelineTop;
      const distanceFromBottom = timelineBottom - mouseY;
      if (distanceFromTop < AUTO_SCROLL_THRESHOLD && canScrollUp) {
        timeline.scrollTop -= AUTO_SCROLL_SPEED;
      } else if (distanceFromBottom < AUTO_SCROLL_THRESHOLD && canScrollDown) {
        timeline.scrollTop += AUTO_SCROLL_SPEED;
      }
      animationFrameId = requestAnimationFrame(scrollLoop);
    };
    animationFrameId = requestAnimationFrame(scrollLoop);
    const flushPendingCommit = () => {
      moveCommitRafRef.current = null;
      const commit = pendingCommitRef.current;
      pendingCommitRef.current = null;
      commit?.();
    };
    const handleMouseMove = (e) => {
      mousePositionRef.current.x = e.clientX;
      mousePositionRef.current.y = e.clientY;
      const rect = clipRef.current?.parentElement?.getBoundingClientRect();
      const timelineRect = timelineRef.current?.getBoundingClientRect();
      if (!rect || !timelineRect) return;
      const x = e.clientX - rect.left - dragOffset;
      const rawTime = Math.max(0, x / pixelsPerSecond);
      const dragSnapSettings = { ...snapSettings, snapToPlayhead: false };
      const snapResult = calculateSnap(
        rawTime,
        clip.id,
        allTracks,
        playheadPosition,
        dragSnapSettings,
        pixelsPerSecond,
        clip.duration
      );
      const currentScrollTop = timelineRef.current?.scrollTop || 0;
      const scrollDelta = currentScrollTop - dragStartRef.current.scrollTop;
      const yDelta = e.clientY - dragStartRef.current.mouseY + scrollDelta;
      setDragYOffset(yDelta);
      const scrollTop = timelineRef.current?.scrollTop || 0;
      const mouseY = e.clientY - timelineRect.top + scrollTop;
      let targetTrackId;
      let hoveredTrackType;
      let cumulativeY = 0;
      for (const t of allTracks) {
        const height = trackHeights.get(t.id) || 48;
        if (mouseY >= cumulativeY && mouseY < cumulativeY + height) {
          hoveredTrackType = t.type;
          if (t.type === track.type && t.id !== track.id) {
            targetTrackId = t.id;
          }
          break;
        }
        cumulativeY += height;
      }
      const isOverDifferentTrackType = hoveredTrackType !== void 0 && hoveredTrackType !== track.type;
      setIsInvalidDrop(isOverDifferentTrackType);
      pendingDropRef.current = { time: snapResult.time, targetTrackId };
      const moveTime = snapResult.time;
      const baseStartTime = clip.startTime;
      const companions = multiDragSnapshotRef.current;
      pendingCommitRef.current = () => {
        onMoveClip(clip.id, moveTime, void 0);
        if (companions.length > 0) {
          const deltaTime = moveTime - baseStartTime;
          for (const snap of companions) {
            const newStart = Math.max(0, snap.startTime + deltaTime);
            onMoveClip(snap.clipId, newStart, void 0);
          }
        }
      };
      if (moveCommitRafRef.current === null) {
        moveCommitRafRef.current = requestAnimationFrame(flushPendingCommit);
      }
      onSnapIndicator(snapResult.snapped && snapResult.snapPoint ? snapResult.snapPoint.time : null);
    };
    let groupClosed = false;
    const closeGroup = () => {
      if (groupClosed) return;
      groupClosed = true;
      projectStore.endHistoryGroup();
    };
    const handleMouseUp = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (moveCommitRafRef.current !== null) {
        cancelAnimationFrame(moveCommitRafRef.current);
        moveCommitRafRef.current = null;
      }
      const pendingCommit = pendingCommitRef.current;
      pendingCommitRef.current = null;
      pendingCommit?.();
      const { time, targetTrackId } = pendingDropRef.current;
      if (targetTrackId) {
        onMoveClip(clip.id, time, targetTrackId);
      }
      setIsDragging(false);
      setDragYOffset(0);
      setIsInvalidDrop(false);
      onSnapIndicator(null);
      multiDragSnapshotRef.current = [];
      closeGroup();
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
      if (moveCommitRafRef.current !== null) {
        cancelAnimationFrame(moveCommitRafRef.current);
        moveCommitRafRef.current = null;
      }
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      closeGroup();
    };
  }, [
    isDragging,
    dragOffset,
    pixelsPerSecond,
    clip.id,
    track.id,
    track.type,
    allTracks,
    trackHeights,
    timelineRef,
    playheadPosition,
    snapSettings,
    onMoveClip,
    onSnapIndicator
  ]);
  reactExports.useEffect(() => {
    if (!isTrimming || !trimEdge || !onTrimClip) return;
    const handleMouseMove = (e) => {
      const deltaX = e.clientX - trimStartRef.current.mouseX;
      const deltaTime = deltaX / pixelsPerSecond;
      if (trimEdge === "left") {
        const newStartTime = Math.max(
          0,
          trimStartRef.current.startTime + deltaTime
        );
        const maxStartTime = trimStartRef.current.startTime + trimStartRef.current.duration - 0.1;
        const clampedStartTime = Math.min(newStartTime, maxStartTime);
        onTrimClip(clip.id, "left", clampedStartTime);
      } else {
        const newEndTime = trimStartRef.current.startTime + trimStartRef.current.duration + deltaTime;
        const minEndTime = trimStartRef.current.startTime + 0.1;
        const clampedEndTime = Math.max(newEndTime, minEndTime);
        onTrimClip(clip.id, "right", clampedEndTime);
      }
    };
    const handleMouseUp = () => {
      setIsTrimming(false);
      setTrimEdge(null);
      document.body.style.cursor = "";
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isTrimming, trimEdge, clip.id, pixelsPerSecond, onTrimClip]);
  const thumbnailCount = Math.max(1, Math.floor(width / 60));
  const clipName = motionComposition?.name || (typeof clip.metadata?.compoundClipName === "string" ? clip.metadata.compoundClipName : void 0) || mediaItem?.name || clip.mediaId.slice(0, 8);
  const hasLeadingTransitionBadge = React.useMemo(() => {
    if (isAudio) return false;
    if (track.transitions.some(
      (transition) => transition.clipAId === clip.id && !transition.clipBId && (transition.edge ?? "out") === "in"
    )) {
      return true;
    }
    const sorted = [...track.clips].sort(
      (a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id)
    );
    const idx = sorted.findIndex((c) => c.id === clip.id);
    if (idx <= 0) return false;
    const prev = sorted[idx - 1];
    return Math.abs(clip.startTime - (prev.startTime + prev.duration)) < 0.05 || track.transitions.some(
      (transition) => transition.clipBId === clip.id && transition.clipAId === prev.id
    );
  }, [track.clips, track.transitions, clip.id, clip.startTime, isAudio]);
  const hasTrailingTransitionBadge = React.useMemo(() => {
    if (isAudio) return false;
    return track.transitions.some(
      (transition) => transition.clipAId === clip.id && !transition.clipBId && (transition.edge ?? "out") === "out"
    );
  }, [track.transitions, clip.id, isAudio]);
  const isInteracting = isDragging || isTrimming;
  const isApplyingEffect = effectApplicationClipId === clip.id;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftContextMenu, { items: contextMenuItems, menuWidth: 220, size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: clipRef,
      role: "button",
      tabIndex: track.locked ? -1 : 0,
      "aria-label": `Select clip ${clipName}`,
      "aria-pressed": isSelected,
      onClick: handleClick,
      onMouseDown: handleMouseDown,
      onKeyDown: (event) => {
        if (track.locked || event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        onSelect(clip.id, event.shiftKey || event.metaKey || event.ctrlKey);
      },
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop,
      className: `group absolute top-[7px] h-12 rounded-lg overflow-hidden ${isDragging ? `cursor-grabbing z-50 ${isInvalidDrop ? "opacity-50 ring-2 ring-red-500" : "opacity-90 shadow-lg"}` : "cursor-grab"} ${isSelected && !isDragging ? isApplyingEffect ? "ring-2 ring-amber-400 z-10" : "ring-2 ring-accent z-10" : !isDragging ? "hover:brightness-[1.04]" : ""} ${clipStyle.bg} border ${clipStyle.border} ${track.locked ? "cursor-not-allowed opacity-60" : ""}`,
      style: {
        transform: isDragging ? `translate(${left}px, ${dragYOffset}px)` : `translateX(${left}px)`,
        width: `${width}px`,
        willChange: isInteracting ? "transform, width" : "auto",
        transition: isInteracting ? "none" : "opacity 150ms, box-shadow 150ms",
        pointerEvents: isDragging ? "none" : "auto"
      },
      children: [
        isApplyingEffect && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -inset-px rounded-lg border border-amber-300/80 shadow-[0_0_18px_rgba(251,191,36,0.55)] pointer-events-none animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-[linear-gradient(110deg,transparent_0%,rgba(255,255,255,0.08)_28%,rgba(251,191,36,0.28)_50%,rgba(255,255,255,0.08)_72%,transparent_100%)] pointer-events-none animate-pulse" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute top-1 right-1 rounded-full bg-black/70 px-2 py-0.5 text-[9px] font-medium uppercase tracking-[0.12em] text-amber-200 pointer-events-none", children: effectApplicationLabel ?? "Applying effect" })
        ] }),
        dragHover === "effect" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 ring-2 ring-accent ring-inset rounded-lg bg-accent/15 pointer-events-none z-20" }),
        dragHover === "transition-left" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-y-0 left-0 w-1/3 pointer-events-none z-20 bg-gradient-to-r from-accent/60 to-transparent", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-0 top-0 bottom-0 w-1 bg-accent" }) }),
        dragHover === "transition-right" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-y-0 right-0 w-1/3 pointer-events-none z-20 bg-gradient-to-l from-accent/60 to-transparent", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute right-0 top-0 bottom-0 w-1 bg-accent" }) }),
        isVideo && (mediaItem?.filmstripThumbnails?.length || mediaItem?.thumbnailUrl) && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex pointer-events-none", children: mediaItem?.filmstripThumbnails && mediaItem.filmstripThumbnails.length > 0 ? Array.from({ length: thumbnailCount }).map((_, i) => {
          const clipProgress = i / Math.max(1, thumbnailCount - 1);
          const thumbIndex = Math.min(
            Math.floor(
              clipProgress * mediaItem.filmstripThumbnails.length
            ),
            mediaItem.filmstripThumbnails.length - 1
          );
          const thumb = mediaItem.filmstripThumbnails[thumbIndex];
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "flex-1 h-full bg-cover bg-center opacity-70",
              style: {
                backgroundImage: `url(${thumb.url})`,
                borderRight: i < thumbnailCount - 1 ? "1px solid rgba(0,0,0,0.2)" : "none"
              }
            },
            i
          );
        }) : Array.from({ length: thumbnailCount }).map((_, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "flex-1 h-full bg-cover bg-center opacity-60",
            style: {
              backgroundImage: `url(${mediaItem.thumbnailUrl})`,
              borderRight: i < thumbnailCount - 1 ? "1px solid rgba(0,0,0,0.2)" : "none"
            }
          },
          i
        )) }),
        isVideo && !mediaItem?.thumbnailUrl && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-primary/20 to-primary/10 pointer-events-none" }),
        isImage && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-primary/20 to-primary/10 flex items-center justify-center pointer-events-none", children: mediaItem?.thumbnailUrl ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: mediaItem.thumbnailUrl,
            alt: clipName,
            className: "h-full object-cover opacity-60"
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 24, className: "text-primary/50" }) }),
        isMotionClip && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center bg-gradient-to-r from-teal-500/30 via-cyan-500/20 to-slate-500/20 pointer-events-none", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Box, { size: 22, className: "text-teal-100/70" }) }),
        isCompoundClip && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 flex items-center justify-center bg-gradient-to-r from-violet-600/80 via-fuchsia-600/65 to-violet-500/70 pointer-events-none",
            style: typeof clip.metadata?.compoundClipColor === "string" ? { backgroundColor: clip.metadata.compoundClipColor } : void 0,
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 22, className: "text-white/75" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "span",
          {
            className: `absolute truncate z-10 pointer-events-none text-[11px] font-semibold ${isAudio ? "top-1.5" : "bottom-1.5"} ${hasLeadingTransitionBadge ? "left-[18px]" : "left-2"} ${hasTrailingTransitionBadge ? "right-[18px]" : "right-2"} ${isSelected ? clipStyle.selectedText : clipStyle.text}`,
            style: isAudio ? void 0 : { textShadow: "0 1px 2px rgba(0,0,0,0.4)" },
            children: clipName
          }
        ),
        isAudio && (() => {
          const barCount = Math.max(8, Math.floor(width / 6));
          const data = mediaItem?.waveformData;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "svg",
            {
              className: "absolute left-0 bottom-0 w-full pointer-events-none",
              height: "28",
              preserveAspectRatio: "none",
              viewBox: `0 0 ${barCount * 6 + 6} 28`,
              children: Array.from({ length: barCount }).map((_, i) => {
                const amp = data && data.length > 0 ? Math.abs(data[Math.floor(i / barCount * data.length)] ?? 0) : 0.35 + 0.5 * Math.abs(Math.sin(i * 1.3) * Math.cos(i * 0.7));
                const h = Math.max(3, Math.min(24, amp * 26));
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "rect",
                  {
                    x: i * 6 + 6,
                    y: 28 - h,
                    width: "2",
                    height: h,
                    fill: "#8cc79a"
                  },
                  i
                );
              })
            }
          );
        })(),
        clip.keyframes && clip.keyframes.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute bottom-0 left-0 right-0 h-3 flex items-center pointer-events-none", children: clip.keyframes.map((kf) => {
          const relativeTime = kf.time - clip.startTime;
          if (relativeTime < 0 || relativeTime > clip.duration) return null;
          const posPercent = relativeTime / clip.duration * 100;
          return /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "absolute w-2 h-2 bg-yellow-400 rotate-45 border border-yellow-600",
              style: { left: `${posPercent}%`, marginLeft: "-4px" },
              title: `${kf.property} @ ${kf.time.toFixed(2)}s`
            },
            kf.id
          );
        }) }),
        (isVideo || isImage || isAudio) && onTrimClip && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              onMouseDown: handleTrimMouseDown("left"),
              className: `absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"} ${isSelected ? "bg-primary" : isAudio ? "hover:bg-blue-400/50" : isVideo ? "hover:bg-green-400/50" : "hover:bg-primary/50"}`,
              style: { borderRadius: "6px 0 0 6px" },
              onClick: (e) => e.stopPropagation(),
              children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-primary-foreground/80 rounded-full" })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              onMouseDown: handleTrimMouseDown("right"),
              className: `absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"} ${isSelected ? "bg-primary" : isAudio ? "hover:bg-blue-400/50" : isVideo ? "hover:bg-green-400/50" : "hover:bg-primary/50"}`,
              style: { borderRadius: "0 6px 6px 0" },
              onClick: (e) => e.stopPropagation(),
              children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-primary-foreground/80 rounded-full" })
            }
          )
        ] })
      ]
    }
  ) });
};

function useGraphicsClipContextMenuItems({
  clip,
  clipType,
  onClose,
  onDelete,
  onDuplicate
}) {
  const {
    deleteShapeClip,
    deleteSVGClip,
    deleteStickerClip,
    deleteTextClip
  } = useProjectStore();
  const selectMultiple = useUIStore((state) => state.selectMultiple);
  const project = useProjectStore((state) => state.project);
  const isCaption = clipType === "text" && (project.timeline.tracks.some(
    (track) => track.id === clip.trackId && track.type === "text" && track.name.trim().toLowerCase() === "captions"
  ) || "metadata" in clip && typeof clip.metadata?.captionSource === "string");
  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    } else {
      switch (clipType) {
        case "shape":
          deleteShapeClip(clip.id);
          break;
        case "svg":
          deleteSVGClip(clip.id);
          break;
        case "sticker":
        case "emoji":
          deleteStickerClip(clip.id);
          break;
        case "text":
          deleteTextClip(clip.id);
          break;
      }
    }
    onClose?.();
  };
  const handleDuplicate = () => {
    onDuplicate?.();
    onClose?.();
  };
  const handleSelectTrackClips = () => {
    const project2 = useProjectStore.getState().project;
    selectMultiple(getTimelineTrackSelection(project2, clip.trackId));
    onClose?.();
  };
  const getClipTypeLabel = () => {
    switch (clipType) {
      case "shape":
        return "Shape";
      case "svg":
        return "SVG";
      case "sticker":
        return "Sticker";
      case "emoji":
        return "Emoji";
      case "text":
        return "Text";
      default:
        return "Graphics";
    }
  };
  const getClipTypeIcon = () => {
    switch (clipType) {
      case "text":
        return /* @__PURE__ */ jsxRuntimeExports.jsx(Type, { size: 14, className: "text-amber-400", "aria-hidden": true });
      default:
        return /* @__PURE__ */ jsxRuntimeExports.jsx(Shapes, { size: 14, className: "text-green-400", "aria-hidden": true });
    }
  };
  const items = [
    {
      type: "section",
      title: `${getClipTypeLabel()} Clip`,
      items: [
        {
          label: `${getClipTypeLabel()} Clip`,
          icon: getClipTypeIcon(),
          isDisabled: true
        }
      ]
    },
    { type: "divider" }
  ];
  if (onDuplicate) {
    items.push(
      {
        label: "Duplicate",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 14, "aria-hidden": true }),
        onClick: handleDuplicate
      },
      { type: "divider" }
    );
  }
  items.push(
    {
      label: isCaption ? "Select All Captions" : "Select All Clips on Track",
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ListChecks, { size: 14, "aria-hidden": true }),
      onClick: handleSelectTrackClips
    },
    { type: "divider" }
  );
  items.push({
    label: "Delete",
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 14, "aria-hidden": true }),
    onClick: handleDelete
  });
  return items;
}

const TextClipComponent = ({
  textClip,
  pixelsPerSecond,
  isSelected,
  onSelect,
  onTrim,
  onMoveClip
}) => {
  const clipRef = reactExports.useRef(null);
  const [isTrimming, setIsTrimming] = reactExports.useState(null);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [dragOffset, setDragOffset] = reactExports.useState(0);
  const historyGroupOpenRef = reactExports.useRef(false);
  const { snapSettings } = useUIStore();
  const { playheadPosition } = useTimelineStore();
  const trimStartRef = reactExports.useRef({
    mouseX: 0,
    startTime: textClip.startTime,
    duration: textClip.duration
  });
  const left = textClip.startTime * pixelsPerSecond;
  const width = textClip.duration * pixelsPerSecond;
  const beginTimingGesture = reactExports.useCallback((description) => {
    if (historyGroupOpenRef.current) return;
    useProjectStore.getState().beginHistoryGroup(description);
    historyGroupOpenRef.current = true;
  }, []);
  const endTimingGesture = reactExports.useCallback(() => {
    if (!historyGroupOpenRef.current) return;
    useProjectStore.getState().endHistoryGroup();
    historyGroupOpenRef.current = false;
  }, []);
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (isTrimming) return;
    e.stopPropagation();
    const rect = clipRef.current?.parentElement?.getBoundingClientRect();
    if (!rect) return;
    const clickX = e.clientX - rect.left;
    const clipStartX = textClip.startTime * pixelsPerSecond;
    setDragOffset(clickX - clipStartX);
    setIsDragging(true);
    beginTimingGesture("Move text clip");
    onSelect(textClip.id, e.shiftKey || e.metaKey || e.ctrlKey);
  };
  const handleClick = (e) => {
    e.stopPropagation();
  };
  reactExports.useEffect(() => {
    if (!isDragging || !onMoveClip) return;
    const handleMouseMove = (e) => {
      const rect = clipRef.current?.parentElement?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left - dragOffset;
      const rawTime = Math.max(0, x / pixelsPerSecond);
      const allTracks = useProjectStore.getState().project.timeline.tracks;
      const dragSnapSettings = { ...snapSettings, snapToPlayhead: false };
      const snapResult = calculateSnap(
        rawTime,
        textClip.id,
        allTracks,
        playheadPosition,
        dragSnapSettings,
        pixelsPerSecond,
        textClip.duration
      );
      onMoveClip(textClip.id, snapResult.time);
    };
    const handleMouseUp = () => {
      setIsDragging(false);
      endTimingGesture();
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, textClip.id, textClip.duration, pixelsPerSecond, dragOffset, onMoveClip, snapSettings, playheadPosition, endTimingGesture]);
  const handleTrimStart = (e, edge) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setIsTrimming(edge);
    beginTimingGesture("Trim text clip");
    trimStartRef.current = {
      mouseX: e.clientX,
      startTime: textClip.startTime,
      duration: textClip.duration
    };
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  };
  reactExports.useEffect(() => {
    if (!isTrimming) return;
    const handleMouseMove = (e) => {
      const deltaX = e.clientX - trimStartRef.current.mouseX;
      const deltaTime = deltaX / pixelsPerSecond;
      if (isTrimming === "left") {
        const newStartTime = Math.max(
          0,
          trimStartRef.current.startTime + deltaTime
        );
        const maxStartTime = trimStartRef.current.startTime + trimStartRef.current.duration - 0.1;
        const clampedStartTime = Math.min(newStartTime, maxStartTime);
        onTrim(textClip.id, "left", clampedStartTime);
      } else {
        const newEndTime = trimStartRef.current.startTime + trimStartRef.current.duration + deltaTime;
        const minEndTime = trimStartRef.current.startTime + 0.1;
        const clampedEndTime = Math.max(newEndTime, minEndTime);
        onTrim(textClip.id, "right", clampedEndTime);
      }
    };
    const handleMouseUp = () => {
      setIsTrimming(null);
      endTimingGesture();
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isTrimming, textClip.id, pixelsPerSecond, onTrim, endTimingGesture]);
  const isInteracting = isDragging || isTrimming;
  const contextMenuItems = useGraphicsClipContextMenuItems({
    clip: textClip,
    clipType: "text"
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftContextMenu, { items: contextMenuItems, menuWidth: 200, size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: clipRef,
      role: "button",
      tabIndex: 0,
      "aria-label": `Select text clip ${textClip.text || "Text"}`,
      "aria-pressed": isSelected,
      onClick: handleClick,
      onMouseDown: handleMouseDown,
      onKeyDown: (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        onSelect(textClip.id, event.shiftKey || event.metaKey || event.ctrlKey);
      },
      className: `absolute top-1 bottom-1 rounded-lg overflow-hidden cursor-grab group ${isDragging ? "cursor-grabbing opacity-75" : ""} ${isSelected ? "ring-2 ring-amber-400 border-amber-400 z-10" : "border-amber-500/30 hover:border-amber-500/60 hover:brightness-110"} bg-amber-500/20 border`,
      style: {
        transform: `translateX(${left}px)`,
        width: `${Math.max(width, 40)}px`,
        willChange: isInteracting ? "transform, width" : "auto",
        transition: isInteracting ? "none" : "opacity 150ms, box-shadow 150ms"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100 bg-amber-400" : "opacity-0 group-hover:opacity-100 hover:bg-amber-400/50"}`,
            style: { borderRadius: "6px 0 0 6px" },
            onMouseDown: (e) => handleTrimStart(e, "left"),
            children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-amber-900/60 rounded-full" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100 bg-amber-400" : "opacity-0 group-hover:opacity-100 hover:bg-amber-400/50"}`,
            style: { borderRadius: "0 6px 6px 0" },
            onMouseDown: (e) => handleTrimStart(e, "right"),
            children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-amber-900/60 rounded-full" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full h-full flex items-center gap-1 px-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Type, { size: 12, className: "text-fg-2 flex-shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-semibold text-fg truncate", children: textClip.text || "Text" })
        ] }),
        isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-amber-400 rounded-lg pointer-events-none" })
      ]
    }
  ) });
};

const ShapeClipComponent = ({
  shapeClip,
  pixelsPerSecond,
  isSelected,
  onSelect,
  onTrim,
  onMoveClip
}) => {
  const clipRef = reactExports.useRef(null);
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [dragOffset, setDragOffset] = reactExports.useState(0);
  const [isTrimming, setIsTrimming] = reactExports.useState(null);
  const historyGroupOpenRef = reactExports.useRef(false);
  const { snapSettings } = useUIStore();
  const { playheadPosition } = useTimelineStore();
  const trimStartRef = reactExports.useRef({
    mouseX: 0,
    startTime: shapeClip.startTime,
    duration: shapeClip.duration
  });
  const left = shapeClip.startTime * pixelsPerSecond;
  const width = shapeClip.duration * pixelsPerSecond;
  const beginTimingGesture = reactExports.useCallback((description) => {
    if (historyGroupOpenRef.current) return;
    useProjectStore.getState().beginHistoryGroup(description);
    historyGroupOpenRef.current = true;
  }, []);
  const endTimingGesture = reactExports.useCallback(() => {
    if (!historyGroupOpenRef.current) return;
    useProjectStore.getState().endHistoryGroup();
    historyGroupOpenRef.current = false;
  }, []);
  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (isTrimming) return;
    e.stopPropagation();
    const rect = clipRef.current?.getBoundingClientRect();
    if (!rect) return;
    const offsetX = e.clientX - rect.left;
    setDragOffset(offsetX);
    setIsDragging(true);
    beginTimingGesture("Move graphic clip");
    onSelect(shapeClip.id, e.shiftKey || e.metaKey || e.ctrlKey);
  };
  const handleClick = (e) => {
    e.stopPropagation();
  };
  const handleTrimStart = (e, edge) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    setIsTrimming(edge);
    beginTimingGesture("Trim graphic clip");
    trimStartRef.current = {
      mouseX: e.clientX,
      startTime: shapeClip.startTime,
      duration: shapeClip.duration
    };
    document.body.style.cursor = "ew-resize";
    document.body.style.userSelect = "none";
  };
  reactExports.useEffect(() => {
    if (!isDragging) return;
    const handleMouseMove = (e) => {
      const timelineElement = clipRef.current?.parentElement;
      if (!timelineElement) return;
      const rect = timelineElement.getBoundingClientRect();
      const x = e.clientX - rect.left - dragOffset;
      const rawTime = Math.max(0, x / pixelsPerSecond);
      const allTracks = useProjectStore.getState().project.timeline.tracks;
      const dragSnapSettings = { ...snapSettings, snapToPlayhead: false };
      const snapResult = calculateSnap(
        rawTime,
        shapeClip.id,
        allTracks,
        playheadPosition,
        dragSnapSettings,
        pixelsPerSecond,
        shapeClip.duration
      );
      onMoveClip(shapeClip.id, snapResult.time);
    };
    const handleMouseUp = () => {
      setIsDragging(false);
      endTimingGesture();
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, dragOffset, pixelsPerSecond, shapeClip.id, shapeClip.duration, onMoveClip, snapSettings, playheadPosition, endTimingGesture]);
  reactExports.useEffect(() => {
    if (!isTrimming) return;
    const handleMouseMove = (e) => {
      const deltaX = e.clientX - trimStartRef.current.mouseX;
      const deltaTime = deltaX / pixelsPerSecond;
      if (isTrimming === "left") {
        const newStartTime = Math.max(
          0,
          trimStartRef.current.startTime + deltaTime
        );
        const maxStartTime = trimStartRef.current.startTime + trimStartRef.current.duration - 0.1;
        const clampedStartTime = Math.min(newStartTime, maxStartTime);
        onTrim(shapeClip.id, "left", clampedStartTime);
      } else {
        const newEndTime = trimStartRef.current.startTime + trimStartRef.current.duration + deltaTime;
        const minEndTime = trimStartRef.current.startTime + 0.1;
        const clampedEndTime = Math.max(newEndTime, minEndTime);
        onTrim(shapeClip.id, "right", clampedEndTime);
      }
    };
    const handleMouseUp = () => {
      setIsTrimming(null);
      endTimingGesture();
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isTrimming, shapeClip.id, pixelsPerSecond, onTrim, endTimingGesture]);
  const isShape = shapeClip.type === "shape";
  const isSticker = shapeClip.type === "sticker" || shapeClip.type === "emoji";
  const shapeLabel = isShape && "shapeType" in shapeClip ? shapeClip.shapeType.charAt(0).toUpperCase() + shapeClip.shapeType.slice(1) : isSticker ? shapeClip.type === "emoji" ? "Emoji" : "Sticker" : "SVG";
  const IconComponent = isShape ? Shapes : isSticker ? Smile : FileCode;
  const colorClass = isShape ? "green" : isSticker ? "pink" : "green";
  const isInteracting = isDragging || isTrimming;
  const clipType = isShape ? "shape" : isSticker ? shapeClip.type === "emoji" ? "emoji" : "sticker" : "svg";
  const contextMenuItems = useGraphicsClipContextMenuItems({
    clip: shapeClip,
    clipType
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftContextMenu, { items: contextMenuItems, menuWidth: 200, size: "sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: clipRef,
      role: "button",
      tabIndex: 0,
      "aria-label": `Select ${shapeLabel} clip`,
      "aria-pressed": isSelected,
      onClick: handleClick,
      onMouseDown: handleMouseDown,
      onKeyDown: (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        onSelect(shapeClip.id, event.shiftKey || event.metaKey || event.ctrlKey);
      },
      className: `absolute top-1 bottom-1 rounded-lg overflow-hidden cursor-grab group ${isDragging ? "cursor-grabbing opacity-75" : ""} ${isSelected ? `ring-2 ring-${colorClass}-400 border-${colorClass}-400 z-10` : `border-${colorClass}-500/30 hover:border-${colorClass}-500/60 hover:brightness-110`} bg-${colorClass}-500/20 border`,
      style: {
        transform: `translateX(${left}px)`,
        width: `${Math.max(width, 40)}px`,
        willChange: isInteracting ? "transform, width" : "auto",
        transition: isInteracting ? "none" : "opacity 150ms, box-shadow 150ms"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100 bg-green-400" : `opacity-0 group-hover:opacity-100 hover:bg-${colorClass}-400/50`}`,
            style: { borderRadius: "6px 0 0 6px" },
            onMouseDown: (e) => handleTrimStart(e, "left"),
            children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-green-900/60 rounded-full" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize z-20 flex items-center justify-center transition-opacity ${isSelected ? "opacity-100 bg-green-400" : `opacity-0 group-hover:opacity-100 hover:bg-${colorClass}-400/50`}`,
            style: { borderRadius: "0 6px 6px 0" },
            onMouseDown: (e) => handleTrimStart(e, "right"),
            children: isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-0.5 h-3 bg-green-900/60 rounded-full" })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full h-full flex items-center gap-1 px-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            IconComponent,
            {
              size: 12,
              className: `text-${colorClass}-400 flex-shrink-0`
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: `text-[10px] font-medium text-${colorClass}-200 truncate`,
              children: shapeLabel
            }
          )
        ] }),
        isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-green-400 rounded-lg pointer-events-none" })
      ]
    }
  ) });
};

const KeyframeMarker = ({
  keyframe,
  xPosition,
  color,
  isSelected,
  onSelect,
  onMove,
  onDelete
}) => {
  const [isDragging, setIsDragging] = reactExports.useState(false);
  const [dragStartX, setDragStartX] = reactExports.useState(0);
  const markerRef = reactExports.useRef(null);
  const handleMouseDown = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      const addToSelection = e.shiftKey || e.metaKey || e.ctrlKey;
      onSelect(addToSelection);
      setIsDragging(true);
      setDragStartX(e.clientX);
    },
    [onSelect]
  );
  const handleMouseMove = reactExports.useCallback(
    (e) => {
      if (!isDragging) return;
      const deltaX = e.clientX - dragStartX;
      if (Math.abs(deltaX) > 2) {
        onMove(deltaX);
        setDragStartX(e.clientX);
      }
    },
    [isDragging, dragStartX, onMove]
  );
  const handleMouseUp = reactExports.useCallback(() => {
    setIsDragging(false);
  }, []);
  reactExports.useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      return () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp]);
  const handleContextMenu = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      onDelete();
    },
    [onDelete]
  );
  const handleDoubleClick = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
    },
    []
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      ref: markerRef,
      className: `absolute top-1/2 -translate-y-1/2 cursor-pointer transition-transform hover:scale-110 ${isDragging ? "scale-125 z-50" : ""}`,
      style: {
        left: xPosition,
        transform: `translate(-50%, -50%) rotate(45deg) ${isDragging ? "scale(1.25)" : ""}`
      },
      onMouseDown: handleMouseDown,
      onContextMenu: handleContextMenu,
      onDoubleClick: handleDoubleClick,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: `w-2.5 h-2.5 rounded-sm transition-all ${isSelected ? "ring-2 ring-white ring-offset-1 ring-offset-background-secondary" : ""}`,
            style: {
              backgroundColor: color,
              boxShadow: isSelected ? `0 0 8px ${color}` : "none"
            }
          }
        ),
        isSelected && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -bottom-4 left-1/2 -translate-x-1/2 rotate-[-45deg] whitespace-nowrap", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[8px] text-text-muted bg-background-secondary/80 px-1 rounded", children: [
          keyframe.time.toFixed(2),
          "s"
        ] }) })
      ]
    }
  );
};

const EasingCurve = ({
  startX,
  endX,
  easing,
  color,
  height
}) => {
  const pathData = reactExports.useMemo(() => {
    const width2 = endX - startX;
    if (width2 <= 0) return "";
    const easingMap = {
      "linear": "linear",
      "ease-in": "easeInQuad",
      "ease-out": "easeOutQuad",
      "ease-in-out": "easeInOutQuad",
      "bezier": "easeInOutCubic"
    };
    const easingName = easingMap[easing] || easing;
    const easingFn = EASING_FUNCTIONS[easingName] || EASING_FUNCTIONS.linear;
    const padding = 4;
    const curveHeight = height - padding * 2;
    const points = [];
    const SAMPLES = Math.min(32, Math.max(8, Math.floor(width2 / 4)));
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES;
      const x = t * width2;
      const easedValue = easingFn(t);
      const y = padding + curveHeight * (1 - easedValue);
      if (i === 0) {
        points.push(`M ${x} ${y}`);
      } else {
        points.push(`L ${x} ${y}`);
      }
    }
    return points.join(" ");
  }, [startX, endX, easing, height]);
  const width = endX - startX;
  if (width <= 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "svg",
    {
      className: "absolute top-0 pointer-events-none",
      style: {
        left: startX,
        width,
        height
      },
      viewBox: `0 0 ${width} ${height}`,
      preserveAspectRatio: "none",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "line",
          {
            x1: "0",
            y1: height / 2,
            x2: width,
            y2: height / 2,
            stroke: color,
            strokeWidth: "1",
            opacity: "0.2"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "path",
          {
            d: pathData,
            fill: "none",
            stroke: color,
            strokeWidth: "1.5",
            opacity: "0.6",
            strokeLinecap: "round",
            strokeLinejoin: "round"
          }
        )
      ]
    }
  );
};

const PROPERTY_COLORS = {
  "position.x": "#22d3ee",
  "position.y": "#34d399",
  "scale.x": "#4ade80",
  "scale.y": "#86efac",
  rotation: "#f472b6",
  opacity: "#fbbf24",
  borderRadius: "#94a3b8",
  default: "#64748b"
};
const PROPERTY_LABELS = {
  "position.x": "Position X",
  "position.y": "Position Y",
  "scale.x": "Scale X",
  "scale.y": "Scale Y",
  rotation: "Rotation",
  opacity: "Opacity",
  borderRadius: "Border Radius"
};
const KeyframeTrack = ({
  clip,
  pixelsPerSecond,
  onKeyframeSelect,
  onKeyframeMove,
  onKeyframeDelete,
  selectedKeyframeIds
}) => {
  const propertyGroups = reactExports.useMemo(() => {
    const groups = /* @__PURE__ */ new Map();
    for (const kf of clip.keyframes) {
      const existing = groups.get(kf.property) || [];
      existing.push(kf);
      groups.set(kf.property, existing);
    }
    return Array.from(groups.entries()).map(([property, keyframes]) => ({
      property,
      keyframes: keyframes.sort((a, b) => a.time - b.time),
      color: PROPERTY_COLORS[property] || PROPERTY_COLORS.default,
      label: PROPERTY_LABELS[property] || property
    })).sort((a, b) => a.label.localeCompare(b.label));
  }, [clip.keyframes]);
  const handleKeyframeMove = reactExports.useCallback(
    (keyframeId, deltaPixels) => {
      const deltaTime = deltaPixels / pixelsPerSecond;
      const keyframe = clip.keyframes.find((kf) => kf.id === keyframeId);
      if (!keyframe) return;
      const newTime = Math.max(0, Math.min(clip.duration, keyframe.time + deltaTime));
      onKeyframeMove(keyframeId, newTime);
    },
    [clip.keyframes, clip.duration, pixelsPerSecond, onKeyframeMove]
  );
  if (propertyGroups.length === 0) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-8 flex items-center justify-center text-[9px] text-text-muted", children: "No keyframes" });
  }
  const PROPERTY_ROW_HEIGHT = 24;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "bg-background-tertiary/30 border-t border-border/30", children: propertyGroups.map((group) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative border-b border-border/20 last:border-b-0",
      style: { height: PROPERTY_ROW_HEIGHT },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute left-0 top-0 bottom-0 w-20 flex items-center px-2 bg-background-tertiary/50 border-r border-border/30 z-10", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "w-2 h-2 rounded-full mr-1.5 flex-shrink-0",
              style: { backgroundColor: group.color }
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] text-text-muted truncate", children: group.label })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-20 right-0 top-0 bottom-0", children: group.keyframes.map((keyframe, index) => {
          const nextKeyframe = group.keyframes[index + 1];
          const xPos = keyframe.time * pixelsPerSecond;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(React.Fragment, { children: [
            nextKeyframe && /* @__PURE__ */ jsxRuntimeExports.jsx(
              EasingCurve,
              {
                startX: xPos,
                endX: nextKeyframe.time * pixelsPerSecond,
                easing: keyframe.easing,
                color: group.color,
                height: PROPERTY_ROW_HEIGHT
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              KeyframeMarker,
              {
                keyframe,
                xPosition: xPos,
                color: group.color,
                isSelected: selectedKeyframeIds.includes(keyframe.id),
                onSelect: (addToSelection) => onKeyframeSelect(keyframe.id, addToSelection),
                onMove: (deltaPixels) => handleKeyframeMove(keyframe.id, deltaPixels),
                onDelete: () => onKeyframeDelete(keyframe.id)
              }
            )
          ] }, keyframe.id);
        }) })
      ]
    },
    group.property
  )) });
};

const BADGE_SIZE = 18;
const MENU_WIDTH = 200;
const TransitionHandle = ({
  handle,
  trackId,
  isSelected,
  onSelect
}) => {
  const { centerX, transition, clipA, clipB, edge } = handle;
  const [open, setOpen] = reactExports.useState(false);
  const [anchor, setAnchor] = reactExports.useState(null);
  const badgeRef = reactExports.useRef(null);
  const { addClipTransition, updateClipTransition, removeClipTransition } = useProjectStore();
  const bridge = getTransitionBridge();
  const types = bridge.getAvailableTransitionTypes();
  const openMenu = reactExports.useCallback(
    (e) => {
      e.stopPropagation();
      const rect = badgeRef.current?.getBoundingClientRect();
      if (!rect) return;
      const above = rect.top > 300;
      setAnchor({
        left: rect.left,
        top: above ? rect.top - 6 : rect.bottom + 6,
        above
      });
      setOpen(true);
      if (transition) onSelect(transition.id, trackId);
    },
    [transition, onSelect, trackId]
  );
  const applyType = reactExports.useCallback(
    async (type) => {
      setOpen(false);
      if (transition) {
        await updateClipTransition(transition.id, { type });
        toast.success("Transition updated", type);
        return;
      }
      if (!bridge.isInitialized()) {
        toast.error("Transition engine not ready", "Try again in a moment.");
        return;
      }
      const params = bridge.getDefaultParams(type);
      const result = clipB ? bridge.createTransition(clipA, clipB, type, 1, params) : bridge.createClipEdgeTransition(clipA, edge ?? "out", type, 1, params);
      if (result.success && result.transitionId) {
        const created = bridge.getTransition(result.transitionId);
        if (created) {
          await addClipTransition(created);
          toast.success("Transition added", `${type} · 1.0s`);
          return;
        }
      }
      toast.error(
        "Transition failed",
        result.error || "Could not create transition"
      );
    },
    [
      transition,
      clipA,
      clipB,
      edge,
      addClipTransition,
      updateClipTransition,
      bridge
    ]
  );
  const handleRemove = reactExports.useCallback(async () => {
    setOpen(false);
    if (!transition) return;
    await removeClipTransition(transition.id);
    toast.success("Transition removed", "Hard cut restored");
  }, [transition, removeClipTransition]);
  const label = transition ? `${transition.type} · ${transition.duration.toFixed(1)}s` : edge === "in" ? "Add intro transition" : edge === "out" ? "Add outro transition" : "Add transition";
  const ariaLabel = edge ? `Edit ${edge === "in" ? "intro" : "outro"} transition: ${label}` : `Edit transition between clips: ${label}`;
  const isActive = Boolean(transition) || isSelected || open;
  const menu = open && anchor ? reactDomExports.createPortal(
    /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "fixed inset-0 z-[9998]",
          onMouseDown: (e) => {
            e.stopPropagation();
            setOpen(false);
          }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          role: "menu",
          className: "fixed z-[9999] rounded-lg border border-border bg-bg-1 shadow-lg overflow-hidden",
          style: {
            left: anchor.left,
            width: MENU_WIDTH,
            ...anchor.above ? { bottom: window.innerHeight - anchor.top } : { top: anchor.top }
          },
          onMouseDown: (e) => e.stopPropagation(),
          children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "py-1 max-h-72 overflow-y-auto", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-3 py-1.5 text-[11px] font-semibold text-fg-muted uppercase tracking-wide", children: "Transition" }),
            transition && /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                type: "button",
                onClick: handleRemove,
                className: "w-full flex items-center px-3 py-2 text-[12px] font-medium text-destructive hover:bg-hover transition-colors text-left",
                children: "Remove transition"
              }
            ),
            types.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: () => applyType(t.type),
                className: `w-full flex flex-col px-3 py-1.5 hover:bg-hover transition-colors text-left ${transition?.type === t.type ? "bg-selected" : ""}`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: `text-[12px] font-medium ${transition?.type === t.type ? "text-accent" : "text-fg"}`,
                      children: t.name
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-fg-muted leading-tight", children: t.description })
                ]
              },
              t.type
            ))
          ] })
        }
      )
    ] }),
    document.body
  ) : null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "absolute top-0 bottom-0 z-30 flex items-center pointer-events-none",
      style: { left: centerX },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            ref: badgeRef,
            type: "button",
            title: label,
            "aria-label": ariaLabel,
            "data-transition-id": transition?.id,
            onMouseDown: (e) => e.stopPropagation(),
            onClick: openMenu,
            className: `pointer-events-auto flex items-center justify-center rounded-[5px] shadow-sm transition-all ${isActive ? "ring-2 ring-accent" : ""}`,
            style: {
              width: BADGE_SIZE,
              height: BADGE_SIZE,
              marginLeft: -9,
              background: "rgba(255,255,255,0.85)"
            },
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "9", height: "9", viewBox: "0 0 24 24", fill: "#3a3a3c", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "6", y: "5", width: "4", height: "14" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "5", width: "4", height: "14" })
            ] })
          }
        ),
        menu
      ]
    }
  );
};

const MIN_FRAMES = 1;
const AdjustmentLayerTimelineItem = ({
  layer,
  pixelsPerSecond,
  frameRate,
  onSelectOwner
}) => {
  const [gesture, setGesture] = reactExports.useState(null);
  const startRef = reactExports.useRef({ x: 0, startTime: 0, duration: 0 });
  const commitTiming = reactExports.useCallback((startTime, duration) => {
    const project = useProjectStore.getState().project;
    const layers = (project.adjustmentLayers ?? []).map(
      (candidate) => candidate.id === layer.id ? { ...candidate, startTime, duration } : candidate
    );
    void useProjectStore.getState().executeAction({
      type: "adjustment/setAll",
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      params: { layers }
    });
  }, [layer.id]);
  const startGesture = (event, kind) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    onSelectOwner();
    startRef.current = { x: event.clientX, startTime: layer.startTime, duration: layer.duration };
    useProjectStore.getState().beginHistoryGroup(
      kind === "move" ? "Move adjustment layer" : "Trim adjustment layer"
    );
    setGesture(kind);
  };
  reactExports.useEffect(() => {
    if (!gesture) return;
    const frameDuration = 1 / Math.max(1, frameRate);
    const snap = (value) => Math.round(value / frameDuration) * frameDuration;
    const handleMove = (event) => {
      const delta = snap((event.clientX - startRef.current.x) / pixelsPerSecond);
      if (gesture === "move") {
        commitTiming(Math.max(0, startRef.current.startTime + delta), startRef.current.duration);
      } else if (gesture === "left") {
        const end = startRef.current.startTime + startRef.current.duration;
        const nextStart = Math.min(
          end - frameDuration * MIN_FRAMES,
          Math.max(0, startRef.current.startTime + delta)
        );
        commitTiming(nextStart, end - nextStart);
      } else {
        commitTiming(
          startRef.current.startTime,
          Math.max(frameDuration * MIN_FRAMES, startRef.current.duration + delta)
        );
      }
    };
    const handleUp = () => {
      setGesture(null);
      useProjectStore.getState().endHistoryGroup();
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.body.style.cursor = gesture === "move" ? "grabbing" : "ew-resize";
    document.body.style.userSelect = "none";
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };
  }, [commitTiming, frameRate, gesture, pixelsPerSecond]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-testid": "adjustment-layer-timeline-item",
      "aria-label": `${layer.name}, adjustment layer`,
      className: `absolute top-1 z-20 flex h-5 min-w-[12px] items-center overflow-hidden rounded border text-[9px] font-semibold shadow-sm ${layer.enabled ? "border-violet-300/70 bg-violet-500/85 text-white" : "border-violet-400/30 bg-violet-500/30 text-violet-100/60"} ${gesture === "move" ? "cursor-grabbing" : "cursor-grab"}`,
      style: {
        left: layer.startTime * pixelsPerSecond,
        width: Math.max(12, layer.duration * pixelsPerSecond)
      },
      onMouseDown: (event) => startGesture(event, "move"),
      onClick: (event) => event.stopPropagation(),
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            "aria-label": `Trim start of ${layer.name}`,
            className: "h-full w-1.5 shrink-0 cursor-ew-resize bg-white/20 hover:bg-white/50",
            onMouseDown: (event) => startGesture(event, "left")
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 10, className: "ml-1 shrink-0", "aria-hidden": true }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "truncate px-1", children: [
          "FX · ",
          layer.name
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            "aria-label": `Trim end of ${layer.name}`,
            className: "ml-auto h-full w-1.5 shrink-0 cursor-ew-resize bg-white/20 hover:bg-white/50",
            onMouseDown: (event) => startGesture(event, "right")
          }
        )
      ]
    }
  );
};

const TRANSITION_ADJACENCY_TOLERANCE = 0.05;
function resolveTransitionHandles(track, pixelsPerSecond) {
  const sorted = [...track.clips].sort(
    (a, b) => a.startTime - b.startTime || a.id.localeCompare(b.id)
  );
  const handles = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const clipA = sorted[i];
    const clipB = sorted[i + 1];
    const gap = Math.abs(clipB.startTime - (clipA.startTime + clipA.duration));
    if (gap > TRANSITION_ADJACENCY_TOLERANCE) continue;
    const transition = track.transitions.find(
      (t) => t.clipAId === clipA.id && t.clipBId === clipB.id
    );
    handles.push({
      clipA,
      clipB,
      transition,
      centerX: clipB.startTime * pixelsPerSecond
    });
  }
  for (const transition of track.transitions) {
    if (transition.clipBId) continue;
    const clip = sorted.find((candidate) => candidate.id === transition.clipAId);
    if (!clip) continue;
    const edge = transition.edge ?? "out";
    handles.push({
      clipA: clip,
      edge,
      transition,
      centerX: (edge === "in" ? clip.startTime : clip.startTime + clip.duration) * pixelsPerSecond
    });
  }
  return handles.sort((a, b) => a.centerX - b.centerX);
}

const TrackLane = ({
  track,
  allTracks,
  pixelsPerSecond,
  selectedClipIds,
  textClips,
  shapeClips,
  trackHeights,
  timelineRef,
  onSelectClip,
  onDropMedia,
  onMoveClip,
  onMoveTextClip,
  onSnapIndicator,
  onTrimClip,
  onTrimTextClip,
  onTrimShapeClip,
  scrollX,
  trackHeight,
  onResizeTrack,
  onKeyframeSelect,
  onKeyframeMove,
  onKeyframeDelete,
  selectedKeyframeIds = [],
  onSelectTransition,
  selectedTransitionId = null
}) => {
  const { isTrackExpanded, playheadPosition } = useTimelineStore();
  const isExpanded = isTrackExpanded(track.id);
  const { snapSettings } = useUIStore();
  const [isDragOver, setIsDragOver] = reactExports.useState(false);
  const [isResizing, setIsResizing] = reactExports.useState(false);
  const laneRef = reactExports.useRef(null);
  const resizeStartY = reactExports.useRef(0);
  const resizeStartHeight = reactExports.useRef(0);
  const adjustmentLayers = useProjectStore(
    (state) => (state.project.adjustmentLayers ?? []).filter((layer) => layer.trackId === track.id)
  );
  const frameRate = useProjectStore((state) => state.project.settings.frameRate);
  const clipsWithKeyframes = reactExports.useMemo(() => {
    return track.clips.filter((clip) => clip.keyframes && clip.keyframes.length > 0);
  }, [track.clips]);
  const transitionHandles = reactExports.useMemo(
    () => resolveTransitionHandles(track, pixelsPerSecond),
    [track, pixelsPerSecond]
  );
  const handleDragOver = reactExports.useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    setIsDragOver(true);
  }, []);
  const handleDragLeave = reactExports.useCallback(() => {
    setIsDragOver(false);
  }, []);
  const handleDrop = reactExports.useCallback(
    async (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const rect = laneRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = e.clientX - rect.left + scrollX;
        const rawTime = Math.max(0, x / pixelsPerSecond);
        const snapResult = calculateSnap(
          rawTime,
          "",
          allTracks,
          playheadPosition,
          snapSettings,
          pixelsPerSecond
        );
        const { importMedia, addClip } = useProjectStore.getState();
        for (const file of Array.from(e.dataTransfer.files)) {
          try {
            const beforeIds = new Set(
              useProjectStore.getState().project.mediaLibrary.items.map((i) => i.id)
            );
            const result = await importMedia(file);
            if (result.success) {
              const newItem = useProjectStore.getState().project.mediaLibrary.items.find((i) => !beforeIds.has(i.id));
              if (newItem) {
                await addClip(track.id, newItem.id, snapResult.time);
                toast.success(`Added to ${track.name}`, file.name);
              }
            }
          } catch (err) {
            console.error("[TrackLane] External file drop failed:", err);
          }
        }
        return;
      }
      try {
        const rawData = e.dataTransfer.getData("application/json");
        if (!rawData) return;
        const data = JSON.parse(rawData);
        if (!data || typeof data !== "object" || typeof data.mediaId !== "string" || !data.mediaId.trim()) {
          return;
        }
        const rect = laneRef.current?.getBoundingClientRect();
        if (rect) {
          const x = e.clientX - rect.left + scrollX;
          const rawTime = Math.max(0, x / pixelsPerSecond);
          const snapResult = calculateSnap(
            rawTime,
            "",
            allTracks,
            playheadPosition,
            snapSettings,
            pixelsPerSecond
          );
          onDropMedia(track.id, data.mediaId, snapResult.time);
        }
      } catch {
      }
    },
    [track.id, track.name, pixelsPerSecond, scrollX, onDropMedia]
  );
  const handleResizeStart = reactExports.useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsResizing(true);
      resizeStartY.current = e.clientY;
      resizeStartHeight.current = trackHeight;
      document.body.style.cursor = "row-resize";
      document.body.style.userSelect = "none";
    },
    [trackHeight]
  );
  reactExports.useEffect(() => {
    if (!isResizing) return;
    const handleMouseMove = (e) => {
      const deltaY = e.clientY - resizeStartY.current;
      const newHeight = resizeStartHeight.current + deltaY;
      onResizeTrack(track.id, newHeight);
    };
    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, track.id, onResizeTrack]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        ref: laneRef,
        style: { height: trackHeight },
        className: `border-b border-border/50 relative transition-colors ${isDragOver ? "bg-primary/10 border-primary/30" : "bg-background-secondary/20"}`,
        onDragOver: handleDragOver,
        onDragLeave: handleDragLeave,
        onDrop: handleDrop,
        children: [
          track.clips.filter((clip) => !textClips.some((tc) => tc.id === clip.id)).filter((clip) => !shapeClips.some((sc) => sc.id === clip.id)).map((clip) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            ClipComponent,
            {
              clip,
              track,
              allTracks,
              pixelsPerSecond,
              isSelected: selectedClipIds.includes(clip.id),
              trackHeights,
              timelineRef,
              onSelect: onSelectClip,
              onMoveClip,
              onSnapIndicator,
              onTrimClip
            },
            clip.id
          )),
          textClips.map((textClip) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            TextClipComponent,
            {
              textClip,
              pixelsPerSecond,
              isSelected: selectedClipIds.includes(textClip.id),
              onSelect: onSelectClip,
              onTrim: onTrimTextClip,
              onMoveClip: onMoveTextClip
            },
            textClip.id
          )),
          shapeClips.map((shapeClip) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            ShapeClipComponent,
            {
              shapeClip,
              pixelsPerSecond,
              isSelected: selectedClipIds.includes(shapeClip.id),
              onSelect: onSelectClip,
              onTrim: onTrimShapeClip,
              onMoveClip
            },
            shapeClip.id
          )),
          adjustmentLayers.map((layer) => {
            const ownerClip = track.clips.find(
              (clip) => layer.startTime < clip.startTime + clip.duration && layer.startTime + layer.duration > clip.startTime
            ) ?? track.clips[0];
            return /* @__PURE__ */ jsxRuntimeExports.jsx(
              AdjustmentLayerTimelineItem,
              {
                layer,
                pixelsPerSecond,
                frameRate,
                onSelectOwner: () => ownerClip && onSelectClip(ownerClip.id, false)
              },
              layer.id
            );
          }),
          track.type === "video" && transitionHandles.map((handle) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            TransitionHandle,
            {
              handle,
              trackId: track.id,
              isSelected: handle.transition ? selectedTransitionId === handle.transition.id : false,
              onSelect: onSelectTransition
            },
            handle.clipB ? `${handle.clipA.id}-${handle.clipB.id}` : `${handle.clipA.id}-${handle.edge ?? "out"}`
          )),
          isDragOver && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 border-2 border-dashed border-primary/50 rounded pointer-events-none flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-primary bg-background/80 px-2 py-1 rounded", children: "Drop to add clip" }) })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: `absolute bottom-0 left-0 right-0 h-1 cursor-row-resize hover:bg-primary/50 transition-colors z-10 ${isResizing ? "bg-primary" : ""}`,
        onMouseDown: handleResizeStart
      }
    ),
    isExpanded && clipsWithKeyframes.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-0 right-0", style: { top: trackHeight }, children: clipsWithKeyframes.map((clip) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "relative",
        style: { left: clip.startTime * pixelsPerSecond },
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          KeyframeTrack,
          {
            clip,
            pixelsPerSecond,
            onKeyframeSelect: onKeyframeSelect ?? (() => {
            }),
            onKeyframeMove: onKeyframeMove ?? (() => {
            }),
            onKeyframeDelete: onKeyframeDelete ?? (() => {
            }),
            selectedKeyframeIds
          }
        )
      },
      `keyframes-${clip.id}`
    )) })
  ] });
};

const BeatMarkerOverlay = ({
  pixelsPerSecond,
  scrollX,
  viewportWidth,
  totalHeight
}) => {
  const [beatState, setBeatState] = reactExports.useState(
    () => getBeatSyncBridge().getState()
  );
  reactExports.useEffect(() => {
    const bridge = getBeatSyncBridge();
    const unsubscribe = bridge.subscribe(setBeatState);
    return unsubscribe;
  }, []);
  const visibleMarkers = reactExports.useMemo(() => {
    if (beatState.beatMarkers.length === 0) return [];
    const startTime = scrollX / pixelsPerSecond;
    const endTime = (scrollX + viewportWidth) / pixelsPerSecond;
    const buffer = 1;
    return beatState.beatMarkers.filter(
      (marker) => marker.time >= startTime - buffer && marker.time <= endTime + buffer
    );
  }, [beatState.beatMarkers, scrollX, viewportWidth, pixelsPerSecond]);
  if (visibleMarkers.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 pointer-events-none z-5", children: visibleMarkers.map((marker) => {
    const xPos = marker.time * pixelsPerSecond;
    const isDownbeat = marker.isDownbeat;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "absolute top-0",
        style: {
          left: `${xPos}px`,
          height: `${totalHeight}px`
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: `h-full transition-opacity ${isDownbeat ? "w-[2px] bg-orange-500/60" : "w-px bg-orange-400/30"}`
            }
          ),
          isDownbeat && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "absolute -top-0.5 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-orange-500",
              title: `Beat ${marker.index + 1}`
            }
          )
        ]
      },
      `beat-${marker.index}`
    );
  }) });
};

const MarkerIndicator = ({
  marker,
  pixelsPerSecond,
  scrollX,
  onSeek,
  onRemove,
  onUpdate
}) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isEditing, setIsEditing] = React.useState(false);
  const [editedLabel, setEditedLabel] = React.useState(marker.label);
  const x = marker.time * pixelsPerSecond - scrollX;
  const handleClick = (e) => {
    e.stopPropagation();
    if (onSeek) {
      onSeek(marker.time);
    }
  };
  const handleDoubleClick = (e) => {
    e.stopPropagation();
    setIsEditing(true);
  };
  const handleRemove = (e) => {
    e.stopPropagation();
    if (onRemove) {
      onRemove(marker.id);
    }
  };
  const handleLabelChange = (e) => {
    if (e.key === "Enter") {
      if (onUpdate && editedLabel.trim()) {
        onUpdate(marker.id, { label: editedLabel.trim() });
      }
      setIsEditing(false);
    } else if (e.key === "Escape") {
      setEditedLabel(marker.label);
      setIsEditing(false);
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "absolute top-0 bottom-0 flex flex-col items-center cursor-pointer z-20",
      style: { left: `${x}px` },
      onMouseEnter: () => setIsHovered(true),
      onMouseLeave: () => setIsHovered(false),
      onClick: handleClick,
      onDoubleClick: handleDoubleClick,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "w-0.5 h-full transition-opacity",
            style: {
              backgroundColor: marker.color,
              opacity: isHovered ? 1 : 0.6
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "absolute top-1 flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium whitespace-nowrap transition-all shadow-lg",
            style: {
              backgroundColor: marker.color,
              color: "#fff",
              transform: isHovered ? "scale(1.05)" : "scale(1)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Flag, { size: 10 }),
              isEditing ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                ToolcraftTextInputControl,
                {
                  label: "Marker label",
                  isLabelHidden: true,
                  size: "sm",
                  width: 92,
                  value: editedLabel,
                  onChange: setEditedLabel,
                  onKeyDown: handleLabelChange,
                  onBlur: () => {
                    setEditedLabel(marker.label);
                    setIsEditing(false);
                  },
                  hasAutoFocus: true,
                  onClick: (e) => e.stopPropagation()
                }
              ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: marker.label }),
              isHovered && onRemove && /* @__PURE__ */ jsxRuntimeExports.jsx(
                ToolcraftIconButton,
                {
                  label: "Remove marker",
                  icon: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 10, "aria-hidden": true }),
                  size: "sm",
                  variant: "ghost",
                  onClick: handleRemove,
                  className: "ml-1"
                }
              )
            ]
          }
        )
      ]
    }
  );
};

function filterTrackLayerEntries(tracks, query, typeFilter) {
  const normalized = query.trim().toLowerCase();
  return tracks.flatMap((track, index) => {
    if (typeFilter !== "all" && track.type !== typeFilter) return [];
    const searchable = `${track.name} ${track.type}`.toLowerCase();
    return !normalized || searchable.includes(normalized) ? [{ track, index }] : [];
  });
}

const DEFAULT_EDGE_ZONE = 72;
const DEFAULT_MIN_SPEED = 2;
const DEFAULT_MAX_SPEED = 18;
function getTrackDragAutoScrollDelta(pointerY, viewportTop, viewportBottom, scrollTop, maxScrollTop, options = {}) {
  const edgeZone = options.edgeZone ?? DEFAULT_EDGE_ZONE;
  const minSpeed = options.minSpeed ?? DEFAULT_MIN_SPEED;
  const maxSpeed = options.maxSpeed ?? DEFAULT_MAX_SPEED;
  if (edgeZone <= 0 || viewportBottom <= viewportTop) return 0;
  const speedForDepth = (depth) => {
    const progress = Math.max(0, Math.min(1, depth / edgeZone));
    return minSpeed + (maxSpeed - minSpeed) * progress * progress;
  };
  const topBoundary = viewportTop + edgeZone;
  if (pointerY < topBoundary && scrollTop > 0) {
    return -speedForDepth(topBoundary - pointerY);
  }
  const bottomBoundary = viewportBottom - edgeZone;
  if (pointerY > bottomBoundary && scrollTop < maxScrollTop) {
    return speedForDepth(pointerY - bottomBoundary);
  }
  return 0;
}

const CaptionBatchSelectButton = () => {
  const project = useProjectStore((state) => state.project);
  const selectMultiple = useUIStore((state) => state.selectMultiple);
  const captionSelection = reactExports.useMemo(() => {
    const captionTrack = project.timeline.tracks.find(
      (track) => track.type === "text" && track.name.trim().toLowerCase() === "captions"
    );
    return captionTrack ? getTimelineTrackSelection(project, captionTrack.id) : [];
  }, [project]);
  if (captionSelection.length < 2) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    ToolcraftButton,
    {
      label: `Select all captions (${captionSelection.length})`,
      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ListChecks, { size: 14, "aria-hidden": true }),
      size: "sm",
      variant: "secondary",
      onClick: () => selectMultiple(captionSelection),
      className: "whitespace-nowrap"
    }
  );
};

const TRACK_LAYER_FILTERS = [
  { id: "all", label: "All" },
  { id: "video", label: "Video" },
  { id: "image", label: "Image" },
  { id: "audio", label: "Audio" },
  { id: "text", label: "Text" },
  { id: "graphics", label: "Graphics" }
];
const ADD_TRACK_ROW_HEIGHT = 36;
const TIMELINE_SCROLLBAR_SIZE = 10;
const Timeline = () => {
  const containerRef = reactExports.useRef(null);
  const tracksRef = reactExports.useRef(null);
  const trackHeadersRef = reactExports.useRef(null);
  const suppressNextBackgroundClickRef = reactExports.useRef(false);
  const trackDragPointerYRef = reactExports.useRef(null);
  const trackDragAutoScrollFrameRef = reactExports.useRef(null);
  const {
    project,
    undo,
    redo,
    canUndo,
    canRedo,
    addTrack,
    duplicateTrack,
    reorderTrack,
    removeMarker,
    updateMarker,
    updateClipKeyframes,
    rippleDeleteClip,
    hideTrack,
    lockTrack,
    muteTrack,
    soloTrack,
    renameTrack,
    removeTrack
  } = useProjectStore();
  const tracks = project.timeline.tracks;
  const [draggedTrackId, setDraggedTrackId] = React.useState(
    null
  );
  const stopTrackDrag = reactExports.useCallback(() => {
    if (trackDragAutoScrollFrameRef.current !== null) {
      cancelAnimationFrame(trackDragAutoScrollFrameRef.current);
      trackDragAutoScrollFrameRef.current = null;
    }
    trackDragPointerYRef.current = null;
    setDraggedTrackId(null);
  }, []);
  const startTrackDragAutoScroll = reactExports.useCallback(() => {
    if (trackDragAutoScrollFrameRef.current !== null) {
      cancelAnimationFrame(trackDragAutoScrollFrameRef.current);
    }
    const scrollFrame = () => {
      const viewport = tracksRef.current;
      const pointerY = trackDragPointerYRef.current;
      if (viewport && pointerY !== null) {
        const rect = viewport.getBoundingClientRect();
        const maxScrollTop = Math.max(
          0,
          viewport.scrollHeight - viewport.clientHeight
        );
        const delta = getTrackDragAutoScrollDelta(
          pointerY,
          rect.top,
          rect.bottom,
          viewport.scrollTop,
          maxScrollTop
        );
        if (delta !== 0) {
          viewport.scrollTop = Math.max(
            0,
            Math.min(maxScrollTop, viewport.scrollTop + delta)
          );
        }
      }
      trackDragAutoScrollFrameRef.current = requestAnimationFrame(scrollFrame);
    };
    trackDragAutoScrollFrameRef.current = requestAnimationFrame(scrollFrame);
  }, []);
  reactExports.useEffect(
    () => () => {
      if (trackDragAutoScrollFrameRef.current !== null) {
        cancelAnimationFrame(trackDragAutoScrollFrameRef.current);
      }
    },
    []
  );
  reactExports.useEffect(() => {
    if (!draggedTrackId) return;
    const trackPointerAcrossEditor = (event) => {
      trackDragPointerYRef.current = event.clientY;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    };
    window.addEventListener("dragover", trackPointerAcrossEditor, true);
    return () => {
      window.removeEventListener("dragover", trackPointerAcrossEditor, true);
    };
  }, [draggedTrackId]);
  const {
    playheadPosition,
    playbackState,
    pixelsPerSecond,
    scrollX,
    scrollY,
    viewportWidth,
    setScrollX,
    setScrollY,
    setViewportDimensions,
    zoomIn,
    zoomOut,
    setZoom,
    trackHeight,
    setTrackHeight,
    setTrackHeightById,
    getTrackHeight
  } = useTimelineStore();
  const [showLayersPanel, setShowLayersPanel] = reactExports.useState(false);
  const [trackLayerQuery, setTrackLayerQuery] = reactExports.useState("");
  const [trackLayerFilter, setTrackLayerFilter] = reactExports.useState("all");
  const [renamingTrackId, setRenamingTrackId] = reactExports.useState(null);
  const [trackNameDraft, setTrackNameDraft] = reactExports.useState("");
  const [pendingTrackDeleteId, setPendingTrackDeleteId] = reactExports.useState(
    null
  );
  const startTrackRename = reactExports.useCallback((trackId, name) => {
    setRenamingTrackId(trackId);
    setTrackNameDraft(name);
  }, []);
  const finishTrackRename = reactExports.useCallback(
    (commit) => {
      if (commit && renamingTrackId && trackNameDraft.trim()) {
        void renameTrack(renamingTrackId, trackNameDraft.trim());
      }
      setRenamingTrackId(null);
      setTrackNameDraft("");
    },
    [renameTrack, renamingTrackId, trackNameDraft]
  );
  const pendingTrackDelete = tracks.find(
    (track) => track.id === pendingTrackDeleteId
  );
  const filteredTrackEntries = reactExports.useMemo(
    () => filterTrackLayerEntries(tracks, trackLayerQuery, trackLayerFilter),
    [trackLayerFilter, trackLayerQuery, tracks]
  );
  const {
    select,
    selectMultiple,
    clearSelection,
    getSelectedClipIds,
    selectedItems,
    snapSettings,
    toggleSnap,
    timelineMaximized,
    toggleTimelineMaximized
  } = useUIStore();
  const selectedClipIds = getSelectedClipIds();
  const splittableSelectedClipIds = reactExports.useMemo(
    () => getSplittableTimelineItemIds(project, selectedClipIds, playheadPosition),
    [playheadPosition, project, selectedClipIds]
  );
  const selectedMediaClipIds = reactExports.useMemo(
    () => selectedClipIds.filter(
      (clipId) => tracks.some((track) => track.clips.some((clip) => clip.id === clipId))
    ),
    [selectedClipIds, tracks]
  );
  const canRippleDelete = selectedMediaClipIds.length > 0 && selectedMediaClipIds.length === selectedClipIds.length;
  const { getTitleEngine, getGraphicsEngine } = useEngineStore();
  const titleEngine = getTitleEngine();
  const allTextClips = reactExports.useMemo(() => {
    return titleEngine?.getAllTextClips() ?? [];
  }, [titleEngine, project.modifiedAt]);
  const getTextClipsForTrack = reactExports.useCallback(
    (trackId) => {
      return allTextClips.filter((tc) => tc.trackId === trackId);
    },
    [allTextClips]
  );
  const graphicsEngine = getGraphicsEngine();
  const allShapeClips = reactExports.useMemo(() => {
    const shapes = graphicsEngine?.getAllShapeClips() ?? [];
    const svgs = graphicsEngine?.getAllSVGClips() ?? [];
    const stickers = graphicsEngine?.getAllStickerClips() ?? [];
    return [...shapes, ...svgs, ...stickers];
  }, [graphicsEngine, project.modifiedAt]);
  const getShapeClipsForTrack = reactExports.useCallback(
    (trackId) => {
      return allShapeClips.filter((sc) => sc.trackId === trackId);
    },
    [allShapeClips]
  );
  const [isBoxSelecting, setIsBoxSelecting] = React.useState(false);
  const [selectionBox, setSelectionBox] = React.useState(null);
  const timelineDuration = reactExports.useMemo(() => {
    let maxEnd = 0;
    for (const track of tracks) {
      for (const clip of track.clips) {
        const end = clip.startTime + clip.duration;
        if (end > maxEnd) maxEnd = end;
      }
    }
    for (const clip of [...allTextClips, ...allShapeClips]) {
      maxEnd = Math.max(maxEnd, clip.startTime + clip.duration);
    }
    return Math.max(maxEnd, 60);
  }, [tracks, allTextClips, allShapeClips]);
  const playheadSnapPoints = reactExports.useMemo(() => {
    const points = /* @__PURE__ */ new Set();
    for (const track of tracks) {
      for (const clip of track.clips) {
        points.add(clip.startTime);
        points.add(clip.startTime + clip.duration);
      }
    }
    for (const clip of [...allTextClips, ...allShapeClips]) {
      points.add(clip.startTime);
      points.add(clip.startTime + clip.duration);
    }
    return Array.from(points).sort((a, b) => a - b);
  }, [tracks, allTextClips, allShapeClips]);
  const totalTracksHeight = reactExports.useMemo(() => {
    let height = 0;
    for (const track of tracks) {
      height += getTrackHeight(track.id, track.type);
    }
    return height;
  }, [tracks, getTrackHeight]);
  const trackHeightsMap = reactExports.useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    for (const track of tracks) {
      map.set(track.id, getTrackHeight(track.id, track.type));
    }
    return map;
  }, [tracks, getTrackHeight]);
  reactExports.useEffect(() => {
    const el = tracksRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const rect = el.getBoundingClientRect();
        const pointerX = e.clientX - rect.left;
        const { pixelsPerSecond: pps, setZoom: applyZoom } = useTimelineStore.getState();
        const timeAtCursor = (pointerX + el.scrollLeft) / pps;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const next = Math.max(
          ZOOM_PRESETS.MIN,
          Math.min(ZOOM_PRESETS.MAX, pps * factor)
        );
        if (next === pps) return;
        applyZoom(next);
        requestAnimationFrame(() => {
          el.scrollLeft = Math.max(0, timeAtCursor * next - pointerX);
        });
      } else if (e.shiftKey && e.deltaY !== 0) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const handleTrackDragStart = reactExports.useCallback(
    (e, trackId) => {
      e.dataTransfer.setData("trackId", trackId);
      e.dataTransfer.effectAllowed = "move";
      trackDragPointerYRef.current = e.clientY;
      setDraggedTrackId(trackId);
      startTrackDragAutoScroll();
    },
    [startTrackDragAutoScroll]
  );
  const handleTrackDragOver = reactExports.useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    trackDragPointerYRef.current = e.clientY;
  }, []);
  const handleTrackDrop = reactExports.useCallback(
    async (e, targetTrackId) => {
      e.preventDefault();
      const sourceTrackId = e.dataTransfer.getData("trackId");
      stopTrackDrag();
      if (sourceTrackId && sourceTrackId !== targetTrackId) {
        const targetIndex = tracks.findIndex((t) => t.id === targetTrackId);
        if (targetIndex !== -1) {
          await reorderTrack(sourceTrackId, targetIndex);
        }
      }
    },
    [tracks, reorderTrack, stopTrackDrag]
  );
  reactExports.useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportDimensions(
          entry.contentRect.width,
          entry.contentRect.height
        );
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [setViewportDimensions]);
  reactExports.useEffect(() => {
    if (playbackState !== "playing") return;
    const el = tracksRef.current;
    if (!el) return;
    const playheadPixels = playheadPosition * pixelsPerSecond;
    const leftMargin = Math.min(Math.max(viewportWidth * 0.12, 60), 220);
    const followThreshold = scrollX + viewportWidth - leftMargin;
    if (playheadPixels > followThreshold || playheadPixels < scrollX) {
      el.scrollLeft = Math.max(0, playheadPixels - leftMargin);
    }
  }, [playheadPosition, playbackState, pixelsPerSecond, scrollX, viewportWidth]);
  const handleSelectClip = reactExports.useCallback(
    (clipId, addToSelection) => {
      const isTextClip = allTextClips.some((tc) => tc.id === clipId);
      if (isTextClip) {
        const textClip = allTextClips.find((tc) => tc.id === clipId);
        select(
          { type: "text-clip", id: clipId, trackId: textClip?.trackId },
          addToSelection
        );
        return;
      }
      const isShapeClip = allShapeClips.some((sc) => sc.id === clipId);
      if (isShapeClip) {
        const shapeClip = allShapeClips.find((sc) => sc.id === clipId);
        select(
          { type: "shape-clip", id: clipId, trackId: shapeClip?.trackId },
          addToSelection
        );
        return;
      }
      let trackId;
      for (const track of tracks) {
        if (track.clips.some((c) => c.id === clipId)) {
          trackId = track.id;
          break;
        }
      }
      select({ type: "clip", id: clipId, trackId }, addToSelection);
    },
    [tracks, select, allTextClips, allShapeClips]
  );
  const handleSelectTransition = reactExports.useCallback(
    (transitionId, trackId) => {
      select({ type: "transition", id: transitionId, trackId });
    },
    [select]
  );
  const selectedTransitionId = selectedItems.find((item) => item.type === "transition")?.id ?? null;
  const [selectedKeyframeIds, setSelectedKeyframeIds] = reactExports.useState([]);
  const handleKeyframeSelect = reactExports.useCallback(
    (keyframeId, addToSelection) => {
      if (addToSelection) {
        setSelectedKeyframeIds(
          (prev) => prev.includes(keyframeId) ? prev.filter((id) => id !== keyframeId) : [...prev, keyframeId]
        );
      } else {
        setSelectedKeyframeIds([keyframeId]);
      }
    },
    []
  );
  const handleKeyframeMove = reactExports.useCallback(
    (keyframeId, newTime) => {
      for (const track of tracks) {
        for (const clip of track.clips) {
          const keyframe = clip.keyframes?.find((kf) => kf.id === keyframeId);
          if (keyframe) {
            const updatedKeyframes = clip.keyframes?.map(
              (kf) => kf.id === keyframeId ? { ...kf, time: Math.max(0, newTime) } : kf
            );
            if (updatedKeyframes) {
              updateClipKeyframes(clip.id, updatedKeyframes);
            }
            return;
          }
        }
      }
    },
    [tracks, updateClipKeyframes]
  );
  const handleKeyframeDelete = reactExports.useCallback(
    (keyframeId) => {
      for (const track of tracks) {
        for (const clip of track.clips) {
          const keyframe = clip.keyframes?.find((kf) => kf.id === keyframeId);
          if (keyframe) {
            const updatedKeyframes = clip.keyframes?.filter(
              (kf) => kf.id !== keyframeId
            );
            if (updatedKeyframes) {
              updateClipKeyframes(clip.id, updatedKeyframes);
            }
            setSelectedKeyframeIds(
              (prev) => prev.filter((id) => id !== keyframeId)
            );
            return;
          }
        }
      }
    },
    [tracks, updateClipKeyframes]
  );
  const handleSplit = reactExports.useCallback(async () => {
    const store = useProjectStore.getState();
    for (const clipId of splittableSelectedClipIds) {
      await splitTimelineItem(
        store,
        clipId,
        playheadPosition
      );
    }
  }, [playheadPosition, splittableSelectedClipIds]);
  const handleDelete = reactExports.useCallback(async () => {
    if (selectedClipIds.length === 0) return;
    const store = useProjectStore.getState();
    for (const id of selectedClipIds) {
      await deleteTimelineItem(store, id);
    }
    clearSelection();
  }, [selectedClipIds, clearSelection]);
  const handleDuplicate = reactExports.useCallback(async () => {
    if (selectedClipIds.length === 0) return;
    const store = useProjectStore.getState();
    for (const id of selectedClipIds) {
      await duplicateTimelineItem(store, id);
    }
  }, [selectedClipIds]);
  const handleRippleDelete = reactExports.useCallback(async () => {
    if (!canRippleDelete) return;
    for (const id of selectedMediaClipIds) {
      await rippleDeleteClip(id);
    }
    clearSelection();
  }, [canRippleDelete, clearSelection, rippleDeleteClip, selectedMediaClipIds]);
  const handleTrimToPlayhead = reactExports.useCallback(
    async (trimStart) => {
      const store = useProjectStore.getState();
      for (const id of splittableSelectedClipIds) {
        await trimTimelineItemToPlayhead(
          store,
          id,
          playheadPosition,
          trimStart
        );
      }
    },
    [playheadPosition, splittableSelectedClipIds]
  );
  const handleBackgroundClick = reactExports.useCallback(() => {
    if (suppressNextBackgroundClickRef.current) {
      suppressNextBackgroundClickRef.current = false;
      return;
    }
    clearSelection();
  }, [clearSelection]);
  const handleBoxSelectionStart = reactExports.useCallback(
    (e) => {
      if (e.button !== 0) return;
      if (e.target.closest(".clip-component")) return;
      const rect = tracksRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left + scrollX;
      const y = e.clientY - rect.top + scrollY;
      setIsBoxSelecting(true);
      setSelectionBox({
        startX: x,
        startY: y,
        currentX: x,
        currentY: y,
        additive: e.shiftKey || e.metaKey || e.ctrlKey
      });
    },
    [scrollX, scrollY]
  );
  const handleBoxSelectionMove = reactExports.useCallback(
    (e) => {
      if (!isBoxSelecting || !selectionBox) return;
      const rect = tracksRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left + scrollX;
      const y = e.clientY - rect.top + scrollY;
      setSelectionBox({
        ...selectionBox,
        currentX: x,
        currentY: y
      });
    },
    [isBoxSelecting, selectionBox, scrollX, scrollY]
  );
  const handleBoxSelectionEnd = reactExports.useCallback(() => {
    if (!isBoxSelecting || !selectionBox) {
      setIsBoxSelecting(false);
      setSelectionBox(null);
      return;
    }
    const minX = Math.min(selectionBox.startX, selectionBox.currentX);
    const maxX = Math.max(selectionBox.startX, selectionBox.currentX);
    const minTime = minX / pixelsPerSecond;
    const maxTime = maxX / pixelsPerSecond;
    const isMarqueeGesture = Math.abs(selectionBox.currentX - selectionBox.startX) > 3 || Math.abs(selectionBox.currentY - selectionBox.startY) > 3;
    if (isMarqueeGesture) {
      suppressNextBackgroundClickRef.current = true;
    }
    const marqueeItems = getTimelineMarqueeSelection(
      project,
      {
        minTime,
        maxTime,
        minY: Math.min(selectionBox.startY, selectionBox.currentY),
        maxY: Math.max(selectionBox.startY, selectionBox.currentY)
      },
      getTrackHeight
    );
    if (selectionBox.additive) {
      const merged = [...selectedItems];
      for (const item of marqueeItems) {
        if (!merged.some((selected) => selected.id === item.id)) {
          merged.push(item);
        }
      }
      selectMultiple(merged);
    } else if (marqueeItems.length > 0) {
      selectMultiple(marqueeItems);
    } else {
      clearSelection();
    }
    setIsBoxSelecting(false);
    setSelectionBox(null);
  }, [
    isBoxSelecting,
    selectionBox,
    pixelsPerSecond,
    project,
    getTrackHeight,
    selectMultiple,
    selectedItems,
    clearSelection
  ]);
  reactExports.useEffect(() => {
    if (!isBoxSelecting) return;
    const handleMouseUp = () => handleBoxSelectionEnd();
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [isBoxSelecting, handleBoxSelectionEnd]);
  const handleDropMedia = reactExports.useCallback(
    async (trackId, mediaId, startTime) => {
      const { addClip, addClipToNewTrack } = useProjectStore.getState();
      if (trackId) {
        await addClip(trackId, mediaId, startTime);
      } else {
        await addClipToNewTrack(mediaId, startTime);
      }
    },
    []
  );
  const { moveClip } = useProjectStore();
  const handleMoveClip = reactExports.useCallback(
    async (clipId, newStartTime, targetTrackId) => {
      const store = useProjectStore.getState();
      const isGraphic = Boolean(
        store.getShapeClip(clipId) || store.getSVGClip(clipId) || store.getStickerClip(clipId)
      );
      if (isGraphic) {
        store.updateOverlayClipTiming(clipId, {
          startTime: newStartTime
        });
      } else {
        const sourceClip = store.getClip(clipId);
        const result = await moveClip(clipId, newStartTime, targetTrackId);
        if (result.success && sourceClip) {
          moveLinkedCaptions(
            useProjectStore.getState(),
            sourceClip,
            newStartTime
          );
        }
      }
    },
    [moveClip]
  );
  const [snapIndicatorTime, setSnapIndicatorTime] = React.useState(null);
  const handleSnapIndicator = reactExports.useCallback((time) => {
    setSnapIndicatorTime(time);
  }, []);
  const handleTrimTextClip = reactExports.useCallback(
    (clipId, edge, newTime) => {
      const store = useProjectStore.getState();
      const textClip = store.getTextClip(clipId);
      if (!textClip) return;
      const newDuration = edge === "left" ? Math.max(0.1, textClip.startTime + textClip.duration - newTime) : Math.max(0.1, newTime - textClip.startTime);
      store.updateOverlayClipTiming(clipId, {
        ...edge === "left" ? { startTime: newTime } : {},
        duration: newDuration
      });
    },
    []
  );
  const handleMoveTextClip = reactExports.useCallback(
    (clipId, newStartTime) => {
      useProjectStore.getState().updateOverlayClipTiming(clipId, {
        startTime: Math.max(0, newStartTime)
      });
    },
    []
  );
  const handleTrimShapeClip = reactExports.useCallback(
    (clipId, edge, newTime) => {
      const store = useProjectStore.getState();
      const graphicClip = store.getShapeClip(clipId) || store.getSVGClip(clipId) || store.getStickerClip(clipId);
      if (!graphicClip) return;
      const newDuration = edge === "left" ? Math.max(
        0.1,
        graphicClip.startTime + graphicClip.duration - newTime
      ) : Math.max(0.1, newTime - graphicClip.startTime);
      store.updateOverlayClipTiming(clipId, {
        ...edge === "left" ? { startTime: newTime } : {},
        duration: newDuration
      });
    },
    []
  );
  const handleTrimClip = reactExports.useCallback(
    (clipId, edge, newTime) => {
      const clip = tracks.flatMap((t) => t.clips).find((c) => c.id === clipId);
      if (!clip) return;
      const oldDuration = clip.duration;
      const newDuration = edge === "left" ? Math.max(0.1, clip.startTime + clip.duration - newTime) : Math.max(0.1, newTime - clip.startTime);
      const updates = edge === "left" ? {
        startTime: newTime,
        duration: newDuration
      } : {
        duration: newDuration
      };
      const adjustedKeyframes = clip.keyframes.map((kf) => {
        if (kf.id.startsWith("kf-exit-")) {
          const relativeTime = kf.time - oldDuration;
          return { ...kf, time: newDuration + relativeTime };
        }
        return kf;
      });
      useProjectStore.setState((state) => ({
        project: {
          ...state.project,
          timeline: {
            ...state.project.timeline,
            tracks: state.project.timeline.tracks.map((track) => ({
              ...track,
              clips: track.clips.map(
                (c) => c.id === clipId ? { ...c, ...updates, keyframes: adjustedKeyframes } : c
              )
            }))
          },
          modifiedAt: Date.now()
        }
      }));
      const newStartTime = edge === "left" ? newTime : clip.startTime;
      trimLinkedCaptions(
        useProjectStore.getState(),
        clip,
        newStartTime,
        newStartTime + newDuration
      );
    },
    [tracks]
  );
  const visualOrderTracks = reactExports.useMemo(() => tracks, [tracks]);
  const addTrackItems = reactExports.useMemo(
    () => [
      {
        label: "Video Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Film, { size: 16, className: "text-clip-video", "aria-hidden": true }),
        onClick: () => addTrack("video")
      },
      {
        label: "Audio Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Music, { size: 16, className: "text-clip-audio", "aria-hidden": true }),
        onClick: () => addTrack("audio")
      },
      { type: "divider" },
      {
        label: "Image Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 16, className: "text-clip-music", "aria-hidden": true }),
        onClick: () => addTrack("image")
      },
      {
        label: "Text Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Type, { size: 16, className: "text-clip-text", "aria-hidden": true }),
        onClick: () => addTrack("text")
      },
      {
        label: "Graphics Track",
        icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shapes, { size: 16, className: "text-clip-music", "aria-hidden": true }),
        onClick: () => addTrack("graphics")
      }
    ],
    [addTrack]
  );
  const TLTool = ({
    onClick,
    disabled,
    active,
    title,
    children,
    extra
  }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      type: "button",
      "aria-label": title ?? "Timeline tool",
      onClick,
      disabled,
      "data-tip-bottom": title,
      className: `relative grid place-items-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${active ? "text-accent" : "text-fg-muted hover:text-fg-2"}`,
      children: [
        children,
        extra
      ]
    }
  );
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      "data-tour": "timeline",
      className: "h-full bg-tl-bg flex flex-col min-h-0 relative overflow-hidden",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center h-12 px-4 gap-4 bg-bg-1 border-b border-border shrink-0 relative z-50", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(TLTool, { onClick: undo, disabled: !canUndo(), title: "Undo (⌘Z)", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Undo2, { size: 16, "aria-hidden": true }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(TLTool, { onClick: redo, disabled: !canRedo(), title: "Redo (⇧⌘Z)", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Redo2, { size: 16, "aria-hidden": true }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-px h-[18px] bg-border" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: handleSplit,
              disabled: splittableSelectedClipIds.length === 0,
              title: "Split (S)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Scissors, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: () => handleTrimToPlayhead(true),
              disabled: splittableSelectedClipIds.length === 0,
              title: "Trim start to playhead (Q)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(CornerDownLeft, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: () => handleTrimToPlayhead(false),
              disabled: splittableSelectedClipIds.length === 0,
              title: "Trim end to playhead (W)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(CornerDownRight, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: handleDelete,
              disabled: selectedClipIds.length === 0,
              title: "Delete (Del)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: handleDuplicate,
              disabled: selectedClipIds.length === 0,
              title: "Duplicate (⌘D)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            TLTool,
            {
              onClick: handleRippleDelete,
              disabled: !canRippleDelete,
              title: "Ripple delete (⇧Del)",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Delete, { size: 16, "aria-hidden": true })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-px h-[18px] bg-border" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ToolcraftDropdownMenu,
            {
              items: addTrackItems,
              placement: "above",
              menuWidth: 192,
              hasChevron: true,
              button: {
                label: "Add track",
                size: "sm",
                variant: "ghost",
                icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": true }),
                endContent: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 9, className: "text-fg-muted", "aria-hidden": true })
              }
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            ToolcraftPopover,
            {
              isOpen: showLayersPanel,
              onOpenChange: (open) => {
                setShowLayersPanel(open);
                if (!open) {
                  finishTrackRename(false);
                  setPendingTrackDeleteId(null);
                }
              },
              placement: "above",
              alignment: "start",
              width: 340,
              label: "Track layers",
              content: /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-3 py-2.5 border-b border-border bg-bg-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold text-fg", children: "Track Layers" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[10px] tabular-nums text-fg-3", children: [
                    filteredTrackEntries.length,
                    "/",
                    tracks.length
                  ] })
                ] }),
                pendingTrackDelete ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    role: "alertdialog",
                    "aria-label": `Delete ${pendingTrackDelete.name}`,
                    className: "border-b border-danger/30 bg-danger/10 px-3 py-2.5",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] font-semibold text-danger", children: [
                        "Delete “",
                        pendingTrackDelete.name,
                        "”?"
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-0.5 text-[10px] leading-relaxed text-fg-3", children: "Its clips will be removed. You can undo this action." }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-2 flex justify-end gap-1.5", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            type: "button",
                            onClick: () => setPendingTrackDeleteId(null),
                            className: "h-7 rounded-md border border-border bg-bg-1 px-2.5 text-[10px] font-semibold text-fg-2 hover:bg-hover",
                            children: "Cancel"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            type: "button",
                            onClick: () => {
                              void removeTrack(pendingTrackDelete.id);
                              setPendingTrackDeleteId(null);
                            },
                            className: "h-7 rounded-md bg-danger px-2.5 text-[10px] font-semibold text-white hover:opacity-90",
                            children: "Delete track"
                          }
                        )
                      ] })
                    ]
                  }
                ) : null,
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 border-b border-border px-3 py-2.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "search",
                      value: trackLayerQuery,
                      onChange: (event) => setTrackLayerQuery(event.currentTarget.value),
                      placeholder: "Search tracks",
                      "aria-label": "Search track layers",
                      className: "h-8 w-full rounded-md border border-border bg-bg-1 px-2.5 text-[11px] text-fg outline-none placeholder:text-fg-muted focus:border-accent"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "flex gap-1 overflow-x-auto pb-0.5",
                      role: "group",
                      "aria-label": "Track layer types",
                      children: TRACK_LAYER_FILTERS.map((filter) => {
                        const count = filter.id === "all" ? tracks.length : tracks.filter((track) => track.type === filter.id).length;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            type: "button",
                            "aria-pressed": trackLayerFilter === filter.id,
                            onClick: () => setTrackLayerFilter(filter.id),
                            className: `h-6 shrink-0 rounded-md border px-2 text-[9px] font-semibold transition-colors ${trackLayerFilter === filter.id ? "border-accent bg-accent-soft text-accent" : "border-border bg-bg-2 text-fg-3 hover:border-accent/50 hover:text-fg"}`,
                            children: [
                              filter.label,
                              " ",
                              count
                            ]
                          },
                          filter.id
                        );
                      })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-2 max-h-60 overflow-y-auto", children: tracks.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(ToolcraftText, { type: "supporting", color: "secondary", className: "text-xs text-fg-muted text-center py-6", children: "No tracks yet" }) : filteredTrackEntries.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                  ToolcraftText,
                  {
                    type: "supporting",
                    color: "secondary",
                    className: "block py-6 text-center text-xs text-fg-muted",
                    children: "No tracks match your filters"
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-0.5", children: filteredTrackEntries.map(({ track, index }) => {
                  const info = getTrackInfo(track, index);
                  const name = track.name || info.label;
                  const isVisual = track.type === "video" || track.type === "image" || track.type === "text" || track.type === "graphics";
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "flex items-center gap-2.5 px-2 py-2 rounded-md hover:bg-hover group transition-colors cursor-default",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: `w-7 h-7 rounded-md flex items-center justify-center ${info.bgLight}`,
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(info.icon, { size: 14, className: info.textColor, "aria-hidden": true })
                          }
                        ),
                        renamingTrackId === track.id ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "input",
                          {
                            autoFocus: true,
                            "aria-label": `Rename ${name}`,
                            value: trackNameDraft,
                            onChange: (event) => setTrackNameDraft(event.currentTarget.value),
                            onBlur: () => finishTrackRename(true),
                            onKeyDown: (event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                finishTrackRename(true);
                              } else if (event.key === "Escape") {
                                event.preventDefault();
                                finishTrackRename(false);
                              }
                            },
                            className: "h-7 min-w-0 flex-1 rounded-md border border-accent bg-bg-1 px-2 text-[11px] font-medium text-fg outline-none"
                          }
                        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "flex-1 truncate text-[11px] font-medium text-fg",
                            onDoubleClick: () => startTrackRename(track.id, name),
                            children: name
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Rename ${name}`,
                              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Pencil, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: "ghost",
                              onClick: () => startTrackRename(track.id, name)
                            }
                          ),
                          track.type !== "text" && track.type !== "graphics" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Duplicate ${name}`,
                              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: "ghost",
                              onClick: () => void duplicateTrack(track.id)
                            }
                          ) : null,
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Delete ${name}`,
                              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: "ghost",
                              onClick: () => setPendingTrackDeleteId(track.id)
                            }
                          ),
                          isVisual ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Hide ${name}`,
                              icon: track.hidden ? /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 12, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: track.hidden ? "secondary" : "ghost",
                              "aria-pressed": track.hidden,
                              onClick: () => void hideTrack(track.id, !track.hidden)
                            }
                          ) : null,
                          track.type === "audio" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              ToolcraftIconButton,
                              {
                                label: `Mute ${name}`,
                                icon: track.muted ? /* @__PURE__ */ jsxRuntimeExports.jsx(VolumeX, { size: 12, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Volume2, { size: 12, "aria-hidden": true }),
                                size: "sm",
                                variant: track.muted ? "secondary" : "ghost",
                                "aria-pressed": track.muted,
                                onClick: () => void muteTrack(track.id, !track.muted)
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "button",
                              {
                                type: "button",
                                "aria-label": `Solo ${name}`,
                                "aria-pressed": track.solo,
                                onClick: () => void soloTrack(track.id, !track.solo),
                                className: `flex h-7 min-w-7 items-center justify-center rounded-md px-1 text-[10px] font-black transition-colors ${track.solo ? "bg-status-warning text-black" : "text-fg-muted hover:bg-hover hover:text-fg"}`,
                                children: "S"
                              }
                            )
                          ] }) : null,
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Lock ${name}`,
                              icon: track.locked ? /* @__PURE__ */ jsxRuntimeExports.jsx(LockOpen, { size: 12, "aria-hidden": true }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: track.locked ? "secondary" : "ghost",
                              "aria-pressed": track.locked,
                              onClick: () => void lockTrack(track.id, !track.locked)
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Move ${name} up`,
                              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: "ghost",
                              onClick: () => index > 0 && reorderTrack(track.id, index - 1),
                              isDisabled: index === 0
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            ToolcraftIconButton,
                            {
                              label: `Move ${name} down`,
                              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 12, "aria-hidden": true }),
                              size: "sm",
                              variant: "ghost",
                              onClick: () => index < tracks.length - 1 && reorderTrack(track.id, index + 1),
                              isDisabled: index === tracks.length - 1
                            }
                          )
                        ] })
                      ]
                    },
                    track.id
                  );
                }) }) })
              ] }),
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                ToolcraftIconButton,
                {
                  label: "Manage track layers",
                  icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { size: 16, "aria-hidden": true }),
                  size: "sm",
                  variant: showLayersPanel ? "secondary" : "ghost",
                  "data-tip-bottom": "Track layers"
                }
              )
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(CaptionBatchSelectButton, {}),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ml-auto flex items-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(TLTool, { onClick: zoomOut, title: "Zoom out", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ZoomOut, { size: 16, "aria-hidden": true }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-5 w-[150px]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    "aria-hidden": "true",
                    className: "pointer-events-none absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-bg-2"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    "aria-hidden": "true",
                    className: "pointer-events-none absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-accent",
                    style: {
                      width: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (pixelsPerSecond - ZOOM_PRESETS.MIN) / (ZOOM_PRESETS.MAX - ZOOM_PRESETS.MIN) * 100
                        )
                      )}%`
                    }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    "aria-hidden": "true",
                    className: "pointer-events-none absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow-sm",
                    style: {
                      left: `${Math.max(
                        0,
                        Math.min(
                          100,
                          (pixelsPerSecond - ZOOM_PRESETS.MIN) / (ZOOM_PRESETS.MAX - ZOOM_PRESETS.MIN) * 100
                        )
                      )}%`
                    }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "range",
                    "aria-label": "Timeline zoom",
                    "aria-valuetext": `${Math.round(pixelsPerSecond)} pixels per second`,
                    min: ZOOM_PRESETS.MIN,
                    max: ZOOM_PRESETS.MAX,
                    step: 1,
                    value: pixelsPerSecond,
                    onChange: (event) => setZoom(Number(event.currentTarget.value)),
                    className: "absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(TLTool, { onClick: zoomIn, title: "Zoom in", children: /* @__PURE__ */ jsxRuntimeExports.jsx(ZoomIn, { size: 16, "aria-hidden": true }) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-px h-[18px] bg-border" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TLTool,
                {
                  onClick: toggleSnap,
                  active: snapSettings.enabled,
                  title: snapSettings.enabled ? "Snap on (N)" : "Snap off (N)",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Magnet, { size: 16 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TLTool,
                {
                  onClick: () => {
                    setTrackHeight(64);
                    useTimelineStore.setState({ trackHeights: {} });
                  },
                  active: trackHeight >= 52,
                  title: "Large tracks",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Rows3, { size: 16 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TLTool,
                {
                  onClick: () => {
                    setTrackHeight(40);
                    useTimelineStore.setState({ trackHeights: {} });
                  },
                  active: trackHeight < 52,
                  title: "Compact tracks",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Rows2, { size: 16 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                TLTool,
                {
                  onClick: toggleTimelineMaximized,
                  active: timelineMaximized,
                  title: timelineMaximized ? "Restore layout" : "Maximize timeline (more room)",
                  children: timelineMaximized ? /* @__PURE__ */ jsxRuntimeExports.jsx(Minimize2, { size: 16 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Maximize2, { size: 16 })
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            ref: containerRef,
            className: "flex-1 flex flex-col overflow-hidden relative",
            onClick: handleBackgroundClick,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-[170px] h-[34px] bg-bg-1 border-b border-r border-border shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-hidden relative bg-bg-1 border-b border-border", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    style: {
                      width: `${timelineDuration * pixelsPerSecond}px`,
                      transform: `translateX(-${scrollX}px)`
                    },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      TimeRuler,
                      {
                        duration: timelineDuration,
                        pixelsPerSecond,
                        scrollX,
                        viewportWidth,
                        snapPoints: playheadSnapPoints,
                        onSeek: (time) => {
                          const bridge = getPlaybackBridge();
                          bridge.scrubTo(time);
                        },
                        onScrubStart: () => {
                          const bridge = getPlaybackBridge();
                          bridge.startScrubbing();
                        },
                        onScrubEnd: () => {
                          const bridge = getPlaybackBridge();
                          bridge.endScrubbing();
                        }
                      }
                    )
                  }
                ) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex overflow-hidden", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    ref: trackHeadersRef,
                    "data-testid": "timeline-track-headers-scroll",
                    className: "w-[170px] bg-bg-1 border-r border-border shrink-0 z-20 overflow-y-auto overflow-x-hidden scrollbar-none overscroll-contain",
                    onDragOverCapture: handleTrackDragOver,
                    onScroll: (e) => {
                      const nextScrollTop = e.currentTarget.scrollTop;
                      const timeline = tracksRef.current;
                      if (timeline && Math.abs(timeline.scrollTop - nextScrollTop) > 0.5) {
                        timeline.scrollTop = nextScrollTop;
                      }
                      setScrollY(nextScrollTop);
                    },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col", children: [
                      visualOrderTracks.map((track, i) => {
                        const keyframeCount = track.clips.reduce(
                          (sum, clip) => sum + (clip.keyframes?.length || 0),
                          0
                        );
                        return /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: draggedTrackId === track.id ? "opacity-50" : "",
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                              TrackHeader,
                              {
                                track,
                                index: i,
                                onDragStart: handleTrackDragStart,
                                onDragOver: handleTrackDragOver,
                                onDrop: handleTrackDrop,
                                onDragEnd: stopTrackDrag,
                                keyframeCount
                              }
                            )
                          },
                          track.id
                        );
                      }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          type: "button",
                          onClick: () => addTrack("video"),
                          className: "mx-3 my-1 h-7 flex items-center justify-center gap-1.5 rounded-[7px] border border-dashed border-border-strong text-fg-muted hover:text-fg-2 hover:border-fg-3 transition-colors",
                          "aria-label": "Add track",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 16, "aria-hidden": true })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          "aria-hidden": "true",
                          style: { height: TIMELINE_SCROLLBAR_SIZE }
                        }
                      )
                    ] })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    ref: tracksRef,
                    "data-testid": "timeline-tracks-scroll",
                    className: "flex-1 bg-background relative overflow-auto custom-scrollbar",
                    onScroll: (e) => {
                      setScrollX(e.currentTarget.scrollLeft);
                      const nextScrollTop = e.currentTarget.scrollTop;
                      const headers = trackHeadersRef.current;
                      if (headers && Math.abs(headers.scrollTop - nextScrollTop) > 0.5) {
                        headers.scrollTop = nextScrollTop;
                      }
                      setScrollY(nextScrollTop);
                    },
                    onMouseDown: handleBoxSelectionStart,
                    onMouseMove: handleBoxSelectionMove,
                    onDragOver: (e) => {
                      e.preventDefault();
                      if (draggedTrackId) {
                        e.dataTransfer.dropEffect = "move";
                        trackDragPointerYRef.current = e.clientY;
                        return;
                      }
                      e.dataTransfer.dropEffect = "copy";
                      const element = tracksRef.current;
                      if (!element) return;
                      const rect = element.getBoundingClientRect();
                      const edgeSize = 56;
                      const maxStep = 24;
                      const horizontal = e.clientX < rect.left + edgeSize ? -maxStep * (1 - (e.clientX - rect.left) / edgeSize) : e.clientX > rect.right - edgeSize ? maxStep * (1 - (rect.right - e.clientX) / edgeSize) : 0;
                      const vertical = e.clientY < rect.top + edgeSize ? -maxStep * (1 - (e.clientY - rect.top) / edgeSize) : e.clientY > rect.bottom - edgeSize ? maxStep * (1 - (rect.bottom - e.clientY) / edgeSize) : 0;
                      if (horizontal || vertical) {
                        element.scrollBy({ left: horizontal, top: vertical });
                      }
                    },
                    onDrop: async (e) => {
                      e.preventDefault();
                      const rect = tracksRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      const x = e.clientX - rect.left + (tracksRef.current?.scrollLeft ?? 0);
                      const rawTime = Math.max(0, x / pixelsPerSecond);
                      const allClips = getTimelineItemRanges(project);
                      let snappedTime = rawTime;
                      if (snapSettings.enabled) {
                        const threshold = snapSettings.snapThreshold / pixelsPerSecond;
                        let bestDist = Infinity;
                        for (const clip of allClips) {
                          const clipEnd = clip.startTime + clip.duration;
                          const distToEnd = Math.abs(rawTime - clipEnd);
                          const distToStart = Math.abs(rawTime - clip.startTime);
                          if (distToEnd < threshold && distToEnd < bestDist) {
                            bestDist = distToEnd;
                            snappedTime = clipEnd;
                          }
                          if (distToStart < threshold && distToStart < bestDist) {
                            bestDist = distToStart;
                            snappedTime = clip.startTime;
                          }
                        }
                        if (snapSettings.snapToPlayhead) {
                          const distToPlayhead = Math.abs(rawTime - playheadPosition);
                          if (distToPlayhead < threshold && distToPlayhead < bestDist) {
                            snappedTime = playheadPosition;
                          }
                        }
                      }
                      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                        const { importMedia, addClipToNewTrack } = useProjectStore.getState();
                        for (const file of Array.from(e.dataTransfer.files)) {
                          try {
                            const beforeIds = new Set(
                              useProjectStore.getState().project.mediaLibrary.items.map((i) => i.id)
                            );
                            const result = await importMedia(file);
                            if (result.success) {
                              const newItem = useProjectStore.getState().project.mediaLibrary.items.find((i) => !beforeIds.has(i.id));
                              if (newItem) {
                                await addClipToNewTrack(newItem.id, snappedTime);
                                const track = useProjectStore.getState().project.timeline.tracks.find(
                                  (t) => t.clips.some((c) => c.mediaId === newItem.id)
                                );
                                if (track) {
                                  toast.success(`Added to ${track.name}`, file.name);
                                }
                              }
                            }
                          } catch (err) {
                            console.error("[Timeline] External file drop failed:", err);
                          }
                        }
                        return;
                      }
                      try {
                        const rawData = e.dataTransfer.getData("application/json");
                        if (!rawData) return;
                        const data = JSON.parse(rawData);
                        if (!data?.mediaId) return;
                        handleDropMedia("", data.mediaId, snappedTime);
                      } catch {
                      }
                    },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        style: { width: `${timelineDuration * pixelsPerSecond}px` },
                        className: "min-w-full",
                        children: [
                          visualOrderTracks.map((track) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            TrackLane,
                            {
                              track,
                              allTracks: visualOrderTracks,
                              pixelsPerSecond,
                              selectedClipIds,
                              textClips: getTextClipsForTrack(track.id),
                              shapeClips: getShapeClipsForTrack(track.id),
                              trackHeights: trackHeightsMap,
                              timelineRef: tracksRef,
                              onSelectClip: handleSelectClip,
                              onDropMedia: handleDropMedia,
                              onMoveClip: handleMoveClip,
                              onSnapIndicator: handleSnapIndicator,
                              onTrimClip: track.type === "video" || track.type === "image" || track.type === "audio" ? handleTrimClip : void 0,
                              onTrimTextClip: handleTrimTextClip,
                              onMoveTextClip: handleMoveTextClip,
                              onTrimShapeClip: handleTrimShapeClip,
                              scrollX,
                              trackHeight: getTrackHeight(track.id, track.type),
                              onResizeTrack: setTrackHeightById,
                              onKeyframeSelect: handleKeyframeSelect,
                              onKeyframeMove: handleKeyframeMove,
                              onKeyframeDelete: handleKeyframeDelete,
                              selectedKeyframeIds,
                              onSelectTransition: handleSelectTransition,
                              selectedTransitionId
                            },
                            track.id
                          )),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              "aria-hidden": "true",
                              style: { height: ADD_TRACK_ROW_HEIGHT }
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            BeatMarkerOverlay,
                            {
                              pixelsPerSecond,
                              scrollX,
                              viewportWidth,
                              totalHeight: totalTracksHeight
                            }
                          ),
                          project.timeline.markers.map((marker) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            MarkerIndicator,
                            {
                              marker,
                              pixelsPerSecond,
                              scrollX,
                              onSeek: (time) => {
                                const bridge = getPlaybackBridge();
                                bridge.scrubTo(time);
                              },
                              onRemove: removeMarker,
                              onUpdate: updateMarker
                            },
                            marker.id
                          )),
                          snapIndicatorTime !== null && /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "absolute top-0 bottom-0 w-px bg-yellow-400 z-30 pointer-events-none",
                              style: { left: `${snapIndicatorTime * pixelsPerSecond}px` },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-yellow-400 rounded-full" })
                            }
                          ),
                          isBoxSelecting && selectionBox && /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "absolute border-2 border-primary bg-primary/10 pointer-events-none z-40",
                              style: {
                                left: Math.min(selectionBox.startX, selectionBox.currentX) - scrollX,
                                top: Math.min(selectionBox.startY, selectionBox.currentY) - scrollY,
                                width: Math.abs(
                                  selectionBox.currentX - selectionBox.startX
                                ),
                                height: Math.abs(
                                  selectionBox.currentY - selectionBox.startY
                                )
                              }
                            }
                          )
                        ]
                      }
                    )
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                Playhead,
                {
                  position: playheadPosition,
                  pixelsPerSecond,
                  scrollX,
                  headerOffset: 170
                }
              )
            ]
          }
        )
      ]
    }
  );
};

export { Timeline, Timeline as default };
