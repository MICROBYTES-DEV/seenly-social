# Seenly Social & Seenly Studio - Master Brain & Architecture Documentation

Welcome to the central architectural blueprint, development brain, and technical reference for **Seenly Social** and **Seenly Studio**. This document provides an exhaustive, end-to-end overview of the project architecture, frontend controllers, media processing pipelines, backend microservices, real-time messaging engines, algorithmic memory systems, and deployment protocols.

---

## 🏗️ 1. Master System Architecture & Navigation Workflow

```mermaid
graph TD
    A[User Opens App / Web / PWA] --> B[App.jsx - Device & Environment Detection]
    B --> C{Viewport / ViewMode}
    C -->|Mobile / Native Device < 768px| D[Mobile Mode: Fixed Viewport + Bottom Nav Bar]
    C -->|Desktop >= 768px| E[Desktop Mode: Glassmorphic Left Sidebar + Feed + Right Context Panel]
    
    B --> F[Authentication: Firebase Auth + Supabase / Appwrite Session]
    F --> G[PixelPerfectSocialApp.jsx - Master App Controller]
    
    G --> H{Active Tab Router}
    H -->|'home'| I[Main Social Feed - Smart Infinite Scroll & Stories]
    H -->|'stories' / 'reels'| J[ReelsViewer.jsx - Vertical Clips Feed with HUD & Audio Sync]
    H -->|'threads'| K[ThreadsView.jsx - Micro-blogging Atom/Molecule Threads]
    H -->|'add'| L[SeenlyCreateStudio.jsx - Hybrid Creator Camera & Studio Editor]
    H -->|'messages'| M[ChatMessenger.jsx - End-to-End Chat & WebRTC Video Calls]
    H -->|'pyq'| N[PYQAssistant.jsx - Google Gemini AI Tutor]
    H -->|'search'| O[Discover, Trending Tags & Dancer Recommendations]
    H -->|'profile'| P[ProfileDashboard.jsx - Creator Portfolio, Stats & Content Grid]
    H -->|'developer'| Q[DeveloperControlPanel.jsx - Live Telemetry & Control Panel]

    I & J --> R[useAlgorithmMemory.js - Client-Side Feed Ranking Engine]
    L --> S[mediaCompressor.js - Client-Side Image/Video Compression Pipeline]
    S --> T[appwriteClient.js - 4-Tier Resilient Media Upload Pipeline]
    T --> U[Go High-Speed Engine & Cloudflare R2 / Appwrite / Supabase Storage]
    M --> V[Supabase Realtime PostgreSQL Channels + WebSockets]
```

### Dual-View Responsive System
- **Core Controller**: `src/components/PixelPerfectSocialApp.jsx` coordinates all primary app state without full page reloads.
- **Mobile Mode**: Fixed geometry (`w-screen h-[100dvh] overflow-hidden`), safe-area inset bottom padding, swipeable reels, stories carousel, and persistent WebSocket connections.
- **Desktop Mode**: Full-width Glassmorphic interface (`bg-white/70 backdrop-blur-2xl`) with 280px Left Navigation Sidebar, 720px Center Content Stream, and 350px Right Contextual Widget Panel.

---

## ⚡ 2. Media Upload & Processing Engine

