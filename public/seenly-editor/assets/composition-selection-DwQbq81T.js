function hasComposition(compositions, compositionId) {
  return !!compositionId && compositions.some((item) => item.id === compositionId);
}
function hasScene3DLayer(composition) {
  return composition.layers.some((layer) => layer.type === "scene3d");
}
function clampTime(time, duration) {
  if (duration <= 0) return 0;
  return Math.min(duration, Math.max(0, time));
}
function defaultPreviewTime(composition, fraction) {
  const duration = Math.max(0, composition.duration);
  return clampTime(Math.max(0.6, duration * fraction), duration);
}
function getFirstVisibleScene3DOpacityTime(composition) {
  const opacityTimes = composition.layers.flatMap((layer) => {
    if (layer.type !== "scene3d") return [];
    return layer.keyframes.flatMap((keyframe) => {
      if (!/\.opacity$/.test(keyframe.property)) return [];
      return typeof keyframe.value === "number" && keyframe.value > 0.05 ? [keyframe.time] : [];
    });
  });
  if (opacityTimes.length === 0) return null;
  return Math.min(...opacityTimes);
}
function getBoundCreationCompositionIds(project) {
  const ids = [];
  const creation = project.creation;
  if (!creation) return ids;
  const activeScene = creation.scenes.find(
    (scene) => scene.id === creation.activeSceneId
  );
  const scenes = activeScene ? [activeScene, ...creation.scenes.filter((scene) => scene.id !== activeScene.id)] : creation.scenes;
  for (const scene of scenes) {
    for (const binding of scene.renderBindings) {
      if (binding.kind === "motion-scene3d" && binding.compositionId) {
        ids.push(binding.compositionId);
      }
    }
  }
  return ids;
}
function firstExistingCompositionId(compositions, ids) {
  for (const id of ids) {
    if (hasComposition(compositions, id)) return id;
  }
  return null;
}
function resolveMotionCreatorCompositionId({
  project,
  compositions,
  activeCompositionId,
  routeCompositionId
}) {
  if (compositions.length === 0) return null;
  if (hasComposition(compositions, routeCompositionId)) return routeCompositionId;
  if (hasComposition(compositions, activeCompositionId)) return activeCompositionId;
  const timelineCompositionId = firstExistingCompositionId(
    compositions,
    [...project.motionInstances ?? []].sort((a, b) => a.startTime - b.startTime).map((instance) => instance.compositionId)
  );
  if (timelineCompositionId) return timelineCompositionId;
  const creationCompositionId = firstExistingCompositionId(
    compositions,
    getBoundCreationCompositionIds(project)
  );
  if (creationCompositionId) return creationCompositionId;
  return compositions.find(hasScene3DLayer)?.id ?? compositions[0].id;
}
function resolveMotionCreatorPreviewTime(composition) {
  if (!hasScene3DLayer(composition)) {
    return defaultPreviewTime(composition, 0.5);
  }
  const visibleOpacityTime = getFirstVisibleScene3DOpacityTime(composition);
  if (visibleOpacityTime !== null) {
    return clampTime(Math.max(0.6, visibleOpacityTime + 1.5), composition.duration);
  }
  return defaultPreviewTime(composition, 0.85);
}

export { resolveMotionCreatorCompositionId as a, resolveMotionCreatorPreviewTime as r };
