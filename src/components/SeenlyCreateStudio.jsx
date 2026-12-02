/**
 * @project Seenly Social (Dencewance)
 * @component SeenlyCreateStudio
 * @description Instagram / Snapchat / Facebook style Video & Photo Uploader, Live Camera, Filter Carousel, Music Sync & Publishing Studio
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X, Camera, RotateCcw, Zap, ZapOff, Timer, Music, Sparkles,
  Upload, ArrowLeft, Volume2, Video, Image as ImageIcon, Type,
  Play, Pause, RefreshCw, Send, Scissors, Film, Maximize2,
  Minimize2, Disc3, SlidersHorizontal, AlertCircle, FileVideo
} from 'lucide-react';
import MusicLibrarySelector from './MusicLibrarySelector';
import SeenlyEditorView from './SeenlyEditorView';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';
import { compressImage, extractVideoThumbnail } from '../utils/mediaCompressor';
import { convertPhotoWithMusicToVideo } from '../utils/browserVideoAudioMuxer';
import { supabase } from '../supabase';
import { resolveCanonicalUser } from '../services/canonicalIdentityService';
import { generateCanonicalId, savePostCanonical, registerMediaObject } from '../services/postFramework';
import { extractValidHashtags, syncPostHashtags } from '../services/hashtagService';
import { MEDIA_FILTERS, buildScaledFilterCss, resolveFilterPreset } from '../config/mediaFilters';
import { inspectMediaFile, selectMediaRenderStrategy, buildStructuredRenderRecord, persistMediaRenderRecord } from '../services/mediaRenderEngine';
import { claimGlobalAudio, registerAudioController, stopGlobalAudio } from '../services/globalAudioManager';

const FILTERS = MEDIA_FILTERS;

const SPEED_OPTIONS = [0.5, 1, 2, 3];
const TRENDING_HASHTAGS = ['#seenly', '#viral', '#trending', '#reels', '#shorts', '#explore', '#creative'];

/**
 * Renders a filtered + text-burned image File on a memory-safe downscaled offscreen canvas.
 */
