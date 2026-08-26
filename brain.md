# Seenly Social & Seenly Editor - Master Brain & Architecture Documentation

Welcome to the central architectural blueprint and development brain for **Seenly Social** and **Seenly Editor Video**. This document provides an end-to-end overview of the project structure, design decisions, workflows, integration points, backend engines, external API source systems, algorithmic ranking, and recent system enhancements.

---

## 🏗️ 1. Master System Workflow & Navigation

```mermaid
graph TD
    A[User Launches App] --> B[App.jsx - Device & Native Detection]
    B --> C{Screen Width / ViewMode}
    C -->|Mobile / Native App < 768px| D[Mobile UI: Compact Feed + Bottom Nav Bar]
    C -->|Desktop >= 768px| E[Desktop UI: Glassmorphism Sidebar + 720px Feed + 350px Right Widgets]
    
    B --> F[Firebase Login / Creator Identity Token]
    F --> G[PixelPerfectSocialApp.jsx - Master Controller]
    
    G --> H{Active Tab State}
    H -->|'home' / 'feed'| I[Home Feed & Stories with Auto-Cropping]
    H -->|'reels'| J[Vertical Reels Viewer with Sound & Likes]
    H -->|'threads'| K[Threads View - Micro-blogging Feed]
    H -->|'add' / 'create'| L[SeenlyCreateStudio.jsx - Seenly Clips Native Camera + Seenly Studio Engine]
    H -->|'chat'| M[ChatMessenger.jsx + WebRTC Video Calls]
    H -->|'assistant'| N[PYQAssistant.jsx - Google Gemini AI]
    H -->|'explore'| O[Search, Trending Hashtags & Discovery]
    H -->|'profile'| P[Profile Dashboard, Grid & Settings]
    H -->|'developer'| Q[Developer Control Panel & Live Algorithm Tracker]

    I & J --> R[useAlgorithmMemory.js - Smart Feed Memory Ranking]
    R --> S[Golang Backend & Supabase DB Engine]
    L --> T[Direct WebGPU/WASM Export + S3/Appwrite Upload]
```

### Dual-View Responsive System
- **Core Controller**: `src/components/PixelPerfectSocialApp.jsx` handles state-driven navigation (`activeTab`) without full page reloads.
- **Mobile Mode**: Optimized compact width (`max-w-[420px]`), touch-friendly bottom navigation, stories carousel, and swipeable reels feed.
- **Desktop Mode**: Full-screen Glassmorphism layout (`bg-white/70 backdrop-blur-2xl`) featuring a 300px Left Navigation Sidebar, 720px Center Content Stream, and 350px Right Contextual Widget Panel (Trending Hashtags, Who to Follow, Quick Search).

---

## 🌐 2. External APIs, Data Sources & Auto-Sync Systems

Seenly Social interfaces with a robust suite of high-throughput APIs, cloud databases, and AI models:

```mermaid
flowchart LR
    subgraph Data Sources & APIs
        A1[Apple iTunes Search API] -->|Realtime 30s Audio Previews & Artwork| B[MusicLibrarySelector.jsx]
        A2[Google Gemini 1.5 Pro/Flash] -->|Conversational AI & PYQ Tutor| C[PYQAssistant.jsx]
        A3[Google MediaPipe] -->|Facial Mesh & AR Camera Tracking| D[SeenlyCreateStudio.jsx]
        A4[Cloudflare R2 / AWS S3] -->|Direct Video CDN Delivery| E[Reels & Media Storage]
        A5[Appwrite Media Storage] -->|Presigned Chunked Media Upload| F[Upload Pipeline]
    end

    subgraph Internal Databases & Engines
        B -->|Auto-Sync & Save Tracks| G[(Supabase PostgreSQL: music_library)]
        F -->|Record Creation| H[(Supabase: collections)]
        H -->|WebSockets & REST| I[Golang High-Speed Server]
    end
```

### Detailed API Specifications:

