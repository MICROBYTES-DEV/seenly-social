# Seenly Social & Seenly Editor - Master Brain & Architecture Documentation

Welcome to the central architectural blueprint and development brain for **Seenly Social** and **Seenly Editor Video**. This document provides an end-to-end overview of the project structure, design decisions, workflows, integration points, and recent system enhancements.

---

## 1. System Overview & Workflow

```mermaid
graph TD
    A[User Opens Seenly] --> B[PixelPerfectSocialApp.jsx]
    B --> C{Screen Width / ViewMode}
    C -->|Mobile < 768px| D[Mobile UI: Bottom Nav + Center Feed]
    C -->|Desktop >= 768px| E[Desktop UI: Glassmorphism Sidebar + Center Feed + Right Widgets]
    
    B --> F{Active Tab}
    F -->|'home' / 'feed'| G[Home Feed & Stories]
    F -->|'reels'| H[Vertical Shorts / Reels Viewer]
    F -->|'studio'| I[SeenlyEditorView.jsx]
    F -->|'explore'| J[Search & Trending]
    F -->|'profile'| K[User Profile & Settings]
    
    I --> L[Embedded Seenly Editor /seenly-editor/index.html]
    L --> M[Welcome & Format Chooser]
    M -->|Choose Format: 9:16 / 16:9 / 1:1| N[Direct Workspace / Timeline]
    N --> O[Multi-track Timeline + AI Subtitles + Shaders + Export]
```

### Monolithic Responsive Navigation
- **Core Controller**: `src/components/PixelPerfectSocialApp.jsx` handles state-driven navigation (`activeTab`) without page reloads.
- **Dual-View System**:
  - **Phone Mode**: Fixed compact width (`max-w-[420px]`), thumb-friendly bottom navigation bar, story tray, and centered vertical scrolling feed.
  - **Desktop Mode**: Full-screen Glassmorphism layout (`bg-white/70 backdrop-blur-2xl`) featuring a 300px Left Sidebar, 720px Center Content Column, and a 350px Right Contextual Widget Panel (Trending Hashtags, Who to Follow, Fast Search).

---

## 2. Seenly Editor Video (In-Depth Creative Suite)

Seenly Editor is a complete, browser-native, hardware-accelerated video editing suite integrated directly into Seenly Social under the **Studio** tab.

### Architecture & Capabilities:
1. **Zero External Dependency**:
   - 100% self-hosted and compiled into `/public/seenly-editor/`.
   - Runs client-side using WebGPU, WebAssembly (WASM), and Canvas 2D fallback.
   - Cross-Origin Isolated (`require-corp` / `same-origin`) to support SharedArrayBuffer for ultra-fast FFmpeg processing.

2. **Project Initiation & Format Selector**:
   - **Vertical (9:16 - 1080x1920)**: Optimized for TikTok, Instagram Reels, and YouTube Shorts.
   - **Horizontal (16:9 - 1920x1080)**: Optimized for YouTube, Vimeo, and Web.
   - **Square (1:1 - 1080x1080)**: Optimized for Instagram/Facebook square posts.
   - **Template Browser & Recent Project Recovery**: Local IndexedDB project storage.

3. **Core Tooling & Features**:
   - **Multi-Track Timeline**: Drag-and-drop video clips, background music, sound effects, text titles, and overlay stickers.
   - **Whisper AI Auto-Captions**: In-browser speech-to-text generation for automated subtitle sync.
   - **Motion Creator & Shader System**: Optical flow, particle presets, chromatic aberration, glazes, and visual filters.
   - **Audio Waveform Mixer**: Multi-track volume adjustments, fades, and clipping tools.
   - **Export Engine**: In-browser hardware-accelerated rendering and direct `.mp4` / `.webm` downloads.

---

## 3. Directory & File Structure

