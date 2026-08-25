const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./index-DXMqAQce.js","./index-GXGTFKWS.css"])))=>i.map(i=>d[i]);
import { a2 as nativeMediaAvailable, a5 as extractAudioWavViaNative, kk as __vitePreload, nm as NoAudioStreamError, M as MediaBunnyEngine, L as getMediaEngine, O as SUPPORTED_VIDEO_FORMATS, Q as SUPPORTED_AUDIO_FORMATS, R as SUPPORTED_IMAGE_FORMATS, U as isSupportedFormat, X as inferMediaType, Y as FFmpegFallback, Z as getFFmpegFallback, _ as PROXY_PRESETS, $ as PROXY_THRESHOLDS, a0 as getBridge, a1 as materializeToTemp, a3 as proxyViaNative, a4 as transcodeViaNative, a6 as probeAudioStreamCountViaNative, a7 as MediaImportService, a8 as getMediaImportService, a9 as initializeMediaImportService, aa as WaveformGenerator, ab as getWaveformGenerator, ac as WAVEFORM_RESOLUTIONS, ad as createGifFrameCache, ae as getGifFrameAtTime, af as isAnimatedGif } from './index-DXMqAQce.js';

async function extractAudioWav(file, audioTrackIndex = 0, options) {
  if (nativeMediaAvailable()) {
    return extractAudioWavViaNative(file, audioTrackIndex);
  }
  const { getFFmpegFallback } = await __vitePreload(async () => { const { getFFmpegFallback } = await import('./index-DXMqAQce.js').then(n => n.nn);return { getFFmpegFallback }},true?__vite__mapDeps([0,1]):void 0,import.meta.url);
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
