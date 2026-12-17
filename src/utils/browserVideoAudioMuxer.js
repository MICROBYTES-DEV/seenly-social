/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @module browserVideoAudioMuxer
 * @description Browser Media Processing Engine powered by Mediabunny (WebCodecs MP4/WebM),
 * OfflineAudioContext mixing, and same-origin audio proxy (/api/media/audio-proxy).
 * Burns filters, text overlays, and background music directly into video & photo-clip files.
 * @license GPL-3.0
 */

import {
  Output,
  Mp4OutputFormat,
  WebMOutputFormat,
  BufferTarget,
  CanvasSource,
  AudioBufferSource,
  getFirstEncodableVideoCodec,
  getFirstEncodableAudioCodec,
  QUALITY_HIGH,
  QUALITY_MEDIUM,
} from 'mediabunny';

function drawTextOverlaysOnCanvas(ctx, width, height, textOverlays = []) {
  if (!Array.isArray(textOverlays) || textOverlays.length === 0) return;
  textOverlays.forEach((overlay) => {
    if (!overlay?.text) return;
    const fontScale = width / 1080;
    const fontSize = (overlay.size || 60) * fontScale;
    ctx.save();
    ctx.font = `bold ${fontSize}px ${overlay.font || 'Arial, sans-serif'}`;
    ctx.fillStyle = overlay.color || '#ffffff';
    ctx.textAlign = overlay.align || 'center';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    ctx.lineWidth = Math.max(2, 3 * fontScale);
    ctx.strokeStyle = 'black';
    const x = ((overlay.x ?? 50) / 100) * width;
    const y = ((overlay.y ?? 50) / 100) * height;
    ctx.strokeText(overlay.text, x, y);
    ctx.fillText(overlay.text, x, y);
    ctx.restore();
  });
}

/**
 * Fetches audio bytes safely: tries direct CORS first, then same-origin Cloudflare Pages proxy.
 */
async function fetchAudioArrayBufferCorsSafe(audioUrl) {
  if (!audioUrl) return null;
  try {
    const directRes = await fetch(audioUrl, {
      mode: 'cors',
      signal: AbortSignal.timeout(7000),
    });
    if (directRes.ok) {
      const ct = (directRes.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('text/html')) {
        return await directRes.arrayBuffer();
      }
    }
  } catch {
    // Fall back to same-origin proxy below
  }

  const proxyUrl = `/api/media/audio-proxy?url=${encodeURIComponent(audioUrl)}`;
  const proxyRes = await fetch(proxyUrl, { signal: AbortSignal.timeout(12000) });
  if (!proxyRes.ok) {
    throw new Error(`Audio proxy returned ${proxyRes.status}`);
  }
  const proxyCt = (proxyRes.headers.get('content-type') || '').toLowerCase();
  if (proxyCt.includes('text/html')) {
    throw new Error('Audio proxy returned non-audio response');
  }
  return await proxyRes.arrayBuffer();
}

/**
 * Decodes music URL into an AudioBuffer sliced & looped cleanly for `duration` seconds.
 */
async function decodeAndSliceAudio(audioUrl, startTime = 0, targetDuration = 12, volume = 0.85) {
  const rawBuffer = await fetchAudioArrayBufferCorsSafe(audioUrl);
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) throw new Error('Web Audio API unavailable');
  const tempCtx = new AudioCtx();
  try {
    const decoded = await tempCtx.decodeAudioData(rawBuffer.slice(0));
    const sampleRate = decoded.sampleRate || 44100;
    const channels = Math.min(2, decoded.numberOfChannels || 2);
    const frameCount = Math.max(1, Math.floor(targetDuration * sampleRate));

    const offline = new OfflineAudioContext(channels, frameCount, sampleRate);
    const gainNode = offline.createGain();
    gainNode.gain.value = Math.max(0, Math.min(1, Number(volume) ?? 0.85));
    gainNode.connect(offline.destination);

    const srcDuration = decoded.duration || 30;
    const safeOffset = Math.max(0, Math.min(Number(startTime) || 0, Math.max(0, srcDuration - 1)));
    let timelineCursor = 0;
    let firstPass = true;

    while (timelineCursor < targetDuration) {
      const srcNode = offline.createBufferSource();
      srcNode.buffer = decoded;
      srcNode.connect(gainNode);
      const offset = firstPass ? safeOffset : 0;
      const playLen = Math.min(targetDuration - timelineCursor, Math.max(0.5, srcDuration - offset));
      srcNode.start(timelineCursor, offset, playLen);
      timelineCursor += playLen;
      firstPass = false;
    }

    return await offline.startRendering();
  } finally {
    tempCtx.close().catch(() => {});
  }
}

