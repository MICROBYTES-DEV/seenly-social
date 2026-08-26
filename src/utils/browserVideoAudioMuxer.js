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
    onProgress = () => {}
  } = options;

  return new Promise(async (resolve, reject) => {
    let videoEl = null;
    let audioEl = null;
    let audioCtx = null;
    let recorder = null;
    let cleanupDone = false;

    const cleanup = () => {
      if (cleanupDone) return;
      cleanupDone = true;
      try {
        if (videoEl) {
          videoEl.pause();
          videoEl.removeAttribute('src');
          videoEl.load();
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
      videoEl.src = URL.createObjectURL(videoFileOrBlob);

      // 2. Prepare Audio Element
      audioEl = document.createElement('audio');
      audioEl.crossOrigin = 'anonymous';
      audioEl.src = audioUrl;

      // Wait for metadata
      await Promise.all([
        new Promise((res, rej) => {
          videoEl.onloadedmetadata = () => res();
          videoEl.onerror = () => rej(new Error('Failed to load video metadata'));
        }),
        new Promise((res, rej) => {
          audioEl.onloadedmetadata = () => res();
          audioEl.onerror = () => rej(new Error('Failed to load music metadata'));
        })
      ]);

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
      try {
        const musicSource = audioCtx.createMediaElementSource(audioEl);
        const musicGain = audioCtx.createGain();
        musicGain.gain.value = Number(musicVolume) || 1;
        musicSource.connect(musicGain);
        musicGain.connect(dest);
      } catch (e) {
        console.warn('Music audio track connect note:', e);
      }

      // 5. Capture Video Stream
      let videoStream = null;
      if (typeof videoEl.captureStream === 'function') {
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
      audioEl.currentTime = Number(startTime) || 0;
      videoEl.currentTime = 0;

      // Start recording
      recorder.start(100);
      await Promise.all([
        videoEl.play(),
        audioEl.play()
      ]);

      // Progress Tracker
      const interval = setInterval(() => {
        if (!videoEl || videoEl.paused || videoEl.ended) {
          clearInterval(interval);
          return;
        }
        const current = videoEl.currentTime || 0;
        const pct = Math.min(99, Math.round((current / duration) * 100));
        onProgress(pct);

        if (current >= duration) {
          clearInterval(interval);
          if (recorder && recorder.state === 'recording') {
            recorder.stop();
          }
        }
      }, 200);

      videoEl.onended = () => {
        clearInterval(interval);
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
