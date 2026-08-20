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

function App() {
  useNativeSetup();
  const [currentRoute, setCurrentRoute] = useState('main');
  const [viewMode, setViewMode] = useState(() => {
    if (window.innerWidth <= 768) return 'phone';
    try {
      return localStorage.getItem('seen.ly_view_mode') || 'desktop';
    } catch (e) {
      return 'desktop';
    }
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

  if (currentRoute === 'analytics') {
    return <AnalyticsDashboard onClose={() => setCurrentRoute('main')} />;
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