/**
 * Picks optimal Mediabunny container + encodable video/audio codecs supported by the device.
 */
async function resolveMediabunnyConfig(width, height) {
  const canMp4Video = await getFirstEncodableVideoCodec(['avc', 'vp9', 'av1'], { width, height });
  const canMp4Audio = await getFirstEncodableAudioCodec(['aac', 'opus']);
  if (canMp4Video && canMp4Audio) {
    return {
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      videoCodec: canMp4Video,
      audioCodec: canMp4Audio,
      ext: 'mp4',
      mime: 'video/mp4',
    };
  }
  const webmFormat = new WebMOutputFormat();
  const canWebmVideo = await getFirstEncodableVideoCodec(webmFormat.getSupportedVideoCodecs(), { width, height });
  const canWebmAudio = await getFirstEncodableAudioCodec(webmFormat.getSupportedAudioCodecs());
  if (canWebmVideo && canWebmAudio) {
    return {
      format: webmFormat,
      videoCodec: canWebmVideo,
      audioCodec: canWebmAudio,
      ext: 'webm',
      mime: 'video/webm',
    };
  }
  return null;
}

/**
 * Converts a still Photo + CSS Filter + Text Overlays + Selected Music into a crisp MP4/WebM Clip
 * powered by Mediabunny (WebCodecs) with MediaRecorder fallback.
 */
export async function convertPhotoWithMusicToVideo(imageFile, audioUrl, options = {}) {
  const {
    duration = 12,
    startTime = 0,
    musicVolume = 0.9,
    filterCss = 'none',
    textOverlays = [],
    onProgress = () => {},
  } = options;

  const img = new Image();
  const imgUrl = URL.createObjectURL(imageFile);

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('Failed to load image for clip rendering'));
      img.src = imgUrl;
    });

    const maxDim = 1080;
    const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 720, img.naturalHeight || 1280));
    // WebCodecs H.264 requires even width/height
    const width = Math.max(2, Math.floor(((img.naturalWidth || 720) * ratio) / 2) * 2);
    const height = Math.max(2, Math.floor(((img.naturalHeight || 1280) * ratio) / 2) * 2);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.filter = filterCss && filterCss !== 'none' ? filterCss : 'none';
    ctx.drawImage(img, 0, 0, width, height);
    ctx.filter = 'none';
    drawTextOverlaysOnCanvas(ctx, width, height, textOverlays);

    let audioBuffer = null;
    if (audioUrl) {
      audioBuffer = await decodeAndSliceAudio(audioUrl, startTime, duration, musicVolume);
    }

    onProgress(25);
    const mbConfig =
      typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined'
        ? await resolveMediabunnyConfig(width, height).catch(() => null)
        : null;

    if (mbConfig) {
      const output = new Output({
        format: mbConfig.format,
        target: new BufferTarget(),
      });
      const videoSource = new CanvasSource(canvas, {
        codec: mbConfig.videoCodec,
        bitrate: QUALITY_MEDIUM,
      });
      output.addVideoTrack(videoSource);

      let audioSource = null;
      if (audioBuffer) {
        audioSource = new AudioBufferSource({
          codec: mbConfig.audioCodec,
          bitrate: QUALITY_HIGH,
        });
        output.addAudioTrack(audioSource);
      }

      await output.start();
      const fps = 15;
      const totalFrames = Math.ceil(duration * fps);
      const dt = 1 / fps;

      if (audioSource && audioBuffer) {
        await audioSource.add(audioBuffer);
      }
      for (let i = 0; i < totalFrames; i++) {
        await videoSource.add(i * dt, dt);
        if (i % 15 === 0) {
          onProgress(25 + Math.floor((i / totalFrames) * 70));
        }
      }
      await output.finalize();
      onProgress(98);

      const finalBlob = new Blob([output.target.buffer], { type: mbConfig.mime });
      return new File([finalBlob], `seenly_photo_clip_${Date.now()}.${mbConfig.ext}`, {
        type: mbConfig.mime,
      });
    }

    // Fallback: Canvas MediaStream + AudioBufferSourceNode + MediaRecorder
    if (!audioBuffer) {
      throw new Error('Browser does not support WebCodecs photo-to-video without audio track');
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const liveCtx = new AudioCtx();
    if (liveCtx.state === 'suspended') await liveCtx.resume();
    const dest = liveCtx.createMediaStreamDestination();
    const bufSource = liveCtx.createBufferSource();
    bufSource.buffer = audioBuffer;
    bufSource.connect(dest);

    const canvasStream = canvas.captureStream(15);
    const combined = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const mime =
      ['video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) =>
        MediaRecorder.isTypeSupported(m)
      ) || 'video/webm';
    const chunks = [];
    const rec = new MediaRecorder(combined, { mimeType: mime, videoBitsPerSecond: 2500000 });
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    return await new Promise((resolve, reject) => {
      const doneTimer = setTimeout(() => {
        if (rec.state === 'recording') rec.stop();
      }, duration * 1000);
      rec.onstop = () => {
        clearTimeout(doneTimer);
        liveCtx.close().catch(() => {});
        const blob = new Blob(chunks, { type: mime });
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        resolve(new File([blob], `seenly_photo_clip_${Date.now()}.${ext}`, { type: mime }));
      };
      rec.onerror = (e) => {
        clearTimeout(doneTimer);
        liveCtx.close().catch(() => {});
        reject(e?.error || new Error('MediaRecorder photo conversion failed'));
      };
      rec.start(200);
      bufSource.start(0);
    });
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}

