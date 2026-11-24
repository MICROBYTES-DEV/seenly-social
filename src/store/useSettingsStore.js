/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useSettingsStore = create(
  persist(
    (set) => ({
      theme: 'dark',
      notificationsEnabled: true,
      privacyLevel: 'public',
      setTheme: (theme) => set({ theme }),
      toggleNotifications: () => set((state) => ({ notificationsEnabled: !state.notificationsEnabled })),
      setPrivacyLevel: (level) => set({ privacyLevel: level }),
    }),
    {
      name: 'dencewance-user-settings', // unique name for localStorage key
    }
  )
);

export const useRecorderStore = create(
  persist(
    (set) => ({
      drafts: [],
      audioPresets: [],
      cameraPrefs: { facingMode: 'user', filter: 'none' },
      saveDraft: (draft) => set((state) => ({ drafts: [...state.drafts, draft] })),
      removeDraft: (id) => set((state) => ({ drafts: state.drafts.filter(d => d.id !== id) })),
      updateCameraPrefs: (prefs) => set((state) => ({ cameraPrefs: { ...state.cameraPrefs, ...prefs } })),
    }),
    {
      name: 'dencewance-recorder-data',
    }
  )
);
