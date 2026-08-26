# Seenly Social & Seenly Editor - Master Brain & Architecture Documentation

Welcome to the central architectural blueprint and development brain for **Seenly Social** and **Seenly Editor Video**. This document provides an end-to-end overview of the project structure, design decisions, workflows, integration points, backend engines, algorithmic ranking, and recent system enhancements.

---

## 🏗️ 1. Master System Workflow & Navigation

`mermaid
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
    H -->|'add' / 'create'| L[SeenlyCreateStudio.jsx - TikTok Native Camera + CapCut Engine]
    H -->|'chat'| M[ChatMessenger.jsx + WebRTC Video Calls]
    H -->|'assistant'| N[PYQAssistant.jsx - Google Gemini AI]
    H -->|'explore'| O[Search, Trending Hashtags & Discovery]
    H -->|'profile'| P[Profile Dashboard, Grid & Settings]
    H -->|'developer'| Q[Developer Control Panel & Live Algorithm Tracker]

    I & J --> R[useAlgorithmMemory.js - Smart Feed Memory Ranking]
    R --> S[Golang Backend & Supabase DB Engine]
    L --> T[Direct WebGPU/WASM Export + S3/Appwrite Upload]
`

### Dual-View Responsive System
- **Core Controller**: src/components/PixelPerfectSocialApp.jsx handles state-driven navigation (ctiveTab) without full page reloads.
- **Mobile Mode**: Optimized compact width (max-w-[420px]), touch-friendly bottom navigation, stories carousel, and swipeable reels feed.
- **Desktop Mode**: Full-screen Glassmorphism layout (g-white/70 backdrop-blur-2xl) featuring a 300px Left Navigation Sidebar, 720px Center Content Stream, and 350px Right Contextual Widget Panel (Trending Hashtags, Who to Follow, Quick Search).

---

## 🧠 2. Smart Algorithmic Memory System (useAlgorithmMemory.js)

Seenly Social employs an intelligent client-side algorithmic ranking layer that personalizes feeds on the fly:

1. **Seen Posts Tracking**: Posts and reels viewed by the user are saved in browser storage (localStorage) and demoted to the bottom of the feed so fresh content is always prioritized.
2. **Author Affinity Boosting**: When a user engages (likes, comments, shares) with a creator's content, the algorithm adds **+5 affinity points** to that author. Content from favorite creators is dynamically promoted to the top of subsequent feed loads.
3. **Live Algorithm Memory Tracker (AlgorithmTracker.jsx)**: Integrated into the Developer Control Panel (DeveloperControlPanel.jsx), allowing admins to inspect live engagement metrics, author scores, seen post history, and clear/reset algorithmic cache with a single click.

---

## 🎬 3. Seenly Editor Video (Creative Studio Suite)

Seenly Editor is an integrated, browser-native, hardware-accelerated creative video production environment hosted in public/seenly-editor/.

### Architecture & Capabilities:
1. **Zero External Dependency**:
   - 100% self-hosted and compiled into /public/seenly-editor/.
   - Runs client-side using WebGPU, WebAssembly (WASM), and Canvas 2D fallback.
   - Cross-Origin Isolated (equire-corp / same-origin) to support SharedArrayBuffer for ultra-fast FFmpeg processing.

2. **Project Formats**:
   - **Vertical (9:16 - 1080x1920)**: Optimized for TikTok, Instagram Reels, and YouTube Shorts.
   - **Horizontal (16:9 - 1920x1080)**: Optimized for YouTube, Vimeo, and Web.
   - **Square (1:1 - 1080x1080)**: Optimized for Instagram/Facebook square posts.

3. **Core Tooling**:
   - **Multi-Track Timeline**: Drag-and-drop video clips, audio tracks, text layers, and overlay stickers.
   - **Whisper AI Auto-Captions**: In-browser speech-to-text generation for automatic subtitle synchronization.
   - **Motion Creator & Shader System**: Particle presets, optical flow, chromatic aberration, glazes, and visual filters.
   - **Export Engine**: In-browser hardware-accelerated rendering and direct .mp4 / .webm downloads.

