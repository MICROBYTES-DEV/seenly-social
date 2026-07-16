import React, { useState, useEffect } from 'react';
import './App.css';
import PixelPerfectSocialApp from './components/PixelPerfectSocialApp';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import { useNativeSetup } from './hooks/useNativeSetup';

function App() {
  useNativeSetup();
  const [currentRoute, setCurrentRoute] = useState('main');
  const [viewMode, setViewMode] = useState(() => {
    if (window.innerWidth <= 768) return 'phone';
    return localStorage.getItem('seen.ly_view_mode') || 'phone';
  });

  const handleToggleViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem('seen.ly_view_mode', mode);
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

  // Adaptive Ambient Multicolour "Smokie" Browser Tab Effect
  useEffect(() => {
    const ambientColors = [
      '#070b19', // Deep Smokey Blue
      '#12081a', // Deep Smokey Purple
      '#1a0812', // Deep Smokey Red
      '#081a1a', // Deep Smokey Cyan
      '#0f1423', // Muted Navy
      '#1a0b1f'  // Smokey Magenta
    ];
    let currentIndex = 0;
    
    let metaThemeColor = document.querySelector('meta[name="theme-color"]');
    if (!metaThemeColor) {
      metaThemeColor = document.createElement('meta');
      metaThemeColor.name = 'theme-color';
      document.head.appendChild(metaThemeColor);
    }

    metaThemeColor.setAttribute('content', ambientColors[0]);

    const intervalId = setInterval(() => {
      currentIndex = (currentIndex + 1) % ambientColors.length;
      metaThemeColor.setAttribute('content', ambientColors[currentIndex]);
    }, 3500);

    return () => clearInterval(intervalId);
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

  const isRealMobile = Capacitor.isNativePlatform() || window.innerWidth <= 768;

  return (
    <>
      <div className={`app-root-container ${viewMode === 'phone' ? 'use-phone-frame' : 'use-desktop-layout'}`}>
        {viewMode === 'phone' && !isRealMobile ? (
          <div className="device-wrapper">
            <div className="device-ambient-glow" />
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

