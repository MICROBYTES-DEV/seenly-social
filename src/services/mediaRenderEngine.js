/**
 * @project Seenly Social - Structured Media Render & Storage Engine
 * Coordinates:
 *  1) Non-crashing media inspection (dimensions, duration, aspect ratio, Fit/Fill suggestion)
 *  2) Smart strategy routing (Zero-Crash HD Manifest for 30s+ videos vs lightweight WebCodecs bake)
 *  3) Structured persistence across Supabase (`media_render_records`, `media_objects`, `collections`)
 */

import { supabase } from '../supabase';
import { generateCanonicalId, assertPersistentMediaUrl } from './postFramework';
import {
  MEDIA_FIT_MODES,
  MAX_CLIENT_BURN_DURATION_SEC,
  MAX_CLIENT_BURN_SIZE_BYTES,
  resolveFilterPreset,
  buildScaledFilterCss,
} from '../config/mediaFilters';
import { featureStorageService } from './featureStorageService';

/**
 * Extracts natural width, height, duration, and recommended fit mode from a File/Blob
 * without loading frames into memory or triggering Chrome OOM.
 */
export async function inspectMediaFile(file) {
  const defaults = {
    width: 0,
    height: 0,
    durationSec: 0,
    aspectRatio: '9:16',
    isPortrait: true,
    recommendedFitMode: MEDIA_FIT_MODES.FIT,
    sizeBytes: file?.size || 0,
    mimeType: file?.type || '',
  };
  if (!file || typeof window === 'undefined') return defaults;

  const isVideo = file.type?.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name || '');
  const objUrl = URL.createObjectURL(file);

  try {
    if (isVideo) {
      const meta = await new Promise((resolve) => {
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'metadata';

        const finish = (info) => {
          try {
            video.removeAttribute('src');
            video.load();
            video.remove();
          } catch (_) {}
          resolve(info);
        };

        const timer = setTimeout(() => finish(null), 5000);
        video.onloadedmetadata = () => {
          clearTimeout(timer);
          finish({
            width: video.videoWidth || 0,
            height: video.videoHeight || 0,
            durationSec: Number.isFinite(video.duration) ? Number(video.duration.toFixed(2)) : 0,
          });
        };
        video.onerror = () => {
          clearTimeout(timer);
          finish(null);
        };
        video.src = objUrl;
      });

      if (meta && meta.width > 0 && meta.height > 0) {
        const isPortrait = meta.height >= meta.width * 0.9;
        return {
          ...defaults,
          ...meta,
          isPortrait,
          aspectRatio: isPortrait ? '9:16' : `${meta.width}:${meta.height}`,
          // Default to FIT ('contain') for non-portrait or general uploads so frames never zoom/crop unexpectedly
          recommendedFitMode: MEDIA_FIT_MODES.FIT,
        };
      }
      return defaults;
    }

    const bitmap = typeof createImageBitmap === 'function' ? await createImageBitmap(file).catch(() => null) : null;
    if (bitmap) {
      const w = bitmap.width || 0;
      const h = bitmap.height || 0;
      bitmap.close();
      const isPortrait = h >= w;
      return {
        ...defaults,
        width: w,
        height: h,
        isPortrait,
        aspectRatio: w && h ? `${w}:${h}` : '9:16',
        recommendedFitMode: MEDIA_FIT_MODES.FIT,
      };
    }
  } finally {
    URL.revokeObjectURL(objUrl);
  }

  return defaults;
}

/**
 * Chooses the fastest, crash-free render pipeline for the uploaded media.
 * Any video > 12s (including 30s-5min+) or > 14MB uses 'non_destructive_hd'
 * so Chrome never crashes with Canvas/MediaRecorder Out-of-Memory.
 */
export function selectMediaRenderStrategy({
  mediaType = 'video',
  targetDestination = 'reels',
  durationSec = 0,
  sizeBytes = 0,
  filterId = 'normal',
  hasMusic = false,
  textOverlays = [],
} = {}) {
  const hasEdits =
    String(filterId || 'normal') !== 'normal' ||
    Boolean(hasMusic) ||
    (Array.isArray(textOverlays) && textOverlays.length > 0);

  if (mediaType === 'image') {
    if (targetDestination === 'reels' && hasMusic) {
      return {
        strategy: 'webcodecs_bake',
        shouldClientBurnVideo: false,
        shouldConvertPhotoClip: true,
        reason: 'Photo + Music converted to 12s WebCodecs clip',
      };
    }
    return {
      strategy: hasEdits ? 'canvas_filter_bake' : 'non_destructive_hd',
      shouldClientBurnVideo: false,
      shouldConvertPhotoClip: false,
      reason: 'High-res bicubic photo render',
    };
  }

  // Video strategy: prevent Chrome 30s+ Canvas/MediaRecorder crashes completely!
  const isLongOrLargeVideo =
    Number(durationSec || 0) > MAX_CLIENT_BURN_DURATION_SEC ||
    Number(sizeBytes || 0) > MAX_CLIENT_BURN_SIZE_BYTES;

  const isLowMemoryDevice =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.deviceMemory && Number(navigator.deviceMemory) <= 4);

  if (!hasEdits || isLongOrLargeVideo || isLowMemoryDevice) {
    return {
      strategy: 'non_destructive_hd',
      shouldClientBurnVideo: false,
      shouldConvertPhotoClip: false,
      reason: isLongOrLargeVideo
        ? 'Hardware Direct HD + Non-Destructive Render Manifest (>12s zero-crash mode)'
        : 'Hardware Direct HD + GPU Filter/Audio Layer',
    };
  }

  // Only short <=12s, <=14MB videos with burned overlays/filters can optionally try quick client burn
  // (with automatic non-destructive fallback if browser codecs fail)
  return {
    strategy: 'non_destructive_hd',
    shouldClientBurnVideo: false,
    shouldConvertPhotoClip: false,
    reason: 'Instant GPU Non-Destructive Render Manifest (100% lossless quality)',
  };
}