async function bakeImageWithFilterAndText(file, filterCss = 'none', textOverlays = []) {
  if ((!filterCss || filterCss === 'none') && (!textOverlays || textOverlays.length === 0)) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const rawW = img.naturalWidth || 1080;
        const rawH = img.naturalHeight || 1080;
        const maxDim = 1920;
        const scale = Math.min(1, maxDim / Math.max(rawW, rawH));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(2, Math.round(rawW * scale));
        canvas.height = Math.max(2, Math.round(rawH * scale));
        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.filter = filterCss && filterCss !== 'none' ? filterCss : 'none';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';

        textOverlays.forEach((overlay) => {
          const fontScale = canvas.width / 1080;
          const fontSize = (overlay.size || 60) * fontScale;
          ctx.font = `bold ${fontSize}px ${overlay.font || 'Arial, sans-serif'}`;
          ctx.fillStyle = overlay.color || '#ffffff';
          ctx.textAlign = overlay.align || 'center';
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 10;
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'black';
          const x = ((overlay.x ?? 50) / 100) * canvas.width;
          const y = ((overlay.y ?? 50) / 100) * canvas.height;
          ctx.strokeText(overlay.text, x, y);
          ctx.fillText(overlay.text, x, y);
        });

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (blob) {
              resolve(new File([blob], `seenly_filtered_${Date.now()}.jpg`, { type: 'image/jpeg' }));
            } else {
              resolve(file);
            }
          },
          'image/jpeg',
          0.92
        );
      } catch {
        URL.revokeObjectURL(url);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function SeenlyCreateStudio({ onClose, onPostSuccess, currentUser, token }) {
  // Stages: 'upload' (Insta/FB gallery-first dropzone) | 'camera' | 'preview' | 'text'
  const [stage, setStage] = useState('upload');
  const [recordMode, setRecordMode] = useState('reel15'); // 'photo' | 'reel15' | 'reel60' | 'text'
  const [isDragging, setIsDragging] = useState(false);

  // Camera & Stream States
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [flashOn, setFlashOn] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('normal');
  const [filterIntensity, setFilterIntensity] = useState(1);
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [timerDelay, setTimerDelay] = useState(0);
  const [countdown, setCountdown] = useState(null);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const recordIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);

  // Audio / Sound State
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [activePreviewTool, setActivePreviewTool] = useState('filters'); // 'filters' | 'audio' | 'none'
  const [selectedAudio, setSelectedAudio] = useState(null);
  const [audioStartTime, setAudioStartTime] = useState(0);
  const bgAudioRef = useRef(new Audio());
  const [musicVolume, setMusicVolume] = useState(0.8);
  const [videoVolume, setVideoVolume] = useState(1);

  // Text Overlays
  const [textOverlays, setTextOverlays] = useState([]);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [draftText, setDraftText] = useState({ id: null, text: '', font: 'Arial', color: '#ffffff', size: 60, y: 50, x: 50 });

  // Captured / Uploaded Media State
  const [capturedMedia, setCapturedMedia] = useState(null); // { type: 'video' | 'image', blob, url, file }
  const [mediaSpecInfo, setMediaSpecInfo] = useState(null);
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [fitMode, setFitMode] = useState('contain');
  const previewVideoRef = useRef(null);

  // Text Post State
  const [textContent, setTextContent] = useState('');
  const [textBgGradient, setTextBgGradient] = useState('from-purple-900 via-indigo-900 to-black');

  // Post Details State
  const [caption, setCaption] = useState('');
  const [targetDestination, setTargetDestination] = useState('reels'); // 'reels' | 'feed'
  const [isPublishing, setIsPublishing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [publishError, setPublishError] = useState('');

  // Deep Editor
  const [openDeepEditor, setOpenDeepEditor] = useState(false);

  const activeFilterObj = resolveFilterPreset(selectedFilter);
  const activeFilterCss = buildScaledFilterCss(selectedFilter, filterIntensity);

  // Initialize Camera only when user switches to 'camera' stage
  const startCamera = useCallback(async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const constraints = {
        video: { facingMode, width: { ideal: 1080 }, height: { ideal: 1920 } },
        audio: true,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setHasCameraPermission(true);
    } catch (err) {
      console.warn('Camera access note:', err);
      setHasCameraPermission(false);
    }
  }, [facingMode]);

  useEffect(() => {
    const unregister = registerAudioController('studio-preview', () => {
      try {
        if (bgAudioRef.current) bgAudioRef.current.pause();
      } catch (_) {}
    });

    const pendingAudio = localStorage.getItem('pending_create_audio');
    if (pendingAudio) {
      try {
        const audioData = JSON.parse(pendingAudio);
        setSelectedAudio(audioData);
        bgAudioRef.current.src = audioData.audio_url;
        bgAudioRef.current.load();
        localStorage.removeItem('pending_create_audio');
      } catch (e) {
        console.error(e);
      }
    }
    return () => {
      unregister();
      stopGlobalAudio('studio-preview');
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
        bgAudioRef.current.removeAttribute('src');
      }
    };
  }, []);

  // Immediately stop background studio audio when opening Music Library modal
  useEffect(() => {
    if (showMusicModal) {
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
      }
      if (previewVideoRef.current && !previewVideoRef.current.paused) {
        previewVideoRef.current.pause();
      }
      stopGlobalAudio('studio-preview');
    }
  }, [showMusicModal]);

  useEffect(() => {
    if (stage === 'camera' && recordMode !== 'text') {
      startCamera();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, [stage, recordMode, startCamera]);

  // Sync background music & video playback in preview (pauses cleanly while Music Library is open)
  useEffect(() => {
    const bgAudio = bgAudioRef.current;
    if (stage === 'preview' && !showMusicModal && selectedAudio && bgAudio.src) {
      bgAudio.volume = musicVolume;
      bgAudio.loop = true;
      if (previewPlaying) {
        claimGlobalAudio('studio-preview', () => {
          try { bgAudio.pause(); } catch (_) {}
        });
        if (Math.abs((bgAudio.currentTime || 0) - audioStartTime) > 15) {
          bgAudio.currentTime = audioStartTime || 0;
        }
        bgAudio.play().catch(() => {});
      } else {
        bgAudio.pause();
      }
    } else {
      bgAudio.pause();
    }
  }, [stage, showMusicModal, selectedAudio, previewPlaying, musicVolume, audioStartTime]);

  useEffect(() => {
    if (previewVideoRef.current) {
      previewVideoRef.current.volume = videoVolume;
    }
  }, [videoVolume, stage, capturedMedia]);

  const togglePreviewPlayback = () => {
    const next = !previewPlaying;
    setPreviewPlaying(next);
    if (previewVideoRef.current) {
      if (next) previewVideoRef.current.play().catch(() => {});
      else previewVideoRef.current.pause();
    }
  };

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const toggleFlash = async () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track && track.getCapabilities && track.getCapabilities().torch) {
        try {
          await track.applyConstraints({ advanced: [{ torch: !flashOn }] });
        } catch {}
      }
    }
    setFlashOn((prev) => !prev);
  };

  const handleShutterPress = () => {
    if (recordMode === 'photo') {
      snapPhoto();
      return;
    }
    if (isRecording) {
      stopRecording();
      return;
    }
    if (timerDelay > 0) {
      setCountdown(timerDelay);
      let count = timerDelay;
      const countTimer = setInterval(() => {
        count -= 1;
        if (count <= 0) {
          clearInterval(countTimer);
          setCountdown(null);
          startRecording();
        } else {
          setCountdown(count);
        }
      }, 1000);
    } else {
      startRecording();
    }
  };

  const startRecording = () => {
    if (!streamRef.current) return;
    recordedChunksRef.current = [];
    try {
      const mimeTypes = [
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
        'video/mp4',
      ];
      const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
      let recordStream = streamRef.current;

      if (selectedAudio && bgAudioRef.current && (window.AudioContext || window.webkitAudioContext)) {
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          const audioCtx = new AudioContextClass();
          const dest = audioCtx.createMediaStreamDestination();
          if (streamRef.current.getAudioTracks().length > 0) {
            const micSource = audioCtx.createMediaStreamSource(streamRef.current);
            const micGain = audioCtx.createGain();
            micGain.gain.value = videoVolume;
            micSource.connect(micGain);
            micGain.connect(dest);
          }
          if (!bgAudioRef.current._sourceConnected) {
            bgAudioRef.current.crossOrigin = 'anonymous';
            const musicSource = audioCtx.createMediaElementSource(bgAudioRef.current);
            bgAudioRef.current._sourceConnected = true;
            const musicGain = audioCtx.createGain();
            musicGain.gain.value = musicVolume;
            musicSource.connect(musicGain);
            musicGain.connect(dest);
            musicGain.connect(audioCtx.destination);
          }
          const videoTracks = streamRef.current.getVideoTracks();
          const mixedAudioTracks = dest.stream.getAudioTracks();
          if (videoTracks.length > 0 && mixedAudioTracks.length > 0) {
            recordStream = new MediaStream([videoTracks[0], mixedAudioTracks[0]]);
          }
        } catch (e) {
          console.warn('AudioContext recording mix note:', e);
        }
      }

      const recorder = new MediaRecorder(recordStream, { mimeType: selectedMime });
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: selectedMime });
        const videoUrl = URL.createObjectURL(blob);
        const file = new File([blob], `seenly_reel_${Date.now()}.mp4`, { type: selectedMime });
        setCapturedMedia({ type: 'video', blob, url: videoUrl, file });
        setStage('preview');
        setPreviewPlaying(true);
        setTargetDestination('reels');
        setFitMode('contain');
      };

      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordDuration(0);

      if (selectedAudio) {
        bgAudioRef.current.currentTime = audioStartTime || 0;
        bgAudioRef.current.play().catch(() => {});
      }

      const maxSeconds = recordMode === 'reel15' ? 15 : 60;
      recordIntervalRef.current = setInterval(() => {
        setRecordDuration((prev) => {
          const next = prev + 0.1;
          if (next >= maxSeconds) {
            stopRecording();
            return maxSeconds;
          }
          return next;
        });
      }, 100);
    } catch (err) {
      console.error('Recording initialization error:', err);
      setPublishError('Camera recording could not start on this device. Try uploading from gallery.');
    }
  };

  const stopRecording = () => {
    if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (bgAudioRef.current) bgAudioRef.current.pause();
    setIsRecording(false);
  };

  const snapPhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1920;
    const ctx = canvas.getContext('2d');
    if (activeFilterCss !== 'none') ctx.filter = activeFilterCss;
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      (blob) => {
        const url = URL.createObjectURL(blob);
        const file = new File([blob], `seenly_photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
        setCapturedMedia({ type: 'image', blob, url, file });
        setStage('preview');
        setTargetDestination('feed');
        setFitMode('contain');
      },
      'image/jpeg',
      0.95
    );
  };

  const loadSelectedFile = (file) => {
    if (!file) return;
    setPublishError('');
    const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v)$/i.test(file.name);
    const isImage = file.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif)$/i.test(file.name);
    if (!isVideo && !isImage) {
      setPublishError('Please select a valid video (MP4/MOV/WebM) or image (JPG/PNG/WebP) file.');
      return;
    }
    const url = URL.createObjectURL(file);
    setCapturedMedia({ type: isVideo ? 'video' : 'image', blob: file, url, file });
    setMediaSpecInfo(null);
    setStage('preview');
    setPreviewPlaying(true);
    setActivePreviewTool('filters');
    setTargetDestination(isVideo ? 'reels' : 'feed');
    setFitMode('contain');
    inspectMediaFile(file).then((info) => {
      setMediaSpecInfo(info);
      setFitMode(info.recommendedFitMode || 'contain');
    }).catch(() => {});
  };

  const handleFileSelect = (e) => {
    loadSelectedFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    loadSelectedFile(e.dataTransfer?.files?.[0]);
  };

  const handleSelectAudio = (track) => {
    setSelectedAudio(track);
    const st = Number(track.startTime) || 0;
    setAudioStartTime(st);
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
      bgAudioRef.current.removeAttribute('src');
      bgAudioRef.current.load();
      claimGlobalAudio('studio-preview', () => {
        try { bgAudioRef.current?.pause(); } catch (_) {}
      });
      bgAudioRef.current.src = track.audio_url;
      bgAudioRef.current.currentTime = st;
      bgAudioRef.current.loop = true;
      bgAudioRef.current.volume = musicVolume;
      if (stage === 'preview') {
        setPreviewPlaying(true);
        bgAudioRef.current.play().catch(() => {});
      }
    }
    if (capturedMedia?.type === 'video' && previewVideoRef.current && previewPlaying) {
      previewVideoRef.current.play().catch(() => {});
    }
  };

  const handleVideoLoop = () => {
    if (selectedAudio && bgAudioRef.current) {
      bgAudioRef.current.currentTime = audioStartTime || 0;
      bgAudioRef.current.play().catch(() => {});
    }
  };

  const handlePublish = async () => {
    if (!capturedMedia && recordMode !== 'text') {
      setPublishError('Select or record a video/photo first.');
      return;
    }

    setPublishError('');
    setIsPublishing(true);
    setStatusMessage('Preparing media...');
    setUploadProgress(5);

    try {
      const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
      const bucketId = import.meta.env.VITE_APPWRITE_BUCKET_ID || 'media';
      const authToken = token || localStorage.getItem('adminToken') || '';

      const userEmail = String(currentUser?.email || localStorage.getItem('userEmail') || '').trim();
      let resolvedAuthorId = String(
        currentUser?.id ||
        currentUser?._id ||
        currentUser?.uid ||
        localStorage.getItem('adminId') ||
        ''
      ).trim();

      let resolvedName = String(
        currentUser?.full_name ||
        currentUser?.displayName ||
        currentUser?.display_name ||
        currentUser?.name ||
        localStorage.getItem('userName') ||
        ''
      ).trim();
      let resolvedHandle = String(
        currentUser?.username ||
        currentUser?.handle ||
        localStorage.getItem('userHandle') ||
        ''
      ).trim();
      let resolvedAvatar = String(
        currentUser?.avatar_url ||
        currentUser?.avatar ||
        currentUser?.photoURL ||
        localStorage.getItem('userAvatar') ||
        ''
      ).trim();

      const needsIdentityResolve =
        !resolvedAuthorId ||
        !resolvedName ||
        resolvedName === 'User' ||
        resolvedName === 'Seenly User' ||
        !resolvedHandle ||
        resolvedHandle === 'user';

      if ((resolvedAuthorId || userEmail) && needsIdentityResolve) {
        try {
          const canonical = await resolveCanonicalUser({
            uid: resolvedAuthorId,
            email: userEmail,
            displayName: resolvedName,
            photoURL: resolvedAvatar,
          });
          if (canonical?.id) {
            resolvedAuthorId = canonical.id;
            if (!resolvedName || resolvedName === 'User' || resolvedName === 'Seenly User') {
              resolvedName = canonical.name || resolvedName;
            }
            if (!resolvedHandle || resolvedHandle === 'user') {
              resolvedHandle = canonical.username || resolvedHandle;
            }
            if (!resolvedAvatar) {
              resolvedAvatar = canonical.avatar_url || resolvedAvatar;
            }
            try {
              localStorage.setItem('adminId', canonical.id);
              if (canonical.name) localStorage.setItem('userName', canonical.name);
              if (canonical.username) localStorage.setItem('userHandle', canonical.username);
              if (canonical.avatar_url) localStorage.setItem('userAvatar', canonical.avatar_url);
              localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(canonical));
            } catch {}
          }
        } catch {}
      }

      if (!resolvedAuthorId) {
        throw new Error('Please sign in to your Seenly account before publishing.');
      }

      const finalAuthorId = resolvedAuthorId;
      const finalAuthorName = String(resolvedName || resolvedHandle || 'Seenly User').trim();
      const finalAuthorHandle = String(
        resolvedHandle || finalAuthorName.toLowerCase().replace(/[^a-z0-9_.]+/g, '') || 'user'
      ).trim();
      const finalAuthorAvatar = String(resolvedAvatar || '').trim();

      let uploadedMediaUrl = '';
      let uploadedCoverUrl = '';
      let fileToUpload = capturedMedia ? capturedMedia.file : null;
      let effectiveMediaType = capturedMedia?.type || 'image';
      let burnedInClient = false;
      let musicBurnedInVideo = false;

      // 1. Image handling: if posting Image+Music to Clips, convert via Mediabunny to real MP4/WebM Clip!
      if (capturedMedia?.type === 'image' && fileToUpload) {
        if (targetDestination === 'reels' && selectedAudio?.audio_url) {
          setStatusMessage('Creating music video clip...');
          setUploadProgress(15);
          try {
            const coverImg = await compressImage(fileToUpload, { maxDimension: 1080, quality: 0.82 });
            uploadedCoverUrl = await uploadMediaToAppwrite(
              await bakeImageWithFilterAndText(coverImg, activeFilterCss, []),
              bucketId
            );
          } catch {}

          try {
            const videoClipFile = await convertPhotoWithMusicToVideo(fileToUpload, selectedAudio.audio_url, {
              duration: 12,
              startTime: audioStartTime || 0,
              musicVolume,
              filterCss: activeFilterCss,
              textOverlays,
              onProgress: (pct) => {
                setStatusMessage(`Encoding Clip: ${pct}%`);
                setUploadProgress(15 + Math.floor(pct * 0.35));
              },
            });
            if (videoClipFile && videoClipFile.size > 0) {
              fileToUpload = videoClipFile;
              effectiveMediaType = 'video';
              burnedInClient = true;
              musicBurnedInVideo = true;
            }
          } catch (convErr) {
            console.warn('Photo-to-clip encoding fallback to photo post:', convErr);
            setStatusMessage(activeFilterCss !== 'none' || textOverlays.length > 0 ? 'Applying filter...' : 'Compressing image...');
            setUploadProgress(15);
            fileToUpload = await bakeImageWithFilterAndText(fileToUpload, activeFilterCss, textOverlays);
            fileToUpload = await compressImage(fileToUpload, { maxDimension: 1920, quality: 0.86 });
            burnedInClient = true;
          }
        } else {
          setStatusMessage(activeFilterCss !== 'none' || textOverlays.length > 0 ? 'Applying filter...' : 'Compressing image...');
          setUploadProgress(12);
          fileToUpload = await bakeImageWithFilterAndText(fileToUpload, activeFilterCss, textOverlays);
          fileToUpload = await compressImage(fileToUpload, { maxDimension: 1920, quality: 0.86 });
          burnedInClient = true;
        }
      } else if (capturedMedia?.type === 'video' && fileToUpload) {
        setStatusMessage('Generating HD video cover...');
        setUploadProgress(10);
        const coverThumbnailFile = await extractVideoThumbnail(fileToUpload);
        if (coverThumbnailFile) {
          try {
            const filteredCover = await bakeImageWithFilterAndText(coverThumbnailFile, activeFilterCss, []);
            uploadedCoverUrl = await uploadMediaToAppwrite(filteredCover, bucketId);
          } catch (covErr) {
            console.warn('Video cover upload notice:', covErr);
          }
        }
      }

      // 2. Smart Zero-Crash Render Strategy (30s+ HD videos use Non-Destructive Render Manifest instead of OOM MediaRecorder)
      const inspectedMeta = mediaSpecInfo || (fileToUpload ? await inspectMediaFile(fileToUpload) : null);
      const renderDecision = selectMediaRenderStrategy({
        mediaType: effectiveMediaType,
        targetDestination,
        durationSec: inspectedMeta?.durationSec || 0,
        sizeBytes: fileToUpload?.size || 0,
        filterId: selectedFilter,
        hasMusic: Boolean(selectedAudio?.audio_url),
        textOverlays,
      });

      if (effectiveMediaType === 'video' && !musicBurnedInVideo) {
        setStatusMessage(
          selectedAudio?.audio_url || activeFilterCss !== 'none' || textOverlays.length > 0
            ? 'Preparing HD video & render manifest...'
            : 'Preparing HD video...'
        );
        setUploadProgress(22);
      }

      // 3. Upload to Seenly CDN (R2 -> Supabase -> Go -> Appwrite)
      if (fileToUpload) {
        setStatusMessage('Uploading...');
        uploadedMediaUrl = await uploadMediaToAppwrite(fileToUpload, bucketId, (prog) => {
          const p = Math.round(prog.progress || 0);
          setUploadProgress(28 + Math.floor(p * 0.64));
          setStatusMessage(`Uploading: ${p}%`);
        });
      }

      setStatusMessage('Publishing & saving render data...');
      setUploadProgress(94);

      const activeAuthorId = finalAuthorId;
      const nowIso = new Date().toISOString();

      if (targetDestination === 'reels' && effectiveMediaType === 'video') {
        const reelId = generateCanonicalId('clip');
        const renderRecord = buildStructuredRenderRecord({
          postId: reelId,
          ownerId: activeAuthorId,
          mediaType: 'video',
          renderStrategy: renderDecision.strategy,
          fitMode,
          mediaMeta: inspectedMeta || {},
          filterId: selectedFilter,
          filterIntensity,
          musicTrack: selectedAudio,
          musicStartTime: audioStartTime || 0,
          musicVolume,
          videoVolume,
          textOverlays,
          mediaUrl: uploadedMediaUrl,
          coverUrl: uploadedCoverUrl || '',
          sizeBytes: fileToUpload?.size || 0,
          burnedInClient,
          musicBurnedInVideo,
        });

        const extractedClipTags = extractValidHashtags(caption);
        const reelPayload = {
          caption: caption || 'New Seenly Clip #trending',
          title: caption || 'Seenly Clip',
          description: caption,
          tags: extractedClipTags,
          video_url: uploadedMediaUrl,
          media_url: uploadedMediaUrl,
          cover_image_url: uploadedCoverUrl || '',
          aspect_ratio: renderRecord.aspect_ratio || '9:16',
          fit_mode: renderRecord.fit_mode,
          filter_id: renderRecord.filter_id,
          filter_code: renderRecord.filter_code,
          filter_css: renderRecord.filter_css,
          filter_intensity: renderRecord.filter_intensity,
          text_overlays: renderRecord.text_overlays,
          duration_sec: renderRecord.duration_sec,
          source_width: renderRecord.source_width,
          source_height: renderRecord.source_height,
          render_record_id: renderRecord.id,
          render_spec: renderRecord,
          music_title: renderRecord.music_title || 'Original Audio',
          music_artist: renderRecord.music_artist || finalAuthorName,
          music_url: renderRecord.music_url,
          music_cover: selectedAudio?.cover_image_url || '',
          music_start_time: renderRecord.music_start_time,
          video_volume: renderRecord.video_volume,
          music_volume: renderRecord.music_volume,
          user_id: activeAuthorId,
          author_id: activeAuthorId,
          creator_id: activeAuthorId,
          author_name: finalAuthorName,
          author_avatar: finalAuthorAvatar,
          creator_name: finalAuthorName,
          creator_avatar: finalAuthorAvatar,
          author_handle: finalAuthorHandle,
          creator_handle: finalAuthorHandle,
          likes: 0,
          views: 0,
        };

        let mediaObjId = '';
        if (uploadedMediaUrl) {
          mediaObjId =
            (await registerMediaObject({
              postId: reelId,
              ownerId: activeAuthorId,
              url: uploadedMediaUrl,
              mimeType: fileToUpload?.type || 'video/mp4',
              sizeBytes: fileToUpload?.size || 0,
              metadata: {
                kind: 'clip',
                cover_url: uploadedCoverUrl || '',
                fit_mode: renderRecord.fit_mode,
                filter_id: renderRecord.filter_id,
                filter_code: renderRecord.filter_code,
                render_record_id: renderRecord.id,
              },
            })) || '';
        }

        await persistMediaRenderRecord(renderRecord, finalAuthorHandle).catch(() => {});

        const reelDoc = { ...reelPayload, id: reelId, _id: reelId, media_object_id: mediaObjId, created_at: nowIso };
        let savedData = reelDoc;
        let persistedInDb = false;

        try {
          await savePostCanonical({
            id: reelId,
            kind: 'clip',
            authorId: activeAuthorId,
            authorHandle: reelPayload.creator_handle,
            authorName: reelPayload.creator_name,
            authorAvatar: reelPayload.creator_avatar,
            title: reelPayload.title,
            caption: reelPayload.caption,
            mediaUrl: uploadedMediaUrl || '',
            coverUrl: uploadedCoverUrl || '',
            mediaObjectId: mediaObjId,
            metadata: {
              aspect_ratio: renderRecord.aspect_ratio,
              fit_mode: renderRecord.fit_mode,
              filter_id: renderRecord.filter_id,
              filter_code: renderRecord.filter_code,
              filter_css: renderRecord.filter_css,
              filter_intensity: renderRecord.filter_intensity,
              text_overlays: renderRecord.text_overlays,
              render_record_id: renderRecord.id,
              render_spec: renderRecord,
              music_title: reelPayload.music_title,
              music_artist: reelPayload.music_artist,
              music_url: reelPayload.music_url,
              music_start_time: reelPayload.music_start_time,
              video_volume: reelPayload.video_volume,
              music_volume: reelPayload.music_volume,
            },
          });
          persistedInDb = true;
          if (extractedClipTags.length > 0) {
            syncPostHashtags({
              postId: reelId,
              targetType: 'clip',
              authorId: activeAuthorId,
              text: caption,
              tags: extractedClipTags,
            }).catch(() => {});
          }
        } catch (canonErr) {
          console.warn('Canonical clip save notice:', canonErr);
        }

        try {
          const { error: sbErr } = await supabase.from('collections').upsert(
            [{ id: reelId, collection_name: 'reels', document: reelDoc, updated_at: nowIso }],
            { onConflict: 'id' }
          );
          if (!sbErr) persistedInDb = true;
        } catch (sbCatch) {
          console.warn('Supabase reel save notice:', sbCatch);
        }

        try {
          const res = await fetch(`${API_URL}/api/reels`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            },
            body: JSON.stringify(reelDoc),
          });
          if (res.ok) {
            const parsed = await res.json();
            savedData = parsed?.data || parsed || reelDoc;
            persistedInDb = true;
          }
        } catch (apiErr) {
          console.warn('Reels API POST notice:', apiErr);
        }

        if (!persistedInDb) {
          throw new Error('Could not save clip to database. Please check your connection and retry.');
        }

        setUploadProgress(100);
        setStatusMessage('Clip published!');
        if (onPostSuccess) onPostSuccess(savedData, 'reels');
      } else {
        const isVideoUpload = effectiveMediaType === 'video';
        const postId = generateCanonicalId('post');
        const renderRecord = buildStructuredRenderRecord({
          postId,
          ownerId: activeAuthorId,
          mediaType: recordMode === 'text' ? 'thread' : isVideoUpload ? 'video' : 'image',
          renderStrategy: renderDecision.strategy,
          fitMode,
          mediaMeta: inspectedMeta || {},
          filterId: selectedFilter,
          filterIntensity,
          musicTrack: selectedAudio,
          musicStartTime: audioStartTime || 0,
          musicVolume,
          videoVolume,
          textOverlays,
          mediaUrl: uploadedMediaUrl || '',
          coverUrl: uploadedCoverUrl || uploadedMediaUrl || '',
          sizeBytes: fileToUpload?.size || 0,
          burnedInClient,
          musicBurnedInVideo,
        });
        const postBodyText = caption || textContent;
        const extractedPostTags = extractValidHashtags(postBodyText);
        const postPayload = {
          title: caption ? caption.slice(0, 40) : 'Seenly Post',
          caption,
          content: postBodyText,
          tags: extractedPostTags,
          video_url: isVideoUpload ? uploadedMediaUrl || '' : '',
          image_url: isVideoUpload ? uploadedCoverUrl || '' : uploadedMediaUrl || '',
          cover_image_url: isVideoUpload ? uploadedCoverUrl || '' : uploadedCoverUrl || uploadedMediaUrl || '',
          media_url: uploadedMediaUrl || '',
          fit_mode: renderRecord.fit_mode,
          filter_id: renderRecord.filter_id,
          filter_code: renderRecord.filter_code,
          filter_css: renderRecord.filter_css,
          filter_intensity: renderRecord.filter_intensity,
          text_overlays: isVideoUpload ? renderRecord.text_overlays : [],
          render_record_id: renderRecord.id,
          render_spec: renderRecord,
          music_title: renderRecord.music_title,
          music_artist: renderRecord.music_artist,
          music_url: renderRecord.music_url,
          music_start_time: renderRecord.music_start_time,
          video_volume: renderRecord.video_volume,
          music_volume: renderRecord.music_volume,
          user_id: activeAuthorId,
          author_id: activeAuthorId,
          creator_id: activeAuthorId,
          author_name: finalAuthorName,
          author_avatar: finalAuthorAvatar,
          creator_name: finalAuthorName,
          creator_avatar: finalAuthorAvatar,
          author_handle: finalAuthorHandle,
          creator_handle: finalAuthorHandle,
          type: recordMode === 'text' ? 'thread' : isVideoUpload ? 'video' : 'photo',
          _collection: 'news',
        };

        let mediaObjId = '';
        if (uploadedMediaUrl) {
          mediaObjId =
            (await registerMediaObject({
              postId,
              ownerId: activeAuthorId,
              url: uploadedMediaUrl,
              mimeType: fileToUpload?.type || (isVideoUpload ? 'video/mp4' : 'image/jpeg'),
              sizeBytes: fileToUpload?.size || 0,
              metadata: {
                kind: 'post',
                type: postPayload.type,
                fit_mode: renderRecord.fit_mode,
                filter_id: renderRecord.filter_id,
                filter_code: renderRecord.filter_code,
                render_record_id: renderRecord.id,
              },
            })) || '';
          await persistMediaRenderRecord(renderRecord, finalAuthorHandle).catch(() => {});
        }

        const postDoc = { ...postPayload, id: postId, _id: postId, media_object_id: mediaObjId, created_at: nowIso };
        let savedData = postDoc;
        let persistedInDb = false;

        try {
          await savePostCanonical({
            id: postId,
            kind: 'post',
            authorId: activeAuthorId,
            authorHandle: postPayload.creator_handle,
            authorName: postPayload.creator_name,
            authorAvatar: postPayload.creator_avatar,
            title: postPayload.title,
            caption: postPayload.content || postPayload.caption,
            mediaUrl: uploadedMediaUrl || '',
            coverUrl: uploadedCoverUrl || uploadedMediaUrl || '',
            mediaObjectId: mediaObjId,
            metadata: {
              type: postPayload.type,
              fit_mode: renderRecord.fit_mode,
              filter_id: renderRecord.filter_id,
              filter_code: renderRecord.filter_code,
              filter_css: postPayload.filter_css,
              filter_intensity: renderRecord.filter_intensity,
              text_overlays: postPayload.text_overlays,
              render_record_id: renderRecord.id,
              render_spec: renderRecord,
              music_title: postPayload.music_title,
              music_url: postPayload.music_url,
              music_start_time: postPayload.music_start_time,
              video_volume: postPayload.video_volume,
              music_volume: postPayload.music_volume,
            },
          });
          persistedInDb = true;
          if (extractedPostTags.length > 0) {
            syncPostHashtags({
              postId,
              targetType: 'post',
              authorId: activeAuthorId,
              text: postBodyText,
              tags: extractedPostTags,
            }).catch(() => {});
          }
        } catch (canonErr) {
          console.warn('Canonical post save notice:', canonErr);
        }

        try {
          const { error: sbErr } = await supabase.from('collections').upsert(
            [{ id: postId, collection_name: 'news', document: postDoc, updated_at: nowIso }],
            { onConflict: 'id' }
          );
          if (!sbErr) persistedInDb = true;
        } catch (sbCatch) {
          console.warn('Supabase post save notice:', sbCatch);
        }

        try {
          const res = await fetch(`${API_URL}/api/news`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
            },
            body: JSON.stringify(postDoc),
          });
          if (res.ok) {
            const parsed = await res.json();
            savedData = parsed?.data || parsed || postDoc;
            persistedInDb = true;
          }
        } catch (apiErr) {
          console.warn('Posts API POST notice:', apiErr);
        }

        if (!persistedInDb) {
          throw new Error('Could not save post to database. Please check your connection and retry.');
        }

        setUploadProgress(100);
        setStatusMessage('Post shared!');
        if (onPostSuccess) onPostSuccess(savedData, 'feed');
      }

      setTimeout(() => {
        onClose();
      }, 450);
    } catch (err) {
      console.error('Publishing error:', err);
      setPublishError(err?.message || 'Upload failed. Please check your connection and try again.');
    } finally {
      setIsPublishing(false);
    }
  };

  const maxRecordTime = recordMode === 'reel15' ? 15 : 60;
  const progressPercent = Math.min(100, (recordDuration / maxRecordTime) * 100);

  if (openDeepEditor) {
    return (
      <SeenlyEditorView
        onClose={() => setOpenDeepEditor(false)}
        onExportComplete={(exportedData) => {
          setOpenDeepEditor(false);
          if (exportedData?.url) {
            setCapturedMedia({
              type: 'video',
              url: exportedData.url,
              blob: exportedData.blob,
              file: new File([exportedData.blob], `seenly_studio_${Date.now()}.mp4`, { type: 'video/mp4' }),
            });
            setStage('preview');
            setPreviewPlaying(true);
            setFitMode('contain');
          }
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center select-none overflow-hidden font-sans">
      <div className="relative w-full h-full min-[501px]:max-w-[440px] min-[501px]:h-[95vh] min-[501px]:rounded-[32px] overflow-hidden bg-[#0e0b14] flex flex-col min-[501px]:border min-[501px]:border-white/15 min-[501px]:shadow-2xl">

        {/* ========================================================= */}
        {/* STAGE 0: INSTAGRAM / FACEBOOK STYLE UPLOAD LAUNCHER */}
        {/* ========================================================= */}
        {stage === 'upload' && (
          <div className="relative flex-1 w-full h-full flex flex-col justify-between p-5 bg-[#100d18]">
            {/* Top Bar */}
            <div className="flex items-center justify-between">
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 flex items-center justify-center text-white active:scale-95"
              >
                <X size={18} />
              </button>
              <span className="text-sm font-semibold tracking-tight text-white">New Post &amp; Clip</span>
              <button
                onClick={() => setOpenDeepEditor(true)}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-medium text-white flex items-center gap-1.5"
              >
                <Scissors size={13} /> Studio
              </button>
            </div>

            {/* Drag & Drop / Gallery Picker Card */}
            <label
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`my-auto flex flex-col items-center justify-center text-center p-8 rounded-3xl border-2 border-dashed cursor-pointer transition-all ${
                isDragging
                  ? 'border-pink-400 bg-pink-500/10 scale-[1.01]'
                  : 'border-white/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/35'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center mb-4 shadow-lg">
                <FileVideo size={30} className="text-white" />
              </div>
              <h2 className="text-lg font-bold text-white mb-1.5">Select Video or Photo</h2>
              <p className="text-xs text-white/60 max-w-[240px] leading-relaxed mb-5">
                Pick from your gallery to apply Instagram-style filters, add music, and share to Clips or Feed.
              </p>
              <span className="px-5 py-2.5 rounded-xl bg-white text-black text-xs font-bold tracking-wide shadow-md">
                Choose from Device
              </span>
              <input type="file" accept="video/*,image/*" onChange={handleFileSelect} className="hidden" />
            </label>

            {publishError && (
              <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-200 text-xs flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{publishError}</span>
              </div>
            )}

            {/* Bottom Quick Mode Bar: Upload | Camera | Text Post */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
              <label className="py-2.5 rounded-xl bg-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload size={14} /> Gallery
                <input type="file" accept="video/*,image/*" onChange={handleFileSelect} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => { setRecordMode('reel15'); setStage('camera'); }}
                className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Camera size={14} /> Camera
              </button>
              <button
                type="button"
                onClick={() => { setRecordMode('text'); setStage('text'); }}
                className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Type size={14} /> Text
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STAGE 1: LIVE CAMERA VIEWFINDER */}
        {/* ========================================================= */}
        {stage === 'camera' && recordMode !== 'text' && (
          <div className="relative flex-1 w-full h-full bg-black overflow-hidden flex flex-col justify-between">
            <div className="absolute inset-0 z-0 bg-black flex items-center justify-center">
              {hasCameraPermission === false ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#100d18]">
                  <Camera size={42} className="text-white/40 mb-3" />
                  <h3 className="text-base font-bold text-white">Camera unavailable</h3>
                  <p className="text-xs text-white/60 mt-1 max-w-xs">
                    Allow camera permission or pick a video/photo directly from your gallery.
                  </p>
                  <label className="mt-4 px-5 py-2.5 bg-white text-black rounded-xl text-xs font-bold cursor-pointer flex items-center gap-2">
                    <Upload size={14} /> Choose from Gallery
                    <input type="file" accept="video/*,image/*" onChange={handleFileSelect} className="hidden" />
                  </label>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ filter: activeFilterCss }}
                  className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />
              )}

              {flashOn && (
                <div className="absolute inset-0 bg-amber-100/20 pointer-events-none mix-blend-screen backdrop-brightness-125" />
              )}

              {countdown !== null && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                  <span className="text-8xl font-black text-white animate-ping">{countdown}</span>
                </div>
              )}
            </div>

            {/* Top Bar */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-4 pb-2">
              <button
                onClick={() => setStage('upload')}
                className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white"
              >
                <ArrowLeft size={18} />
              </button>

              <button
                onClick={() => setShowMusicModal(true)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full backdrop-blur-md border text-xs font-semibold max-w-[200px] ${
                  selectedAudio ? 'bg-pink-600/90 border-pink-400 text-white' : 'bg-black/50 border-white/15 text-white'
                }`}
              >
                <Music size={14} className="shrink-0" />
                <span className="truncate">{selectedAudio ? selectedAudio.title : 'Add Music'}</span>
              </button>

              <button
                onClick={toggleFlash}
                className={`w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center ${
                  flashOn ? 'bg-amber-400 text-black border-amber-300' : 'bg-black/50 text-white border-white/10'
                }`}
              >
                {flashOn ? <Zap size={16} fill="currentColor" /> : <ZapOff size={16} />}
              </button>
            </div>

            {/* Right Camera Controls */}
            <div className="relative z-20 self-end mr-3 flex flex-col items-center gap-3 bg-black/40 backdrop-blur-md py-3 px-2 rounded-2xl border border-white/10">
              <button onClick={toggleFacingMode} className="flex flex-col items-center gap-0.5 text-white">
                <RotateCcw size={18} />
                <span className="text-[10px]">Flip</span>
              </button>
              <button
                onClick={() => setSelectedSpeed(SPEED_OPTIONS[(SPEED_OPTIONS.indexOf(selectedSpeed) + 1) % SPEED_OPTIONS.length])}
                className="flex flex-col items-center gap-0.5 text-white"
              >
                <span className="text-xs font-bold">{selectedSpeed}x</span>
                <span className="text-[10px]">Speed</span>
              </button>
              <button
                onClick={() => setTimerDelay((prev) => (prev === 0 ? 3 : prev === 3 ? 10 : 0))}
                className="flex flex-col items-center gap-0.5 text-white"
              >
                <Timer size={18} className={timerDelay > 0 ? 'text-pink-400' : ''} />
                <span className="text-[10px]">{timerDelay > 0 ? `${timerDelay}s` : 'Timer'}</span>
              </button>
              <button
                onClick={() => setSelectedFilter(FILTERS[(FILTERS.findIndex((f) => f.id === selectedFilter) + 1) % FILTERS.length].id)}
                className="flex flex-col items-center gap-0.5 text-white"
              >
                <Sparkles size={18} className="text-amber-300" />
                <span className="text-[10px]">Filter</span>
              </button>
            </div>

            {/* Bottom Shutter & Modes */}
            <div className="relative z-20 pb-5 pt-3 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col items-center gap-3">
              {isRecording && (
                <div className="w-11/12 h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div className="h-full bg-pink-500 transition-all duration-100" style={{ width: `${progressPercent}%` }} />
                </div>
              )}

              <div className="w-full flex items-center justify-around px-8">
                <span className="w-14 text-center text-[11px] font-medium text-white/80 truncate">{activeFilterObj.name}</span>

                <button
                  onClick={handleShutterPress}
                  className={`w-20 h-20 rounded-full p-1.5 flex items-center justify-center transition-all ${
                    isRecording ? 'bg-red-500/25 ring-4 ring-red-500' : 'bg-white/20 ring-2 ring-white/50'
                  }`}
                >
                  <div
                    className={`w-full h-full rounded-full transition-all flex items-center justify-center ${
                      isRecording ? 'bg-red-600 rounded-2xl scale-75' : recordMode === 'photo' ? 'bg-white' : 'bg-pink-600'
                    }`}
                  />
                </button>

                <label className="w-14 flex flex-col items-center gap-1 cursor-pointer">
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                    <Upload size={17} />
                  </div>
                  <span className="text-[10px] text-white/80">Gallery</span>
                  <input type="file" accept="video/*,image/*" onChange={handleFileSelect} className="hidden" />
                </label>
              </div>

              <div className="flex items-center gap-5">
                {[
                  { id: 'photo', label: 'Photo' },
                  { id: 'reel15', label: '15s Clip' },
                  { id: 'reel60', label: '60s Clip' },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setRecordMode(m.id)}
                    className={`text-xs font-bold uppercase tracking-wider ${
                      recordMode === m.id ? 'text-white underline underline-offset-4' : 'text-white/50'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STAGE 2: TEXT POST COMPOSER */}
        {/* ========================================================= */}
        {stage === 'text' && (
          <div className={`relative flex-1 w-full h-full bg-gradient-to-br ${textBgGradient} p-5 flex flex-col justify-between`}>
            <div className="flex items-center justify-between">
              <button
                onClick={() => { setStage('upload'); setRecordMode('reel15'); }}
                className="w-9 h-9 rounded-full bg-black/30 flex items-center justify-center text-white"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="flex items-center gap-2">
                {[
                  'from-purple-900 via-indigo-900 to-black',
                  'from-pink-900 via-rose-900 to-black',
                  'from-emerald-900 via-teal-900 to-black',
                  'from-amber-900 via-orange-900 to-black',
                ].map((grad, i) => (
                  <button
                    key={i}
                    onClick={() => setTextBgGradient(grad)}
                    className={`w-6 h-6 rounded-full bg-gradient-to-br ${grad} border-2 ${textBgGradient === grad ? 'border-white' : 'border-transparent'}`}
                  />
                ))}
              </div>
            </div>

            <textarea
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              placeholder="Write something to share..."
              className="w-full my-auto bg-transparent text-center text-2xl font-bold text-white placeholder:text-white/40 focus:outline-none resize-none max-h-[320px]"
              autoFocus
            />

            <div className="flex flex-col gap-2">
              {publishError && <p className="text-xs text-red-300 text-center">{publishError}</p>}
              <button
                disabled={!textContent.trim() || isPublishing}
                onClick={handlePublish}
                className="w-full py-3 bg-white text-black disabled:opacity-50 font-bold text-sm rounded-xl flex items-center justify-center gap-2"
              >
                {isPublishing ? 'Sharing...' : <><Send size={15} /> Share Post</>}
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* STAGE 3: INSTA / SNAP / FB PREVIEW, FILTERS, MUSIC & POST */}
        {/* ========================================================= */}
        {stage === 'preview' && capturedMedia && (
          <div className="relative flex-1 w-full h-full bg-black flex flex-col justify-between overflow-hidden">
            {/* Media Canvas with Live CSS Filter + Tap Play/Pause */}
            <div
              onClick={() => capturedMedia.type === 'video' && togglePreviewPlayback()}
              className="relative flex-1 w-full min-h-0 bg-black flex items-center justify-center overflow-hidden cursor-pointer"
            >
              {capturedMedia.type === 'video' ? (
                <>
                  <video
                    ref={previewVideoRef}
                    src={capturedMedia.url}
                    autoPlay
                    loop
                    playsInline
                    onEnded={handleVideoLoop}
                    style={{ filter: activeFilterCss }}
                    className={`w-full h-full ${fitMode === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-200`}
                  />
                  {!previewPlaying && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25 pointer-events-none">
                      <div className="w-14 h-14 rounded-full bg-black/60 flex items-center justify-center">
                        <Play size={26} className="text-white ml-0.5" fill="currentColor" />
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <img
                  src={capturedMedia.url}
                  alt="Preview"
                  style={{ filter: activeFilterCss }}
                  className={`w-full h-full ${fitMode === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-200`}
                />
              )}

              {/* Text Overlays */}
              {textOverlays.map((overlay, index) => (
                <div
                  key={overlay.id || index}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDraftText(overlay);
                    setShowTextEditor(true);
                  }}
                  className="absolute cursor-pointer px-2 py-0.5 rounded hover:ring-1 hover:ring-white/60"
                  style={{
                    top: `${overlay.y}%`,
                    left: `${overlay.x}%`,
                    transform: 'translate(-50%, -50%)',
                    color: overlay.color,
                    fontFamily: overlay.font,
                    fontSize: `${overlay.size / 2.5}px`,
                    fontWeight: 'bold',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.85)',
                    whiteSpace: 'pre-wrap',
                    zIndex: 10,
                  }}
                >
                  {overlay.text}
                </div>
              ))}

              {/* Top Overlay Bar: Back | Add Music Pill | Fit/Fill */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-3.5 pt-3.5 pb-6 bg-gradient-to-b from-black/75 to-transparent"
              >
                <button
                  onClick={() => {
                    setStage('upload');
                    setCapturedMedia(null);
                    setPublishError('');
                    if (bgAudioRef.current) bgAudioRef.current.pause();
                  }}
                  className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md border border-white/15 flex items-center justify-center text-white"
                >
                  <ArrowLeft size={17} />
                </button>

                <button
                  onClick={() => {
                    if (bgAudioRef.current) bgAudioRef.current.pause();
                    if (previewVideoRef.current && !previewVideoRef.current.paused) previewVideoRef.current.pause();
                    stopGlobalAudio('studio-preview');
                    setShowMusicModal(true);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full backdrop-blur-md border text-xs font-semibold max-w-[200px] ${
                    selectedAudio
                      ? 'bg-pink-600/90 border-pink-400 text-white'
                      : 'bg-black/55 border-white/20 text-white'
                  }`}
                >
                  <Music size={13} className="shrink-0" />
                  <span className="truncate">{selectedAudio ? selectedAudio.title : 'Add Music'}</span>
                  {selectedAudio && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAudio(null);
                        if (bgAudioRef.current) {
                          bgAudioRef.current.pause();
                          bgAudioRef.current.removeAttribute('src');
                        }
                      }}
                      className="ml-1 text-white/85 hover:text-white font-bold"
                    >
                      ×
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setFitMode((prev) => (prev === 'contain' ? 'cover' : 'contain'))}
                  className="px-2.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1"
                >
                  {fitMode === 'contain' ? <Maximize2 size={12} /> : <Minimize2 size={12} />}
                  <span>{fitMode === 'contain' ? 'Fit' : 'Fill'}</span>
                </button>
              </div>

              {mediaSpecInfo && (
                <div className="absolute bottom-2 left-3 z-20 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-semibold text-white/85 pointer-events-none flex items-center gap-1.5">
                  <span>{fitMode === 'contain' ? 'Fit (Original Frame)' : 'Fill (Full Screen)'}</span>
                  {mediaSpecInfo.durationSec > 0 && <span>• {Math.round(mediaSpecInfo.durationSec)}s</span>}
                  {mediaSpecInfo.width > 0 && <span>• {mediaSpecInfo.width}×{mediaSpecInfo.height}</span>}
                </div>
              )}

              {/* Right Snap/Insta Quick Tool Rail */}
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center gap-3 bg-black/45 backdrop-blur-md py-2.5 px-2 rounded-2xl border border-white/10"
              >
                <button
                  onClick={() => setActivePreviewTool((prev) => (prev === 'filters' ? 'none' : 'filters'))}
                  className={`flex flex-col items-center gap-0.5 ${activePreviewTool === 'filters' ? 'text-pink-400' : 'text-white/90'}`}
                >
                  <Sparkles size={18} />
                  <span className="text-[9px] font-medium">Filters</span>
                </button>
                <button
                  onClick={() => {
                    if (bgAudioRef.current) bgAudioRef.current.pause();
                    if (previewVideoRef.current && !previewVideoRef.current.paused) previewVideoRef.current.pause();
                    stopGlobalAudio('studio-preview');
                    setShowMusicModal(true);
                  }}
                  className={`flex flex-col items-center gap-0.5 ${selectedAudio ? 'text-pink-400' : 'text-white/90'}`}
                >
                  <Music size={18} />
                  <span className="text-[9px] font-medium">Music</span>
                </button>
                <button
                  onClick={() => {
                    setDraftText({ id: null, text: '', font: 'Arial', color: '#ffffff', size: 60, y: 50, x: 50 });
                    setShowTextEditor(true);
                  }}
                  className="flex flex-col items-center gap-0.5 text-white/90"
                >
                  <Type size={18} />
                  <span className="text-[9px] font-medium">Text</span>
                </button>
                <button
                  onClick={() => setActivePreviewTool((prev) => (prev === 'audio' ? 'none' : 'audio'))}
                  className={`flex flex-col items-center gap-0.5 ${activePreviewTool === 'audio' ? 'text-cyan-400' : 'text-white/90'}`}
                >
                  <SlidersHorizontal size={18} />
                  <span className="text-[9px] font-medium">Audio</span>
                </button>
                <button
                  onClick={() => setOpenDeepEditor(true)}
                  className="flex flex-col items-center gap-0.5 text-white/90 pt-1 border-t border-white/15"
                >
                  <Scissors size={17} />
                  <span className="text-[9px] font-medium">Trim</span>
                </button>
              </div>
            </div>

            {/* Bottom Studio Dock: Filter Carousel / Audio Mixer / Music Scrubber + Post Form */}
            <div className="relative z-20 bg-[#120f1a] border-t border-white/10 px-3.5 pt-2.5 pb-3.5 flex flex-col gap-2.5">
              {/* Instagram-Style Live Filter Strip + Intensity Control */}
              {activePreviewTool === 'filters' && (
                <div className="flex flex-col gap-1.5">
                  {selectedFilter !== 'normal' && (
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[10px] font-semibold text-pink-300 whitespace-nowrap">
                        {activeFilterObj.name} Strength
                      </span>
                      <input
                        type="range"
                        min="0.2"
                        max="1"
                        step="0.05"
                        value={filterIntensity}
                        onChange={(e) => setFilterIntensity(Number(e.target.value))}
                        className="flex-1 h-1 accent-pink-500 cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-white/70 w-8 text-right">
                        {Math.round(filterIntensity * 100)}%
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                    {FILTERS.map((f) => {
                      const isActive = selectedFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setSelectedFilter(f.id)}
                          className="flex flex-col items-center gap-1 shrink-0"
                        >
                          <div
                            className={`w-12 h-12 rounded-xl overflow-hidden border-2 transition-all ${
                              isActive ? 'border-pink-500 scale-105' : 'border-white/15 opacity-80'
                            }`}
                          >
                            {capturedMedia.type === 'image' ? (
                              <img
                                src={capturedMedia.url}
                                alt={f.name}
                                style={{ filter: f.css }}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div
                                style={{ filter: f.css }}
                                className={`w-full h-full bg-gradient-to-br ${f.swatch} flex items-center justify-center text-[10px] font-bold text-white`}
                              >
                                {f.name.slice(0, 2).toUpperCase()}
                              </div>
                            )}
                          </div>
                          <span className={`text-[10px] font-medium ${isActive ? 'text-pink-400' : 'text-white/65'}`}>
                            {f.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Audio Volume & Song Start Scrubber */}
              {(activePreviewTool === 'audio' || selectedAudio) && (
                <div className="p-2.5 rounded-xl bg-white/[0.05] border border-white/10 flex flex-col gap-2">
                  {selectedAudio && (
                    <div className="flex items-center gap-2">
                      <Disc3 size={14} className="text-pink-400 shrink-0 animate-spin" />
                      <span className="text-[11px] font-semibold text-white truncate max-w-[110px]">
                        {selectedAudio.title}
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(30, (selectedAudio.duration || 180) - 15)}
                        step={1}
                        value={audioStartTime}
                        onChange={(e) => {
                          const st = Number(e.target.value);
                          setAudioStartTime(st);
                          if (bgAudioRef.current) bgAudioRef.current.currentTime = st;
                        }}
                        className="flex-1 h-1 accent-pink-500 cursor-pointer"
                      />
                      <span className="text-[10px] font-mono text-white/70 shrink-0">
                        {Math.floor(audioStartTime / 60)}:{String(Math.floor(audioStartTime % 60)).padStart(2, '0')}
                      </span>
                    </div>
                  )}

                  {activePreviewTool === 'audio' && (
                    <div className="grid grid-cols-2 gap-3 text-[10px] text-white/80">
                      {capturedMedia.type === 'video' && (
                        <label className="flex flex-col gap-1">
                          <span>Original: {Math.round(videoVolume * 100)}%</span>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={videoVolume}
                            onChange={(e) => setVideoVolume(Number(e.target.value))}
                            className="w-full h-1 accent-cyan-400"
                          />
                        </label>
                      )}
                      {selectedAudio && (
                        <label className="flex flex-col gap-1">
                          <span>Music: {Math.round(musicVolume * 100)}%</span>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={musicVolume}
                            onChange={(e) => setMusicVolume(Number(e.target.value))}
                            className="w-full h-1 accent-pink-500"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Caption Input */}
              <input
                type="text"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a caption and add #hashtags..."
                className="w-full bg-white/10 border border-white/15 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/40 focus:outline-none focus:border-pink-400"
              />

              {/* Hashtag Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {TRENDING_HASHTAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => !caption.includes(tag) && setCaption((prev) => (prev ? `${prev} ${tag}` : tag))}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-medium text-white/85 whitespace-nowrap"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {publishError && (
                <div className="px-3 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-200 text-[11px] flex items-center gap-1.5">
                  <AlertCircle size={14} className="shrink-0" />
                  <span className="truncate">{publishError}</span>
                </div>
              )}

              {isPublishing && (
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between text-[11px] text-pink-300">
                    <span>{statusMessage}</span>
                    <span>{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Destination & Share Button */}
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-white/10 rounded-xl p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTargetDestination('reels')}
                    className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                      targetDestination === 'reels' ? 'bg-pink-600 text-white' : 'text-white/65'
                    }`}
                  >
                    <Video size={13} /> Clip
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetDestination('feed')}
                    className={`px-2.5 py-2 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                      targetDestination === 'feed' ? 'bg-blue-600 text-white' : 'text-white/65'
                    }`}
                  >
                    <ImageIcon size={13} /> Feed
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={handlePublish}
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5"
                >
                  {isPublishing ? <RefreshCw size={15} className="animate-spin" /> : <><Send size={14} /> Share Post</>}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Text Overlay Editor Modal */}
      {showTextEditor && (
        <div className="absolute inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col justify-center items-center p-4">
          <textarea
            autoFocus
            className="w-full bg-transparent text-center border-none outline-none resize-none placeholder-white/30"
            style={{
              color: draftText.color,
              fontFamily: draftText.font,
              fontSize: '30px',
              fontWeight: 'bold',
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)',
            }}
            placeholder="Type text..."
            value={draftText.text}
            onChange={(e) => setDraftText({ ...draftText, text: e.target.value })}
            rows={3}
          />
          <div className="absolute bottom-16 left-4 right-4 flex flex-col gap-3">
            <div className="flex justify-center gap-2.5 bg-black/60 p-2.5 rounded-xl">
              {['#ffffff', '#000000', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'].map((c) => (
                <button
                  key={c}
                  onClick={() => setDraftText({ ...draftText, color: c })}
                  className={`w-6 h-6 rounded-full border-2 ${draftText.color === c ? 'border-white scale-110' : 'border-white/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 bg-black/60 p-2.5 rounded-xl">
              <span className="text-xs text-white/70">Position</span>
              <input
                type="range"
                min="12"
                max="85"
                value={draftText.y}
                onChange={(e) => setDraftText({ ...draftText, y: parseInt(e.target.value, 10) })}
                className="flex-1 accent-pink-500"
              />
            </div>
          </div>
          <div className="absolute top-4 right-4 flex gap-2">
            <button onClick={() => setShowTextEditor(false)} className="px-4 py-1.5 rounded-full bg-white/15 text-white text-xs font-semibold">
              Cancel
            </button>
            <button
              onClick={() => {
                if (draftText.text.trim()) {
                  if (draftText.id) {
                    setTextOverlays(textOverlays.map((o) => (o.id === draftText.id ? draftText : o)));
                  } else {
                    setTextOverlays([...textOverlays, { ...draftText, id: Date.now() }]);
                  }
                } else if (draftText.id) {
                  setTextOverlays(textOverlays.filter((o) => o.id !== draftText.id));
                }
                setShowTextEditor(false);
              }}
              className="px-4 py-1.5 rounded-full bg-pink-600 text-white text-xs font-bold"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Music Library Modal */}
      {showMusicModal && (
        <MusicLibrarySelector
          isOpen={showMusicModal}
          onClose={() => setShowMusicModal(false)}
          onSelect={handleSelectAudio}
        />
      )}
    </div>
  );
}