| Service / API | Endpoint / Provider | Purpose & Implementation |
| :--- | :--- | :--- |
| **Apple iTunes Music Catalog** | `https://itunes.apple.com/search` | **Millions of Free Music Tracks**: Instant 30s high-quality audio previews, album artwork (300x300), artist names, and titles without requiring paid API keys. |
| **Auto-Sync DB Engine** | `supabase.from('music_library')` | **Self-Growing Music Database**: Whenever a user previews or uses a song from the iTunes API, the system automatically writes it to Supabase DB so the platform's private library grows organically. |
| **Google Gemini AI SDK** | `@google/generative-ai` | **PYQ Interactive AI Assistant**: Powers contextual study Q&A, exam guidance, and real-time social assistance inside the app. |
| **Google MediaPipe** | `@mediapipe/camera_utils` & `face_mesh` | **Real-time Camera AR Filters**: Real-time facial landmark detection for beauty and AR effects in the camera viewfinder. |
| **Golang Engine API** | `https://seenly-go-engine.onrender.com` | **High-Throughput Social Backend**: Manages `/api/reels`, `/api/news`, `/api/music`, `/api/upload`, `/ws/reels`, `/ws/chat`, `/ws/atoms`. |
| **PostgreSQL / Supabase** | `collections`, `music_library`, `users` | **Relational Master Data**: Stores reels, news posts, likes, comments, author affinity scores, and user credentials. |
| **Appwrite & S3/R2 CDN** | `Appwrite Storage Bucket ('media')` | **Global Media CDN**: Resilient chunked video/photo uploads and high-speed global distribution. |
| **WebRTC & Socket.io** | Native WebRTC PeerConnection | **Live Peer-to-Peer Calls**: Real-time 1-on-1 video/audio calling and instant chat messaging. |

---

## 🧠 3. Smart Algorithmic Memory System (`useAlgorithmMemory.js`)

Seenly Social employs an intelligent client-side algorithmic ranking layer that personalizes feeds on the fly:

1. **Seen Posts Tracking**: Posts and reels viewed by the user are saved in browser storage (`localStorage`) and demoted to the bottom of the feed so fresh content is always prioritized.
2. **Author Affinity Boosting**: When a user engages (likes, comments, shares) with a creator's content, the algorithm adds **+5 affinity points** to that author. Content from favorite creators is dynamically promoted to the top of subsequent feed loads.
3. **Music Preference Vector Engine (`musicAlgorithmVector.js`)**:
   - **Activity Vectors**: Dynamically records user listening, hearting, and clip usage patterns across artists, genres, and regional keywords.
   - **Hybrid Trending Score**: Calculates track rank using: `(AdminPinnedRankWeight) + (ClipsUsage * 15) + (Favorites * 10) + (PlayCount * 2) + (UserAffinityVectorBoost * 4)`.
   - **Personalized Feed Sorting**: Regional tracks (Bhojpuri, Punjabi, Bollywood, Pop, etc.) are dynamically recommended in `🌟 All` and `🔥 Trending` matching the user's taste vectors without requiring separate micro-categories.
4. **Admin Trending Curation & Pin Manager**:
   - Admins can pin tracks directly inside the Music Library or Developer Control Panel and assign custom ranks (`#1`, `#2`, `#3`...).
   - Pinned tracks override baseline scores with strict developer token verification.
5. **Live Algorithm Memory Tracker (`AlgorithmTracker.jsx`)**: Integrated into the Developer Control Panel (`DeveloperControlPanel.jsx`), allowing admins to inspect live engagement metrics, author scores, seen post history, and clear/reset algorithmic cache with a single click.

---

## 🎬 4. Seenly Clips & Seenly Studio Hybrid Create Studio (`SeenlyCreateStudio.jsx`)

The Create tab (`+`) provides a native in-app creator viewfinder that transitions seamlessly into the deep multi-track editor engine:

### 1. Viewfinder & Camera Experience:
- **Live Stream**: Real-time camera stream (`facingMode` flip front/back), soft selfie light/flash toggle.
- **Right Action Bar**:
  - 🔄 **Flip**: Instant camera switch.
  - ⚡ **Speed**: `0.5x`, `1x`, `2x`, `3x` multipliers.
  - ⏱️ **Timer**: 3s and 10s hands-free animated countdown timer.
  - ✨ **Visual Filters**: Normal, Soft Glow, Vintage, Cyberpunk, Noir B&W, Sunset, Cinematic.
  - 🎬 **Studio**: Direct jump into full Seenly Studio timeline editor.
- **Music Selector Bar**: One-tap access to Seenly Music Library with genre pills, iTunes search, and waveform audio trimmer.
- **Recording Bar**: Shutter button with circular duration progress (15s / 60s) + Single-tap photo snap + Gallery file uploader.

### 2. Post-Recording Polish & Preview:
- **Fit / Fill Mode Switcher**: Toggles between `object-contain` (natural aspect ratio without cropping/stretching) and `object-cover` (full screen fill).
- **Dual Audio Mixer**: Independent sliders for **Original Video Sound** (`0% - 100%`) and **Added Background Music** (`0% - 100%`).
- **Deep Studio Bridge**: Scissors icon transfers video directly to the self-hosted WebGPU/WASM multi-track editor (`SeenlyEditorView.jsx`).
- **Direct Publishing**: Direct upload to Appwrite / S3 and Go backend (`/api/reels` / `/api/news`) with live progress percentage.

