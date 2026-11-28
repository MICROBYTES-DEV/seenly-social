/**
 * @project Seenly Social (Dencewance)
 * @module browserVideoAudioMuxer
 * @description In-Browser Client-Side Video & Audio Muxer / Merger Engine using Web Audio API & MediaStream
 * Burns background music directly into video files before upload on any mobile or desktop browser.
 * @license GPL-3.0
 */

export async function mergeVideoAndAudioInBrowser(videoFileOrBlob, audioUrl, options = {}) {
  const {
    startTime = 0,
    videoVolume = 1,
    musicVolume = 1,
    filterCss = 'none',
    onProgress = () => {},
    textOverlays = [] // Array of {text, x, y, size, color, font, align} (x and y are percentages 0-100)
  } = options;

  return new Promise(async (resolve, reject) => {
    let videoEl = null;
    let audioEl = null;
    let audioCtx = null;
    let recorder = null;
    let cleanupDone = false;
    let rafId = null;
    let safetyTimer = null;
    let progressInterval = null;
    let videoObjectUrl = null;
    let audioObjectUrl = null;

    const cleanup = () => {
      if (cleanupDone) return;
      cleanupDone = true;
      try {
        if (rafId) cancelAnimationFrame(rafId);
        if (safetyTimer) clearTimeout(safetyTimer);
        if (progressInterval) clearInterval(progressInterval);
        if (videoEl) {
          videoEl.pause();
          videoEl.removeAttribute('src');
          videoEl.load();
          if (videoEl.parentNode) videoEl.parentNode.removeChild(videoEl);
        }
        if (videoObjectUrl) {
          URL.revokeObjectURL(videoObjectUrl);
        }
        if (audioObjectUrl) {
          URL.revokeObjectURL(audioObjectUrl);
        }
        if (audioEl) {
          audioEl.pause();
          audioEl.removeAttribute('src');
          audioEl.load();
        }
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
      } catch (e) {}
    };

    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error('Web Audio API not supported in this browser');
      }

      audioCtx = new AudioContextClass();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume();
      }

      const dest = audioCtx.createMediaStreamDestination();

      // 1. Prepare Video Element
      videoEl = document.createElement('video');
      videoEl.muted = false;
      videoEl.playsInline = true;
      videoEl.crossOrigin = 'anonymous';
      videoObjectUrl = URL.createObjectURL(videoFileOrBlob);
      videoEl.src = videoObjectUrl;

      // Crucial: Video must be in DOM (even if hidden) for captureStream to work reliably on some browsers
      videoEl.style.position = 'absolute';
      videoEl.style.opacity = '0';
      videoEl.style.pointerEvents = 'none';
      document.body.appendChild(videoEl);

      // 2. Prepare Audio Element (Optional - fetch as CORS blob first to avoid silent tainted stream)
      let musicLoaded = false;
      if (audioUrl) {
        try {
          const resp = await fetch(audioUrl, { mode: 'cors', signal: AbortSignal.timeout(8000) });
          if (resp.ok) {
            const audioBlob = await resp.blob();
            audioObjectUrl = URL.createObjectURL(audioBlob);
            audioEl = document.createElement('audio');
            audioEl.src = audioObjectUrl;
            musicLoaded = true;
          }
        } catch (corsErr) {
          console.warn('Music CORS fetch unavailable, will preserve music_url metadata:', corsErr?.message);
        }
      }

      if (audioUrl && !musicLoaded && (!filterCss || filterCss === 'none') && (!textOverlays || textOverlays.length === 0)) {
        cleanup();
        reject(new Error('Audio stream does not allow CORS muxing; preserving music_url metadata'));
        return;
      }

      // Wait for metadata with timeout so CORS/network stalls never hang
      const withTimeout = (promise, ms, label) =>
        Promise.race([
          promise,
          new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out`)), ms)),
        ]);

      const promises = [
        withTimeout(
          new Promise((res, rej) => {
            videoEl.onloadedmetadata = () => {
              videoEl.style.width = `${videoEl.videoWidth}px`;
              videoEl.style.height = `${videoEl.videoHeight}px`;
              res();
            };
            videoEl.onerror = () => rej(new Error('Failed to load video metadata'));
          }),
          10000,
          'Video metadata'
        ),
      ];

      if (audioEl) {
        promises.push(
          withTimeout(
            new Promise((res, rej) => {
              audioEl.onloadedmetadata = () => res();
              audioEl.onerror = () => rej(new Error('Failed to load music metadata'));
            }),
            8000,
            'Audio metadata'
          )
        );
      }

      await Promise.all(promises);

      const duration = Math.min(videoEl.duration || 15, 60); // max 60s reel

      // 3. Connect Video Audio Track to Gain
      try {
        const videoSource = audioCtx.createMediaElementSource(videoEl);
        const videoGain = audioCtx.createGain();
        videoGain.gain.value = Number(videoVolume) || 0;
        videoSource.connect(videoGain);
        videoGain.connect(dest);
      } catch (e) {
        console.warn('Video audio track connect note:', e);
      }

      // 4. Connect Background Music Track to Gain
      if (audioEl) {
        try {
          const musicSource = audioCtx.createMediaElementSource(audioEl);
          const musicGain = audioCtx.createGain();
          musicGain.gain.value = Number(musicVolume) || 1;
          musicSource.connect(musicGain);
          musicGain.connect(dest);
        } catch (e) {
          console.warn('Music audio track connect note:', e);
        }
      }

      // 5. Capture Video Stream (Direct or via Canvas for filters & text overlays)
      let videoStream = null;
      let canvas = null;
      let ctx = null;
      const needsCanvasBurn = (textOverlays && textOverlays.length > 0) || (filterCss && filterCss !== 'none');

      if (needsCanvasBurn) {
        canvas = document.createElement('canvas');
        canvas.width = videoEl.videoWidth || 720;
        canvas.height = videoEl.videoHeight || 1280;
        ctx = canvas.getContext('2d');

        const drawFrame = () => {
          if (videoEl.paused || videoEl.ended) return;
          ctx.filter = filterCss && filterCss !== 'none' ? filterCss : 'none';
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          ctx.filter = 'none';
          
          textOverlays.forEach(overlay => {
            const fontScale = canvas.width / 1080; // Scale font relative to HD width
            const fontSize = (overlay.size || 60) * fontScale;
            ctx.font = `bold ${fontSize}px ${overlay.font || 'Arial, sans-serif'}`;
            ctx.fillStyle = overlay.color || '#ffffff';
            ctx.textAlign = overlay.align || 'center';
            
            // Text shadow and stroke for readability
            ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
            ctx.shadowBlur = 10;
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'black';
            
            const x = (overlay.x !== undefined ? overlay.x / 100 : 0.5) * canvas.width;
            const y = (overlay.y !== undefined ? overlay.y / 100 : 0.5) * canvas.height;
            
            ctx.strokeText(overlay.text, x, y);
            ctx.fillText(overlay.text, x, y);
          });
          
          rafId = requestAnimationFrame(drawFrame);
        };
        
        videoEl.addEventListener('play', () => {
          if (rafId) cancelAnimationFrame(rafId);
          drawFrame();
        });

        videoStream = canvas.captureStream(30); // 30 FPS
      } else {
        if (typeof videoEl.captureStream === 'function') {
          videoStream = videoEl.captureStream();
        } else if (typeof videoEl.mozCaptureStream === 'function') {
          videoStream = videoEl.mozCaptureStream();
        } else {
          throw new Error('Video stream capture not supported on this browser');
        }
      }

      const videoTracks = videoStream.getVideoTracks();
      const mixedAudioTracks = dest.stream.getAudioTracks();

      if (videoTracks.length === 0) {
        throw new Error('No video tracks available in stream');
      }

      const combinedStream = new MediaStream([
        videoTracks[0],
        ...(mixedAudioTracks.length > 0 ? [mixedAudioTracks[0]] : [])
      ]);

      // 6. Select Best MimeType for Recorder
      const supportedMimes = [
        'video/mp4;codecs=avc1,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm'
      ];
      const selectedMime = supportedMimes.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';

      const chunks = [];
      recorder = new MediaRecorder(combinedStream, {
        mimeType: selectedMime,
        videoBitsPerSecond: 4000000 // 4 Mbps high quality
      });

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const recordedBlob = new Blob(chunks, { type: selectedMime });
        const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
        const mergedFile = new File([recordedBlob], `seenly_burned_reel_${Date.now()}.${ext}`, {
          type: selectedMime
        });
        cleanup();
        resolve(mergedFile);
      };

      // Set audio starting offset
      if (audioEl) audioEl.currentTime = Number(startTime) || 0;
      videoEl.currentTime = 0;

      // Start recording
      recorder.start(100);
      const playPromises = [videoEl.play()];
      if (audioEl) playPromises.push(audioEl.play());
      await Promise.all(playPromises);

      // Progress Tracker + Safety Timeout
      safetyTimer = setTimeout(() => {
        if (recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      }, Math.ceil((duration + 8) * 1000));

      progressInterval = setInterval(() => {
        if (!videoEl || videoEl.paused || videoEl.ended) {
          clearInterval(progressInterval);
          return;
        }
        const current = videoEl.currentTime || 0;
        const pct = Math.min(99, Math.round((current / duration) * 100));
        onProgress(pct);

        if (current >= duration) {
          clearInterval(progressInterval);
          if (recorder && recorder.state === 'recording') {
            recorder.stop();
          }
        }
      }, 200);

      videoEl.onended = () => {
        clearInterval(progressInterval);
        if (recorder && recorder.state === 'recording') {
          recorder.stop();
        }
      };

    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}
