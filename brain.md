# Seenly Social - Brain & Architecture

This document serves as the central brain of the Seenly Social project. It outlines the core workflows, data structures, and architectural steps taken to ensure the frontend application is scalable, maintainable, and modern across both mobile and desktop platforms.

---

## 1. Application Workflow

### Monolithic Routing System
The core layout and routing logic are handled within a single component: **\`PixelPerfectSocialApp.jsx\`**.
- **State-Driven Routing**: Navigation is managed entirely via the \`activeTab\` state (e.g., \`'home'\`, \`'stories'\`, \`'search'\`, \`'profile'\`, \`'messages'\`).
- **Conditional Rendering**: Instead of React Router, views are swapped conditionally inside the main layout wrapper based on the active tab.

### View Mode Toggle (Mobile vs. PC)
- The app checks \`window.innerWidth\` upon mounting. If it exceeds 768px, it locks into **\`'desktop'\`** mode.
- Users can manually toggle between Mobile and Desktop views using the \`viewMode\` state, allowing developers to test the mobile layout on large screens.

---

## 2. Core Layout Structure (Responsive UI)

To maintain a consistent "Signature UI" across platforms while leveraging PC screen real estate, the application uses a dynamic \`flex\` wrapper.

### A. Mobile View (\`viewMode === 'phone'\`)
- **Container**: Constrained to \`md:max-w-[420px]\` in a \`flex-col\` layout. 
- **Top Header**: Fixed logo, notifications, and PYQ bubbles.
- **Main Feed**: Center scrolling container.
- **Bottom Navigation**: Fixed \`absolute bottom-0\` nav bar for easy thumb reach.

### B. Modern PC Web View (\`viewMode === 'desktop'\`)
The Desktop view has been heavily upgraded to feature a **Glassmorphism Theme** and an **Enterprise Layout**:
- **Background**: Subtle gradient mesh (\`bg-gradient-to-br from-[#f8f7fa]...\`).
- **Left Sidebar**: 
  - Width: 300px
  - UI: Frosted glass (\`bg-white/70 backdrop-blur-2xl\`) with smooth shadows.
  - Contains vertical navigation (Home, Clips, Create, Discover, Profile) replacing the mobile bottom nav.
- **Center Feed**: 
  - Width: Max 720px (Centered).
  - UI: Floating panel aesthetic (\`bg-white/90 backdrop-blur-md\`) with soft outer drop shadows.
- **Right Sidebar**: 
  - Width: 350px (Hidden on smaller screens, visible on \`xl\`).
  - UI: Frosted glass widget panel.
  - Contains **Trending For You** (Hashtags), **Who To Follow** (User suggestions), and a top **Search Bar**.

---

## 3. Data Structures & State Management

### Core States
1. \`feed\` / \`newsFeed\`: Array of JSON objects representing posts.
   - Schema: \`{ _id, text, media_url, user: { name, avatar_url }, likes_count, ... }\`
2. \`reels\` / \`stories\`: Array for the TikTok/Reel-style vertical scroll viewer.
3. \`searchResults\`: Dictionary containing arrays for \`users\`, \`posts\`, and \`reels\`.

### Context & Hooks
- Authentication and token validation are handled via custom hooks like \`useNativeSetup\`.
- Real-time API interactions fetch data directly into local component states, mapped to child components (e.g., \`FeedPost\`, \`ReelsViewer\`).

---

## 4. Recent Development Steps & Enhancements

1. **Reverted Experimental Branch**: Rolled back the broken "Desktop Bento Grid" to restore the application to the stable mobile-first architecture.
2. **Unified Codebase Strategy**: Decided against maintaining a separate Desktop component. Instead, injected responsive CSS classes and flex-box rules directly into the core template.
3. **Left Sidebar Integration**: Extracted the Bottom Nav buttons and converted them into a sticky left-sided panel for large screens.
4. **Right Sidebar Widget Engine**: Developed and injected a right-side column to fill empty 16:9 space with contextual data (Trending/Followers).
5. **UI Modernization (Glassmorphism)**: Applied Apple/Modern Web-style frosted glass effects, removing flat white backgrounds and hard borders in favor of soft shadows and translucent panes.
6. **Forced PC Recognition**: Updated \`App.jsx\` to strictly enforce the Desktop layout on PC monitors, bypassing cached \`localStorage\` phone modes that previously trapped users in the narrow view.
