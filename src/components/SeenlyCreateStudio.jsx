/**
 * @project Seenly Social (Dencewance)
 * @component SeenlyCreateStudio
 * @description Seenly Clips & Seenly Studio Hybrid Creator Studio with Live Camera, Filters, Audio Sync, and Deep Editor Engine
 * @license GPL-3.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  X, Camera, RotateCcw, Zap, ZapOff, Timer, Music, Sparkles, 
  Upload, Check, ArrowLeft, Sliders, Volume2, VolumeX, Hash, Video, 
  Image as ImageIcon, Type, Wand2, Play, Pause, RefreshCw, Send,
  ChevronRight, Scissors, Film, Maximize2, Minimize2, Radio, Disc3
} from 'lucide-react';
import MusicLibrarySelector from './MusicLibrarySelector';
import SeenlyEditorView from './SeenlyEditorView';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';
import { compressImage, extractVideoThumbnail } from '../utils/mediaCompressor';
import { mergeVideoAndAudioInBrowser } from '../utils/browserVideoAudioMuxer';
import { buildCreatorIdentity, getPreferredCreatorMode } from '../utils/creatorIdentity';
import { supabase } from '../supabase';
import { generateCanonicalId, savePostCanonical, registerMediaObject } from '../services/postFramework';
import { extractValidHashtags, syncPostHashtags } from '../services/hashtagService';

const FILTERS = [
  { id: 'normal', name: 'Normal', css: 'none' },
  { id: 'glow', name: 'Soft Glow', css: 'brightness(1.1) contrast(1.05) saturate(1.2)' },
  { id: 'vintage', name: 'Vintage', css: 'sepia(0.35) contrast(1.1) brightness(0.95)' },
  { id: 'cyberpunk', name: 'Cyberpunk', css: 'hue-rotate(290deg) saturate(1.4) contrast(1.15)' },
  { id: 'bw', name: 'Noir B&W', css: 'grayscale(1) contrast(1.3)' },
  { id: 'warm', name: 'Sunset', css: 'sepia(0.2) saturate(1.35) hue-rotate(-15deg)' },
  { id: 'cinematic', name: 'Cinematic', css: 'contrast(1.25) saturate(1.1) brightness(0.92)' }
];

const SPEED_OPTIONS = [0.5, 1, 2, 3];
const TRENDING_HASHTAGS = ['#seenly', '#viral', '#trending', '#dance', '#shorts', '#explore', '#creative'];

export default function SeenlyCreateStudio({ onClose, onPostSuccess, currentUser, token }) {
  // Navigation & Stages: 'camera' | 'preview' | 'text'
  const [stage, setStage] = useState('camera');
  const [recordMode, setRecordMode] = useState('reel15'); // 'photo' | 'reel15' | 'reel60' | 'text'
  
  // Camera & Stream States
  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const recordedChunksRef = useRef([]);
  
  const [hasCameraPermission, setHasCameraPermission] = useState(null);
  const [facingMode, setFacingMode] = useState('user'); // 'user' or 'environment'
  const [flashOn, setFlashOn] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('normal');
  const [selectedSpeed, setSelectedSpeed] = useState(1);
  const [timerDelay, setTimerDelay] = useState(0); // 0, 3, 10
  const [countdown, setCountdown] = useState(null);
  
  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const recordIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  
  // Audio / Sound State
  const [showMusicModal, setShowMusicModal] = useState(false);
  const [showAudioMixer, setShowAudioMixer] = useState(false);
  const [selectedAudio, setSelectedAudio] = useState(null);
  const [audioStartTime, setAudioStartTime] = useState(0);
  const bgAudioRef = useRef(new Audio());
  const [musicVolume, setMusicVolume] = useState(0.8);
  const [textOverlays, setTextOverlays] = useState([]);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [draftText, setDraftText] = useState({ id: null, text: '', font: 'Arial', color: '#ffffff', size: 60, y: 50, x: 50 });
  const [videoVolume, setVideoVolume] = useState(1);
  
  // Captured / Uploaded Media State
  const [capturedMedia, setCapturedMedia] = useState(null); // { type: 'video' | 'image', blob, url, file }
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [fitMode, setFitMode] = useState('contain'); // 'contain' (no stretch/zoom) vs 'cover' (fill screen)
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
  
  // Seenly Studio/Seenly Studio Bridge
  const [openDeepEditor, setOpenDeepEditor] = useState(false);

  // Initialize Camera
  const startCamera = useCallback(async () => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1080 },
          height: { ideal: 1920 }
        },
        audio: true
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
    // Check for pending audio from Global Music Player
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
  }, []);

  useEffect(() => {
    if (stage === 'camera' && recordMode !== 'text') {
      startCamera();
    }
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (bgAudioRef.current) {
        bgAudioRef.current.pause();
      }
    };
  }, [stage, recordMode, startCamera]);

  // Sync background music during preview playback
  useEffect(() => {
    const bgAudio = bgAudioRef.current;
    if (stage === 'preview' && selectedAudio && bgAudio.src) {
      bgAudio.volume = musicVolume;
      if (previewPlaying) {
        bgAudio.currentTime = selectedAudio.startTime || 0;
        bgAudio.play().catch(e => console.log('Audio autoplay note:', e));
      } else {
        bgAudio.pause();
      }
    } else {
      bgAudio.pause();
    }
  }, [stage, selectedAudio, previewPlaying, musicVolume]);

  // Video volume change sync
  useEffect(() => {
    if (previewVideoRef.current) {
      previewVideoRef.current.volume = videoVolume;
    }
  }, [videoVolume]);

  // Handle Camera Flip
  const toggleFacingMode = () => {
    setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
  };

  // Handle Flash / Light Toggle
  const toggleFlash = async () => {
    if (streamRef.current) {
      const track = streamRef.current.getVideoTracks()[0];
      if (track && track.getCapabilities && track.getCapabilities().torch) {
        try {
          await track.applyConstraints({
            advanced: [{ torch: !flashOn }]
          });
          setFlashOn(!flashOn);
        } catch (e) {
          setFlashOn(!flashOn);
        }
      } else {
        setFlashOn(!flashOn);
      }
    }
  };

  // Start Video Recording with Timer Countdown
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
        'video/mp4'
      ];
      let recordStream = streamRef.current;
      
      // Mix Microphone & Selected Background Music into recorded stream
      if (selectedAudio && bgAudioRef.current && (window.AudioContext || window.webkitAudioContext)) {
        try {
          const AudioContextClass = window.AudioContext || window.webkitAudioContext;
          const audioCtx = new AudioContextClass();
          const dest = audioCtx.createMediaStreamDestination();
          
          if (streamRef.current && streamRef.current.getAudioTracks().length > 0) {
            const micSource = audioCtx.createMediaStreamSource(streamRef.current);
            const micGain = audioCtx.createGain();
            micGain.gain.value = videoVolume;
            micSource.connect(micGain);
            micGain.connect(dest);
          }

          if (!bgAudioRef.current._sourceConnected) {
            bgAudioRef.current.crossOrigin = "anonymous";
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
        if (e.data && e.data.size > 0) {
          recordedChunksRef.current.push(e.data);
        }
      };
      
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: selectedMime });
        const videoUrl = URL.createObjectURL(blob);
        const file = new File([blob], `seenly_reel_${Date.now()}.mp4`, { type: selectedMime });
        setCapturedMedia({
          type: 'video',
          blob,
          url: videoUrl,
          file
        });
        setStage('preview');
        setTargetDestination('reels');
        setFitMode('contain');
      };
      
      recorder.start(100);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordDuration(0);
      
      // Play selected background music in sync
      if (selectedAudio) {
        bgAudioRef.current.currentTime = selectedAudio.startTime || 0;
        bgAudioRef.current.play().catch(e => console.log(e));
      }
      
      const maxSeconds = recordMode === 'reel15' ? 15 : 60;
      recordIntervalRef.current = setInterval(() => {
        setRecordDuration(prev => {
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
    }
  };

  const stopRecording = () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (bgAudioRef.current) {
      bgAudioRef.current.pause();
    }
    setIsRecording(false);
  };

  // Snap Photo from Video Stream
  const snapPhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1080;
    canvas.height = video.videoHeight || 1920;
    const ctx = canvas.getContext('2d');
    
    // Apply selected filter to canvas
    const filterObj = FILTERS.find(f => f.id === selectedFilter);
    if (filterObj && filterObj.css !== 'none') {
      ctx.filter = filterObj.css;
    }
    
    // Mirror front camera
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob((blob) => {
      const url = URL.createObjectURL(blob);
      const file = new File([blob], `seenly_photo_${Date.now()}.jpg`, { type: 'image/jpeg' });
      setCapturedMedia({
        type: 'image',
        blob,
        url,
        file
      });
      setStage('preview');
      setTargetDestination('feed');
      setFitMode('contain');
    }, 'image/jpeg', 0.95);
  };

  // Gallery File Selection
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    
    if (!isVideo && !isImage) {
      alert('Please select a valid image or video file.');
      return;
    }
    
    const url = URL.createObjectURL(file);
    setCapturedMedia({
      type: isVideo ? 'video' : 'image',
      blob: file,
      url,
      file
    });
    setStage('preview');
    setTargetDestination(isVideo ? 'reels' : 'feed');
    setFitMode('contain'); // Default to contain to avoid cropping user's video!
  };

  // Handle Music Selection
  const handleSelectAudio = (track) => {
    setSelectedAudio(track);
    const st = Number(track.startTime) || 0;
    setAudioStartTime(st);
    if (bgAudioRef.current) {
      bgAudioRef.current.src = track.audio_url;
      bgAudioRef.current.currentTime = st;
      bgAudioRef.current.loop = true;
      if (stage === 'preview') {
        bgAudioRef.current.play().catch(e => console.log(e));
      }
    }
  };

  // Video looping listener to restart audio in sync
  const handleVideoLoop = () => {
    if (selectedAudio && bgAudioRef.current) {
      bgAudioRef.current.currentTime = audioStartTime || 0;
      bgAudioRef.current.play().catch(e => console.log(e));
    }
  };

    // Publish Media to Seenly Social Feed / Reels
  const handlePublish = async () => {
    if (!capturedMedia && recordMode !== 'text') {
      alert('No media ready to publish.');
      return;
    }
    
    setIsPublishing(true);
    setStatusMessage('Optimizing media...');
    setUploadProgress(5);
    
    try {
      const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
      const bucketId = import.meta.env.VITE_APPWRITE_BUCKET_ID || 'media';
      const authToken = token || localStorage.getItem('adminToken') || '';
      
      const creatorIdentity = buildCreatorIdentity({
        mode: getPreferredCreatorMode(),
        seed: caption || currentUser?.username || 'seenly-creator',
        name: currentUser?.name || localStorage.getItem('userName') || 'Seenly Creator'
      });

      let uploadedMediaUrl = '';
      let uploadedCoverUrl = '';
      let fileToUpload = capturedMedia ? capturedMedia.file : null;

      // 1. Professional Media Compression & Thumbnail Extraction
      if (capturedMedia?.type === 'image' && fileToUpload) {
        setStatusMessage('Compressing image...');
        setUploadProgress(10);
        fileToUpload = await compressImage(fileToUpload, { maxDimension: 1920, quality: 0.86 });
      } else if (capturedMedia?.type === 'video' && fileToUpload) {
        setStatusMessage('Generating HD video cover...');
        setUploadProgress(10);
        const coverThumbnailFile = await extractVideoThumbnail(fileToUpload);
        if (coverThumbnailFile) {
          try {
            uploadedCoverUrl = await uploadMediaToAppwrite(coverThumbnailFile, bucketId);
            console.log('✅ [Seenly Studio]: Video cover thumbnail uploaded:', uploadedCoverUrl);
          } catch (covErr) {
            console.warn('⚠️ Video cover upload notice:', covErr);
          }
        }
      }
      
      // 2. Client-Side Video & Audio/Text Burn (if audio track or text overlay selected)
      if (capturedMedia?.type === 'video' && (selectedAudio?.audio_url || textOverlays.length > 0)) {
        setStatusMessage(`Rendering video...`);
        setUploadProgress(20);
        try {
          const audioToMerge = selectedAudio?.audio_url || null;
          const mergedFile = await mergeVideoAndAudioInBrowser(capturedMedia.file, audioToMerge, {
            startTime: audioStartTime || 0,
            videoVolume: videoVolume,
            musicVolume: musicVolume,
            textOverlays: textOverlays,
            onProgress: (pct) => {
              setStatusMessage(`Rendering Video: ${pct}%`);
              setUploadProgress(20 + Math.floor(pct * 0.30));
            }
          });
          if (mergedFile) {
            fileToUpload = mergedFile;
            console.log('✅ Client-side Video render completed successfully:', mergedFile.name, mergedFile.size);
          }
        } catch (err) {
          console.warn('Client-side audio burn fallback note:', err);
        }
      }

      // 3. Upload (Merged or Raw) File to Seenly Appwrite / R2 CDN
      if (fileToUpload) {
        setStatusMessage('Uploading to Seenly CDN...');
        uploadedMediaUrl = await uploadMediaToAppwrite(
          fileToUpload, 
          bucketId, 
          (prog) => {
            const p = Math.round(prog.progress || 0);
            setUploadProgress(50 + Math.floor(p * 0.42));
            setStatusMessage(`Uploading to Seenly CDN: ${p}%`);
          }
        );
      }

      setStatusMessage('Broadcasting to feeds...');
      setUploadProgress(95);

      // Determine Payload and Endpoint
      if (targetDestination === 'reels' && capturedMedia?.type === 'video') {
        const extractedClipTags = extractValidHashtags(caption);
        const reelPayload = {
          caption: caption || 'New Seenly Reel #trending',
          title: caption || 'Seenly Clip',
          description: caption,
          tags: extractedClipTags,
          video_url: uploadedMediaUrl,
          media_url: uploadedMediaUrl,
          cover_image_url: uploadedCoverUrl || '',
          aspect_ratio: '9:16',
          fit_mode: fitMode,
          music_title: selectedAudio?.title || 'Original Audio',
          music_artist: selectedAudio?.artist || creatorIdentity?.name || 'Seenly Creator',
          music_url: selectedAudio?.audio_url || '',
          music_cover: selectedAudio?.cover_image_url || '',
          music_start_time: audioStartTime || 0,
          video_volume: selectedAudio ? videoVolume : 1,
          music_volume: selectedAudio ? musicVolume : 0,
          user_id: localStorage.getItem('adminId') || currentUser?.id || 'creator',
          author_name: creatorIdentity?.name || 'Seenly Creator',
          author_avatar: creatorIdentity?.avatar_url || localStorage.getItem('userAvatar') || '',
          creator_name: creatorIdentity?.name || 'Seenly Creator',
          creator_avatar: creatorIdentity?.avatar_url || localStorage.getItem('userAvatar') || '',
          creator_handle: currentUser?.username || localStorage.getItem('userHandle') || 'dancer',
          likes: 0,
          views: 0
        };
        
        const nowIso = new Date().toISOString();
        const reelId = generateCanonicalId('clip');
        const activeAuthorId = localStorage.getItem('adminId') || currentUser?.id || 'creator';
        let mediaObjId = '';
        if (uploadedMediaUrl) {
          mediaObjId = (await registerMediaObject({
            postId: reelId,
            ownerId: activeAuthorId,
            url: uploadedMediaUrl,
            mimeType: capturedMedia?.file?.type || 'video/mp4',
            sizeBytes: capturedMedia?.file?.size || 0,
            metadata: { kind: 'clip', cover_url: uploadedCoverUrl || '' }
          })) || '';
        }

        const reelDoc = { ...reelPayload, id: reelId, _id: reelId, media_object_id: mediaObjId, created_at: nowIso };
        let savedData = reelDoc;
        let persistedInDb = false;

        // 0. Canonical Relational Persistence: public.posts + media_objects + audit_traces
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
              aspect_ratio: '9:16',
              fit_mode: fitMode,
              music_title: reelPayload.music_title,
              music_artist: reelPayload.music_artist,
              music_url: reelPayload.music_url,
              video_volume: reelPayload.video_volume,
              music_volume: reelPayload.music_volume
            }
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

        // 1. Mirror Cloud Persistence: Supabase `collections` (instant, zero sleep mode)
        try {
          const { error: sbErr } = await supabase.from('collections').upsert([
            { id: reelId, collection_name: 'reels', document: reelDoc, updated_at: nowIso }
          ], { onConflict: 'id' });
          if (!sbErr) persistedInDb = true;
        } catch (sbCatch) {
          console.warn('Supabase reel save notice:', sbCatch);
        }

        // 2. Secondary Sync: Render backend
        try {
          const res = await fetch(`${API_URL}/api/reels`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
            },
            body: JSON.stringify(reelDoc)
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
          throw new Error('Could not save clip to database. Please check your internet connection and retry.');
        }
        
        setUploadProgress(100);
        setStatusMessage('Clip published successfully! 🚀');
        if (onPostSuccess) onPostSuccess(savedData, 'reels');
      } else {
        // Feed Post or Thread
        const isVideoUpload = capturedMedia?.type === 'video';
        const postBodyText = caption || textContent;
        const extractedPostTags = extractValidHashtags(postBodyText);
        const postPayload = {
          title: caption ? caption.slice(0, 40) : 'Seenly Post',
          caption: caption,
          content: postBodyText,
          tags: extractedPostTags,
          video_url: isVideoUpload ? (uploadedMediaUrl || '') : '',
          image_url: isVideoUpload ? (uploadedCoverUrl || '') : (uploadedMediaUrl || ''),
          cover_image_url: isVideoUpload ? (uploadedCoverUrl || '') : (uploadedCoverUrl || uploadedMediaUrl || ''),
          media_url: uploadedMediaUrl || '',
          music_title: selectedAudio?.title || '',
          music_artist: selectedAudio?.artist || '',
          music_url: selectedAudio?.audio_url || '',
          music_start_time: audioStartTime || 0,
          video_volume: selectedAudio ? videoVolume : 1,
          music_volume: selectedAudio ? musicVolume : 0,
          author_name: creatorIdentity?.name || 'Seenly Creator',
          author_avatar: creatorIdentity?.avatar_url || localStorage.getItem('userAvatar') || '',
          creator_name: creatorIdentity?.name || 'Seenly Creator',
          creator_avatar: creatorIdentity?.avatar_url || localStorage.getItem('userAvatar') || '',
          creator_handle: currentUser?.username || localStorage.getItem('userHandle') || 'user',
          type: recordMode === 'text' ? 'thread' : (isVideoUpload ? 'video' : 'photo'),
          _collection: 'news'
        };
        
        const nowIso = new Date().toISOString();
        const postId = generateCanonicalId('post');
        const activeAuthorId = localStorage.getItem('adminId') || currentUser?.id || 'creator';
        let mediaObjId = '';
        if (uploadedMediaUrl) {
          mediaObjId = (await registerMediaObject({
            postId,
            ownerId: activeAuthorId,
            url: uploadedMediaUrl,
            mimeType: capturedMedia?.file?.type || (isVideoUpload ? 'video/mp4' : 'image/jpeg'),
            sizeBytes: capturedMedia?.file?.size || 0,
            metadata: { kind: 'post', type: postPayload.type }
          })) || '';
        }

        const postDoc = { ...postPayload, id: postId, _id: postId, media_object_id: mediaObjId, created_at: nowIso };
        let savedData = postDoc;
        let persistedInDb = false;

        // 0. Canonical Relational Persistence: public.posts + media_objects + audit_traces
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
              music_title: postPayload.music_title,
              music_url: postPayload.music_url
            }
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

        // 1. Mirror Cloud Persistence: Supabase `collections` (instant, zero sleep mode)
        try {
          const { error: sbErr } = await supabase.from('collections').upsert([
            { id: postId, collection_name: 'news', document: postDoc, updated_at: nowIso }
          ], { onConflict: 'id' });
          if (!sbErr) persistedInDb = true;
        } catch (sbCatch) {
          console.warn('Supabase post save notice:', sbCatch);
        }

        // 2. Secondary Sync: Render backend
        try {
          const res = await fetch(`${API_URL}/api/news`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(authToken ? { Authorization: `Bearer ${authToken}` } : {})
            },
            body: JSON.stringify(postDoc)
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
          throw new Error('Could not save post to database. Please check your internet connection and retry.');
        }
        
        setUploadProgress(100);
        setStatusMessage('Post shared successfully! ✨');
        if (onPostSuccess) onPostSuccess(savedData, 'feed');
      }

      setTimeout(() => {
        onClose();
      }, 500);

    } catch (err) {
      console.error('Publishing error:', err);
      alert('Upload error: ' + (err.message || 'Please check your connection and try again.'));
    } finally {
      setIsPublishing(false);
    }
  };

  const activeFilterCss = FILTERS.find(f => f.id === selectedFilter)?.css || 'none';
  const maxRecordTime = recordMode === 'reel15' ? 15 : 60;
  const progressPercent = Math.min(100, (recordDuration / maxRecordTime) * 100);

  // If user selected Deep Seenly Studio/Seenly Studio
  if (openDeepEditor) {
    return (
      <SeenlyEditorView 
        onClose={() => setOpenDeepEditor(false)}
        onExportComplete={(exportedData) => {
          setOpenDeepEditor(false);
          if (exportedData && exportedData.url) {
            setCapturedMedia({
              type: 'video',
              url: exportedData.url,
              blob: exportedData.blob,
              file: new File([exportedData.blob], `seenly_studio_${Date.now()}.mp4`, { type: 'video/mp4' })
            });
            setStage('preview');
            setFitMode('contain');
          }
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white flex items-center justify-center select-none overflow-hidden font-sans">
      
      {/* Container - Native Phone Sized with Glass Glow on Desktop */}
      <div className="relative w-full h-full md:max-w-[440px] md:h-[95vh] md:rounded-[36px] overflow-hidden bg-[#0a0515] flex flex-col md:border md:border-purple-500/30 md:shadow-[0_0_50px_rgba(168,85,247,0.25)]">

        {/* ========================================================= */}
        {/* STAGE 1: LIVE CAMERA VIEWFINDER (TIKTOK STYLE) */}
        {/* ========================================================= */}
        {stage === 'camera' && recordMode !== 'text' && (
          <div className="relative flex-1 w-full h-full bg-black overflow-hidden flex flex-col justify-between">
            
            {/* Viewfinder Video Stream */}
            <div className="absolute inset-0 z-0 bg-black flex items-center justify-center">
              {hasCameraPermission === false ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-gray-900 to-black">
                  <Camera size={48} className="text-purple-400 mb-3 opacity-60" />
                  <h3 className="text-lg font-bold text-white">Camera Access Disabled</h3>
                  <p className="text-xs text-gray-400 mt-1 max-w-xs">
                    Please grant camera permission or use the gallery upload button below to pick a video.
                  </p>
                  <label className="mt-4 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full text-xs font-bold text-white shadow-lg cursor-pointer flex items-center gap-2">
                    <Upload size={14} /> Upload from Gallery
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

              {/* Flash Screen Overlay for Soft Selfie Light */}
              {flashOn && (
                <div className="absolute inset-0 bg-amber-100/20 pointer-events-none mix-blend-screen backdrop-brightness-125" />
              )}

              {/* Big Countdown Display */}
              {countdown !== null && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                  <span className="text-8xl font-black text-white drop-shadow-[0_0_30px_rgba(236,72,153,0.8)] animate-ping">
                    {countdown}
                  </span>
                </div>
              )}
            </div>

            {/* Top Bar: Close, Sound Picker & Top Actions */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-4 pb-2">
              <button 
                onClick={onClose}
                className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-all active:scale-95"
              >
                <X size={20} />
              </button>

              {/* Sound / Music Selector Pill */}
              <button 
                onClick={() => setShowMusicModal(true)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md border text-white shadow-lg active:scale-95 transition-all max-w-[210px] ${selectedAudio ? 'bg-gradient-to-r from-pink-600/80 to-purple-600/80 border-pink-400/50 shadow-[0_0_15px_rgba(236,72,153,0.4)]' : 'bg-black/50 border-purple-500/30'}`}
              >
                <Music size={15} className="text-pink-300 shrink-0 animate-pulse" />
                <span className="text-xs font-bold truncate">
                  {selectedAudio ? `${selectedAudio.title} • ${selectedAudio.artist}` : '🎵 Add Sound'}
                </span>
                {selectedAudio && (
                  <span 
                    onClick={(e) => { e.stopPropagation(); setSelectedAudio(null); }}
                    className="text-white/80 hover:text-white ml-1 font-bold text-sm"
                  >
                    ×
                  </span>
                )}
              </button>

              {/* Flash / Light */}
              <button 
                onClick={toggleFlash}
                className={`w-10 h-10 rounded-full backdrop-blur-md border flex items-center justify-center transition-all active:scale-95 ${flashOn ? 'bg-amber-400 text-black border-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.6)]' : 'bg-black/40 text-white/80 border-white/10'}`}
              >
                {flashOn ? <Zap size={18} fill="currentColor" /> : <ZapOff size={18} />}
              </button>
            </div>

            {/* Right Action Bar (Seenly Clips Style Stack) */}
            <div className="relative z-20 self-end mr-3 flex flex-col items-center gap-3.5 bg-black/35 backdrop-blur-md py-3 px-2 rounded-2xl border border-white/10">
              {/* Flip Camera */}
              <button 
                onClick={toggleFacingMode}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <RotateCcw size={20} className="text-cyan-400" />
                <span className="text-[10px] font-medium">Flip</span>
              </button>

              {/* Speed Controls */}
              <button 
                onClick={() => {
                  const nextIdx = (SPEED_OPTIONS.indexOf(selectedSpeed) + 1) % SPEED_OPTIONS.length;
                  setSelectedSpeed(SPEED_OPTIONS[nextIdx]);
                }}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <div className="w-6 h-6 rounded-full bg-purple-500/30 border border-purple-400 flex items-center justify-center text-[10px] font-bold text-purple-300">
                  {selectedSpeed}x
                </div>
                <span className="text-[10px] font-medium">Speed</span>
              </button>

              {/* Timer */}
              <button 
                onClick={() => {
                  setTimerDelay(prev => prev === 0 ? 3 : prev === 3 ? 10 : 0);
                }}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <Timer size={20} className={timerDelay > 0 ? "text-pink-400 animate-pulse" : "text-white/80"} />
                <span className="text-[10px] font-medium">{timerDelay > 0 ? `${timerDelay}s` : 'Timer'}</span>
              </button>

              {/* Filters */}
              <button 
                onClick={() => {
                  const currentIdx = FILTERS.findIndex(f => f.id === selectedFilter);
                  const nextIdx = (currentIdx + 1) % FILTERS.length;
                  setSelectedFilter(FILTERS[nextIdx].id);
                }}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <Sparkles size={20} className="text-yellow-400" />
                <span className="text-[10px] font-medium">Filter</span>
              </button>

              {/* Seenly Studio / Deep Studio Launcher */}
              <button 
                onClick={() => setOpenDeepEditor(true)}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all pt-1 border-t border-white/10"
                title="Open Full Seenly Studio-Style Timeline Studio"
              >
                <Film size={20} className="text-pink-400" />
                <span className="text-[9px] font-bold text-pink-300 uppercase">Studio</span>
              </button>
            </div>

            {/* Bottom Controls: Filter Pills, Shutter, Gallery Picker, & Mode Selector */}
            <div className="relative z-20 pb-4 pt-2 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col items-center gap-3">
              
              {/* Recording Progress Bar */}
              {isRecording && (
                <div className="w-11/12 h-1.5 bg-white/20 rounded-full overflow-hidden mb-1">
                  <div 
                    className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all duration-100 ease-linear"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              )}

              {/* Center Recording Bar */}
              <div className="w-full flex items-center justify-around px-8">
                
                {/* Visual Effects Chip Indicator */}
                <div className="w-14 flex flex-col items-center">
                  <span className="text-[11px] font-medium text-gray-300 truncate max-w-[65px]">
                    {FILTERS.find(f => f.id === selectedFilter)?.name}
                  </span>
                </div>

                {/* Big Shutter Record Button */}
                <div className="relative flex items-center justify-center">
                  <button 
                    onClick={handleShutterPress}
                    className={`relative w-20 h-20 rounded-full p-1.5 flex items-center justify-center transition-all duration-200 active:scale-90 ${isRecording ? 'bg-red-500/20 ring-4 ring-red-500 animate-pulse' : 'bg-white/20 ring-2 ring-white/40'}`}
                  >
                    <div className={`w-full h-full rounded-full transition-all duration-300 flex items-center justify-center ${isRecording ? 'bg-red-600 rounded-2xl scale-75' : recordMode === 'photo' ? 'bg-white' : 'bg-gradient-to-tr from-pink-600 to-red-500'}`}>
                      {isRecording && <div className="w-4 h-4 bg-white rounded-sm" />}
                    </div>
                  </button>
                </div>

                {/* Gallery Upload Picker */}
                <label className="w-14 flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-all">
                  <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 hover:bg-white/20">
                    <Upload size={18} className="text-purple-300" />
                  </div>
                  <span className="text-[10px] font-semibold text-gray-300">Upload</span>
                  <input type="file" accept="video/*,image/*" onChange={handleFileSelect} className="hidden" />
                </label>
              </div>

              {/* Mode Selector Tabs (Photo | 15s Reel | 60s Reel | Text) */}
              <div className="flex items-center gap-5 px-4 pt-1 overflow-x-auto no-scrollbar">
                <button 
                  onClick={() => { setRecordMode('photo'); setStage('camera'); }}
                  className={`text-xs font-bold tracking-wider uppercase transition-all ${recordMode === 'photo' ? 'text-yellow-400 scale-105 drop-shadow-[0_0_8px_rgba(250,204,21,0.6)]' : 'text-gray-400 hover:text-white'}`}
                >
                  Photo
                </button>
                <button 
                  onClick={() => { setRecordMode('reel15'); setStage('camera'); }}
                  className={`text-xs font-bold tracking-wider uppercase transition-all ${recordMode === 'reel15' ? 'text-pink-400 scale-105 drop-shadow-[0_0_8px_rgba(244,114,182,0.6)]' : 'text-gray-400 hover:text-white'}`}
                >
                  15s Reel
                </button>
                <button 
                  onClick={() => { setRecordMode('reel60'); setStage('camera'); }}
                  className={`text-xs font-bold tracking-wider uppercase transition-all ${recordMode === 'reel60' ? 'text-purple-400 scale-105 drop-shadow-[0_0_8px_rgba(192,132,252,0.6)]' : 'text-gray-400 hover:text-white'}`}
                >
                  60s Reel
                </button>

              </div>

            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* STAGE 2: TEXT THREAD COMPOSER MODE */}
        {/* ========================================================= */}
        {stage === 'text' && (
          <div className={`relative flex-1 w-full h-full bg-gradient-to-br ${textBgGradient} p-6 flex flex-col justify-between overflow-hidden`}>
            
            {/* Top Bar */}
            <div className="flex items-center justify-between z-10">
              <button 
                onClick={() => { setStage('camera'); setRecordMode('reel15'); }}
                className="w-10 h-10 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center text-white active:scale-95"
              >
                <ArrowLeft size={20} />
              </button>
              
              <div className="flex items-center gap-2">
                {['from-purple-900 via-indigo-900 to-black', 'from-pink-900 via-rose-900 to-black', 'from-emerald-900 via-teal-900 to-black', 'from-amber-900 via-orange-900 to-black'].map((grad, i) => (
                  <button 
                    key={i} 
                    onClick={() => setTextBgGradient(grad)}
                    className={`w-6 h-6 rounded-full bg-gradient-to-br ${grad} border-2 ${textBgGradient === grad ? 'border-white scale-110' : 'border-transparent'}`}
                  />
                ))}
              </div>
            </div>

            {/* Center Editable Text Area */}
            <div className="flex-1 flex items-center justify-center my-4 z-10">
              <textarea 
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="What's on your mind? Share your thoughts, vibes, or questions..."
                className="w-full bg-transparent text-center text-2xl font-bold text-white placeholder:text-white/40 focus:outline-none resize-none overflow-y-auto max-h-[350px] drop-shadow-md leading-relaxed"
                autoFocus
              />
            </div>

            {/* Bottom Actions */}
            <div className="z-10 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-white/60 px-2">
                <span>{textContent.length} / 500 characters</span>
              </div>
              <button 
                disabled={!textContent.trim() || isPublishing}
                onClick={handlePublish}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 disabled:opacity-50 text-white font-bold rounded-2xl shadow-lg flex items-center justify-center gap-2 transition-all active:scale-98"
              >
                {isPublishing ? 'Sharing...' : <><Send size={16} /> Share to Feed</>}
              </button>
            </div>

          </div>
        )}

        {/* ========================================================= */}
        {/* STAGE 3: TIKTOK / INSTA STYLE PREVIEW & POLISH SCREEN */}
        {/* ========================================================= */}
        {stage === 'preview' && capturedMedia && (
          <div className="relative flex-1 w-full h-full bg-black flex flex-col justify-between overflow-hidden">
            
            {/* Background Looping Media Preview - Smart Fit / Fill without Stretch */}
            <div className="absolute inset-0 z-0 bg-black flex items-center justify-center overflow-hidden">
              {capturedMedia.type === 'video' ? (
                <video 
                  ref={previewVideoRef}
                  src={capturedMedia.url}
                  autoPlay
                  loop
                  playsInline
                  onEnded={handleVideoLoop}
                  className={`w-full h-full ${fitMode === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-300`}
                />
              ) : (
                <img 
                  src={capturedMedia.url} 
                  alt="Preview" 
                  className={`w-full h-full ${fitMode === 'contain' ? 'object-contain' : 'object-cover'} transition-all duration-300`} 
                />
              )}
              
              {/* Text Overlays Rendering on Preview */}
              {textOverlays.map((overlay, index) => (
                <div 
                  key={index} 
                  className="absolute cursor-pointer hover:border-2 border-dashed border-white/50 p-1"
                  style={{
                    top: `${overlay.y}%`, 
                    left: `${overlay.x}%`, 
                    transform: 'translate(-50%, -50%)',
                    color: overlay.color,
                    fontFamily: overlay.font,
                    fontSize: `${overlay.size / 2.5}px`, // Scale down visually for screen preview
                    fontWeight: 'bold',
                    textShadow: '2px 2px 4px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.5)',
                    textAlign: overlay.align,
                    whiteSpace: 'pre-wrap',
                    zIndex: 10
                  }}
                  onClick={() => {
                    setDraftText(overlay);
                    setShowTextEditor(true);
                  }}
                >
                  {overlay.text}
                </div>
              ))}
            </div>

            {/* Top Bar: Retake, Music Badge & Fit/Fill Toggle */}
            <div className="relative z-20 flex items-center justify-between px-4 pt-4 pb-2 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
              <button 
                onClick={() => {
                  setStage('camera');
                  setCapturedMedia(null);
                  if (bgAudioRef.current) bgAudioRef.current.pause();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-xs font-semibold text-white/90 hover:text-white active:scale-95"
              >
                <ArrowLeft size={16} /> Retake
              </button>

              {/* Prominent Music Badge / Selector on Preview */}
              <button 
                onClick={() => setShowMusicModal(true)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full backdrop-blur-md border shadow-lg transition-all active:scale-95 max-w-[200px] ${selectedAudio ? 'bg-gradient-to-r from-pink-600/90 to-purple-600/90 border-pink-400 text-white shadow-[0_0_15px_rgba(236,72,153,0.4)]' : 'bg-black/60 border-purple-500/40 text-purple-200 hover:text-white'}`}
              >
                <Music size={14} className="text-pink-300 animate-pulse shrink-0" />
                <span className="text-xs font-bold truncate">
                  {selectedAudio ? `${selectedAudio.title}` : '🎵 Add Music'}
                </span>
                {selectedAudio && (
                  <span 
                    onClick={(e) => { e.stopPropagation(); setSelectedAudio(null); if (bgAudioRef.current) bgAudioRef.current.pause(); }}
                    className="text-white/80 hover:text-white ml-1 font-bold text-sm"
                  >
                    ×
                  </span>
                )}
              </button>

              {/* Fit / Fill Aspect Ratio Mode Switcher */}
              <button 
                onClick={() => setFitMode(prev => prev === 'contain' ? 'cover' : 'contain')}
                className="px-2.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/10 text-xs font-bold text-white/90 hover:text-white active:scale-95 flex items-center gap-1"
                title={fitMode === 'contain' ? 'Fit to Screen (No Crop)' : 'Fill Screen (Crop to Fit)'}
              >
                {fitMode === 'contain' ? <Maximize2 size={13} className="text-cyan-400" /> : <Minimize2 size={13} className="text-pink-400" />}
                <span className="text-[10px]">{fitMode === 'contain' ? 'Fit' : 'Fill'}</span>
              </button>
            </div>

            {/* Right Quick Tools: Seenly Studio Studio Engine, Audio Mixer, Add Music */}
            <div className="relative z-20 self-end mr-3 flex flex-col items-center gap-3 bg-black/40 backdrop-blur-md py-3 px-2 rounded-2xl border border-white/10">
              
              {/* Seenly Studio / Deep Studio Engine Bridge Button */}
              <button 
                onClick={() => setOpenDeepEditor(true)}
                className="group flex flex-col items-center gap-1 text-pink-300 hover:text-pink-200 active:scale-90 transition-all"
                title="Open in Deep Seenly Studio Timeline Studio"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-600 to-purple-600 p-0.5 flex items-center justify-center shadow-lg">
                  <Scissors size={18} className="text-white" />
                </div>
                <span className="text-[9px] font-bold tracking-tight text-pink-300 uppercase">Studio</span>
              </button>

              {/* Add / Change Music Button */}
              <button 
                onClick={() => setShowMusicModal(true)}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center">
                  <Music size={16} className="text-pink-400" />
                </div>
                <span className="text-[9px] font-medium">Sounds</span>
              </button>

              {/* Add Text Overlay Button */}
              <button 
                onClick={() => {
                  setDraftText({ id: null, text: '', font: 'Arial', color: '#ffffff', size: 60, y: 50, x: 50 });
                  setShowTextEditor(true);
                }}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-400/40 flex items-center justify-center">
                  <Type size={16} className="text-pink-400" />
                </div>
                <span className="text-[9px] font-medium">Text</span>
              </button>

              {/* Audio Mixer (Original Sound vs Background Music) */}
              <button 
                onClick={() => setShowAudioMixer(!showAudioMixer)}
                className="flex flex-col items-center gap-1 text-white/90 hover:text-white active:scale-90 transition-all"
              >
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <Volume2 size={16} className={showAudioMixer ? "text-pink-400" : "text-cyan-400"} />
                </div>
                <span className="text-[9px] font-medium">Volume</span>
              </button>
            </div>

            {/* Audio Mixer Popup Panel */}
            {showAudioMixer && (
              <div className="relative z-30 mx-4 mb-2 p-3.5 bg-[#170a2c]/95 backdrop-blur-xl border border-purple-500/40 rounded-2xl shadow-2xl flex flex-col gap-2.5 animate-in slide-in-from-bottom-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Volume2 size={14} className="text-pink-400" /> Audio Volume Mixer
                  </span>
                  <button onClick={() => setShowAudioMixer(false)} className="text-gray-400 hover:text-white text-xs">✕</button>
                </div>

                {/* Original Video Volume */}
                {capturedMedia.type === 'video' && (
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] font-medium text-purple-200">
                      <span>Original Video Sound</span>
                      <span className="font-mono">{Math.round(videoVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05" 
                      value={videoVolume} 
                      onChange={(e) => setVideoVolume(Number(e.target.value))}
                      className="w-full accent-cyan-400 h-1.5 bg-white/20 rounded-lg cursor-pointer"
                    />
                  </div>
                )}

                {/* Background Added Music Volume */}
                {selectedAudio && (
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between text-[11px] font-medium text-pink-200">
                      <span>Added Song Volume</span>
                      <span className="font-mono">{Math.round(musicVolume * 100)}%</span>
                    </div>
                    <input 
                      type="range" 
                      min="0" 
                      max="1" 
                      step="0.05" 
                      value={musicVolume} 
                      onChange={(e) => setMusicVolume(Number(e.target.value))}
                      className="w-full accent-pink-500 h-1.5 bg-white/20 rounded-lg cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* 🔒 Song-to-Video Timeline Lock & Offset Bar (Full 3-5 Min Song Support) */}
            {selectedAudio && (
              <div className="relative z-20 mx-4 my-1.5 p-3 bg-gradient-to-r from-purple-950/90 to-black/90 backdrop-blur-xl border border-pink-500/40 rounded-2xl flex flex-col gap-2 shadow-2xl animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-pink-300 flex items-center gap-1.5 truncate">
                    <Disc3 size={14} className="text-pink-400 animate-spin" />
                    <span>🔒 Song Locked:</span> 
                    <span className="text-white truncate max-w-[140px]">{selectedAudio.title}</span>
                  </span>
                  <span className="font-mono text-[10px] font-bold bg-pink-500/20 text-pink-300 px-2 py-0.5 rounded-full border border-pink-500/30 shrink-0">
                    {Math.floor(audioStartTime / 60)}:{String(Math.floor(audioStartTime % 60)).padStart(2, '0')} - {Math.floor((audioStartTime + 15) / 60)}:{String(Math.floor((audioStartTime + 15) % 60)).padStart(2, '0')} ({Math.floor((selectedAudio.duration || 180) / 60)}:{String(Math.floor((selectedAudio.duration || 180) % 60)).padStart(2, '0')})
                  </span>
                </div>
                
                {/* Waveform Scrubber with Extended Full-Length Range */}
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold text-gray-400 font-mono">0:00</span>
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
                    className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500"
                  />
                  <span className="text-[9px] font-bold text-gray-400 font-mono">
                    {Math.floor((selectedAudio.duration || 180) / 60)}:{String(Math.floor((selectedAudio.duration || 180) % 60)).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}

            {/* Bottom Publishing Panel: Caption, Hashtags, Destination, Post Button */}
            <div className="relative z-20 p-4 bg-gradient-to-t from-black via-black/90 to-transparent flex flex-col gap-3 rounded-t-3xl border-t border-white/10 backdrop-blur-md">
              
              {/* Caption Input */}
              <div className="flex items-center gap-2 bg-white/10 border border-white/15 rounded-2xl px-3.5 py-2.5 focus-within:border-purple-500 transition-all">
                <input 
                  type="text"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Add caption, tags, or description..."
                  className="w-full bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none"
                />
              </div>

              {/* Quick Hashtag Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                {TRENDING_HASHTAGS.map((tag) => (
                  <button 
                    key={tag}
                    onClick={() => {
                      if (!caption.includes(tag)) {
                        setCaption(prev => (prev ? `${prev} ${tag}` : tag));
                      }
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-purple-600/30 border border-white/10 hover:border-purple-500/40 text-[11px] font-medium text-purple-200 whitespace-nowrap transition-all"
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Destination Selector: Reel vs Feed Post */}
              <div className="flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setTargetDestination('reels')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${targetDestination === 'reels' ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white shadow-md' : 'bg-white/10 text-gray-400'}`}
                  >
                    <Video size={14} /> Clips / Reels
                  </button>
                  <button 
                    onClick={() => setTargetDestination('feed')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${targetDestination === 'feed' ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md' : 'bg-white/10 text-gray-400'}`}
                  >
                    <ImageIcon size={14} /> Feed Post
                  </button>
                </div>

                {/* Upload Status */}
                {isPublishing && (
                  <span className="text-[11px] text-purple-300 animate-pulse font-medium">
                    {statusMessage} ({uploadProgress}%)
                  </span>
                )}
              </div>

              {/* Post Now Action Button */}
              <button 
                disabled={isPublishing}
                onClick={handlePublish}
                className="w-full py-3.5 bg-gradient-to-r from-purple-600 via-pink-600 to-red-500 hover:from-purple-500 hover:to-red-400 disabled:opacity-50 text-white font-extrabold text-sm rounded-2xl shadow-[0_4px_25px_rgba(236,72,153,0.4)] flex items-center justify-center gap-2 transition-all active:scale-98 tracking-wide uppercase"
              >
                {isPublishing ? (
                  <RefreshCw size={18} className="animate-spin" />
                ) : (
                  <>
                    <Send size={18} />
                    Post to Seenly Social
                  </>
                )}
              </button>

            </div>

          </div>
        )}

      </div>

      {/* Text Editor Modal */}
      {showTextEditor && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-center items-center p-4">
          <textarea
            autoFocus
            className="w-full bg-transparent text-center border-none outline-none resize-none overflow-hidden placeholder-white/30"
            style={{
              color: draftText.color,
              fontFamily: draftText.font,
              fontSize: '32px',
              fontWeight: 'bold',
              textShadow: '2px 2px 4px rgba(0,0,0,0.8)'
            }}
            placeholder="Type something..."
            value={draftText.text}
            onChange={(e) => setDraftText({ ...draftText, text: e.target.value })}
            rows={3}
          />
          
          {/* Controls */}
          <div className="absolute bottom-20 left-0 right-0 px-4 flex flex-col gap-4">
            <div className="flex justify-between items-center bg-black/50 p-2 rounded-xl backdrop-blur">
              <div className="flex gap-2">
                {['#ffffff', '#000000', '#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'].map(c => (
                  <button key={c} onClick={() => setDraftText({...draftText, color: c})} className="w-6 h-6 rounded-full border border-white/20" style={{backgroundColor: c}} />
                ))}
              </div>
            </div>
            <div className="flex justify-between items-center bg-black/50 p-2 rounded-xl backdrop-blur gap-2 overflow-x-auto hide-scrollbar">
               {['Arial', 'Courier New', 'Georgia', 'Impact', 'Comic Sans MS', 'Verdana'].map(f => (
                 <button key={f} onClick={() => setDraftText({...draftText, font: f})} className={`px-3 py-1 rounded-full text-xs whitespace-nowrap ${draftText.font === f ? 'bg-white text-black' : 'bg-white/10 text-white'}`} style={{fontFamily: f}}>
                   {f.split(' ')[0]}
                 </button>
               ))}
            </div>
            
            {/* Position Y Slider */}
             <div className="flex items-center gap-2 bg-black/50 p-2 rounded-xl backdrop-blur">
               <span className="text-xs font-bold text-white/70">Top</span>
               <input 
                 type="range" min="10" max="90" 
                 value={draftText.y} 
                 onChange={(e) => setDraftText({...draftText, y: parseInt(e.target.value)})} 
                 className="flex-1 accent-pink-500" 
               />
               <span className="text-xs font-bold text-white/70">Bottom</span>
             </div>
          </div>

          <div className="absolute top-4 right-4 flex gap-2">
            <button onClick={() => setShowTextEditor(false)} className="px-4 py-1.5 rounded-full bg-white/20 text-white font-bold text-sm">Cancel</button>
            <button onClick={() => {
              if (draftText.text.trim()) {
                if (draftText.id) {
                   setTextOverlays(textOverlays.map(o => o.id === draftText.id ? draftText : o));
                } else {
                   setTextOverlays([...textOverlays, { ...draftText, id: Date.now() }]);
                }
              } else if (draftText.id) {
                // If empty text and it exists, delete it
                setTextOverlays(textOverlays.filter(o => o.id !== draftText.id));
              }
              setShowTextEditor(false);
            }} className="px-4 py-1.5 rounded-full bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-sm">Done</button>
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