---

## ⚙️ 4. Full-Stack Tech Stack & Backend Services

| Service / Layer | Technology | Role & Workflow |
| :--- | :--- | :--- |
| **Frontend UI** | React 18, Vite, Tailwind CSS 4, Lucide Icons | High-performance reactive interface. |
| **Mobile Runtime** | Capacitor 8 (Android/iOS) | Native device features (Haptics, Status Bar, Splash Screen). |
| **High-Speed API** | Golang Engine (go-server on Render) | Handles /api/reels, /api/news, /api/upload, /api/upload/presign. |
| **Realtime WebSockets** | Go Gorilla WebSockets & Socket.io | Live chat messaging, reaction broadcasts (/ws/reels, /ws/chat, /ws/atoms). |
| **Database** | PostgreSQL / Supabase | Relational data for users, posts, reels, comments, followers, and likes. |
| **Media Storage** | Appwrite Storage & AWS S3 | Direct presigned media uploading for high-resolution video/photos. |
| **Authentication** | Firebase Auth & Custom Dev Auth | Secure login, session management, and admin identification. |
| **AI & Computer Vision** | Google Gemini AI & Google MediaPipe | In-app intelligent assistant (PYQ) & Camera face mesh AR filters. |
| **WebRTC Calling** | Native WebRTC PeerConnection | Real-time 1-on-1 audio/video calling inside the chat messenger. |

---

## 📂 5. Master Directory Structure

`	ext
seenly-social (dencewance)/
├── public/
│   ├── favicon.svg                  # Brand favicon
│   ├── manifest.webmanifest         # PWA Manifest
│   └── seenly-editor/               # Compiled Native Seenly Editor Studio
├── src/
│   ├── App.jsx                      # App root (Device detection, View mode switcher)
│   ├── index.css                    # Tailwind CSS 4 & Glassmorphism styles
│   ├── components/
│   │   ├── PixelPerfectSocialApp.jsx# Master monolithic tab router & layout
│   │   ├── ReelsViewer.jsx          # TikTok/Reels swipeable player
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
│   ├── api_upload.go                # S3/Storage presigned upload endpoints
│   ├── db.go                        # Supabase PostgreSQL connection pool
│   └── microbyte_engine_v1/         # Microbyte algorithmic engine core
├── brain.md                         # Master central architecture documentation
├── Project_Mapping_Documentation.md # Developer guide manual
└── package.json                     # Node.js dependencies & scripts
`

---

## 🔒 6. Key Configurations & Deployment Rules

### PWA Workbox Optimization (ite.config.js)
To prevent Render / Vercel build failures when heavy WASM and video chunks exceed the 2MB service worker cache limit:
`javascript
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
`

### Security & Cross-Origin Isolation
The web server sets headers:
- Cross-Origin-Embedder-Policy: require-corp
- Cross-Origin-Opener-Policy: same-origin
This unlocks high-speed SharedArrayBuffer threading for in-browser video processing and AI subtitle generation.

---

## 📋 7. System Features & Status Matrix

| Component / Subsystem | Status | Key Capabilities |
| :--- | :---: | :--- |
| **Responsive Monolithic View** | ✅ Active | Dual mode (Mobile Frame + Desktop 3-column Glassmorphism). |
| **Vertical Reels Experience** | ✅ Active | Gesture swipe, pre-buffering, comments overlay, double-tap like. |
| **Seenly Video Studio** | ✅ Active | 9:16 / 16:9 / 1:1 format selector, timeline, Whisper AI captions. |
| **Algorithmic Feed Memory** | ✅ Active | Seen posts demotion, author affinity booster, tracker panel. |
| **Real-Time Direct Chat** | ✅ Active | Instant text, emoji, file sharing, WebRTC video calling. |
| **Gemini AI PYQ Assistant** | ✅ Active | Contextual Q&A, exam queries, interactive smart assistance. |
| **Go High-Speed Backend** | ✅ Active | WebSockets /ws/reels, /ws/chat, /ws/atoms & REST endpoints. |

---

*This document serves as the permanent single source of truth for the entire Seenly Social architecture.*
