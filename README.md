# 🎬 Seenly Social — Privacy-First Open Source Platform

<div align="center">

**The Privacy-First, End-to-End Encrypted, Open-Source Social Platform**  
*Clips • Trending Engine • E2EE Messaging • Creator Profiles • In-Browser Studio*

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE.md)
[![WebCrypto E2EE](https://img.shields.io/badge/E2EE-ECDH%20%2B%20AES--GCM--256-purple.svg)](E2EE.md)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-success.svg)](https://www.seenly.social)
[![Android APK](https://img.shields.io/badge/Android-Capacitor%20v8-green.svg)](https://www.seenly.social)
[![Privacy by Design](https://img.shields.io/badge/Privacy-Zero%20Ad%20Tracking-darkgreen.svg)](PRIVACY.md)

[Live Platform](https://www.seenly.social) • [Architecture](ARCHITECTURE.md) • [E2EE Spec](E2EE.md) • [Privacy Policy](PRIVACY.md) • [Security](SECURITY.md) • [Contributing](CONTRIBUTING.md)

</div>

---

## 🌟 Core Philosophy

Seenly is built on foundational principles designed to give users and creators sovereignty over their content and conversations:

- **🔒 Privacy by Design**: Zero ad-profiling, zero scanning of private chats, and zero monetization of personal data.
- **🛡️ True End-to-End Encryption (E2EE)**: Private 1:1 messages and media are encrypted on-device via the WebCrypto API (ECDH P-256 + AES-GCM 256-bit). The server relays only encrypted ciphertext.
- **⚡ Fast Performance**: Mobile-first architecture, intelligent video streaming buffering, and Core Web Vitals optimization (LCP <= 2.5s, INP <= 200ms, CLS <= 0.1).
- **🔥 Trending Clips (No Stories)**: Stories are deprecated. Ephemeral discovery is replaced by high-velocity **Trending Clips** that elevate automatically for a 24-hour window based on engagement velocity.
- **🌐 Global SEO & Discoverability**: Schema.org Structured Data (`VideoObject`, `ProfilePage`, `Organization`), multi-regional hreflang indexing, and crawlable creator handles (`/@creatorname`).
- **📱 True Cross-Platform**: Responsive Web, Installable PWA, and native Android APK powered by Capacitor 8.

---

## 🏛️ Platform Architecture

```
                                  ┌───────────────────────────────┐
                                  │      Client Applications      │
                                  │ (React 18 / PWA / Android APK)│
                                  └──────────────┬────────────────┘
                                                 │
                        ┌────────────────────────┼────────────────────────┐
                        ▼                        ▼                        ▼
              ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
              │   WebCrypto API  │     │   Media Stream   │     │  Capacitor Core  │
              │  (E2EE Engine)   │     │ (Adaptive Buffer)│     │(Native Android)  │
              └────────┬─────────┘     └────────┬─────────┘     └────────┬─────────┘
                       │                        │                        │
                       └────────────────────────┼────────────────────────┘
                                                │
                                                ▼
                                  ┌───────────────────────────────┐
                                  │   Zero-Knowledge Relay & API  │
                                  │   (Express / Go Socket Node)  │
                                  └──────────────┬────────────────┘
                                                 │
                        ┌────────────────────────┼────────────────────────┐
                        ▼                        ▼                        ▼
              ┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
              │ Cloudflare R2    │     │ Appwrite / Mongo │     │ Firebase Auth    │
              │ (Media Storage)  │     │ (Encrypted Data) │     │ (Identity Sync)  │
              └──────────────────┘     └──────────────────┘     └──────────────────┘
```

---

## 🚀 Key Modules & Product Structure

### 1. 🏠 Homepage & Trending Clips
- **Top Trending Bar**: Horizontal carousel of high-velocity Clips with live previews, creator avatars, and play triggers.
- **24-Hour Velocity Algorithm**: 
  Engagement Score = (Views * 1.0 + Likes * 2.5 + Comments * 3.5 + Shares * 5.0) / (Hours Since Upload + 2)^1.5
- **Main Feed**: Rich multimedia posts, discussions, and creator spotlight cards.

### 2. 🎬 Vertical Clips Feed
- Seamless, full-screen vertical swipe video player with hardware-accelerated rendering.
- Like, comment, share, and save actions with real-time counters.
- Creator attribution, verified badges, and sound track identification.

### 3. 💬 E2EE Messaging & Clip Sharing
- **True E2EE**: On-device cryptographic key exchange. Plaintext never reaches server memory or storage.
- **In-Chat Clip Sharing**: Share any public Clip card directly into conversation via original Clip ID reference without video re-upload or duplication.
- Real-time delivery, typing indicators, read receipts, and encrypted media notes.

### 4. 👤 Creator Profiles & SEO
- Clean, indexable URLs: `https://www.seenly.social/@username`.
- Rich video grid, follower counts, verified identity badges, and bio links.
- Automated JSON-LD structured data for instant Google Search & rich snippet indexing.

---

## 🛠️ Quick Start & Local Development

### Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0

### Setup

1. **Clone the repository**:
   ```bash
   git clone https://github.com/MICROBYTES-DEV/seenly-social.git
   cd seenly-social
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Create a `.env` file in the root directory:
   ```env
   VITE_API_URL=https://seenly-go-engine.onrender.com
   VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
   VITE_APPWRITE_PROJECT_ID=seenly-prod
   ```

4. **Start local development server**:
   ```bash
   npm run start
   ```

5. **Build for production**:
   ```bash
   npm run build
   ```

---

## 📱 Building the Android APK

1. **Sync web build to Android assets**:
   ```bash
   npm run build
   npx cap sync android
   ```

2. **Compile debug APK**:
   ```bash
   cd android
   .\gradlew.bat assembleDebug --no-daemon
   ```
   The compiled APK will be located at:  
   `android/app/build/outputs/apk/debug/app-debug.apk`

---

## 📖 Specialized Documentation

For deep technical insights into Seenly's infrastructure, please consult our specialized documents:

- 🏛️ [ARCHITECTURE.md](ARCHITECTURE.md) — Comprehensive architectural overview, component lifecycle, and data flow.
- 🔐 [E2EE.md](E2EE.md) — Cryptographic specifications, key management, and zero-knowledge guarantees.
- 🛡️ [PRIVACY.md](PRIVACY.md) — Privacy-by-design charter, data retention limits, and user rights.
- 🚨 [SECURITY.md](SECURITY.md) — Vulnerability reporting guidelines and security policies.
- 🤝 [CONTRIBUTING.md](CONTRIBUTING.md) — Code contribution guidelines, PR process, and coding standards.

---

## 📄 License & Attribution

Seenly Social client source code is licensed under the [GNU General Public License v3.0 (GPL-3.0)](LICENSE.md).  
Copyright (c) 2026 Microbytes / PREETAM VIDROHI. All rights reserved.
