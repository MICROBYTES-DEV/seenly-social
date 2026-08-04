# Seenly Social - Architecture & Setup Manual Guide

This document serves as the master backup and manual guide for the Seenly Social Open Source Client architecture. It details the UI states, the tool connections, the component mapping, and the central database management.

## 1. Open-Source vs Proprietary Architecture
Following the Telegram-style structural design:
- **Client Application (This Repo)**: 100% Open Source (GPL-3.0). Allows anyone to build, verify, and understand how the frontend works. All UI logic, camera rendering, and component connections live here.
- **Backend & Core Algorithms**: Proprietary. The backend infrastructure (Go APIs, Supabase tables for auth/user-data, Appwrite for raw media CDNs) remain tightly guarded to protect the ecosystem.
- **Copyright Signature**: An automated script (`scripts/apply-signature.cjs`) actively runs to prepend the official Open-Source license signature to all files in the `src/` directory.

## 2. Dynamic UI Mapping (Profile Dashboard)
The user profile features a highly advanced dual-theme rendering engine to provide unique experiences for different content types.
- **Default Theme (Connections/Clips/Reels)**: Uses the standard dark, modern glassmorphism UI for seamless app flow.
- **Skeuomorphic Theme (Posts Tab)**: When a user selects the "Posts" tab, the entire UI dramatically shifts to a Skeuomorphic & Neumorphic hybrid design. This includes a unique "green leather purse" texture background, polaroid-style card layouts, and realistic paper shadows to give photo-posts a premium, physical feel.
- **File Connection**: Managed entirely within `src/components/ProfileDashboard.jsx` via the `profileActiveTab` state conditional rendering.

## 3. Central Manager (Database Wiring & Admin)
A dedicated structural engine (`CentralManager.js`) was built to intercept, sanitize, and manage global data elements directly connecting to the active Supabase infrastructure.

### A. Core Capabilities
- **Hashtag Engine**: Automatically intercepts uploads from `CameraUpload.jsx`. Extracts any tags matching `#regex` and seamlessly upserts them into the global `hashtags` Supabase collection, tracking global usage metrics.
- **Username Guardian**: Intercepts profile creations/edits in `PixelPerfectSocialApp.jsx`. It cross-references requested usernames against the `profiles` table to prevent duplication and blocks reserved handles (`admin`, `official`, etc.).

### B. Admin Control Center (UI)
- **Component**: `CentralManagerDashboard.jsx`
- **Access**: Gated behind `DeveloperControlPanel.jsx` and only visible if the active session email matches `vipno1official@gmail.com`.
- **UI Button**: "🛡️ Open Central Manager" located in the Developer tools tab.
- **Functionality**:
  - Direct read/write access to the `hashtags` table (to ban toxic/abusive tags from the trending engine).
  - Direct read/write access to the `profiles` table (to instantly ban abusive user accounts or usernames).

## 4. Current DB Infrastructure Status
- **Media / Blobs**: Handled via `Appwrite` storage & proprietary Go backend API.
- **Metadata, Hashtags & Users**: Fully migrated to `Supabase` to bypass Appwrite billing restrictions and maintain high-throughput read/writes for the Central Manager.

*Backup generated & mapped successfully - August 2026*