```mermaid
flowchart TD
    A[User Selects or Captures Media in Studio] --> B{Media Type}
    
    B -->|Photo / Image| C[compressImage - Canvas Bicubic Scaler]
    C -->|Max 1920px, 0.86 Progressive Quality| D[Compressed Image File: ~350KB-650KB]
    
    B -->|Video / Clip| E[extractVideoThumbnail - Frame Capture at t=0.1s]
    E --> F[High-Resolution cover_image_url JPEG]
    B -->|Video + Music/Text| G[mergeVideoAndAudioInBrowser - WebCodecs/Canvas Burn]
    G --> H[Rendered MP4 File]
    
    D & F & H --> I[appwriteClient.js - 4-Tier Resilient Upload Engine]
    
    subgraph 4-Tier Resilient Upload Pipeline
        I -->|Tier 1: High-Speed Primary| J[Seenly Go Engine /api/upload -> Cloudflare R2 CDN]
        J -.->|Fail / Timeout| K[Tier 2: Appwrite Cloud Storage Bucket 'media']
        K -.->|Fail / Rate-Limit| L[Tier 3: Supabase Storage Bucket 'media']
        L -.->|Cloud Offline| M[Tier 4: Zero-Data-Loss Local Persistent Blob Fallback]
    end
    
    J & K & L & M --> N[Broadcast to Feeds: /api/reels or /api/news]
    N --> O{Target Destination}
    O -->|Clip / Reel| P[Auto-Navigate to Clips Feed 'stories' -> Play Index 0]
    O -->|Feed Post| Q[Auto-Navigate to Home Feed 'home' -> Smooth Scroll to Top]
```

### Compression & Upload Modules:
1. **`src/utils/mediaCompressor.js`**:
   - `compressImage(file, options)`: Downscales images exceeding 1920px using bicubic canvas smoothing. Outputs progressive JPEG/WebP at 0.86 quality, reducing 10MB camera captures to 350KB–650KB in under 50ms with 0 visible loss in sharpness or color fidelity.
   - `extractVideoThumbnail(videoSource)`: Automatically captures a high-resolution first frame ($t = 0.1\text{s}$) to eliminate missing/broken video covers.
   - `Developer Telemetry`: Logs compression metrics and warnings (`console.warn('[Seenly Compressor]: ...')`) with automatic fallback to the original file upon canvas error.
2. **`src/utils/appwriteClient.js`**:
   - Multi-tier resilient hierarchy: Go Engine (R2 CDN) $\rightarrow$ Appwrite Cloud $\rightarrow$ Supabase Storage $\rightarrow$ Local Persistent Blob.
   - Ensures media is never lost even during server wake-up cycles or intermittent network lag.

---

## 💬 3. Seenly Messenger & Clips Deep Integration

```mermaid
sequenceDiagram
    autonumber
    actor UserA as Dancer in Clips Feed
    participant RV as ReelsViewer.jsx
    participant CSM as SeenlyClipShareModal
    participant DB as Supabase Messages DB
    participant RT as Supabase Realtime Channel
    participant CM as ChatMessenger.jsx
    actor UserB as Recipient Dancer
    
    UserA->>RV: Taps Share Button on Reel HUD
    RV->>CSM: Opens SeenlyClipShareModal with Clip Metadata
    UserA->>CSM: Searches recipient & taps "Send"
    CSM->>DB: Inserts [SHARED_POST: {id, title, video_url, cover_image_url, is_reel: true}]
    DB->>RT: Broadcasts postgres_changes INSERT event
    RT->>CM: Instant WhatsApp-style reactive delivery
    CM->>UserB: Renders Luxury Shared Clip Card
    UserB->>CM: Taps 1-Click Reaction (🔥, ❤️, 👏, 😂, ⚡)
    UserB->>CM: Taps "▶ Watch on Clips Feed"
    CM->>RV: Dispatches open-reel-viewer event
    RV->>UserB: Switches to Stories Tab, jumps to Reel & Autoplays
```

### Key Messaging Features:
- **Luxury Shared Clip Card (`SharedPostCard` in `ChatMessenger.jsx`)**:
  - Dark glassmorphic gradient container (`from-[#180e29] to-[#0c0517]`).
  - Smart media thumbnail rendering: supports both high-res image covers and direct video frames (`video_url#t=0.1`) without broken image placeholders.
  - Floating badges (`🎬 Clip • 15s` / `📸 Post`), verified creator tag, and glowing central play button.
  - Direct 1-tap emoji quick reactions (`🔥`, `❤️`, `👏`, `😂`, `⚡`).
  - "▶ Watch on Clips Feed" button with instant event dispatch.
