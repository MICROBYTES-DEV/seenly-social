const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./index-NojElVij.js","./index-DLVcmvFa.css"])))=>i.map(i=>d[i]);
import { a1 as nativeMediaAvailable, a4 as extractAudioWavViaNative, kj as __vitePreload, n5 as NoAudioStreamError, M as MediaBunnyEngine, K as getMediaEngine, L as SUPPORTED_VIDEO_FORMATS, O as SUPPORTED_AUDIO_FORMATS, Q as SUPPORTED_IMAGE_FORMATS, R as isSupportedFormat, U as inferMediaType, X as FFmpegFallback, Y as getFFmpegFallback, Z as PROXY_PRESETS, _ as PROXY_THRESHOLDS, $ as getBridge, a0 as materializeToTemp, a2 as proxyViaNative, a3 as transcodeViaNative, a5 as probeAudioStreamCountViaNative, a6 as MediaImportService, a7 as getMediaImportService, a8 as initializeMediaImportService, a9 as WaveformGenerator, aa as getWaveformGenerator, ab as WAVEFORM_RESOLUTIONS, ac as createGifFrameCache, ad as getGifFrameAtTime, ae as isAnimatedGif } from './index-NojElVij.js';

async function extractAudioWav(file, audioTrackIndex = 0, options) {
  if (nativeMediaAvailable()) {
    return extractAudioWavViaNative(file, audioTrackIndex);
  }
  const { getFFmpegFallback } = await __vitePreload(async () => { const { getFFmpegFallback } = await import('./index-NojElVij.js').then(n => n.n6);return { getFFmpegFallback }},true?__vite__mapDeps([0,1]):void 0,import.meta.url);
  return getFFmpegFallback().extractAudioAsWav(
    file,
    audioTrackIndex,
    options
  );
}

const extractAudio = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  NoAudioStreamError,
  extractAudioWav
}, Symbol.toStringTag, { value: 'Module' }));

const index = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  FFmpegFallback,
  MediaBunnyEngine,
  MediaImportService,
  PROXY_PRESETS,
  PROXY_THRESHOLDS,
  SUPPORTED_AUDIO_FORMATS,
  SUPPORTED_IMAGE_FORMATS,
  SUPPORTED_VIDEO_FORMATS,
  WAVEFORM_RESOLUTIONS,
  WaveformGenerator,
  createGifFrameCache,
  extractAudioWav,
  extractAudioWavViaNative,
  getBridge,
  getFFmpegFallback,
  getGifFrameAtTime,
  getMediaEngine,
  getMediaImportService,
  getWaveformGenerator,
  inferMediaType,
  initializeMediaImportService,
  isAnimatedGif,
  isSupportedFormat,
  materializeToTemp,
  nativeMediaAvailable,
  probeAudioStreamCountViaNative,
  proxyViaNative,
  transcodeViaNative
}, Symbol.toStringTag, { value: 'Module' }));

export { extractAudio as a, extractAudioWav as e, index as i };
