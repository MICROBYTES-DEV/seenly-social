import { en as sortMotionKeyframes, e6 as getMotionLayerPropertyKeyframes, e1 as getMotionLayerPropertyValueAtTime, e8 as upsertMotionLayerKeyframe } from './index-DXMqAQce.js';
import { E as getMotionLayerLayoutBounds, D as getMotionGuideSnapPosition } from './host-singleton-1kVqNpkQ.js';

const minimumDuration = (options) => 1 / Math.max(1, options.frameRate ?? 30);
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
function moveMotionAudioClipInTime(clip, startTime, options) {
  const maxStart = Math.max(0, options.compositionDuration - clip.duration);
  return { ...clip, startTime: clamp(startTime, 0, maxStart) };
}
function trimMotionAudioClipInPoint(clip, startTime, options) {
  const clipEnd = clip.startTime + clip.duration;
  const nextStart = clamp(
    startTime,
    0,
    Math.max(clip.startTime, clipEnd - minimumDuration(options))
  );
  const delta = nextStart - clip.startTime;
  return {
    ...clip,
    startTime: nextStart,
    duration: Math.max(minimumDuration(options), clip.duration - delta),
    trimStart: Math.max(0, (clip.trimStart ?? 0) + delta),
    fadeIn: Math.min(clip.fadeIn ?? 0, Math.max(0, clip.duration - delta)),
    fadeOut: Math.min(clip.fadeOut ?? 0, Math.max(0, clip.duration - delta))
  };
}
function trimMotionAudioClipOutPoint(clip, endTime, options) {
  const nextEnd = clamp(
    endTime,
    clip.startTime + minimumDuration(options),
    options.compositionDuration
  );
  const duration = nextEnd - clip.startTime;
  return {
    ...clip,
    duration,
    fadeIn: Math.min(clip.fadeIn ?? 0, duration),
    fadeOut: Math.min(clip.fadeOut ?? 0, duration)
  };
}
function splitMotionAudioClipAtTime(clip, time, idFactory = () => `motion-audio-${crypto.randomUUID()}`) {
  const offset = time - clip.startTime;
  if (offset <= 0 || offset >= clip.duration) return null;
  const remainingDuration = clip.duration - offset;
  return [
    {
      ...clip,
      duration: offset,
      fadeIn: Math.min(clip.fadeIn ?? 0, offset),
      fadeOut: 0
    },
    {
      ...clip,
      id: idFactory(),
      startTime: time,
      duration: remainingDuration,
      trimStart: Math.max(0, (clip.trimStart ?? 0) + offset),
      fadeIn: Math.min(
        remainingDuration,
        Math.max(0, (clip.fadeIn ?? 0) - offset)
      ),
      fadeOut: Math.min(clip.fadeOut ?? 0, remainingDuration)
    }
  ];
}
function duplicateMotionAudioClip(clip, options) {
  const duplicate = {
    ...structuredClone(clip),
    id: options.idFactory?.() ?? `motion-audio-${crypto.randomUUID()}`
  };
  return moveMotionAudioClipInTime(
    duplicate,
    options.startTime ?? clip.startTime,
    options
  );
}

