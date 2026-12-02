/**
 * @project Seenly Social - Global Audio Playback Arbiter
 * Ensures only ONE active music/preview audio stream plays at a time across
 * SeenlyCreateStudio, MusicLibrarySelector, ReelsViewer, and Feed Photo players.
 */

const controllers = new Map();
let activeOwnerId = null;

/**
 * Registers an audio controller by unique owner key (e.g. 'studio-preview', 'music-library').
 * Returns an unsubscribe function safe to call on unmount.
 */
export function registerAudioController(ownerId, pauseFn) {
  if (!ownerId || typeof pauseFn !== 'function') return () => {};
  controllers.set(ownerId, pauseFn);
  return () => {
    if (controllers.get(ownerId) === pauseFn) {
      controllers.delete(ownerId);
    }
    if (activeOwnerId === ownerId) {
      activeOwnerId = null;
    }
  };
}

/**
 * Claims exclusive playback for `ownerId` and pauses every other active audio controller.
 */
export function claimGlobalAudio(ownerId, ownPauseFn = null) {
  if (ownerId && typeof ownPauseFn === 'function') {
    controllers.set(ownerId, ownPauseFn);
  }
  activeOwnerId = ownerId || null;
  controllers.forEach((pauseFn, id) => {
    if (id !== ownerId) {
      try {
        pauseFn();
      } catch (_) {}
    }
  });
}

/**
 * Explicitly pauses a single controller (or all if omitted).
 */
export function stopGlobalAudio(ownerId = null) {
  if (ownerId) {
    const fn = controllers.get(ownerId);
    if (fn) {
      try { fn(); } catch (_) {}
    }
    if (activeOwnerId === ownerId) activeOwnerId = null;
    return;
  }
  activeOwnerId = null;
  controllers.forEach((fn) => {
    try { fn(); } catch (_) {}
  });
}

export function getActiveGlobalAudioOwner() {
  return activeOwnerId;
}
