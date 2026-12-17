/**
 * @project Seenly Social - Centralized Media Filter Registry & Transform Spec
 * Single source of truth shared between Studio preview, Canvas/WebCodecs bake,
 * Reels playback, Home Feed playback, and Supabase `media_filter_presets`.
 */

export const MEDIA_FIT_MODES = {
  FIT: 'contain',
  FILL: 'cover',
};

// Safe client-side burn thresholds: longer/larger videos automatically use
// Zero-Crash Non-Destructive HD Streaming + Supabase Render Record instead of
// multi-GB MediaRecorder Canvas re-encoding that crashes Chrome tabs.
export const MAX_CLIENT_BURN_DURATION_SEC = 12;
export const MAX_CLIENT_BURN_SIZE_BYTES = 14 * 1024 * 1024; // 14MB

export const MEDIA_FILTERS = [
  {
    id: 'normal',
    code: 'FILT_NORMAL',
    name: 'Normal',
    category: 'basic',
    css: 'none',
    params: { contrast: 1, saturate: 1, brightness: 1, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-stone-400 to-stone-600',
  },
  {
    id: 'clarendon',
    code: 'FILT_CLARENDON',
    name: 'Clarendon',
    category: 'pop',
    css: 'contrast(1.2) saturate(1.35) brightness(1.04)',
    params: { contrast: 1.2, saturate: 1.35, brightness: 1.04, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-sky-400 to-indigo-600',
  },
  {
    id: 'juno',
    code: 'FILT_JUNO',
    name: 'Juno',
    category: 'warm',
    css: 'contrast(1.15) saturate(1.45) sepia(0.08)',
    params: { contrast: 1.15, saturate: 1.45, brightness: 1, sepia: 0.08, hueRotate: 0, grayscale: 0 },
    swatch: 'from-amber-400 to-rose-500',
  },
  {
    id: 'lark',
    code: 'FILT_LARK',
    name: 'Lark',
    category: 'bright',
    css: 'contrast(0.95) brightness(1.12) saturate(1.15)',
    params: { contrast: 0.95, saturate: 1.15, brightness: 1.12, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-emerald-300 to-teal-500',
  },
  {
    id: 'glow',
    code: 'FILT_GLOW',
    name: 'Soft Glow',
    category: 'portrait',
    css: 'brightness(1.1) contrast(1.05) saturate(1.2)',
    params: { contrast: 1.05, saturate: 1.2, brightness: 1.1, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-pink-300 to-rose-400',
  },
  {
    id: 'vivid',
    code: 'FILT_VIVID',
    name: 'Vivid HD',
    category: 'pop',
    css: 'contrast(1.18) saturate(1.42) brightness(1.03)',
    params: { contrast: 1.18, saturate: 1.42, brightness: 1.03, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-violet-400 to-fuchsia-600',
  },
  {
    id: 'warm',
    code: 'FILT_SUNSET',
    name: 'Sunset',
    category: 'warm',
    css: 'sepia(0.22) saturate(1.35) hue-rotate(-12deg)',
    params: { contrast: 1, saturate: 1.35, brightness: 1, sepia: 0.22, hueRotate: -12, grayscale: 0 },
    swatch: 'from-orange-400 to-red-500',
  },
  {
    id: 'mocha',
    code: 'FILT_MOCHA',
    name: 'Mocha',
    category: 'warm',
    css: 'sepia(0.28) contrast(1.12) brightness(0.98) saturate(1.1)',
    params: { contrast: 1.12, saturate: 1.1, brightness: 0.98, sepia: 0.28, hueRotate: 0, grayscale: 0 },
    swatch: 'from-amber-700 to-stone-800',
  },
  {
    id: 'vintage',
    code: 'FILT_VINTAGE',
    name: 'Vintage',
    category: 'retro',
    css: 'sepia(0.38) contrast(1.1) brightness(0.95)',
    params: { contrast: 1.1, saturate: 1, brightness: 0.95, sepia: 0.38, hueRotate: 0, grayscale: 0 },
    swatch: 'from-amber-600 to-stone-700',
  },
  {
    id: 'cinematic',
    code: 'FILT_CINEMA',
    name: 'Cinema',
    category: 'cinema',
    css: 'contrast(1.28) saturate(1.1) brightness(0.92)',
    params: { contrast: 1.28, saturate: 1.1, brightness: 0.92, sepia: 0, hueRotate: 0, grayscale: 0 },
    swatch: 'from-slate-600 to-zinc-900',
  },
  {
    id: 'cyberpunk',
    code: 'FILT_CYBER',
    name: 'Cyber',
    category: 'creative',
    css: 'hue-rotate(290deg) saturate(1.45) contrast(1.15)',
    params: { contrast: 1.15, saturate: 1.45, brightness: 1, sepia: 0, hueRotate: 290, grayscale: 0 },
    swatch: 'from-fuchsia-500 to-cyan-500',
  },
  {
    id: 'bw',
    code: 'FILT_NOIR',
    name: 'Noir',
    category: 'mono',
    css: 'grayscale(1) contrast(1.3)',
    params: { contrast: 1.3, saturate: 1, brightness: 1, sepia: 0, hueRotate: 0, grayscale: 1 },
    swatch: 'from-zinc-400 to-zinc-900',
  },
];

export function resolveFilterPreset(filterId = 'normal') {
  const clean = String(filterId || 'normal').trim().toLowerCase();
  return MEDIA_FILTERS.find((f) => f.id === clean || f.code.toLowerCase() === clean) || MEDIA_FILTERS[0];
}

/**
 * Scales a filter preset's visual parameters smoothly by intensity in [0, 1].
 */
export function buildScaledFilterCss(filterId = 'normal', intensity = 1) {
  const preset = resolveFilterPreset(filterId);
  const t = Math.max(0, Math.min(1, Number.isFinite(Number(intensity)) ? Number(intensity) : 1));
  if (preset.id === 'normal' || t <= 0.01) return 'none';
  if (t >= 0.99) return preset.css;

  const p = preset.params || {};
  const lerp = (target, base = 1) => Number((base + (target - base) * t).toFixed(3));
  const parts = [];
  if (p.contrast !== undefined && p.contrast !== 1) parts.push(`contrast(${lerp(p.contrast, 1)})`);
  if (p.brightness !== undefined && p.brightness !== 1) parts.push(`brightness(${lerp(p.brightness, 1)})`);
  if (p.saturate !== undefined && p.saturate !== 1) parts.push(`saturate(${lerp(p.saturate, 1)})`);
  if (p.sepia) parts.push(`sepia(${lerp(p.sepia, 0)})`);
  if (p.grayscale) parts.push(`grayscale(${lerp(p.grayscale, 0)})`);
  if (p.hueRotate) parts.push(`hue-rotate(${Math.round(p.hueRotate * t)}deg)`);

  return parts.length > 0 ? parts.join(' ') : 'none';
}