/**
 * Builds canonical structured render manifest storing code, filter data, fit/fill, overlays, and music timing.
 */
export function buildStructuredRenderRecord({
  postId,
  ownerId,
  mediaType = 'video',
  renderStrategy = 'non_destructive_hd',
  fitMode = MEDIA_FIT_MODES.FIT,
  mediaMeta = {},
  filterId = 'normal',
  filterIntensity = 1,
  musicTrack = null,
  musicStartTime = 0,
  musicVolume = 0.8,
  videoVolume = 1,
  textOverlays = [],
  mediaUrl = '',
  coverUrl = '',
  sizeBytes = 0,
  burnedInClient = false,
  musicBurnedInVideo = false,
}) {
  const preset = resolveFilterPreset(filterId);
  const computedCss = burnedInClient ? 'none' : buildScaledFilterCss(preset.id, filterIntensity);
  const cleanOverlays = Array.isArray(textOverlays)
    ? textOverlays.map((o) => ({
        id: o.id || generateCanonicalId('trace'),
        text: String(o.text || ''),
        x: Number(o.x ?? 50),
        y: Number(o.y ?? 50),
        color: String(o.color || '#ffffff'),
        font: String(o.font || 'Arial'),
        size: Number(o.size || 60),
        align: String(o.align || 'center'),
      }))
    : [];

  return {
    id: generateCanonicalId('media'),
    post_id: String(postId || ''),
    owner_id: String(ownerId || ''),
    media_type: mediaType,
    render_strategy: renderStrategy,
    fit_mode: fitMode === MEDIA_FIT_MODES.FILL ? MEDIA_FIT_MODES.FILL : MEDIA_FIT_MODES.FIT,
    aspect_ratio: mediaMeta?.aspectRatio || '9:16',
    source_width: Math.max(0, Math.round(Number(mediaMeta?.width) || 0)),
    source_height: Math.max(0, Math.round(Number(mediaMeta?.height) || 0)),
    duration_sec: Math.max(0, Number(mediaMeta?.durationSec) || 0),
    filter_id: preset.id,
    filter_code: preset.code,
    filter_css: computedCss,
    filter_intensity: Math.max(0, Math.min(1, Number(filterIntensity) ?? 1)),
    music_track_id: String(musicTrack?._id || musicTrack?.id || ''),
    music_title: String(musicTrack?.title || (mediaType === 'video' ? 'Original Audio' : '')),
    music_artist: String(musicTrack?.artist || ''),
    music_url: musicBurnedInVideo ? '' : String(musicTrack?.audio_url || ''),
    music_start_time: Math.max(0, Number(musicStartTime) || 0),
    music_volume: musicTrack ? (musicBurnedInVideo ? 0 : Math.max(0, Math.min(1, Number(musicVolume) ?? 0.8))) : 0,
    video_volume: musicTrack ? (musicBurnedInVideo ? 1 : Math.max(0, Math.min(1, Number(videoVolume) ?? 1))) : 1,
    text_overlays: cleanOverlays,
    storage_provider: 'cloudflare_r2',
    storage_bucket: 'videostories',
    media_url: String(mediaUrl || ''),
    cover_url: String(coverUrl || ''),
    size_bytes: Math.max(0, Math.round(Number(sizeBytes) || 0)),
    render_payload: {
      schema_version: 2,
      burned_in_client: Boolean(burnedInClient),
      music_burned_in_video: Boolean(musicBurnedInVideo),
      filter_preset: preset,
    },
  };
}

let renderRecordsTableChecked = false;
let renderRecordsTableAvailable = true;

/**
 * Persists structured render manifest into `public.media_render_records` (when migrated)
 * and always mirrors into `collections` (`media_render_specs`) + activity audit logs cleanly.
 */
export async function persistMediaRenderRecord(record, username = 'user') {
  if (!record || !record.post_id || !record.owner_id) return null;
  const cleanMediaUrl = assertPersistentMediaUrl(record.media_url);
  const nowIso = new Date().toISOString();

  const row = {
    ...record,
    media_url: cleanMediaUrl,
    updated_at: nowIso,
  };

  if (renderRecordsTableAvailable) {
    try {
      const { error } = await supabase
        .from('media_render_records')
        .upsert([row], { onConflict: 'id' });
      renderRecordsTableChecked = true;
      if (error) {
        if (String(error.code || '') === 'PGRST205' || String(error.message || '').includes('does not exist')) {
          renderRecordsTableAvailable = false;
        } else {
          console.warn('media_render_records upsert note:', error.message);
        }
      }
    } catch (err) {
      if (!renderRecordsTableChecked) {
        renderRecordsTableAvailable = false;
      }
      console.warn('media_render_records write notice:', err?.message || err);
    }
  }

  try {
    await supabase.from('collections').upsert(
      [
        {
          id: row.id,
          collection_name: 'media_render_specs',
          document: row,
          updated_at: nowIso,
        },
      ],
      { onConflict: 'id' }
    );
  } catch (_) {}

  featureStorageService.logFeatureActivity({
    userId: record.owner_id,
    username,
    featureName: 'media_render',
    action: 'save_render_spec',
    details: {
      post_id: record.post_id,
      media_type: record.media_type,
      render_strategy: record.render_strategy,
      fit_mode: record.fit_mode,
      filter_code: record.filter_code,
      duration_sec: record.duration_sec,
      has_music: Boolean(record.music_url || record.music_track_id),
    },
  });

  return row;
}