---

## 📂 5. Master Directory Structure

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
│   │   ├── PixelPerfectSocialApp.jsx# Master monolithic tab router & layout
│   │   ├── SeenlyCreateStudio.jsx   # Seenly Clips & Seenly Studio hybrid creator studio
│   │   ├── MusicLibrarySelector.jsx # Authentic ivory music library with auto-DB sync
│   │   ├── ReelsViewer.jsx          # Seenly Clips/Reels swipeable player
│   │   ├── ThreadsView.jsx          # Twitter/X style micro-posts
│   │   ├── SeenlyEditorView.jsx     # Studio iframe container & creator tools
│   │   ├── ProfileDashboard.jsx     # User profile, portfolio grid & stats
│   │   ├── ChatMessenger.jsx        # Direct messaging with real-time sockets
│   │   ├── WebRTCVideoCall.js       # Live video calling module
│   │   ├── PYQAssistant.jsx         # Gemini AI conversational assistant
│   │   ├── DeveloperControlPanel.jsx# Admin controls & diagnostic tools
│   │   ├── AlgorithmTracker.jsx     # Live algorithmic memory monitor
│   │   ├── DesktopSidebar.jsx       # Left navigation bar for desktop view
│   │   └── MobileBottomNav.jsx      # Mobile navigation bar
│   ├── hooks/
│   │   ├── useAlgorithmMemory.js    # Smart feed ranking & seen-history engine
│   │   ├── useNativeSetup.js        # Capacitor status & keyboard handlers
│   │   └── useDevice.js             # Viewport & orientation detection
│   ├── utils/
│   │   ├── apiClient.js             # Central API request wrapper
│   │   ├── appwriteClient.js        # Appwrite storage integration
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
│   ├── api_upload.go                # S3/Storage presigned upload endpoints
│   ├── db.go                        # Supabase PostgreSQL connection pool
│   └── microbyte_engine_v1/         # Microbyte algorithmic engine core
├── brain.md                         # Master central architecture & API documentation
├── Project_Mapping_Documentation.md # Developer guide manual
└── package.json                     # Node.js dependencies & scripts
```

---

## 🔒 6. Key Configurations & Deployment Rules

### PWA Workbox Optimization (`vite.config.js`)
To prevent Render / Vercel build failures when heavy WASM and video chunks exceed the 2MB service worker cache limit:
```javascript
VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'auto',
  workbox: {
    maximumFileSizeToCacheInBytes: 30000000, // 30MB threshold
    globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
    globIgnores: ['**/seenly-editor/**'],   // Excludes heavy studio chunks from cache
    navigateFallbackDenylist: [/^\/api\//, /^\/seenly-editor\//, /\.(?:mp4|webm|ogg)$/i],
  }
})
```

### Security & Cross-Origin Isolation
The web server sets headers:
- `Cross-Origin-Embedder-Policy: require-corp`
- `Cross-Origin-Opener-Policy: same-origin`
This unlocks high-speed `SharedArrayBuffer` threading for in-browser video processing and AI subtitle generation.

---

## 📋 7. System Features & Status Matrix

| Component / Subsystem | Status | Key Capabilities |
| :--- | :---: | :--- |
| **Responsive Monolithic View** | ✅ Active | Dual mode (Mobile Frame + Desktop 3-column Glassmorphism). |
| **Vertical Reels Experience** | ✅ Active | Gesture swipe, pre-buffering, comments overlay, double-tap like. |
| **Seenly Clips/Seenly Studio Hybrid Studio** | ✅ Active | Live camera, flash, timer, speed, filters, gallery picker, dual volume mixer. |
| **Music Library & Auto-Sync** | ✅ Active | Apple iTunes API, Supabase auto-sync, categories, play/pause preview. |
| **Algorithmic Feed Memory** | ✅ Active | Seen posts demotion, author affinity booster, tracker panel. |
| **Real-Time Direct Chat** | ✅ Active | Instant text, emoji, file sharing, WebRTC video calling. |
| **Gemini AI PYQ Assistant** | ✅ Active | Contextual Q&A, exam queries, interactive smart assistance. |
| **Go High-Speed Backend** | ✅ Active | WebSockets `/ws/reels`, `/ws/chat`, `/ws/atoms` & REST endpoints. |

---

*This document serves as the permanent single source of truth for the entire Seenly Social architecture.*
