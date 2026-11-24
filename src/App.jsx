import DeveloperControlPanel from './components/DeveloperControlPanel';
import FirebaseLogin from './components/FirebaseLogin';
/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect } from 'react';
import './App.css';
import PixelPerfectSocialApp from './components/PixelPerfectSocialApp';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import { useNativeSetup } from './hooks/useNativeSetup';
import GlobalNetworkMonitor from './components/GlobalNetworkMonitor';
import { initVisitorTracking } from './utils/visitorTracker';

function App() {
  useNativeSetup();
  const [currentRoute, setCurrentRoute] = useState(() => {
    try {
      const path = (window.location.pathname || '').toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const tab = (params.get('tab') || params.get('page') || '').toLowerCase();
      const isAdmin = params.get('admin') === 'true' || params.get('admin') === '1' || params.get('dev') === 'true' || params.get('dev') === '1';

      if (isAdmin || tab === 'developer' || tab === 'dev' || tab === 'admin' || tab === 'panel' || path === '/admin' || path === '/dev' || path === '/developer') {
        return 'developer';
      }
      if (tab === 'analytics' || params.get('analytics') === 'true') {
        return 'developer';
      }
      if (params.get('auth_mode') === 'mobile_app_redirect' || params.get('mode') === 'auth_bridge') {
        return 'auth_bridge';
      }
    } catch(e) {}
    return 'main';
  });
  const [viewMode, setViewMode] = useState(() => {
    if (window.innerWidth <= 768) return 'phone';
    return 'desktop';
  });

  const handleToggleViewMode = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('seen.ly_view_mode', mode);
    } catch (e) {
      // Ignore in incognito
    }
  };

  useEffect(() => {
    if (viewMode === 'phone') {
      document.body.classList.add('body-phone-mode');
    } else {
      document.body.classList.remove('body-phone-mode');
    }
    return () => {
      document.body.classList.remove('body-phone-mode');
    };
  }, [viewMode]);

  useEffect(() => {
    const handleOpenAnalytics = () => setCurrentRoute('analytics');
    const handleCloseAnalytics = () => setCurrentRoute('main');

    window.addEventListener('openAnalytics', handleOpenAnalytics);
    window.addEventListener('closeAnalytics', handleCloseAnalytics);

    return () => {
      window.removeEventListener('openAnalytics', handleOpenAnalytics);
      window.removeEventListener('closeAnalytics', handleCloseAnalytics);
    };
  }, []);



  useEffect(() => {
    // 100% Real Live Visitor Tracking Engine
    initVisitorTracking(window.location.pathname.replace('/', '') || 'home');

    // Fire analytics track on first load
    fetch('/api/analytics/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        path: window.location.pathname,
        userAgent: navigator.userAgent
      })
    }).catch(err => console.error('Tracking error:', err));
  }, []);

  if (currentRoute === 'developer') {
    return <DeveloperControlPanel onComplete={() => { window.location.href = '/'; }} />;
  }

  if (currentRoute === 'analytics') {
    return <AnalyticsDashboard onClose={() => setCurrentRoute('main')} />;
  }

  if (currentRoute === 'auth_bridge') {
    return (
      <div className="fixed inset-0 z-[99999] h-[100dvh] w-[100dvw] bg-black overflow-y-auto">
        <FirebaseLogin onClose={() => { window.location.href = '/'; }} />
      </div>
    );
  }

  const isRealMobile = (window.Capacitor && window.Capacitor.isNativePlatform()) || window.innerWidth <= 768;

  return (
    <>
      <GlobalNetworkMonitor />
      <div style={{ position: 'relative', zIndex: 1 }} className={`app-root-container ${viewMode === 'phone' ? 'use-phone-frame' : 'use-desktop-layout'}`}>
        {viewMode === 'phone' && !isRealMobile ? (
          <div className="device-wrapper">
            <div className="phone-frame">
              <div className="phone-notch" />
              <div className="phone-screen">
                <PixelPerfectSocialApp viewMode={viewMode} setViewMode={handleToggleViewMode} />
              </div>
              <div className="phone-home-indicator" />
              <div className="phone-reflection" />
            </div>
          </div>
        ) : (
          <PixelPerfectSocialApp viewMode={viewMode} setViewMode={handleToggleViewMode} />
        )}
      </div>
    </>
  );
}

export default App;

