const TEMPLATE_CATEGORIES = [
  { id: "social-media", name: "Social Media", icon: "share" },
  { id: "seenly-video", name: "Seenly Video", icon: "seenly-video" },
  { id: "seenly-clips", name: "Seenly Clips (9:16)", icon: "smartphone" },
  { id: "seenly", name: "Seenly Social", icon: "seenly" },
  { id: "business", name: "Business", icon: "briefcase" },
  { id: "personal", name: "Personal", icon: "user" },
  { id: "slideshow", name: "Slideshow", icon: "images" },
  { id: "intro-outro", name: "Intro/Outro", icon: "play" },
  { id: "lower-third", name: "Lower Third", icon: "subtitles" },
  { id: "motion", name: "Motion", icon: "sparkles" },
  { id: "custom", name: "Custom", icon: "folder" }
];

const MUSIC_GENRES = [
  { id: "electronic", name: "Electronic" },
  { id: "cinematic", name: "Cinematic" },
  { id: "pop", name: "Pop" },
  { id: "rock", name: "Rock" },
  { id: "hip-hop", name: "Hip-Hop" },
  { id: "jazz", name: "Jazz" },
  { id: "classical", name: "Classical" },
  { id: "ambient", name: "Ambient" },
  { id: "lofi", name: "Lo-Fi" },
  { id: "corporate", name: "Corporate" },
  { id: "upbeat", name: "Upbeat" },
  { id: "dramatic", name: "Dramatic" }
];
const SFX_CATEGORIES = [
  { id: "transitions", name: "Transitions" },
  { id: "whoosh", name: "Whoosh" },
  { id: "impacts", name: "Impacts" },
  { id: "ui", name: "UI Sounds" },
  { id: "nature", name: "Nature" },
  { id: "human", name: "Human" },
  { id: "mechanical", name: "Mechanical" },
  { id: "musical", name: "Musical" },
  { id: "cartoon", name: "Cartoon" },
  { id: "horror", name: "Horror" },
  { id: "sci-fi", name: "Sci-Fi" }
];
const MOOD_TAGS = [
  { id: "happy", name: "Happy", color: "#FFD700" },
  { id: "sad", name: "Sad", color: "#6B8E9F" },
  { id: "energetic", name: "Energetic", color: "#FF4500" },
  { id: "calm", name: "Calm", color: "#87CEEB" },
  { id: "tense", name: "Tense", color: "#8B0000" },
  { id: "romantic", name: "Romantic", color: "#FF69B4" },
  { id: "inspiring", name: "Inspiring", color: "#FFD700" },
  { id: "mysterious", name: "Mysterious", color: "#4B0082" },
  { id: "playful", name: "Playful", color: "#FFA500" },
  { id: "dark", name: "Dark", color: "#1A1A2E" },
  { id: "bright", name: "Bright", color: "#FFFF00" },
  { id: "nostalgic", name: "Nostalgic", color: "#D4A574" }
];

const DEFAULT_AUTO_EDIT_OPTIONS = {
  cutMode: "beats",
  minClipDuration: 0.3,
  maxClipDuration: 10,
  sensitivity: 0.5
};
class AutoEditService {
  generateCuts(beatAnalysis, sourceClips, options = DEFAULT_AUTO_EDIT_OPTIONS) {
    if (sourceClips.length === 0 || beatAnalysis.beats.length === 0) {
      return { cuts: [], totalDuration: 0, beatCount: 0 };
    }
    const cutPoints = this.getCutPoints(beatAnalysis, options);
    const filteredCutPoints = this.filterByMinDuration(
      cutPoints,
      options.minClipDuration
    );
    const cuts = [];
    let currentTime = 0;
    let sourceIndex = 0;
    for (let i = 0; i < filteredCutPoints.length - 1; i++) {
      const segmentStart = filteredCutPoints[i];
      const segmentEnd = filteredCutPoints[i + 1];
      const segmentDuration = segmentEnd - segmentStart;
      if (segmentDuration > options.maxClipDuration) continue;
      const sourceClip = sourceClips[sourceIndex % sourceClips.length];
      const availableDuration = sourceClip.outPoint - sourceClip.inPoint;
      const inPoint = sourceClip.inPoint + i * segmentDuration % Math.max(availableDuration - segmentDuration, segmentDuration);
      cuts.push({
        sourceClipId: sourceClip.id,
        inPoint: Math.min(inPoint, sourceClip.outPoint - segmentDuration),
        outPoint: Math.min(inPoint + segmentDuration, sourceClip.outPoint),
        startTime: currentTime,
        duration: segmentDuration
      });
      currentTime += segmentDuration;
      sourceIndex++;
    }
    return {
      cuts,
      totalDuration: currentTime,
      beatCount: filteredCutPoints.length
    };
  }
  getCutPoints(beatAnalysis, options) {
    switch (options.cutMode) {
      case "downbeats":
        return [0, ...beatAnalysis.downbeats].sort((a, b) => a - b);
      case "beats": {
        const strengthThreshold = 1 - options.sensitivity;
        const filteredBeats = beatAnalysis.beats.filter(
          (beat) => beat.strength >= strengthThreshold
        );
        return [0, ...filteredBeats.map((b) => b.time)].sort(
          (a, b) => a - b
        );
      }
      case "segments": {
        const beatsPerSegment = Math.max(
          2,
          Math.round(4 * (1 - options.sensitivity) + 1)
        );
        const points = [0];
        for (let i = 0; i < beatAnalysis.beats.length; i += beatsPerSegment) {
          points.push(beatAnalysis.beats[i].time);
        }
        return points;
      }
      default:
        return [0, beatAnalysis.duration];
    }
  }
  filterByMinDuration(cutPoints, minDuration) {
    if (cutPoints.length <= 1) return cutPoints;
    const filtered = [cutPoints[0]];
    for (let i = 1; i < cutPoints.length; i++) {
      const lastPoint = filtered[filtered.length - 1];
      if (cutPoints[i] - lastPoint >= minDuration) {
        filtered.push(cutPoints[i]);
      }
    }
    return filtered;
  }
}
let instance = null;
function getAutoEditService() {
  if (!instance) {
    instance = new AutoEditService();
  }
  return instance;
}

const DEFAULT_PARTICLE_CONFIG = {
  particleCount: 100,
  speed: 100,
  speedVariance: 50,
  gravity: 200,
  wind: { x: 0, y: 0, z: 0 },
  turbulence: 10,
  colors: ["#ffffff"],
  size: { min: 2, max: 8 },
  opacity: { start: 1, end: 0 },
  lifetime: { min: 0.5, max: 2 },
  emissionRate: 50,
  emissionShape: "point",
  emissionRadius: 10,
  rotationSpeed: 0,
  fadeIn: 0.1,
  fadeOut: 0.3,
  blendMode: "add"
};

function getAvailableBlendModes() {
  return [
    "normal",
    "multiply",
    "screen",
    "overlay",
    "darken",
    "lighten",
    "color-dodge",
    "color-burn",
    "hard-light",
    "soft-light",
    "difference",
    "exclusion"
  ];
}
function getBlendModeName(mode) {
  const names = {
    normal: "Normal",
    multiply: "Multiply",
    screen: "Screen",
    overlay: "Overlay",
    darken: "Darken",
    lighten: "Lighten",
    "color-dodge": "Color Dodge",
    "color-burn": "Color Burn",
    "hard-light": "Hard Light",
    "soft-light": "Soft Light",
    difference: "Difference",
    exclusion: "Exclusion",
    hue: "Hue",
    saturation: "Saturation",
    color: "Color",
    luminosity: "Luminosity",
    add: "Add",
    "linear-dodge": "Linear Dodge"
  };
  return names[mode] || mode;
}