- **WhatsApp-Grade Realtime Sync**:
  - Subscribes to Supabase Realtime Channels (`messages` table `INSERT`, `UPDATE`, `DELETE`).
  - Instant conversation list reordering with formatted preview snippets (`formatLastMessageSnippet`).
  - Hard permanent deletion protocol (`DELETE FROM messages`) removing both frontend state and database rows cleanly.

---

## 🎬 4. Vertical Clips & Video Player Engine (`ReelsViewer.jsx`)

1. **Hardware-Managed Playback**:
   - Custom `<HardwareManagedVideo>` component with low-latency hardware decoding.
   - Pre-buffers adjacent reels ($N-1$, $N+1$) while pausing off-screen videos to save memory and battery.
2. **Synchronized Play/Pause State**:
   - Video element `onPlaying` and `onPause` listeners dynamically synchronize with the `reelPaused` state set.
   - Play/pause HUD overlay features smooth CSS opacity transitions and auto-hiding to prevent stuck overlays.
3. **Interactive HUD**:
   - Double-tap like gesture with floating heart animations.
   - Draggable/customizable Visual HUD editor.
   - Direct creator profile navigation and comment bottom sheets.
   - Telemetry tracker sending watch time metrics to the Go backend (`/api/telemetry`).

---

## 🧠 5. Smart Algorithmic Memory System (`useAlgorithmMemory.js`)

Seenly Social employs a client-side algorithmic ranking layer that personalizes feeds in real time:

1. **Seen Posts Tracking**: Viewed content IDs are saved in local storage and demoted so users always discover fresh posts.
2. **Author Affinity Boosting**: Positive engagement (likes, comments, shares) awards **+5 affinity points** to the creator, promoting their content on subsequent visits.
3. **Music Vector Engine (`musicAlgorithmVector.js`)**:
   - Calculates hybrid scores: `(AdminPinnedWeight) + (ClipsUsage * 15) + (Favorites * 10) + (PlayCount * 2) + (UserAffinityVector * 4)`.
   - Recommends regional and genre tracks dynamically matching user taste vectors.
4. **Developer Control Panel (`DeveloperControlPanel.jsx`)**:
   - Live telemetry monitor, cache purger, author affinity inspector, and system metrics console.

---

## 🌐 6. External APIs, Data Sources & Backend Infrastructure

| Service / API | Provider / Route | Purpose & Implementation |
| :--- | :--- | :--- |
| **Apple iTunes Search API** | `https://itunes.apple.com/search` | **Free Music Catalog**: 30-second audio previews, album artwork (300x300), and track metadata. |
| **Auto-Sync Music DB** | `supabase.from('music_library')` | **Organic Music Growth**: Automatically syncs used/previewed songs into Supabase PostgreSQL. |
| **Google Gemini AI** | `@google/generative-ai` | **PYQ Conversational Tutor**: Exam questions, study guidance, and interactive Q&A assistant. |
| **Google MediaPipe** | `@mediapipe/face_mesh` | **AR Camera Tracking**: Real-time facial landmarks and beauty filters in creator studio. |
| **Golang High-Speed Backend** | `https://seenly-go-engine.onrender.com` | **Social Microservices**: Manages `/api/reels`, `/api/news`, `/api/upload`, WebSockets `/ws/reels`, `/ws/chat`, `/ws/atoms`. |
| **Cloudflare R2 Storage** | Direct S3 Compatible Bucket | **Global High-Speed Media CDN**: Fast zero-egress video storage and streaming distribution. |
| **Appwrite Cloud Storage** | `nyc.cloud.appwrite.io` (Bucket: `media`) | **Resilient Cloud Media Storage**: Fallback upload destination for user files. |
| **Supabase PostgreSQL** | `collections`, `messages`, `users`, `music_library` | **Master Relational Database**: Real-time subscriptions, chat tables, feed data, and user profiles. |
| **WebRTC PeerConnection** | Native Browser WebRTC API | **Direct P2P Video Calls**: Low-latency 1-on-1 video and voice calling between dancers. |