```text
seenly-social/
├── public/
│   ├── favicon.svg                  # Brand favicon
│   ├── manifest.webmanifest         # PWA Manifest
│   └── seenly-editor/               # Compiled Native Seenly Editor Suite
│       ├── index.html               # Editor entry point (Vite bundle)
│       ├── manifest.json            # Editor PWA manifest
│       ├── sw.js                    # Editor service worker
│       ├── fonts/                   # Bundled web fonts for typography overlays
│       ├── icons/                   # Video UI icons & tool glyphs
│       ├── workers/                 # Web workers for heavy computation
│       └── assets/                  # 35+ WASM & JS chunks (WebGPU, Whisper, FFmpeg)
├── src/
│   ├── App.jsx                      # App root with initialization & context providers
│   ├── index.css                    # Tailwind CSS 4 & Glassmorphism design tokens
│   ├── main.jsx                     # Vite client mount
│   ├── components/
│   │   ├── PixelPerfectSocialApp.jsx# Primary monolithic social layout & router
│   │   ├── SeenlyEditorView.jsx     # Studio iframe container with header & exit actions
│   │   ├── FeedPost.jsx             # Social post card (media, comments, likes)
│   │   ├── ReelsViewer.jsx          # Fullscreen swipeable vertical video player
│   │   ├── Sidebar.jsx              # Desktop left navigation
│   │   ├── RightWidgetPanel.jsx     # Desktop trending & recommendations
│   │   └── DeveloperControlPanel.jsx# Admin & debug console
│   ├── services/
│   │   ├── api.js                   # API caller & backend endpoints
│   │   ├── appwrite.js              # Auth, database, & media storage SDK
│   │   └── supabase.js              # Real-time state & alternative sync
│   └── hooks/
│       ├── useNativeSetup.js        # Capacitor & mobile device hooks
│       └── useTheme.js              # Dark/Light mode switcher
├── scripts/
│   └── version-generator.cjs        # Auto-increments build version from Git commit SHA
├── vite.config.js                   # Vite config, PWA workbox rules, COOP/COEP headers
├── package.json                     # NPM dependencies and build scripts
└── brain.md                         # This architecture and workflow document
```

---

## 4. Key Configurations & Deployment Rules

### PWA Workbox Optimization (`vite.config.js`)
To prevent Render deployment errors where large WebAssembly/JS video editor chunks (7.5MB+) overflow the standard 2MB service worker cache limit:
```javascript
VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'auto',
  workbox: {
    maximumFileSizeToCacheInBytes: 30000000, // 30MB threshold
    globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}'],
    globIgnores: ['**/seenly-editor/**'],   // Prevents main PWA from caching editor chunks
    navigateFallbackDenylist: [/^\/api\//, /^\/seenly-editor\//, /\.(?:mp4|webm|ogg)$/i],
  }
})
```

### Security & Cross-Origin Isolation
The dev server and production hosting configure:
- `Cross-Origin-Embedder-Policy: require-corp`
- `Cross-Origin-Opener-Policy: same-origin`
This enables high-performance `SharedArrayBuffer` threading for video encoding and AI transcription.

---

## 5. Recent Changelog & Enhancements (Summary)

| Category | Description | Status |
| :--- | :--- | :--- |
| **Seenly Editor Integration** | Compiled complete video suite locally into `public/seenly-editor/`. Replaced third-party embeds with direct self-hosted platform. | ✅ Complete |
| **Format Selector Restoration** | Restored format selection modal (9:16 Vertical, 16:9 Horizontal, 1:1 Square) with template browser on editor launch. | ✅ Complete |
| **Blocker Removal** | Disabled `MobileBlocker` to ensure seamless editor access across all device screens and window sizes. | ✅ Complete |
| **PWA Cache Fix** | Fixed Render deploy failure by adding `globIgnores` for heavy video assets in `vite.config.js`. | ✅ Complete |
| **Branding & Logo** | Enhanced logo aesthetics with precise eye masking, vibrant gradient palette, and boxed glow. | ✅ Complete |
| **Monolithic View Modes** | Synced Desktop Glassmorphism (Left Nav + Right Widgets) and Mobile Compact view seamlessly. | ✅ Complete |

---

*Document automatically maintained as the single source of truth for the Seenly Social architecture.*
