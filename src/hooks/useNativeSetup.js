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

    // Handle Deep Link for Chrome OAuth Redirect
    const urlListener = App.addListener('appUrlOpen', async ({ url }) => {
      console.log('App opened with Deep Link URL:', url);
      try {
        if (!url) return;
        // Parse deep link: seenly://auth-callback?adminToken=...&adminId=...
        const cleanUrl = url.replace(/^seenly:\/\//, 'http://seenly/').replace(/^com\.vipno\.seenly:\/\//, 'http://seenly/');
        const urlObj = new URL(cleanUrl);
        const params = urlObj.searchParams;

        const adminToken = params.get('adminToken') || params.get('token') || params.get('nodeToken');
        const adminId = params.get('adminId') || params.get('uid');
        const userEmail = params.get('userEmail') || params.get('email') || '';
        const userName = params.get('userName') || params.get('name') || '';
        const userAvatar = params.get('userAvatar') || params.get('photo') || '';
        const userRole = params.get('userRole') || params.get('role') || 'user';
        const userHandle = params.get('userHandle') || params.get('handle') || (userEmail ? userEmail.split('@')[0] : 'User');
        const appwriteToken = params.get('appwriteToken') || '';

        if (adminId && adminToken) {
          localStorage.setItem('adminToken', adminToken);
          localStorage.setItem('adminId', adminId);
          localStorage.setItem('userRole', userRole);
          localStorage.setItem('userEmail', userEmail);
          localStorage.setItem('userName', userName);
          localStorage.setItem('userHandle', userHandle);
          localStorage.setItem('userAvatar', userAvatar);
          localStorage.setItem('just_logged_in_admin', 'true');

          if (appwriteToken) {
            try {
              const { account } = await import('../appwrite.js');
              await account.createSession(adminId, appwriteToken);
            } catch (e) {
              console.warn('Appwrite session sync from deep link notice:', e);
            }
          }

          // Reload to apply authenticated profile
          window.location.href = '/';
        }
      } catch (err) {
        console.error('Deep link auth parsing error:', err);
      }
    });

    return () => {
      backButtonListener.then(listener => listener.remove());
      urlListener.then(listener => listener.remove());
    };
  }, []);
};