---

## 📂 7. Master Directory Structure

```text
seenly-social (dencewance)/
├── public/
│   ├── favicon.svg                  # Brand favicon
│   ├── manifest.webmanifest         # PWA Manifest
│   └── seenly-editor/               # Compiled Native Seenly Editor Studio (WebGPU/WASM)
├── src/
│   ├── App.jsx                      # App root (Device detection, View mode switcher)
│   ├── index.css                    # Tailwind CSS 4 & Glassmorphism styles
│   ├── components/
│   │   ├── PixelPerfectSocialApp.jsx# Master monolithic tab router & layout controller
│   │   ├── SeenlyCreateStudio.jsx   # Seenly Clips & Studio hybrid creator studio
│   │   ├── MusicLibrarySelector.jsx # Ivory music library with iTunes auto-DB sync
│   │   ├── ReelsViewer.jsx          # Seenly Clips swipeable player with HUD & video sync
│   │   ├── ThreadsView.jsx          # Atom/Molecule micro-posts feed
│   │   ├── SeenlyEditorView.jsx     # WebGPU/WASM multi-track editor bridge
│   │   ├── ProfileDashboard.jsx     # Creator profile, portfolio grid & stats
│   │   ├── ChatMessenger.jsx        # Direct messaging with luxury clip cards & WebRTC
│   │   ├── SplashScreen.jsx         # Mobile-stabilized viewport splash loader
│   │   ├── WebRTCVideoCall.js       # P2P video calling module
│   │   ├── PYQAssistant.jsx         # Gemini AI conversational assistant
│   │   ├── DeveloperControlPanel.jsx# Admin controls & diagnostic tools
│   │   └── AlgorithmTracker.jsx     # Live algorithmic memory monitor
│   ├── hooks/
│   │   ├── useAlgorithmMemory.js    # Smart feed ranking & seen-history engine
│   │   ├── useNativeSetup.js        # Capacitor status & keyboard handlers
│   │   └── useDevice.js             # Viewport & orientation detection
│   ├── utils/
│   │   ├── mediaCompressor.js       # Canvas bicubic image scaler & video thumbnail extractor
│   │   ├── appwriteClient.js        # 4-Tier resilient media upload pipeline
│   │   ├── creatorIdentity.js       # User identity & badge helpers
│   │   └── imageTrimmer.js          # Auto-crop whitespace trimmer
│   └── store/
│       ├── useSocialStore.js        # Global social state management
│       └── useSettingsStore.js      # App preferences & dark mode
├── go-server/                       # High-throughput Golang API Backend
│   ├── main.go                      # HTTP & WebSocket routing server
│   ├── api_reels.go                 # Reels fetch and mutation handlers
│   ├── api_news.go                  # News & post feeds handlers
│   ├── api_music.go                 # Music collection endpoints & R2 storage
│   ├── api_upload.go                # R2 direct upload handlers
│   └── db.go                        # Supabase PostgreSQL connection pool
├── brain.md                         # Master central architecture documentation
└── package.json                     # Node.js dependencies & build scripts
```

---

## 🔒 8. Deployment & Build Pipeline

1. **Vite PWA & Workbox Configuration (`vite.config.js`)**:
   - `maximumFileSizeToCacheInBytes: 30000000` (30MB limit for WASM and video chunks).
   - `globIgnores: ['**/seenly-editor/**']` (excludes standalone editor chunks from precache).
2. **Automated Version Tracking**:
   - Pre-build script increments `src/version.json` with commit hash and timestamp.
3. **Cross-Origin Isolation**:
   - `Cross-Origin-Embedder-Policy: require-corp` and `Cross-Origin-Opener-Policy: same-origin` enabled for high-speed multi-threaded audio/video muxing.

---

*This document represents the living architectural master plan for Seenly Social.*
