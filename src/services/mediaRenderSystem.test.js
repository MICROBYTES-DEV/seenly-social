import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIA_FILTERS,
  MEDIA_FIT_MODES,
  MAX_CLIENT_BURN_DURATION_SEC,
  resolveFilterPreset,
  buildScaledFilterCss,
} from '../config/mediaFilters.js';
import {
  registerAudioController,
  claimGlobalAudio,
  stopGlobalAudio,
  getActiveGlobalAudioOwner,
} from './globalAudioManager.js';

test('mediaFilters resolves filter presets and scales CSS intensity cleanly', () => {
  assert.equal(MEDIA_FILTERS.length >= 12, true);
  assert.equal(MEDIA_FIT_MODES.FIT, 'contain');
  assert.equal(MEDIA_FIT_MODES.FILL, 'cover');
  assert.equal(MAX_CLIENT_BURN_DURATION_SEC, 12);

  const preset = resolveFilterPreset('cinematic');
  assert.equal(preset.code, 'FILT_CINEMA');
  assert.equal(buildScaledFilterCss('normal', 1), 'none');
  assert.equal(buildScaledFilterCss('cinematic', 0), 'none');

  const halfStrength = buildScaledFilterCss('cinematic', 0.5);
  assert.match(halfStrength, /contrast\(1\.14\)/);
  assert.match(halfStrength, /saturate\(1\.05\)/);
  assert.match(halfStrength, /brightness\(0\.96\)/);
});

test('globalAudioManager enforces exclusive single-track playback without overlap', () => {
  let studioPlaying = true;
  let libraryPlaying = false;
  let reelsPlaying = true;

  const unsubStudio = registerAudioController('studio-preview', () => {
    studioPlaying = false;
  });
  const unsubLib = registerAudioController('music-library', () => {
    libraryPlaying = false;
  });
  const unsubReels = registerAudioController('reels-music', () => {
    reelsPlaying = false;
  });

  // Opening music library and playing a track must immediately silence studio & reels audio
  libraryPlaying = true;
  claimGlobalAudio('music-library');

  assert.equal(getActiveGlobalAudioOwner(), 'music-library');
  assert.equal(libraryPlaying, true);
  assert.equal(studioPlaying, false);
  assert.equal(reelsPlaying, false);

  // Returning to studio and selecting track silences music library
  studioPlaying = true;
  claimGlobalAudio('studio-preview');
  assert.equal(getActiveGlobalAudioOwner(), 'studio-preview');
  assert.equal(studioPlaying, true);
  assert.equal(libraryPlaying, false);

  stopGlobalAudio();
  assert.equal(studioPlaying, false);
  assert.equal(getActiveGlobalAudioOwner(), null);

  unsubStudio();
  unsubLib();
  unsubReels();
});