let wasmModule = null;
let loadPromise = null;
async function loadWasmModule() {
  if (typeof WebAssembly === "undefined") {
    return null;
  }
  try {
    const wasmUrl = new URL("./build/beat.wasm", import.meta.url);
    const response = await fetch(wasmUrl);
    if (!response.ok) {
      return null;
    }
    const wasmBytes = await response.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(wasmBytes, {
      env: {
        abort: () => {
          throw new Error("WASM abort");
        }
      }
    });
    return instance.exports;
  } catch {
    return null;
  }
}
async function initWasmBeatDetection() {
  if (wasmModule) {
    return true;
  }
  if (!loadPromise) {
    loadPromise = loadWasmModule();
  }
  wasmModule = await loadPromise;
  return wasmModule !== null;
}
function jsComputeRMSEnergies(samples, windowSize, hopSize, energies) {
  const numSamples = samples.length;
  const numFrames = energies.length;
  const invWindow = 1 / windowSize;
  for (let frame = 0; frame < numFrames; frame++) {
    const start = frame * hopSize;
    let sum = 0;
    for (let i = 0; i < windowSize && start + i < numSamples; i++) {
      const s = samples[start + i];
      sum += s * s;
    }
    energies[frame] = Math.sqrt(sum * invWindow);
  }
}
function jsSmoothArray(input, output, windowSize) {
  const len = input.length;
  const halfWindow = windowSize >> 1;
  const invWindow = 1 / windowSize;
  for (let i = 0; i < len; i++) {
    let sum = 0;
    const start = i - halfWindow;
    const end = i + halfWindow + 1;
    for (let j = start; j < end; j++) {
      const idx = Math.max(0, Math.min(len - 1, j));
      sum += input[idx];
    }
    output[i] = sum * invWindow;
  }
}
function jsCalculateMedian(arr) {
  if (arr.length === 0) return 0;
  const sorted = Float32Array.from(arr).sort((a, b) => a - b);
  const mid = arr.length >> 1;
  if ((arr.length & 1) === 1) {
    return sorted[mid];
  }
  return (sorted[mid - 1] + sorted[mid]) * 0.5;
}
function jsFindPeaks(energies, threshold, minDistance, peaks) {
  const len = energies.length;
  let peakCount = 0;
  let lastPeak = -minDistance;
  for (let i = 1; i < len - 1; i++) {
    const curr = energies[i];
    const prev = energies[i - 1];
    const next = energies[i + 1];
    if (curr > prev && curr > next && curr > threshold) {
      if (i - lastPeak >= minDistance) {
        if (peakCount < peaks.length) {
          peaks[peakCount] = i;
          peakCount++;
          lastPeak = i;
        }
      }
    }
  }
  return peakCount;
}
function jsCalculateMean(arr) {
  if (arr.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += arr[i];
  }
  return sum / arr.length;
}
function jsCalculateStdDev(arr, mean) {
  if (arr.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < arr.length; i++) {
    const diff = arr[i] - mean;
    sumSq += diff * diff;
  }
  return Math.sqrt(sumSq / arr.length);
}
class BeatDetectionProcessor {
  useWasm;
  constructor() {
    this.useWasm = wasmModule !== null;
  }
  async ensureWasm() {
    if (this.useWasm) {
      return true;
    }
    const available = await initWasmBeatDetection();
    if (available) {
      this.useWasm = true;
    }
    return this.useWasm;
  }
  computeRMSEnergies(samples, windowSize, hopSize, energies) {
    if (this.useWasm && wasmModule) {
      wasmModule.computeRMSEnergies(samples, windowSize, hopSize, energies);
    } else {
      jsComputeRMSEnergies(samples, windowSize, hopSize, energies);
    }
  }
  smoothArray(input, output, windowSize) {
    if (this.useWasm && wasmModule) {
      wasmModule.smoothArray(input, output, windowSize);
    } else {
      jsSmoothArray(input, output, windowSize);
    }
  }
  calculateMedian(arr) {
    if (this.useWasm && wasmModule) {
      return wasmModule.calculateMedian(arr);
    }
    return jsCalculateMedian(arr);
  }
  findPeaks(energies, threshold, minDistance, peaks) {
    if (this.useWasm && wasmModule) {
      return wasmModule.findPeaks(energies, threshold, minDistance, peaks);
    }
    return jsFindPeaks(energies, threshold, minDistance, peaks);
  }
  calculateMean(arr) {
    if (this.useWasm && wasmModule) {
      return wasmModule.calculateMean(arr);
    }
    return jsCalculateMean(arr);
  }
  calculateStdDev(arr, mean) {
    if (this.useWasm && wasmModule) {
      return wasmModule.calculateStdDev(arr, mean);
    }
    return jsCalculateStdDev(arr, mean);
  }
}
let cachedProcessor = null;
function getBeatDetectionProcessor() {
  if (!cachedProcessor) {
    cachedProcessor = new BeatDetectionProcessor();
  }
  return cachedProcessor;
}

