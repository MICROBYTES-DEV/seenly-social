import DeveloperControlPanel from './components/DeveloperControlPanel';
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
    return (
      <div className="w-full min-h-screen bg-[#080210] p-2 sm:p-4 flex flex-col items-center justify-start overflow-y-auto -webkit-overflow-scrolling-touch">
        <div className="w-full max-w-6xl">
          <div className="mb-4 flex items-center justify-between bg-white/10 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 text-white shadow-xl">
            <button 
              onClick={() => {
                window.location.href = '/';
              }}
              className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-black rounded-xl flex items-center gap-2 transition active:scale-95 cursor-pointer shadow-lg"
            >
              <span>←</span>
              <span>Back to Seenly Feed</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-black text-[#00FFFF]">
              <span>🛡️ Seenly Developer & Analytics Console</span>
            </div>
          </div>
          <DeveloperControlPanel onComplete={() => { window.location.href = '/'; }} />
        </div>
      </div>
    );
  }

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

