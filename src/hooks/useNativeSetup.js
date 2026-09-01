/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Capacitor } from '@capacitor/core';

export const useNativeSetup = () => {
  useEffect(() => {
    // Only run this on native platforms (Android/iOS)
    if (!Capacitor.isNativePlatform()) return;

    const setupNative = async () => {
      try {
        // Set Status Bar style to match the app theme
        await StatusBar.setStyle({ style: Style.Dark });
        await StatusBar.setBackgroundColor({ color: '#3A125E' }); // --header-bg
        
        try {
          // Disable overlay so the webview content starts cleanly below the system status bar
          await StatusBar.setOverlaysWebView({ overlay: false });
        } catch (overlayErr) {
          console.warn('Status bar overlay config error:', overlayErr);
        }
        
        // Hide Splash Screen once app has loaded
        await SplashScreen.hide();
      } catch (e) {
        console.warn('Native setup error:', e);
      }
    };

    setupNative();

    // Handle Hardware Back Button for Android
    const backButtonListener = App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        App.exitApp();
      }
    });

    return () => {
      backButtonListener.then(listener => listener.remove());
    };
  }, []);
};
