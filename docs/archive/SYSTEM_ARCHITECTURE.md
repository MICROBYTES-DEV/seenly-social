# System Architecture & AI Context

This file serves as the master reference for AI agents to understand the complex wiring of Features, DB Schemas, and UI caching in Dencewance.

## Data Sources
- **Primary DB**: MongoDB via Mongoose (Used for relational and high-frequency writes like Follows, Likes, Comments, Settings).
- **Legacy/Auth DB**: Node-Appwrite (Used for Authentication and legacy collections).

## UI Caching Strategy
- **Zustand**: Used for persistent global state (e.g., User Settings, Themes).
- **TanStack React Query**: Used for API data caching (Follow status, Like counts, Comments list) to prevent redundant network requests and enable Optimistic UI Updates.

## Core Features & Models

### 1. Follow System
- **Model**: `Follow` (follower_id, following_id, created_at)
- **Endpoints**: `/api/follow/toggle`, `/api/follow/status/:id`
- **Cache Key**: `['follow_status', targetUserId]`

### 2. Likes System
- **Model**: `Like` (user_id, entity_type: 'reel'|'comment', entity_id)
- **Endpoints**: `/api/likes/toggle`, `/api/likes/count/:entityId`
- **Cache Key**: `['likes', entityId]`

### 3. Comments System
- **Model**: `Comment` (user_id, reel_id, text, parent_id, likes_count)
- **Endpoints**: `/api/comments/:reelId`, `/api/comments/create`
- **Cache Key**: `['comments', reelId]`

### 4. User Settings
- **Model**: `UserSettings` (user_id, theme, notifications_enabled, privacy_level)
- **Endpoints**: `/api/settings/user`
- **State**: Managed via Zustand `useSettingsStore`.

### 5. Recorder Data
- **Model**: `RecorderData` (user_id, drafts, audio_presets, camera_prefs)
- **Endpoints**: `/api/recorder/sync`

## Developer Guidelines
- Never use raw state (useState + useEffect) for fetching Follows/Likes. Always use `useQuery` or `useMutation`.
- Always implement Optimistic UI for toggles (Follow, Like) to ensure a snappy user experience, especially on low-end devices.