const DEFAULT_BEAT_DETECTION_CONFIG = {
  minBpm: 60,
  maxBpm: 200,
  sensitivity: 0.5,
  windowSize: 2048,
  hopSize: 512
};
class BeatDetectionEngine {
  config;
  audioContext = null;
  wasmProcessor;
  wasmInitialized = false;
  constructor(config = {}) {
    this.config = { ...DEFAULT_BEAT_DETECTION_CONFIG, ...config };
    this.wasmProcessor = getBeatDetectionProcessor();
    this.initWasm();
  }
  async initWasm() {
    if (this.wasmInitialized) return;
    try {
      await initWasmBeatDetection();
      await this.wasmProcessor.ensureWasm();
      this.wasmInitialized = true;
    } catch {
      this.wasmInitialized = false;
    }
  }
  async analyzeAudioBuffer(audioBuffer) {
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;
    const duration = audioBuffer.duration;
    const onsets = this.detectOnsets(channelData, sampleRate);
    const { bpm, confidence } = this.calculateBpm(onsets, duration);
    const beats = this.generateBeats(bpm, duration, onsets);
    const downbeats = this.detectDownbeats(beats);
    return {
      bpm,
      confidence,
      beats,
      duration,
      downbeats
    };
  }
  async analyzeFromBlob(blob) {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    return this.analyzeAudioBuffer(audioBuffer);
  }
  async analyzeFromUrl(url) {
    const response = await fetch(url);
    const blob = await response.blob();
    return this.analyzeFromBlob(blob);
  }
  /**
   * Detects onset events (significant energy increases) in audio using RMS energy analysis.
   * Algorithm: Extract RMS energy in windows, smooth for stability, apply adaptive threshold,
   * find peaks (local maxima with sufficient rise), enforce minimum spacing between detections.
   *
   * This is more robust than spectral methods for real-world audio with variable dynamics.
   */
  detectOnsets(samples, sampleRate) {
    const { windowSize, hopSize, sensitivity } = this.config;
    const onsets = [];
    const numFrames = Math.floor((samples.length - windowSize) / hopSize);
    const energiesF32 = new Float32Array(numFrames);
    this.wasmProcessor.computeRMSEnergies(samples, windowSize, hopSize, energiesF32);
    const smoothedF32 = new Float32Array(numFrames);
    this.wasmProcessor.smoothArray(energiesF32, smoothedF32, 5);
    const smoothedEnergies = Array.from(smoothedF32);
    const threshold = this.calculateAdaptiveThreshold(
      smoothedEnergies,
      sensitivity
    );
    let lastOnsetFrame = -10;
    const minFramesBetweenOnsets = Math.floor(sampleRate / hopSize * 0.1);
    for (let i = 1; i < smoothedEnergies.length - 1; i++) {
      const current = smoothedEnergies[i];
      const prev = smoothedEnergies[i - 1];
      const localThreshold = threshold[i];
      const isLocalMax = current > smoothedEnergies[i - 1] && current >= smoothedEnergies[i + 1];
      const isAboveThreshold = current > localThreshold;
      const hasRise = current - prev > localThreshold * 0.3;
      const notTooClose = i - lastOnsetFrame >= minFramesBetweenOnsets;
      if (isLocalMax && isAboveThreshold && hasRise && notTooClose) {
        const timeInSeconds = i * hopSize / sampleRate;
        onsets.push(timeInSeconds);
        lastOnsetFrame = i;
      }
    }
    return onsets;
  }
  /**
   * Computes per-frame dynamic thresholds using local statistics.
   * Combines median (robust to outliers) and mean (captures overall level).
   * Sensitivity parameter: 0 (strict, few false positives) to 1 (loose, more detections).
   * Local context window accounts for audio dynamics (e.g., quiet intro vs loud chorus).
   */
  calculateAdaptiveThreshold(energies, sensitivity) {
    const medianWindowSize = 50;
    const thresholds = [];
    for (let i = 0; i < energies.length; i++) {
      const start = Math.max(0, i - medianWindowSize);
      const end = Math.min(energies.length, i + medianWindowSize);
      const windowArr = new Float32Array(energies.slice(start, end));
      const median = this.wasmProcessor.calculateMedian(windowArr);
      const mean = this.wasmProcessor.calculateMean(windowArr);
      const threshold = median + (mean - median) * (1 - sensitivity);
      thresholds.push(threshold * (1.5 - sensitivity * 0.5));
    }
    return thresholds;
  }
  calculateBpm(onsets, duration) {
    if (onsets.length < 4) {
      return { bpm: 120, confidence: 0 };
    }
    const intervals = [];
    for (let i = 1; i < onsets.length; i++) {
      intervals.push(onsets[i] - onsets[i - 1]);
    }
    const { minBpm, maxBpm } = this.config;
    const minInterval = 60 / maxBpm;
    const maxInterval = 60 / minBpm;
    const validIntervals = intervals.filter(
      (i) => i >= minInterval && i <= maxInterval
    );
    if (validIntervals.length < 3) {
      return { bpm: 120, confidence: 0 };
    }
    const bpmCandidates = /* @__PURE__ */ new Map();
    const bpmResolution = 1;
    for (const interval of validIntervals) {
      const bpm = Math.round(60 / interval / bpmResolution) * bpmResolution;
      if (bpm >= minBpm && bpm <= maxBpm) {
        bpmCandidates.set(bpm, (bpmCandidates.get(bpm) || 0) + 1);
      }
      const doubleBpm = Math.round(120 / interval / bpmResolution) * bpmResolution;
      if (doubleBpm >= minBpm && doubleBpm <= maxBpm) {
        bpmCandidates.set(doubleBpm, (bpmCandidates.get(doubleBpm) || 0) + 0.5);
      }
      const halfBpm = Math.round(30 / interval / bpmResolution) * bpmResolution;
      if (halfBpm >= minBpm && halfBpm <= maxBpm) {
        bpmCandidates.set(halfBpm, (bpmCandidates.get(halfBpm) || 0) + 0.3);
      }
    }
    let bestBpm = 120;
    let bestScore = 0;
    for (const [bpm, score] of bpmCandidates) {
      if (score > bestScore) {
        bestScore = score;
        bestBpm = bpm;
      }
    }
    const expectedBeats = duration * bestBpm / 60;
    const actualBeats = onsets.length;
    const confidence = Math.min(
      1,
      Math.max(0, 1 - Math.abs(expectedBeats - actualBeats) / expectedBeats)
    );
    return { bpm: bestBpm, confidence };
  }
  generateBeats(bpm, duration, onsets) {
    const beatInterval = 60 / bpm;
    const beats = [];
    let firstBeatTime = 0;
    if (onsets.length > 0) {
      const firstOnset = onsets[0];
      const offsetBeats = Math.round(firstOnset / beatInterval);
      firstBeatTime = firstOnset - offsetBeats * beatInterval;
      while (firstBeatTime < 0) firstBeatTime += beatInterval;
    }
    let beatIndex = 0;
    for (let time = firstBeatTime; time < duration; time += beatInterval) {
      const nearestOnset = this.findNearestOnset(
        time,
        onsets,
        beatInterval * 0.3
      );
      const strength = nearestOnset !== null ? 1 : 0.5;
      beats.push({
        time: nearestOnset !== null ? nearestOnset : time,
        strength,
        index: beatIndex
      });
      beatIndex++;
    }
    return beats;
  }
  findNearestOnset(time, onsets, tolerance) {
    let nearest = null;
    let minDist = tolerance;
    for (const onset of onsets) {
      const dist = Math.abs(onset - time);
      if (dist < minDist) {
        minDist = dist;
        nearest = onset;
      }
    }
    return nearest;
  }
  detectDownbeats(beats) {
    if (beats.length < 4) {
      return beats.filter((_, i) => i % 4 === 0).map((b) => b.time);
    }
    const downbeats = [];
    const strongBeats = beats.filter((b) => b.strength > 0.7);
    if (strongBeats.length > 0) {
      const firstStrong = strongBeats[0];
      const firstIndex = beats.findIndex((b) => b.time === firstStrong.time);
      for (let i = firstIndex; i < beats.length; i += 4) {
        downbeats.push(beats[i].time);
      }
    } else {
      for (let i = 0; i < beats.length; i += 4) {
        downbeats.push(beats[i].time);
      }
    }
    return downbeats;
  }
  generateBeatMarkersAtInterval(bpm, duration, startTime = 0, beatsPerBar = 4) {
    const beatInterval = 60 / bpm;
    const beats = [];
    let beatIndex = 0;
    for (let time = startTime; time < duration; time += beatInterval) {
      const isDownbeat = beatIndex % beatsPerBar === 0;
      beats.push({
        time,
        strength: isDownbeat ? 1 : 0.7,
        index: beatIndex
      });
      beatIndex++;
    }
    return beats;
  }
  snapTimeToNearestBeat(time, beats, snapThreshold = 0.1) {
    if (beats.length === 0) return time;
    let nearest = beats[0];
    let minDist = Math.abs(beats[0].time - time);
    for (const beat of beats) {
      const dist = Math.abs(beat.time - time);
      if (dist < minDist) {
        minDist = dist;
        nearest = beat;
      }
    }
    return minDist <= snapThreshold ? nearest.time : time;
  }
  getBeatsInRange(beats, startTime, endTime) {
    return beats.filter((b) => b.time >= startTime && b.time <= endTime);
  }
  dispose() {
    if (this.audioContext && this.audioContext instanceof AudioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}
let beatDetectionEngineInstance = null;
function getBeatDetectionEngine() {
  if (!beatDetectionEngineInstance) {
    beatDetectionEngineInstance = new BeatDetectionEngine();
  }
  return beatDetectionEngineInstance;
}

function analyzeAudioForHighlights(buffer, transcript, segmentDuration = 5) {
  const channelData = buffer.getChannelData(0);
  const sampleRate = buffer.sampleRate;
  const duration = buffer.duration;
  const segmentCount = Math.ceil(duration / segmentDuration);
  const segments = [];
  const silenceThreshold = Math.pow(10, -60 / 20);
  for (let i = 0; i < segmentCount; i++) {
    const segStart = i * segmentDuration;
    const segEnd = Math.min((i + 1) * segmentDuration, duration);
    const startSample = Math.floor(segStart * sampleRate);
    const endSample = Math.min(Math.floor(segEnd * sampleRate), channelData.length);
    let sumSquares = 0;
    let peak = 0;
    let maxAmp = 0;
    const sampleCount = endSample - startSample;
    for (let j = startSample; j < endSample; j++) {
      const sample = Math.abs(channelData[j]);
      sumSquares += sample * sample;
      peak = Math.max(peak, sample);
      maxAmp = Math.max(maxAmp, sample);
    }
    const rms = sampleCount > 0 ? Math.sqrt(sumSquares / sampleCount) : 0;
    const rmsDb = 20 * Math.log10(rms || 1e-4);
    const peakDb = 20 * Math.log10(peak || 1e-4);
    const isSilence = maxAmp < silenceThreshold;
    const wordsInSegment = transcript.filter(
      (w) => w.start >= segStart && w.start < segEnd
    );
    const segDuration = segEnd - segStart;
    const speechRate = segDuration > 0 ? wordsInSegment.length / segDuration : 0;
    segments.push({
      start: segStart,
      end: segEnd,
      rmsDb,
      peakDb,
      speechRate,
      isSilence
    });
  }
  return { segments, duration };
}

const DEFAULT_SUBTITLE_STYLE = {
  fontFamily: "Arial",
  fontSize: 24,
  color: "#ffffff",
  backgroundColor: "rgba(0, 0, 0, 0.7)",
  position: "bottom"
};
class TranscriptionService {
  config;
  audioContext = null;
  constructor(config) {
    this.config = {
      maxSegmentDuration: 5,
      maxWordsPerSegment: 10,
      ...config
    };
  }
  async transcribeClip(clip, mediaItem, onProgress) {
    try {
      onProgress?.({
        phase: "extracting",
        progress: 0,
        message: "Extracting audio from video..."
      });
      const audioBlob = await this.extractAudioFromClip(clip, mediaItem);
      onProgress?.({
        phase: "uploading",
        progress: 25,
        message: "Uploading audio for transcription..."
      });
      const whisperResponse = await this.sendToWhisper(audioBlob, onProgress);
      onProgress?.({
        phase: "processing",
        progress: 90,
        message: "Processing transcription..."
      });
      const subtitles = this.convertToSubtitles(whisperResponse, clip);
      onProgress?.({
        phase: "complete",
        progress: 100,
        message: `Generated ${subtitles.length} subtitles`
      });
      return subtitles;
    } catch (error) {
      onProgress?.({
        phase: "error",
        progress: 0,
        message: error instanceof Error ? error.message : "Transcription failed"
      });
      throw error;
    }
  }
  async extractAudioFromClip(clip, mediaItem) {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }
    let arrayBuffer;
    if (mediaItem.blob) {
      arrayBuffer = await mediaItem.blob.arrayBuffer();
    } else if (mediaItem.fileHandle) {
      const file = await mediaItem.fileHandle.getFile();
      arrayBuffer = await file.arrayBuffer();
    } else {
      throw new Error("No media source available for audio extraction");
    }
    const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    const inPoint = clip.inPoint || 0;
    const outPoint = clip.outPoint || audioBuffer.duration;
    const speed = clip.speed || 1;
    const duration = Math.min(outPoint - inPoint, clip.duration * speed);
    const sampleRate = audioBuffer.sampleRate;
    const startSample = Math.floor(inPoint * sampleRate);
    const endSample = Math.floor((inPoint + duration) * sampleRate);
    const numSamples = endSample - startSample;
    const offlineContext = new OfflineAudioContext(1, numSamples, sampleRate);
    const source = offlineContext.createBufferSource();
    const trimmedBuffer = offlineContext.createBuffer(
      1,
      numSamples,
      sampleRate
    );
    const channelData = trimmedBuffer.getChannelData(0);
    const sourceData = audioBuffer.getChannelData(0);
    for (let i = 0; i < numSamples; i++) {
      channelData[i] = sourceData[startSample + i] || 0;
    }
    source.buffer = trimmedBuffer;
    source.connect(offlineContext.destination);
    source.start(0);
    const renderedBuffer = await offlineContext.startRendering();
    return this.audioBufferToWav(renderedBuffer);
  }
  audioBufferToWav(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1;
    const bitDepth = 16;
    const bytesPerSample = bitDepth / 8;
    const blockAlign = numChannels * bytesPerSample;
    const byteRate = sampleRate * blockAlign;
    const dataSize = buffer.length * blockAlign;
    const headerSize = 44;
    const totalSize = headerSize + dataSize;
    const arrayBuffer = new ArrayBuffer(totalSize);
    const view = new DataView(arrayBuffer);
    const writeString = (offset2, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset2 + i, str.charCodeAt(i));
      }
    };
    writeString(0, "RIFF");
    view.setUint32(4, totalSize - 8, true);
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, "data");
    view.setUint32(40, dataSize, true);
    const channelData = buffer.getChannelData(0);
    let offset = 44;
    for (let i = 0; i < buffer.length; i++) {
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      const intSample = sample < 0 ? sample * 32768 : sample * 32767;
      view.setInt16(offset, intSample, true);
      offset += 2;
    }
    return new Blob([arrayBuffer], { type: "audio/wav" });
  }
  async sendToWhisper(audioBlob, onProgress) {
    const formData = new FormData();
    formData.append("audio", audioBlob, "audio.wav");
    if (this.config.language) {
      formData.append("language", this.config.language);
    }
    if (this.config.targetLanguage) {
      formData.append("target_language", this.config.targetLanguage);
    }
    onProgress?.({
      phase: "transcribing",
      progress: 30,
      message: "Uploading audio..."
    });
    const response = await fetch(this.config.apiEndpoint, {
      method: "POST",
      body: formData
    });
    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(
          "Rate limit reached. Please wait a minute before transcribing more audio. This free service is limited to 10 requests per minute."
        );
      }
      const errorText = await response.text();
      throw new Error(
        `Transcription failed: ${response.status} - ${errorText}`
      );
    }
    const submitResult = await response.json();
    if (!submitResult.jobId) {
      return submitResult;
    }
    const baseUrl = this.config.apiEndpoint.replace(/\/transcribe$/, "").replace(/\/$/, "");
    const pollUrl = `${baseUrl}/jobs/${submitResult.jobId}`;
    return this.pollForResult(pollUrl, onProgress);
  }
  async pollForResult(pollUrl, onProgress) {
    const maxAttempts = 120;
    const pollInterval = 3e3;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, pollInterval));
      const response = await fetch(pollUrl);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error("Transcription job not found");
        }
        continue;
      }
      const job = await response.json();
      if (job.status === "processing") {
        const progress = 30 + Math.round((job.progress || 0) * 0.6);
        onProgress?.({
          phase: "transcribing",
          progress,
          message: this.config.targetLanguage ? `Transcribing and translating to ${this.config.targetLanguage}...` : "Transcribing audio..."
        });
        continue;
      }
      if (job.status === "completed" && job.result) {
        return job.result;
      }
      if (job.status === "failed") {
        throw new Error(job.error || "Transcription failed on server");
      }
    }
    throw new Error("Transcription timed out after 6 minutes");
  }
  convertToSubtitles(response, clip) {
    if (!response.words || response.words.length === 0) {
      if (!response.text) return [];
      return [
        {
          id: this.generateId(),
          text: response.text.trim(),
          startTime: clip.startTime,
          endTime: clip.startTime + clip.duration,
          style: DEFAULT_SUBTITLE_STYLE,
          words: void 0,
          animationStyle: "none"
        }
      ];
    }
    return this.groupWordsIntoSubtitles(
      response.words,
      clip.startTime,
      clip.speed || 1
    );
  }
  groupWordsIntoSubtitles(words, clipStartTime, speed) {
    const subtitles = [];
    const maxWords = this.config.maxWordsPerSegment || 10;
    const maxDuration = this.config.maxSegmentDuration || 5;
    let currentWords = [];
    let groupStart = 0;
    for (const word of words) {
      if (currentWords.length === 0) {
        groupStart = word.start;
      }
      const wouldExceedWords = currentWords.length >= maxWords;
      const wouldExceedDuration = word.end - groupStart > maxDuration;
      const isPunctuation = /[.!?]$/.test(word.word);
      if ((wouldExceedWords || wouldExceedDuration) && currentWords.length > 0) {
        subtitles.push(
          this.createSubtitleFromWords(currentWords, clipStartTime, speed)
        );
        currentWords = [word];
        groupStart = word.start;
      } else {
        currentWords.push(word);
        if (isPunctuation && currentWords.length >= 3) {
          subtitles.push(
            this.createSubtitleFromWords(currentWords, clipStartTime, speed)
          );
          currentWords = [];
        }
      }
    }
    if (currentWords.length > 0) {
      subtitles.push(
        this.createSubtitleFromWords(currentWords, clipStartTime, speed)
      );
    }
    return subtitles;
  }
  createSubtitleFromWords(words, clipStartTime, speed) {
    const text = words.map((w) => w.word).join(" ").trim();
    const safeSpeed = speed || 1;
    const startTime = clipStartTime + words[0].start / safeSpeed;
    const endTime = clipStartTime + words[words.length - 1].end / safeSpeed;
    return {
      id: this.generateId(),
      text,
      startTime,
      endTime,
      style: DEFAULT_SUBTITLE_STYLE,
      words: words.map((w) => ({
        text: w.word,
        startTime: clipStartTime + w.start / safeSpeed,
        endTime: clipStartTime + w.end / safeSpeed
      })),
      animationStyle: "none"
    };
  }
  generateId() {
    return `sub-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
  dispose() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
}
let transcriptionServiceInstance = null;
function getTranscriptionService() {
  return transcriptionServiceInstance;
}
function initializeTranscriptionService(config) {
  if (transcriptionServiceInstance) {
    transcriptionServiceInstance.dispose();
  }
  transcriptionServiceInstance = new TranscriptionService(config);
  return transcriptionServiceInstance;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
function easeOutBounce(t) {
  const n1 = 7.5625;
  const d1 = 2.75;
  if (t < 1 / d1) {
    return n1 * t * t;
  } else if (t < 2 / d1) {
    return n1 * (t -= 1.5 / d1) * t + 0.75;
  } else if (t < 2.5 / d1) {
    return n1 * (t -= 2.25 / d1) * t + 0.9375;
  } else {
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  }
}
function renderNone(subtitle) {
  return {
    segments: [
      {
        text: subtitle.text,
        style: "normal",
        opacity: 1,
        scale: 1,
        offsetY: 0
      }
    ],
    visible: true
  };
}
function renderWordHighlight(subtitle, currentTime) {
  if (!subtitle.words || subtitle.words.length === 0) {
    return renderNone(subtitle);
  }
  const highlightColor = subtitle.style?.highlightColor || "#ffff00";
  const upcomingColor = subtitle.style?.upcomingColor;
  const segments = subtitle.words.map((word) => {
    const isActive = currentTime >= word.startTime && currentTime < word.endTime;
    const isPast = currentTime >= word.endTime;
    const isUpcoming = currentTime < word.startTime;
    let color;
    if (isActive) {
      color = highlightColor;
    } else if (isUpcoming && upcomingColor) {
      color = upcomingColor;
    }
    return {
      text: word.text,
      style: isActive ? "highlighted" : isPast ? "normal" : "normal",
      opacity: 1,
      scale: isActive ? 1.15 : 1,
      offsetY: isActive ? -2 : 0,
      color
    };
  });
  return { segments, visible: true };
}
function renderWordByWord(subtitle, currentTime) {
  if (!subtitle.words || subtitle.words.length === 0) {
    return renderNone(subtitle);
  }
  const activeWord = subtitle.words.find(
    (word) => currentTime >= word.startTime && currentTime < word.endTime
  );
  if (!activeWord) {
    const lastWord = subtitle.words[subtitle.words.length - 1];
    if (currentTime >= lastWord.endTime) {
      return {
        segments: [
          {
            text: lastWord.text,
            style: "normal",
            opacity: 1,
            scale: 1,
            offsetY: 0
          }
        ],
        visible: true
      };
    }
    return { segments: [], visible: false };
  }
  return {
    segments: [
      {
        text: activeWord.text,
        style: "active",
        opacity: 1,
        scale: 1,
        offsetY: 0
      }
    ],
    visible: true
  };
}
function renderKaraoke(subtitle, currentTime) {
  if (!subtitle.words || subtitle.words.length === 0) {
    return renderNone(subtitle);
  }
  const highlightColor = subtitle.style?.highlightColor || "#ffff00";
  const upcomingColor = subtitle.style?.upcomingColor || "rgba(255, 255, 255, 0.5)";
  const segments = subtitle.words.map((word) => {
    const wordDuration = word.endTime - word.startTime;
    const elapsed = currentTime - word.startTime;
    const progress = clamp(elapsed / wordDuration, 0, 1);
    const isUpcoming = currentTime < word.startTime;
    const isActive = currentTime >= word.startTime && currentTime < word.endTime;
    const isComplete = currentTime >= word.endTime;
    let style = "normal";
    let color;
    if (isUpcoming) {
      style = "normal";
      color = upcomingColor;
    } else if (isComplete) {
      style = "highlighted";
      color = highlightColor;
    } else if (isActive) {
      style = "active";
      color = `linear-gradient(90deg, ${highlightColor} ${progress * 100}%, ${upcomingColor} ${progress * 100}%)`;
    }
    return {
      text: word.text,
      style,
      opacity: 1,
      scale: isActive ? 1.05 : 1,
      offsetY: 0,
      color
    };
  });
  return { segments, visible: true };
}
function renderBounce(subtitle, currentTime) {
  if (!subtitle.words || subtitle.words.length === 0) {
    return renderNone(subtitle);
  }
  const animationDuration = 0.3;
  const segments = subtitle.words.map((word) => {
    const timeSinceStart = currentTime - word.startTime;
    const isVisible = currentTime >= word.startTime;
    if (!isVisible) {
      return {
        text: word.text,
        style: "hidden",
        opacity: 0,
        scale: 0,
        offsetY: 20
      };
    }
    const animProgress = clamp(timeSinceStart / animationDuration, 0, 1);
    const bounceProgress = easeOutBounce(animProgress);
    const isActive = currentTime >= word.startTime && currentTime < word.endTime;
    return {
      text: word.text,
      style: isActive ? "active" : "normal",
      opacity: bounceProgress,
      scale: 0.5 + bounceProgress * 0.5,
      offsetY: 20 * (1 - bounceProgress)
    };
  });
  return { segments, visible: true };
}
function renderTypewriter(subtitle, currentTime) {
  if (!subtitle.words || subtitle.words.length === 0) {
    return renderNone(subtitle);
  }
  const visibleWords = subtitle.words.filter(
    (word) => currentTime >= word.startTime
  );
  if (visibleWords.length === 0) {
    return { segments: [], visible: false };
  }
  const segments = visibleWords.map((word, index) => {
    const isLast = index === visibleWords.length - 1;
    const timeSinceStart = currentTime - word.startTime;
    const fadeInDuration = 0.1;
    const opacity = isLast ? clamp(timeSinceStart / fadeInDuration, 0, 1) : 1;
    return {
      text: word.text,
      style: "normal",
      opacity,
      scale: 1,
      offsetY: 0
    };
  });
  return { segments, visible: true };
}
function renderAnimatedCaption(subtitle, currentTime) {
  if (currentTime < subtitle.startTime || currentTime > subtitle.endTime) {
    return { segments: [], visible: false };
  }
  const animationStyle = subtitle.animationStyle || "none";
  switch (animationStyle) {
    case "word-highlight":
      return renderWordHighlight(subtitle, currentTime);
    case "word-by-word":
      return renderWordByWord(subtitle, currentTime);
    case "karaoke":
      return renderKaraoke(subtitle, currentTime);
    case "bounce":
      return renderBounce(subtitle, currentTime);
    case "typewriter":
      return renderTypewriter(subtitle, currentTime);
    case "none":
    default:
      return renderNone(subtitle);
  }
}
function getAnimationStyleDisplayName(style) {
  const names = {
    none: "Static",
    "word-highlight": "Word Highlight",
    "word-by-word": "Word by Word",
    karaoke: "Karaoke",
    bounce: "Bounce",
    typewriter: "Typewriter"
  };
  return names[style];
}
const CAPTION_ANIMATION_STYLES = [
  "none",
  "word-highlight",
  "word-by-word",
  "karaoke",
  "bounce",
  "typewriter"
];

const DEFAULT_BEAT_SYNC_CONFIG = {
  syncMode: "smart",
  beatSubdivision: 1,
  offsetMs: 0,
  snapToDownbeats: false
};
class BeatSyncEngine {
  async analyzeBeats(audioBlob, onProgress) {
    onProgress?.({
      phase: "analyzing",
      percent: 20,
      message: "Analyzing audio for beats..."
    });
    const beatEngine = getBeatDetectionEngine();
    const result = await beatEngine.analyzeFromBlob(audioBlob);
    onProgress?.({
      phase: "complete",
      percent: 100,
      message: `Detected ${result.bpm} BPM with ${result.beats.length} beats`
    });
    return result;
  }
  calculateSyncedTimings(clips, beatAnalysis, audioStartTime, config) {
    if (clips.length === 0 || beatAnalysis.beats.length === 0) {
      return [];
    }
    const sortedClips = [...clips].sort((a, b) => a.startTime - b.startTime);
    const beatTimes = this.getSubdividedBeats(beatAnalysis, config);
    const offsetSeconds = config.offsetMs / 1e3;
    const timings = [];
    if (beatTimes.length < 2) {
      return [];
    }
    const avgBeatInterval = (beatTimes[beatTimes.length - 1] - beatTimes[0]) / (beatTimes.length - 1);
    let currentBeatIndex = 0;
    for (const clip of sortedClips) {
      if (currentBeatIndex >= beatTimes.length) break;
      const beatTime = beatTimes[currentBeatIndex] + audioStartTime + offsetSeconds;
      switch (config.syncMode) {
        case "preserve-duration": {
          timings.push({
            clipId: clip.id,
            originalStartTime: clip.startTime,
            originalDuration: clip.duration,
            newStartTime: beatTime,
            newDuration: clip.duration
          });
          currentBeatIndex++;
          break;
        }
        case "one-per-beat": {
          const nextBeatIndex = Math.min(currentBeatIndex + 1, beatTimes.length - 1);
          const nextBeatTime = beatTimes[nextBeatIndex] + audioStartTime + offsetSeconds;
          const beatDuration = nextBeatTime - beatTime;
          timings.push({
            clipId: clip.id,
            originalStartTime: clip.startTime,
            originalDuration: clip.duration,
            newStartTime: beatTime,
            newDuration: Math.max(0.1, beatDuration)
          });
          currentBeatIndex++;
          break;
        }
        case "smart":
        default: {
          const beatsToSpan = Math.max(1, Math.round(clip.duration / avgBeatInterval));
          const endBeatIndex = Math.min(currentBeatIndex + beatsToSpan, beatTimes.length - 1);
          const endBeatTime = beatTimes[endBeatIndex] + audioStartTime + offsetSeconds;
          const newDuration = endBeatTime - beatTime;
          timings.push({
            clipId: clip.id,
            originalStartTime: clip.startTime,
            originalDuration: clip.duration,
            newStartTime: beatTime,
            newDuration: Math.max(0.1, newDuration)
          });
          currentBeatIndex = endBeatIndex;
          break;
        }
      }
    }
    return timings;
  }
  getSubdividedBeats(beatAnalysis, config) {
    const beats = config.snapToDownbeats ? beatAnalysis.beats.filter((_, i) => i % 4 === 0) : beatAnalysis.beats;
    if (config.beatSubdivision === 1) {
      return beats.map((b) => b.time);
    }
    const times = [];
    for (let i = 0; i < beats.length - 1; i++) {
      const beatDuration = beats[i + 1].time - beats[i].time;
      const subBeatDuration = beatDuration / config.beatSubdivision;
      for (let j = 0; j < config.beatSubdivision; j++) {
        times.push(beats[i].time + j * subBeatDuration);
      }
    }
    if (beats.length > 0) {
      times.push(beats[beats.length - 1].time);
    }
    return times;
  }
  snapClipToNearestBeat(clipStartTime, beatAnalysis, audioStartTime, maxSnapDistance = 0.2) {
    const relativeTime = clipStartTime - audioStartTime;
    let nearestBeat = beatAnalysis.beats[0];
    let minDistance = Math.abs(nearestBeat.time - relativeTime);
    for (const beat of beatAnalysis.beats) {
      const distance = Math.abs(beat.time - relativeTime);
      if (distance < minDistance) {
        minDistance = distance;
        nearestBeat = beat;
      }
    }
    if (minDistance <= maxSnapDistance) {
      return nearestBeat.time + audioStartTime;
    }
    return clipStartTime;
  }
}
let beatSyncEngineInstance = null;
function getBeatSyncEngine() {
  if (!beatSyncEngineInstance) {
    beatSyncEngineInstance = new BeatSyncEngine();
  }
  return beatSyncEngineInstance;
}

const SVG_ANIMATION_PRESETS = [
  {
    id: "none",
    name: "None",
    description: "No animation",
    category: "entrance",
    defaultDuration: 0,
    defaultEasing: "linear"
  },
  {
    id: "fade",
    name: "Fade",
    description: "Smooth fade in/out",
    category: "entrance",
    defaultDuration: 0.5,
    defaultEasing: "ease-out"
  },
  {
    id: "slide-left",
    name: "Slide from Right",
    description: "Slide in from the right side",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "slide-right",
    name: "Slide from Left",
    description: "Slide in from the left side",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "slide-up",
    name: "Slide from Bottom",
    description: "Slide in from below",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "slide-down",
    name: "Slide from Top",
    description: "Slide in from above",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "scale",
    name: "Scale",
    description: "Scale from zero to full size",
    category: "entrance",
    defaultDuration: 0.5,
    defaultEasing: "ease-out"
  },
  {
    id: "rotate",
    name: "Rotate",
    description: "Spin and fade in",
    category: "entrance",
    defaultDuration: 0.8,
    defaultEasing: "ease-out"
  },
  {
    id: "bounce",
    name: "Bounce",
    description: "Bouncy elastic effect",
    category: "entrance",
    defaultDuration: 0.8,
    defaultEasing: "cubic-bezier(0.68, -0.55, 0.265, 1.55)"
  },
  {
    id: "pop",
    name: "Pop",
    description: "Quick pop with overshoot",
    category: "entrance",
    defaultDuration: 0.5,
    defaultEasing: "cubic-bezier(0.175, 0.885, 0.32, 1.275)"
  },
  {
    id: "draw",
    name: "Draw",
    description: "SVG stroke drawing effect",
    category: "entrance",
    defaultDuration: 1.2,
    defaultEasing: "ease-in-out"
  },
  {
    id: "wipe-left",
    name: "Wipe Left",
    description: "Reveal from left edge",
    category: "entrance",
    defaultDuration: 0.7,
    defaultEasing: "ease-out"
  },
  {
    id: "wipe-right",
    name: "Wipe Right",
    description: "Reveal from right edge",
    category: "entrance",
    defaultDuration: 0.7,
    defaultEasing: "ease-out"
  },
  {
    id: "wipe-up",
    name: "Wipe Up",
    description: "Reveal from bottom",
    category: "entrance",
    defaultDuration: 0.7,
    defaultEasing: "ease-out"
  },
  {
    id: "wipe-down",
    name: "Wipe Down",
    description: "Reveal from top",
    category: "entrance",
    defaultDuration: 0.7,
    defaultEasing: "ease-out"
  },
  {
    id: "reveal-center",
    name: "Reveal Center",
    description: "Expand from center",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "reveal-edges",
    name: "Reveal Edges",
    description: "Collapse to center",
    category: "entrance",
    defaultDuration: 0.6,
    defaultEasing: "ease-out"
  },
  {
    id: "elastic",
    name: "Elastic",
    description: "Elastic bounce effect",
    category: "entrance",
    defaultDuration: 1,
    defaultEasing: "cubic-bezier(0.68, -0.55, 0.265, 1.55)"
  },
  {
    id: "flip-horizontal",
    name: "Flip Horizontal",
    description: "3D horizontal flip",
    category: "entrance",
    defaultDuration: 0.8,
    defaultEasing: "ease-out"
  },
  {
    id: "flip-vertical",
    name: "Flip Vertical",
    description: "3D vertical flip",
    category: "entrance",
    defaultDuration: 0.8,
    defaultEasing: "ease-out"
  }
];

const EDITING_TEMPLATE_CATEGORIES = [
  {
    id: "cinema",
    name: "Cinema",
    description: "Letterbox, grain, and dramatic finishing touches.",
    icon: "clapperboard"
  },
  {
    id: "glitch",
    name: "Glitch",
    description: "Digital breakup, scanlines, and signal drift.",
    icon: "zap"
  },
  {
    id: "retro",
    name: "Retro",
    description: "Tape, CRT, and old-film inspired looks.",
    icon: "tv"
  },
  {
    id: "social",
    name: "Social",
    description: "Recording overlays, countdowns, and creator framing.",
    icon: "smartphone"
  },
  {
    id: "branding",
    name: "Branding",
    description: "Watermarks, lower thirds, and copyright overlays.",
    icon: "badge"
  },
  {
    id: "color",
    name: "Color",
    description: "Fast mood changes through stacked correction presets.",
    icon: "palette"
  },
  {
    id: "overlay",
    name: "Overlay",
    description: "Frames, focus markers, and atmospheric graphic layers.",
    icon: "layers"
  },
  {
    id: "text-effects",
    name: "Text Effects",
    description: "Stylized motion captions and title accents.",
    icon: "type"
  },
  {
    id: "transitions",
    name: "Transitions",
    description: "Reserved for clip-to-clip recipe transitions.",
    icon: "shuffle"
  },
  {
    id: "ads",
    name: "Ads",
    description: "Reusable ad cards, product promos, and launch scenes.",
    icon: "megaphone"
  },
  {
    id: "app-ui-demos",
    name: "App UI Demos",
    description: "Animated interface walkthroughs and product UI moments.",
    icon: "monitor"
  },
  {
    id: "lower-thirds",
    name: "Lower Thirds",
    description: "Name straps, titles, and branded information bands.",
    icon: "panel-bottom"
  },
  {
    id: "product-shots",
    name: "Product Shots",
    description: "Media placeholders, feature callouts, and polished showcases.",
    icon: "box"
  },
  {
    id: "social-hooks",
    name: "Social Hooks",
    description: "Fast opening beats for short-form social videos.",
    icon: "sparkles"
  },
  {
    id: "kinetic-typography",
    name: "Kinetic Typography",
    description: "Animated type systems for captions, quotes, and slogans.",
    icon: "type"
  },
  {
    id: "logo-reveals",
    name: "Logo Reveals",
    description: "Logo animation starters for brand intros and outros.",
    icon: "badge"
  },
  {
    id: "end-screens",
    name: "End Screens",
    description: "Animated end cards, CTAs, and subscribe prompts.",
    icon: "flag"
  }
];

const ASPECT_RATIO_PRESETS = {
  "16:9": {
    name: "Landscape (16:9)",
    ratio: 16 / 9,
    width: 1920,
    height: 1080
  },
  "9:16": { name: "Portrait (9:16)", ratio: 9 / 16, width: 1080, height: 1920 },
  "1:1": { name: "Square (1:1)", ratio: 1, width: 1080, height: 1080 },
  "4:5": { name: "Portrait (4:5)", ratio: 4 / 5, width: 1080, height: 1350 },
  "4:3": { name: "Classic (4:3)", ratio: 4 / 3, width: 1440, height: 1080 },
  "21:9": {
    name: "Cinematic (21:9)",
    ratio: 21 / 9,
    width: 2560,
    height: 1080
  },
  custom: { name: "Custom", ratio: 16 / 9, width: 1920, height: 1080 }
};
const PLATFORM_PRESETS = {
  seenly-video: {
    name: "Seenly Video",
    ratio: 16 / 9,
    width: 1920,
    height: 1080,
    platform: "seenly-video"
  },
  seenly-clips: {
    name: "Seenly Clips (9:16)",
    ratio: 9 / 16,
    width: 1080,
    height: 1920,
    platform: "seenly-clips"
  },
  "seenly-reels": {
    name: "Seenly Clips (9:16)",
    ratio: 9 / 16,
    width: 1080,
    height: 1920,
    platform: "seenly-reels"
  },
  "seenly-feed": {
    name: "Seenly Social Feed",
    ratio: 1,
    width: 1080,
    height: 1080,
    platform: "seenly-feed"
  },
  "seenly-stories": {
    name: "Seenly Social Stories",
    ratio: 9 / 16,
    width: 1080,
    height: 1920,
    platform: "seenly-stories"
  },
  "seenly-video-shorts": {
    name: "Seenly Clips (9:16)",
    ratio: 9 / 16,
    width: 1080,
    height: 1920,
    platform: "seenly-video-shorts"
  },
  facebook: {
    name: "Facebook",
    ratio: 16 / 9,
    width: 1920,
    height: 1080,
    platform: "facebook"
  },
  twitter: {
    name: "Seenly Threads",
    ratio: 16 / 9,
    width: 1920,
    height: 1080,
    platform: "twitter"
  },
  linkedin: {
    name: "LinkedIn",
    ratio: 16 / 9,
    width: 1920,
    height: 1080,
    platform: "linkedin"
  }
};
const DEFAULT_REFRAME_SETTINGS = {
  targetAspectRatio: "9:16",
  trackingSpeed: 0.5,
  padding: 0.1,
  smoothing: 0.8,
  followSubject: true,
  centerBias: 0.3
};
class AutoReframeEngine {
  canvas = null;
  ctx = null;
  initialized = false;
  faceCache = /* @__PURE__ */ new Map();
  async initialize(onProgress) {
    if (this.initialized) return;
    onProgress?.(10, "Initializing auto-reframe engine...");
    this.canvas = new OffscreenCanvas(1920, 1080);
    this.ctx = this.canvas.getContext("2d");
    onProgress?.(100, "Auto-reframe engine ready");
    this.initialized = true;
  }
  isInitialized() {
    return this.initialized;
  }
  async analyzeClip(frames, frameRate, settings, onProgress) {
    if (!this.initialized || !this.ctx) {
      return {
        keyframes: [],
        outputWidth: 1920,
        outputHeight: 1080,
        success: false,
        message: "Engine not initialized"
      };
    }
    const targetConfig = this.getTargetConfig(settings);
    const keyframes = [];
    const sourceWidth = frames[0]?.width || 1920;
    const sourceHeight = frames[0]?.height || 1080;
    onProgress?.(0, "Analyzing video frames...");
    let lastCropX = 0;
    let lastCropY = 0;
    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      const time = i / frameRate;
      const progress = Math.round(i / frames.length * 100);
      onProgress?.(progress, `Analyzing frame ${i + 1}/${frames.length}`);
      const faces = await this.detectFaces(frame, i);
      const crop = this.calculateOptimalCrop(
        sourceWidth,
        sourceHeight,
        targetConfig.ratio,
        faces,
        settings,
        lastCropX,
        lastCropY
      );
      lastCropX = crop.x;
      lastCropY = crop.y;
      keyframes.push({
        time,
        cropX: crop.x,
        cropY: crop.y,
        cropWidth: crop.width,
        cropHeight: crop.height,
        scale: 1
      });
    }
    const smoothedKeyframes = this.smoothKeyframes(
      keyframes,
      settings.smoothing
    );
    onProgress?.(100, "Analysis complete");
    return {
      keyframes: smoothedKeyframes,
      outputWidth: targetConfig.width,
      outputHeight: targetConfig.height,
      success: true
    };
  }
  async reframeFrame(frame, keyframe, outputWidth, outputHeight) {
    if (!this.ctx || !this.canvas) {
      return frame;
    }
    this.canvas.width = outputWidth;
    this.canvas.height = outputHeight;
    this.ctx.drawImage(
      frame,
      keyframe.cropX,
      keyframe.cropY,
      keyframe.cropWidth,
      keyframe.cropHeight,
      0,
      0,
      outputWidth,
      outputHeight
    );
    return createImageBitmap(this.canvas);
  }
  getTargetConfig(settings) {
    if (settings.targetAspectRatio === "custom" && settings.customRatio) {
      const ratio = settings.customRatio;
      if (ratio >= 1) {
        return {
          name: "Custom",
          ratio,
          width: 1920,
          height: Math.round(1920 / ratio)
        };
      } else {
        return {
          name: "Custom",
          ratio,
          width: Math.round(1080 * ratio),
          height: 1080
        };
      }
    }
    return ASPECT_RATIO_PRESETS[settings.targetAspectRatio];
  }
  async detectFaces(frame, frameIndex) {
    if (this.faceCache.has(frameIndex)) {
      return this.faceCache.get(frameIndex);
    }
    const faces = this.detectFacesSimple(frame);
    this.faceCache.set(frameIndex, faces);
    return faces;
  }
  detectFacesSimple(frame) {
    if (!this.ctx || !this.canvas) return [];
    this.canvas.width = frame.width;
    this.canvas.height = frame.height;
    this.ctx.drawImage(frame, 0, 0);
    const imageData = this.ctx.getImageData(0, 0, frame.width, frame.height);
    const skinRegions = this.detectSkinRegions(imageData);
    if (skinRegions.length === 0) {
      return [
        {
          x: frame.width * 0.3,
          y: frame.height * 0.2,
          width: frame.width * 0.4,
          height: frame.height * 0.5,
          confidence: 0.3
        }
      ];
    }
    return skinRegions.map((region) => ({
      x: region.x,
      y: region.y,
      width: region.width,
      height: region.height,
      confidence: region.confidence
    }));
  }
  detectSkinRegions(imageData) {
    const { data, width, height } = imageData;
    const skinMap = new Uint8Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        if (this.isSkinColor(r, g, b)) {
          skinMap[y * width + x] = 1;
        }
      }
    }
    const regions = this.findConnectedRegions(skinMap, width, height);
    return regions.filter((r) => r.width > width * 0.05 && r.height > height * 0.05).filter((r) => {
      const aspectRatio = r.width / r.height;
      return aspectRatio > 0.5 && aspectRatio < 2;
    }).slice(0, 3).map((r) => ({ ...r, confidence: 0.7 }));
  }
  isSkinColor(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (r <= 95 || g <= 40 || b <= 20) return false;
    if (max - min <= 15) return false;
    if (Math.abs(r - g) <= 15) return false;
    if (r <= g || r <= b) return false;
    if (r > 220 && g > 210 && b > 170) return false;
    return true;
  }
  findConnectedRegions(skinMap, width, height) {
    const visited = new Uint8Array(width * height);
    const regions = [];
    const blockSize = 8;
    for (let by = 0; by < height; by += blockSize) {
      for (let bx = 0; bx < width; bx += blockSize) {
        const idx = by * width + bx;
        if (skinMap[idx] && !visited[idx]) {
          const region = this.floodFillRegion(
            skinMap,
            visited,
            width,
            height,
            bx,
            by,
            blockSize
          );
          if (region) {
            regions.push(region);
          }
        }
      }
    }
    return regions;
  }
  floodFillRegion(skinMap, visited, width, height, startX, startY, blockSize) {
    let minX = startX, maxX = startX;
    let minY = startY, maxY = startY;
    let pixelCount = 0;
    const stack = [[startX, startY]];
    while (stack.length > 0) {
      const [x, y] = stack.pop();
      const idx = y * width + x;
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      if (visited[idx] || !skinMap[idx]) continue;
      visited[idx] = 1;
      pixelCount++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      stack.push([x + blockSize, y]);
      stack.push([x - blockSize, y]);
      stack.push([x, y + blockSize]);
      stack.push([x, y - blockSize]);
    }
    if (pixelCount < 10) return null;
    return {
      x: minX,
      y: minY,
      width: maxX - minX + blockSize,
      height: maxY - minY + blockSize
    };
  }
  calculateOptimalCrop(sourceWidth, sourceHeight, targetRatio, faces, settings, lastCropX, lastCropY) {
    const sourceRatio = sourceWidth / sourceHeight;
    let cropWidth;
    let cropHeight;
    if (sourceRatio > targetRatio) {
      cropHeight = sourceHeight;
      cropWidth = cropHeight * targetRatio;
    } else {
      cropWidth = sourceWidth;
      cropHeight = cropWidth / targetRatio;
    }
    let targetX = (sourceWidth - cropWidth) / 2;
    let targetY = (sourceHeight - cropHeight) / 2;
    if (settings.followSubject && faces.length > 0) {
      const mainFace = faces.reduce(
        (a, b) => a.width * a.height * a.confidence > b.width * b.height * b.confidence ? a : b
      );
      const faceCenterX = mainFace.x + mainFace.width / 2;
      const faceCenterY = mainFace.y + mainFace.height / 2;
      const paddingOffset = settings.padding * Math.min(cropWidth, cropHeight);
      targetX = faceCenterX - cropWidth / 2 + paddingOffset * 0;
      targetY = faceCenterY - cropHeight * 0.35;
      targetX = targetX * (1 - settings.centerBias) + (sourceWidth - cropWidth) / 2 * settings.centerBias;
      targetY = targetY * (1 - settings.centerBias) + (sourceHeight - cropHeight) / 2 * settings.centerBias;
    }
    targetX = Math.max(0, Math.min(targetX, sourceWidth - cropWidth));
    targetY = Math.max(0, Math.min(targetY, sourceHeight - cropHeight));
    if (lastCropX !== 0 || lastCropY !== 0) {
      const smoothFactor = settings.trackingSpeed;
      targetX = lastCropX + (targetX - lastCropX) * smoothFactor;
      targetY = lastCropY + (targetY - lastCropY) * smoothFactor;
    }
    return {
      x: Math.round(targetX),
      y: Math.round(targetY),
      width: Math.round(cropWidth),
      height: Math.round(cropHeight)
    };
  }
  smoothKeyframes(keyframes, smoothing) {
    if (keyframes.length < 3 || smoothing === 0) return keyframes;
    const smoothed = [];
    const windowSize = Math.max(3, Math.round(smoothing * 10));
    for (let i = 0; i < keyframes.length; i++) {
      const start = Math.max(0, i - Math.floor(windowSize / 2));
      const end = Math.min(keyframes.length, i + Math.ceil(windowSize / 2));
      let sumX = 0, sumY = 0;
      let count = 0;
      for (let j = start; j < end; j++) {
        sumX += keyframes[j].cropX;
        sumY += keyframes[j].cropY;
        count++;
      }
      smoothed.push({
        ...keyframes[i],
        cropX: Math.round(sumX / count),
        cropY: Math.round(sumY / count)
      });
    }
    return smoothed;
  }
  getKeyframeAtTime(keyframes, time) {
    if (keyframes.length === 0) {
      return {
        time: 0,
        cropX: 0,
        cropY: 0,
        cropWidth: 1920,
        cropHeight: 1080,
        scale: 1
      };
    }
    if (time <= keyframes[0].time) return keyframes[0];
    if (time >= keyframes[keyframes.length - 1].time)
      return keyframes[keyframes.length - 1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (time >= keyframes[i].time && time < keyframes[i + 1].time) {
        const t = (time - keyframes[i].time) / (keyframes[i + 1].time - keyframes[i].time);
        return this.interpolateKeyframes(keyframes[i], keyframes[i + 1], t);
      }
    }
    return keyframes[keyframes.length - 1];
  }
  interpolateKeyframes(a, b, t) {
    const ease = t * t * (3 - 2 * t);
    return {
      time: a.time + (b.time - a.time) * t,
      cropX: Math.round(a.cropX + (b.cropX - a.cropX) * ease),
      cropY: Math.round(a.cropY + (b.cropY - a.cropY) * ease),
      cropWidth: Math.round(a.cropWidth + (b.cropWidth - a.cropWidth) * ease),
      cropHeight: Math.round(
        a.cropHeight + (b.cropHeight - a.cropHeight) * ease
      ),
      scale: a.scale + (b.scale - a.scale) * ease
    };
  }
  clearCache() {
    this.faceCache.clear();
  }
  dispose() {
    this.canvas = null;
    this.ctx = null;
    this.faceCache.clear();
    this.initialized = false;
  }
}
let autoReframeEngineInstance = null;
function getAutoReframeEngine() {
  return autoReframeEngineInstance;
}
function initializeAutoReframeEngine() {
  if (!autoReframeEngineInstance) {
    autoReframeEngineInstance = new AutoReframeEngine();
  }
  return autoReframeEngineInstance;
}

const CONFETTI_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff6b9d", "#845ef7"];
const FIRE_COLORS = ["#ff4500", "#ff6b00", "#ffb700", "#ffd700"];
const SPARKLE_COLORS = ["#ffffff", "#fffacd", "#fff8dc", "#ffffe0"];
const DUST_COLORS = ["#a0a0a0", "#808080", "#606060", "#404040"];
const MAGIC_COLORS = ["#9b59b6", "#8e44ad", "#3498db", "#2980b9", "#e91e63"];
const PARTICLE_PRESETS = [
  {
    id: "dissolve-soft",
    name: "Soft Dissolve",
    type: "dissolve",
    description: "Gentle dissolve effect with fading particles",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 200,
      speed: 30,
      speedVariance: 20,
      gravity: 10,
      colors: DUST_COLORS,
      size: { min: 2, max: 6 },
      opacity: { start: 0.8, end: 0 },
      lifetime: { min: 1, max: 3 },
      emissionRate: 100,
      fadeIn: 0.1,
      fadeOut: 0.5,
      blendMode: "normal"
    }
  },
  {
    id: "explode-burst",
    name: "Explosion Burst",
    type: "explode",
    description: "Dramatic explosion with fast-moving particles",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 300,
      speed: 400,
      speedVariance: 150,
      gravity: 300,
      colors: FIRE_COLORS,
      size: { min: 3, max: 12 },
      opacity: { start: 1, end: 0 },
      lifetime: { min: 0.5, max: 1.5 },
      emissionRate: 500,
      emissionShape: "circle",
      emissionRadius: 20,
      fadeOut: 0.4,
      blendMode: "add"
    }
  },
  {
    id: "implode-gather",
    name: "Implode Gather",
    type: "implode",
    description: "Particles gather toward the center",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 150,
      speed: 200,
      speedVariance: 50,
      gravity: 0,
      colors: MAGIC_COLORS,
      size: { min: 4, max: 10 },
      opacity: { start: 0, end: 1 },
      lifetime: { min: 0.8, max: 1.5 },
      emissionRate: 80,
      emissionShape: "circle",
      emissionRadius: 300,
      fadeIn: 0.3,
      fadeOut: 0.1,
      blendMode: "add"
    }
  },
  {
    id: "confetti-celebration",
    name: "Celebration Confetti",
    type: "confetti",
    description: "Colorful falling confetti for celebrations",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 200,
      speed: 150,
      speedVariance: 80,
      gravity: 200,
      wind: { x: 30, y: 0, z: 0 },
      turbulence: 50,
      colors: CONFETTI_COLORS,
      size: { min: 6, max: 14 },
      opacity: { start: 1, end: 0.8 },
      lifetime: { min: 2, max: 4 },
      emissionRate: 60,
      emissionShape: "rectangle",
      emissionRadius: 400,
      rotationSpeed: 5,
      fadeOut: 0.3,
      blendMode: "normal"
    }
  },
  {
    id: "dust-ambient",
    name: "Ambient Dust",
    type: "dust",
    description: "Subtle floating dust particles",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 80,
      speed: 15,
      speedVariance: 10,
      gravity: -5,
      turbulence: 20,
      colors: DUST_COLORS,
      size: { min: 1, max: 3 },
      opacity: { start: 0.4, end: 0.1 },
      lifetime: { min: 3, max: 8 },
      emissionRate: 10,
      emissionShape: "rectangle",
      emissionRadius: 500,
      fadeIn: 0.3,
      fadeOut: 0.5,
      blendMode: "normal"
    }
  },
  {
    id: "sparkle-magic",
    name: "Magic Sparkles",
    type: "sparkle",
    description: "Glittering sparkle effect",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 100,
      speed: 20,
      speedVariance: 15,
      gravity: 10,
      colors: SPARKLE_COLORS,
      size: { min: 2, max: 6 },
      opacity: { start: 1, end: 0 },
      lifetime: { min: 0.3, max: 0.8 },
      emissionRate: 80,
      emissionShape: "sphere",
      emissionRadius: 100,
      fadeIn: 0.1,
      fadeOut: 0.5,
      blendMode: "add"
    }
  },
  {
    id: "disintegrate-thanos",
    name: "Disintegration",
    type: "disintegrate",
    description: "Object breaks apart and fades away",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 400,
      speed: 60,
      speedVariance: 40,
      gravity: -30,
      wind: { x: 50, y: -20, z: 0 },
      turbulence: 30,
      colors: ["#a0a0a0", "#808080", "#606060"],
      size: { min: 2, max: 5 },
      opacity: { start: 1, end: 0 },
      lifetime: { min: 1, max: 2.5 },
      emissionRate: 200,
      emissionShape: "rectangle",
      emissionRadius: 200,
      fadeOut: 0.6,
      blendMode: "normal"
    }
  },
  {
    id: "pixelate-retro",
    name: "Pixel Break",
    type: "pixelate",
    description: "Breaks into pixel-like blocks",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 150,
      speed: 100,
      speedVariance: 50,
      gravity: 400,
      colors: ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff"],
      size: { min: 8, max: 16 },
      opacity: { start: 1, end: 0.5 },
      lifetime: { min: 0.5, max: 1.2 },
      emissionRate: 200,
      emissionShape: "rectangle",
      emissionRadius: 150,
      rotationSpeed: 3,
      fadeOut: 0.3,
      blendMode: "normal"
    }
  },
  {
    id: "shatter-glass",
    name: "Glass Shatter",
    type: "shatter",
    description: "Glass-breaking effect with sharp fragments",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 250,
      speed: 300,
      speedVariance: 150,
      gravity: 500,
      colors: ["#ffffff", "#e0e0e0", "#c0c0c0", "#a0a0a0"],
      size: { min: 3, max: 12 },
      opacity: { start: 0.9, end: 0.3 },
      lifetime: { min: 0.4, max: 1 },
      emissionRate: 400,
      emissionShape: "circle",
      emissionRadius: 50,
      rotationSpeed: 8,
      fadeOut: 0.4,
      blendMode: "normal"
    }
  },
  {
    id: "morph-transform",
    name: "Shape Morph",
    type: "morph",
    description: "Transform from one shape to another",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 200,
      speed: 50,
      speedVariance: 30,
      gravity: 0,
      colors: MAGIC_COLORS,
      size: { min: 4, max: 8 },
      opacity: { start: 0.8, end: 0.8 },
      lifetime: { min: 1, max: 2 },
      emissionRate: 100,
      emissionShape: "circle",
      emissionRadius: 150,
      fadeIn: 0.2,
      fadeOut: 0.2,
      blendMode: "add"
    }
  },
  {
    id: "fire-trail",
    name: "Fire Trail",
    type: "dust",
    description: "Fiery trailing particles",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 150,
      speed: 80,
      speedVariance: 40,
      gravity: -100,
      colors: FIRE_COLORS,
      size: { min: 4, max: 12 },
      opacity: { start: 0.9, end: 0 },
      lifetime: { min: 0.3, max: 0.8 },
      emissionRate: 120,
      emissionShape: "circle",
      emissionRadius: 20,
      fadeIn: 0.05,
      fadeOut: 0.6,
      blendMode: "add"
    }
  },
  {
    id: "snow-fall",
    name: "Snowfall",
    type: "dust",
    description: "Gentle falling snow",
    config: {
      ...DEFAULT_PARTICLE_CONFIG,
      particleCount: 100,
      speed: 30,
      speedVariance: 20,
      gravity: 50,
      wind: { x: 20, y: 0, z: 0 },
      turbulence: 30,
      colors: ["#ffffff", "#f0f0f0", "#e8e8e8"],
      size: { min: 2, max: 6 },
      opacity: { start: 0.8, end: 0.3 },
      lifetime: { min: 4, max: 8 },
      emissionRate: 20,
      emissionShape: "rectangle",
      emissionRadius: 600,
      rotationSpeed: 1,
      fadeIn: 0.2,
      fadeOut: 0.4,
      blendMode: "normal"
    }
  }
];
function getParticlePresetById(id) {
  return PARTICLE_PRESETS.find((p) => p.id === id);
}
function createEffectFromPreset(presetId, effectId, clipId, startTime, duration) {
  const preset = getParticlePresetById(presetId);
  if (!preset) return null;
  return {
    id: effectId,
    clipId,
    type: preset.type,
    startTime,
    duration,
    config: { ...preset.config },
    enabled: true
  };
}

export { AutoEditService as A, BeatDetectionEngine as B, CAPTION_ANIMATION_STYLES as C, DEFAULT_AUTO_EDIT_OPTIONS as D, EDITING_TEMPLATE_CATEGORIES as E, MUSIC_GENRES as M, PLATFORM_PRESETS as P, SFX_CATEGORIES as S, TEMPLATE_CATEGORIES as T, MOOD_TAGS as a, getAvailableBlendModes as b, getBlendModeName as c, DEFAULT_BEAT_DETECTION_CONFIG as d, getBeatDetectionEngine as e, analyzeAudioForHighlights as f, getAutoEditService as g, TranscriptionService as h, getTranscriptionService as i, initializeTranscriptionService as j, getAnimationStyleDisplayName as k, DEFAULT_BEAT_SYNC_CONFIG as l, BeatSyncEngine as m, getBeatSyncEngine as n, SVG_ANIMATION_PRESETS as o, ASPECT_RATIO_PRESETS as p, DEFAULT_REFRAME_SETTINGS as q, renderAnimatedCaption as r, AutoReframeEngine as s, getAutoReframeEngine as t, initializeAutoReframeEngine as u, DEFAULT_PARTICLE_CONFIG as v, PARTICLE_PRESETS as w, getParticlePresetById as x, createEffectFromPreset as y };