/**
 * Merges Video + Background Music (CORS-safe via proxy) + CSS Filter + Text Overlays in browser.
 */
export async function mergeVideoAndAudioInBrowser(videoFileOrBlob, audioUrl, options = {}) {
  const {
    startTime = 0,
    videoVolume = 1,
    musicVolume = 1,
    filterCss = 'none',
    onProgress = () => {},
    textOverlays = [],
  } = options;

  return new Promise(async (resolve, reject) => {
    let videoEl = null;
    let audioCtx = null;
    let recorder = null;
    let combinedStreamRef = null;
    let cleanupDone = false;
    let rafId = null;
    let safetyTimer = null;
    let progressInterval = null;
    let videoObjectUrl = null;
    let musicSourceNode = null;

    const cleanup = () => {
      if (cleanupDone) return;
      cleanupDone = true;
      try {
        if (rafId) cancelAnimationFrame(rafId);
        if (safetyTimer) clearTimeout(safetyTimer);
        if (progressInterval) clearInterval(progressInterval);
        if (musicSourceNode) {
          try { musicSourceNode.stop(); } catch {}
        }
        if (combinedStreamRef) {
          try { combinedStreamRef.getTracks().forEach((t) => t.stop()); } catch {}
        }
        if (videoEl) {
          videoEl.pause();
          videoEl.removeAttribute('src');
          videoEl.load();
          if (videoEl.parentNode) videoEl.parentNode.removeChild(videoEl);
        }
        if (videoObjectUrl) {
          URL.revokeObjectURL(videoObjectUrl);
        }
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
      } catch {}
    };

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error('Web Audio API not supported in this browser');
      }

      // 1. Prepare Video Element
      videoEl = document.createElement('video');
      videoEl.muted = false;
      videoEl.playsInline = true;
      videoEl.crossOrigin = 'anonymous';
      videoObjectUrl = URL.createObjectURL(videoFileOrBlob);
      videoEl.src = videoObjectUrl;
      videoEl.style.position = 'absolute';
      videoEl.style.opacity = '0';
      videoEl.style.pointerEvents = 'none';
      document.body.appendChild(videoEl);

      await Promise.race([
        new Promise((res, rej) => {
          videoEl.onloadedmetadata = () => {
            videoEl.style.width = `${videoEl.videoWidth || 720}px`;
            videoEl.style.height = `${videoEl.videoHeight || 1280}px`;
            res();
          };
          videoEl.onerror = () => rej(new Error('Failed to load video metadata'));
        }),
        new Promise((_, rej) => setTimeout(() => rej(new Error('Video metadata timed out')), 10000)),
      ]);

      const duration = Math.min(videoEl.duration || 15, 15);

      // 2. Decode Music Track cleanly via direct CORS or same-origin proxy
      let decodedMusicBuffer = null;
      if (audioUrl) {
        try {
          decodedMusicBuffer = await decodeAndSliceAudio(audioUrl, startTime, duration + 1, musicVolume);
        } catch (musicErr) {
          console.warn('Music decode/proxy fallback note:', musicErr?.message);
          if ((!filterCss || filterCss === 'none') && (!textOverlays || textOverlays.length === 0)) {
            cleanup();
            reject(new Error('Could not decode music track for burning; keeping metadata'));
            return;
          }
        }
      }

      audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }
      const dest = audioCtx.createMediaStreamDestination();

      // 3. Connect Original Video Audio Track to Gain (only when videoVolume > 0)
      try {
        const videoSource = audioCtx.createMediaElementSource(videoEl);
        const videoGain = audioCtx.createGain();
        videoGain.gain.value = Math.max(0, Math.min(1, Number(videoVolume) ?? 1));
        videoSource.connect(videoGain);
        videoGain.connect(dest);
      } catch (e) {
        console.warn('Video audio track connect note:', e);
      }

      // 4. Connect Decoded Background Music AudioBufferSourceNode to dest
      if (decodedMusicBuffer) {
        musicSourceNode = audioCtx.createBufferSource();
        musicSourceNode.buffer = decodedMusicBuffer;
        musicSourceNode.connect(dest);
      }

      // 5. Capture Video Stream (Direct or via Canvas for filters, text overlays, or browsers without video.captureStream)
      let videoStream = null;
      const supportsVideoCapture =
        typeof videoEl.captureStream === 'function' || typeof videoEl.mozCaptureStream === 'function';
      const needsCanvasBurn =
        (textOverlays && textOverlays.length > 0) ||
        (filterCss && filterCss !== 'none') ||
        !supportsVideoCapture;

      if (needsCanvasBurn) {
        const srcW = videoEl.videoWidth || 720;
        const srcH = videoEl.videoHeight || 1280;
        const scale = Math.min(1, 720 / Math.max(srcW, 1), 1280 / Math.max(srcH, 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(2, Math.floor((srcW * scale) / 2) * 2);
        canvas.height = Math.max(2, Math.floor((srcH * scale) / 2) * 2);
        const ctx = canvas.getContext('2d', { alpha: false });

        const drawFrame = () => {
          if (cleanupDone || videoEl.paused || videoEl.ended) return;
          ctx.filter = filterCss && filterCss !== 'none' ? filterCss : 'none';
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          ctx.filter = 'none';
          drawTextOverlaysOnCanvas(ctx, canvas.width, canvas.height, textOverlays);
          rafId = requestAnimationFrame(drawFrame);
        };

        videoEl.addEventListener('play', () => {
          if (rafId) cancelAnimationFrame(rafId);
          drawFrame();
        });
        videoStream = canvas.captureStream(30);
      } else if (typeof videoEl.captureStream === 'function') {
        videoStream = videoEl.captureStream();
      } else if (typeof videoEl.mozCaptureStream === 'function') {
        videoStream = videoEl.mozCaptureStream();
      } else {
        throw new Error('Video stream capture not supported on this browser');
      }

      const videoTracks = videoStream.getVideoTracks();
      const mixedAudioTracks = dest.stream.getAudioTracks();
      if (videoTracks.length === 0) {
        throw new Error('No video tracks available in stream');
      }

      const combinedStream = new MediaStream([
        videoTracks[0],
        ...(mixedAudioTracks.length > 0 ? [mixedAudioTracks[0]] : []),
      ]);
      combinedStreamRef = combinedStream;

      const supportedMimes = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      const selectedMime = supportedMimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

      const chunks = [];
      recorder = new MediaRecorder(combinedStream, {
        mimeType: selectedMime,
        videoBitsPerSecond: 4000000,
      });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const recordedBlob = new Blob(chunks, { type: selectedMime });
        const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
        const mergedFile = new File([recordedBlob], `seenly_burned_reel_${Date.now()}.${ext}`, {
          type: selectedMime,
        });
        cleanup();
        resolve({ file: mergedFile, musicBurned: Boolean(decodedMusicBuffer) });
      };

      videoEl.currentTime = 0;
      recorder.start(150);
      if (musicSourceNode) {
        musicSourceNode.start(0);
      }
      await videoEl.play();

      safetyTimer = setTimeout(() => {
        if (recorder && recorder.state === 'recording') recorder.stop();
      }, Math.ceil((duration + 8) * 1000));

      progressInterval = setInterval(() => {
        if (!videoEl || videoEl.paused || videoEl.ended) {
          clearInterval(progressInterval);
          return;
        }
        const current = videoEl.currentTime || 0;
        const pct = Math.min(99, Math.round((current / duration) * 100));
        onProgress(pct);
        if (current >= duration && recorder && recorder.state === 'recording') {
          clearInterval(progressInterval);
          recorder.stop();
        }
      }, 200);

      videoEl.onended = () => {
        clearInterval(progressInterval);
        if (recorder && recorder.state === 'recording') recorder.stop();
      };
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}