const TIME_EPSILON = 1 / 1e3;
function offsetMotionKeyframes(composition, keyframeIds, deltaSeconds) {
  const requestedIds = new Set(keyframeIds.filter(Boolean));
  if (requestedIds.size === 0 || !Number.isFinite(deltaSeconds)) {
    return { composition, appliedDelta: 0, movedKeyframeIds: [] };
  }
  const bounds = [];
  for (const layer of composition.layers) {
    for (const keyframe of layer.keyframes) {
      if (!requestedIds.has(keyframe.id)) continue;
      bounds.push({
        id: keyframe.id,
        min: -keyframe.time,
        max: Math.max(0, layer.duration) - keyframe.time
      });
    }
    for (const mask of layer.masks ?? []) {
      for (const keyframe of mask.pathKeyframes ?? []) {
        if (!requestedIds.has(keyframe.id)) continue;
        bounds.push({
          id: keyframe.id,
          min: -keyframe.time,
          max: Math.max(0, layer.duration) - keyframe.time
        });
      }
    }
  }
  for (const keyframe of composition.camera?.keyframes ?? []) {
    if (!requestedIds.has(keyframe.id)) continue;
    bounds.push({
      id: keyframe.id,
      min: -keyframe.time,
      max: Math.max(0, composition.duration) - keyframe.time
    });
  }
  for (const light of composition.lights ?? []) {
    for (const keyframe of light.keyframes ?? []) {
      if (!requestedIds.has(keyframe.id)) continue;
      bounds.push({
        id: keyframe.id,
        min: -keyframe.time,
        max: Math.max(0, composition.duration) - keyframe.time
      });
    }
  }
  if (bounds.length === 0) {
    return { composition, appliedDelta: 0, movedKeyframeIds: [] };
  }
  const minDelta = Math.max(...bounds.map((bound) => bound.min));
  const maxDelta = Math.min(...bounds.map((bound) => bound.max));
  const appliedDelta = roundTime(
    Math.min(maxDelta, Math.max(minDelta, deltaSeconds))
  );
  if (Math.abs(appliedDelta) < Number.EPSILON) {
    return {
      composition,
      appliedDelta: 0,
      movedKeyframeIds: bounds.map((bound) => bound.id)
    };
  }
  const movedIds = new Set(bounds.map((bound) => bound.id));
  const layers = composition.layers.map((layer) => {
    const movesLayerKeyframe = layer.keyframes.some(
      (keyframe) => movedIds.has(keyframe.id)
    );
    const movesMaskKeyframe = (layer.masks ?? []).some(
      (mask) => (mask.pathKeyframes ?? []).some((keyframe) => movedIds.has(keyframe.id))
    );
    if (!movesLayerKeyframe && !movesMaskKeyframe) {
      return layer;
    }
    return {
      ...layer,
      keyframes: offsetKeyframeList(layer.keyframes, movedIds, appliedDelta),
      masks: layer.masks?.map((mask) => ({
        ...mask,
        pathKeyframes: mask.pathKeyframes ? offsetKeyframeList(mask.pathKeyframes, movedIds, appliedDelta) : mask.pathKeyframes
      }))
    };
  });
  const camera = composition.camera ? {
    ...composition.camera,
    keyframes: offsetKeyframeList(
      composition.camera.keyframes ?? [],
      movedIds,
      appliedDelta
    )
  } : composition.camera;
  const lights = composition.lights?.map((light) => ({
    ...light,
    keyframes: offsetKeyframeList(
      light.keyframes ?? [],
      movedIds,
      appliedDelta
    )
  }));
  return {
    composition: {
      ...composition,
      layers,
      camera,
      lights,
      modifiedAt: Date.now()
    },
    appliedDelta,
    movedKeyframeIds: Array.from(movedIds)
  };
}
function duplicateMotionKeyframes(composition, keyframeIds, targetTime, idFactory = defaultKeyframeId) {
  const requestedIds = new Set(keyframeIds.filter(Boolean));
  if (requestedIds.size === 0 || !Number.isFinite(targetTime)) {
    return {
      composition,
      appliedDelta: 0,
      duplicatedKeyframeIds: []
    };
  }
  const bounds = [];
  for (const layer of composition.layers) {
    for (const keyframe of layer.keyframes) {
      if (requestedIds.has(keyframe.id)) {
        bounds.push({
          absoluteTime: layer.startTime + keyframe.time,
          minDelta: -keyframe.time,
          maxDelta: Math.max(0, layer.duration) - keyframe.time
        });
      }
    }
    for (const mask of layer.masks ?? []) {
      for (const keyframe of mask.pathKeyframes ?? []) {
        if (requestedIds.has(keyframe.id)) {
          bounds.push({
            absoluteTime: layer.startTime + keyframe.time,
            minDelta: -keyframe.time,
            maxDelta: Math.max(0, layer.duration) - keyframe.time
          });
        }
      }
    }
  }
  for (const keyframe of composition.camera?.keyframes ?? []) {
    if (requestedIds.has(keyframe.id)) {
      bounds.push({
        absoluteTime: keyframe.time,
        minDelta: -keyframe.time,
        maxDelta: Math.max(0, composition.duration) - keyframe.time
      });
    }
  }
  for (const light of composition.lights ?? []) {
    for (const keyframe of light.keyframes ?? []) {
      if (requestedIds.has(keyframe.id)) {
        bounds.push({
          absoluteTime: keyframe.time,
          minDelta: -keyframe.time,
          maxDelta: Math.max(0, composition.duration) - keyframe.time
        });
      }
    }
  }
  if (bounds.length === 0) {
    return {
      composition,
      appliedDelta: 0,
      duplicatedKeyframeIds: []
    };
  }
  const earliestTime = Math.min(
    ...bounds.map((bound) => bound.absoluteTime)
  );
  const minDelta = Math.max(...bounds.map((bound) => bound.minDelta));
  const maxDelta = Math.min(...bounds.map((bound) => bound.maxDelta));
  const appliedDelta = roundTime(
    Math.min(maxDelta, Math.max(minDelta, targetTime - earliestTime))
  );
  if (Math.abs(appliedDelta) <= TIME_EPSILON) {
    return {
      composition,
      appliedDelta: 0,
      duplicatedKeyframeIds: []
    };
  }
  const duplicatedKeyframeIds = [];
  const layers = composition.layers.map((layer) => {
    const layerResult = duplicateKeyframeList(
      layer.keyframes,
      requestedIds,
      appliedDelta,
      idFactory
    );
    duplicatedKeyframeIds.push(...layerResult.duplicatedIds);
    const masks = layer.masks?.map((mask) => {
      if (!mask.pathKeyframes) return mask;
      const maskResult = duplicateKeyframeList(
        mask.pathKeyframes,
        requestedIds,
        appliedDelta,
        idFactory
      );
      duplicatedKeyframeIds.push(...maskResult.duplicatedIds);
      return maskResult.duplicatedIds.length > 0 ? { ...mask, pathKeyframes: maskResult.keyframes } : mask;
    });
    if (layerResult.duplicatedIds.length === 0 && !masks?.some((mask, index) => mask !== layer.masks?.[index])) {
      return layer;
    }
    return {
      ...layer,
      keyframes: layerResult.keyframes,
      masks
    };
  });
  const cameraResult = duplicateKeyframeList(
    composition.camera?.keyframes ?? [],
    requestedIds,
    appliedDelta,
    idFactory
  );
  duplicatedKeyframeIds.push(...cameraResult.duplicatedIds);
  const camera = composition.camera ? { ...composition.camera, keyframes: cameraResult.keyframes } : composition.camera;
  const lights = composition.lights?.map((light) => {
    const result = duplicateKeyframeList(
      light.keyframes ?? [],
      requestedIds,
      appliedDelta,
      idFactory
    );
    duplicatedKeyframeIds.push(...result.duplicatedIds);
    return result.duplicatedIds.length > 0 ? { ...light, keyframes: result.keyframes } : light;
  });
  return {
    composition: {
      ...composition,
      layers,
      camera,
      lights,
      modifiedAt: Date.now()
    },
    appliedDelta,
    duplicatedKeyframeIds
  };
}
function offsetKeyframeList(keyframes, movedIds, delta) {
  const moved = keyframes.filter((keyframe) => movedIds.has(keyframe.id)).map((keyframe) => ({
    ...keyframe,
    time: roundTime(keyframe.time + delta)
  }));
  if (moved.length === 0) return [...keyframes];
  const retained = keyframes.filter(
    (keyframe) => !movedIds.has(keyframe.id) && !moved.some(
      (candidate) => candidate.property === keyframe.property && Math.abs(candidate.time - keyframe.time) <= TIME_EPSILON
    )
  );
  return sortMotionKeyframes([...retained, ...moved]);
}
function duplicateKeyframeList(keyframes, selectedIds, delta, idFactory) {
  const duplicates = keyframes.filter((keyframe) => selectedIds.has(keyframe.id)).map((keyframe) => ({
    ...structuredClone(keyframe),
    id: idFactory(),
    time: roundTime(keyframe.time + delta)
  }));
  if (duplicates.length === 0) {
    return { keyframes: [...keyframes], duplicatedIds: [] };
  }
  const retained = keyframes.filter(
    (keyframe) => !duplicates.some(
      (candidate) => candidate.property === keyframe.property && Math.abs(candidate.time - keyframe.time) <= TIME_EPSILON
    )
  );
  return {
    keyframes: sortMotionKeyframes([...retained, ...duplicates]),
    duplicatedIds: duplicates.map((keyframe) => keyframe.id)
  };
}
function defaultKeyframeId() {
  return `motion-kf-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}
function roundTime(value) {
  return Math.round(value * 1e6) / 1e6;
}

function getMotionLayerPositionPath(layer) {
  const xKeyframes = getMotionLayerPropertyKeyframes(
    layer,
    "transform.position.x"
  );
  const yKeyframes = getMotionLayerPropertyKeyframes(
    layer,
    "transform.position.y"
  );
  const times = /* @__PURE__ */ new Set([
    ...xKeyframes.map((keyframe) => keyframe.time),
    ...yKeyframes.map((keyframe) => keyframe.time)
  ]);
  if (times.size === 0) return [];
  const xByTime = new Map(xKeyframes.map((keyframe) => [keyframe.time, keyframe]));
  const yByTime = new Map(yKeyframes.map((keyframe) => [keyframe.time, keyframe]));
  return [...times].sort((a, b) => a - b).map((time) => {
    const xKeyframe = xByTime.get(time);
    const yKeyframe = yByTime.get(time);
    return {
      time,
      x: readNumericKeyframeValue(
        xKeyframe?.value,
        getMotionLayerPropertyValueAtTime(
          layer,
          "transform.position.x",
          time
        )
      ),
      y: readNumericKeyframeValue(
        yKeyframe?.value,
        getMotionLayerPropertyValueAtTime(
          layer,
          "transform.position.y",
          time
        )
      ),
      xKeyframeId: xKeyframe?.id,
      yKeyframeId: yKeyframe?.id,
      easing: xKeyframe?.easing ?? yKeyframe?.easing ?? "ease"
    };
  });
}
function setMotionLayerPositionPathPoint(layer, time, position, easing = "ease") {
  return upsertMotionLayerKeyframe(
    upsertMotionLayerKeyframe(layer, "transform.position.x", time, {
      value: roundMotionPathValue(position.x),
      easing
    }),
    "transform.position.y",
    time,
    {
      value: roundMotionPathValue(position.y),
      easing
    }
  );
}
function readNumericKeyframeValue(value, fallback) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function roundMotionPathValue(value) {
  return Number(value.toFixed(4));
}

const DEFAULT_SNAP_THRESHOLD = 8;
const DEFAULT_GRID_SIZE = 40;
function snapMotionLayerPosition(composition, layerId, proposedPosition, options = {}) {
  const layer = composition.layers.find((candidate) => candidate.id === layerId);
  if (!layer) {
    return { position: proposedPosition, guides: [], snapped: false };
  }
  const proposedLayer = {
    ...layer,
    transform: {
      ...layer.transform,
      position: proposedPosition
    }
  };
  const movingBounds = getMotionLayerLayoutBounds(proposedLayer);
  const threshold = Math.max(
    0,
    Number.isFinite(options.threshold) ? options.threshold : DEFAULT_SNAP_THRESHOLD
  );
  const snapToComposition = options.snapToComposition ?? true;
  const snapToGuides = options.snapToGuides ?? true;
  const snapToLayers = options.snapToLayers ?? true;
  const snapToGrid = options.snapToGrid ?? false;
  const gridSize = Math.max(
    1,
    Number.isFinite(options.gridSize) ? options.gridSize : DEFAULT_GRID_SIZE
  );
  const xCandidates = [];
  const yCandidates = [];
  if (snapToComposition) {
    appendBoundsCandidates(
      xCandidates,
      yCandidates,
      movingBounds,
      createCompositionBounds(composition),
      "composition",
      0
    );
  }
  if (snapToGuides) {
    appendGuideCandidates(xCandidates, yCandidates, movingBounds, composition);
  }
  if (snapToLayers) {
    const ignoredLayerIds = new Set(options.ignoredLayerIds ?? []);
    for (const candidateLayer of composition.layers) {
      if (candidateLayer.id === layerId || ignoredLayerIds.has(candidateLayer.id) || !candidateLayer.visible) {
        continue;
      }
      appendBoundsCandidates(
        xCandidates,
        yCandidates,
        movingBounds,
        getMotionLayerLayoutBounds(candidateLayer),
        "layer",
        1
      );
    }
  }
  if (snapToGrid) {
    appendGridCandidates(xCandidates, yCandidates, movingBounds, gridSize);
  }
  const bestX = findBestSnapCandidate(xCandidates, threshold);
  const bestY = findBestSnapCandidate(yCandidates, threshold);
  const guides = [bestX?.guide, bestY?.guide].filter(Boolean);
  return {
    position: {
      x: roundSnapValue(proposedPosition.x + (bestX?.delta ?? 0)),
      y: roundSnapValue(proposedPosition.y + (bestY?.delta ?? 0))
    },
    guides,
    snapped: guides.length > 0
  };
}
function appendBoundsCandidates(xCandidates, yCandidates, movingBounds, targetBounds, kind, priority) {
  for (const movingAnchor of [movingBounds.left, movingBounds.centerX, movingBounds.right]) {
    for (const target of [targetBounds.left, targetBounds.centerX, targetBounds.right]) {
      xCandidates.push({
        delta: roundSnapValue(target - movingAnchor),
        guide: {
          axis: "x",
          position: target,
          kind,
          sourceLayerId: kind === "layer" ? targetBounds.layerId : void 0
        },
        priority
      });
    }
  }
  for (const movingAnchor of [movingBounds.top, movingBounds.centerY, movingBounds.bottom]) {
    for (const target of [targetBounds.top, targetBounds.centerY, targetBounds.bottom]) {
      yCandidates.push({
        delta: roundSnapValue(target - movingAnchor),
        guide: {
          axis: "y",
          position: target,
          kind,
          sourceLayerId: kind === "layer" ? targetBounds.layerId : void 0
        },
        priority
      });
    }
  }
}
function appendGuideCandidates(xCandidates, yCandidates, movingBounds, composition) {
  for (const guide of composition.guides ?? []) {
    const snap = getMotionGuideSnapPosition(guide);
    const targets = snap.axis === "x" ? [movingBounds.left, movingBounds.centerX, movingBounds.right] : [movingBounds.top, movingBounds.centerY, movingBounds.bottom];
    const candidates = snap.axis === "x" ? xCandidates : yCandidates;
    for (const movingAnchor of targets) {
      candidates.push({
        delta: roundSnapValue(snap.position - movingAnchor),
        guide: {
          axis: snap.axis,
          position: snap.position,
          kind: "guide",
          sourceGuideId: guide.id
        },
        priority: 0
      });
    }
  }
}
function appendGridCandidates(xCandidates, yCandidates, movingBounds, gridSize) {
  for (const movingAnchor of [movingBounds.left, movingBounds.centerX, movingBounds.right]) {
    const target = Math.round(movingAnchor / gridSize) * gridSize;
    xCandidates.push({
      delta: roundSnapValue(target - movingAnchor),
      guide: { axis: "x", position: target, kind: "grid" },
      priority: 2
    });
  }
  for (const movingAnchor of [movingBounds.top, movingBounds.centerY, movingBounds.bottom]) {
    const target = Math.round(movingAnchor / gridSize) * gridSize;
    yCandidates.push({
      delta: roundSnapValue(target - movingAnchor),
      guide: { axis: "y", position: target, kind: "grid" },
      priority: 2
    });
  }
}
function findBestSnapCandidate(candidates, threshold) {
  return candidates.filter((candidate) => Math.abs(candidate.delta) <= threshold).sort((a, b) => {
    const delta = Math.abs(a.delta) - Math.abs(b.delta);
    return delta === 0 ? a.priority - b.priority : delta;
  })[0] ?? null;
}
function createCompositionBounds(composition) {
  return {
    layerId: composition.id,
    left: 0,
    centerX: roundSnapValue(composition.width / 2),
    right: composition.width,
    top: 0,
    centerY: roundSnapValue(composition.height / 2),
    bottom: composition.height,
    width: composition.width,
    height: composition.height
  };
}
function roundSnapValue(value) {
  return Number(value.toFixed(4));
}

const luminanceAt = (frame, x, y) => {
  if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return null;
  const index = (y * frame.width + x) * 4;
  const r = frame.data[index] ?? 0;
  const g = frame.data[index + 1] ?? 0;
  const b = frame.data[index + 2] ?? 0;
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
function blockDifference(previous, next, centerX, centerY, offsetX, offsetY, blockRadius) {
  let total = 0;
  let count = 0;
  for (let dy = -blockRadius; dy <= blockRadius; dy += 1) {
    for (let dx = -blockRadius; dx <= blockRadius; dx += 1) {
      const reference = luminanceAt(previous, centerX + dx, centerY + dy);
      const candidate = luminanceAt(
        next,
        centerX + dx + offsetX,
        centerY + dy + offsetY
      );
      if (reference === null || candidate === null) {
        return Number.POSITIVE_INFINITY;
      }
      total += Math.abs(reference - candidate);
      count += 1;
    }
  }
  return count === 0 ? Number.POSITIVE_INFINITY : total / count;
}
function trackOpticalFlowStep(previous, next, position, options = {}) {
  const blockRadius = Math.max(1, Math.round(options.blockRadius ?? 6));
  const searchRadius = Math.max(1, Math.round(options.searchRadius ?? 12));
  const centerX = Math.round(position.x);
  const centerY = Math.round(position.y);
  let bestScore = blockDifference(
    previous,
    next,
    centerX,
    centerY,
    0,
    0,
    blockRadius
  );
  let secondBestScore = Number.POSITIVE_INFINITY;
  let bestOffsetX = 0;
  let bestOffsetY = 0;
  for (let offsetY = -searchRadius; offsetY <= searchRadius; offsetY += 1) {
    for (let offsetX = -searchRadius; offsetX <= searchRadius; offsetX += 1) {
      if (offsetX === 0 && offsetY === 0) continue;
      const score = blockDifference(
        previous,
        next,
        centerX,
        centerY,
        offsetX,
        offsetY,
        blockRadius
      );
      if (score < bestScore) {
        secondBestScore = bestScore;
        bestScore = score;
        bestOffsetX = offsetX;
        bestOffsetY = offsetY;
      } else if (score < secondBestScore) {
        secondBestScore = score;
      }
    }
  }
  if (!Number.isFinite(bestScore)) {
    return { x: position.x, y: position.y, confidence: 0 };
  }
  const confidence = Number.isFinite(secondBestScore) ? clamp01((secondBestScore - bestScore) / (secondBestScore + 1)) : clamp01(bestScore < 4 ? 1 : 1 - bestScore / 255);
  return {
    x: position.x + bestOffsetX,
    y: position.y + bestOffsetY,
    confidence
  };
}
function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export { trimMotionAudioClipOutPoint as a, duplicateMotionKeyframes as b, setMotionLayerPositionPathPoint as c, duplicateMotionAudioClip as d, snapMotionLayerPosition as e, trackOpticalFlowStep as f, getMotionLayerPositionPath as g, moveMotionAudioClipInTime as m, offsetMotionKeyframes as o, splitMotionAudioClipAtTime as s, trimMotionAudioClipInPoint as t };
