import React, { useState, useEffect, Suspense, lazy } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './App.css';
import PixelPerfectSocialApp from './components/PixelPerfectSocialApp';
import { useNativeSetup } from './hooks/useNativeSetup';
import GlobalNetworkMonitor from './components/GlobalNetworkMonitor';
import SeenlyGlobalNotifier from './components/SeenlyGlobalNotifier';
import { initVisitorTracking } from './utils/visitorTracker';
import { initSeenlyTracking } from './utils/seenlyTracker';

const DeveloperControlPanel = lazy(() => import('./components/DeveloperControlPanel'));
const FirebaseLogin = lazy(() => import('./components/FirebaseLogin'));
const OfflineReachoutScreen = lazy(() => import('./components/OfflineReachoutScreen'));
const AnalyticsDashboard = lazy(() => import('./components/AnalyticsDashboard'));

const seenlyQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  useNativeSetup();
  const [currentRoute, setCurrentRoute] = useState(() => {
    try {
      const path = (window.location.pathname || '').toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const tab = (params.get('tab') || params.get('page') || '').toLowerCase();
      const isAdmin = params.get('admin') === 'true' || params.get('admin') === '1' || params.get('dev') === 'true' || params.get('dev') === '1';

      if (isAdmin || tab === 'developer' || tab === 'dev' || tab === 'admin' || tab === 'panel' || path === '/admin' || path === '/dev' || path === '/developer' || tab === 'analytics' || params.get('analytics') === 'true') {
        const hasAuth = Boolean(localStorage.getItem('adminToken') && localStorage.getItem('adminId'));
        const role = String(localStorage.getItem('userRole') || '').toLowerCase();
        const email = String(localStorage.getItem('userEmail') || '').toLowerCase();
        if (hasAuth && role === 'superadmin' && (email === 'vipno1official@gmail.com' || email === 'preetam638863@gmail.com')) {
          return 'developer';
        }
        return 'main';
      }
      if (params.get('auth_mode') === 'mobile_app_redirect' || params.get('mode') === 'auth_bridge') {
        return 'auth_bridge';
      }
    } catch(e) {}
    return 'main';
  });
  const [viewMode, setViewMode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'desktop' || params.get('view') === 'desktop') return 'desktop';
      if (params.get('mode') === 'phone' || params.get('view') === 'phone') return 'phone';
      const saved = localStorage.getItem('seen.ly_view_mode');
      if (saved === 'phone') return 'phone';
    } catch (e) {}
    return 'phone'; // Always default to clean phone/mobile view (no PC web sidebar)
  });

  useEffect(() => {
    // Keep phone view clean by default
  }, []);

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
    initSeenlyTracking();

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
      <Suspense fallback={<div className="min-h-screen bg-[#0a0515] text-white flex items-center justify-center text-xs font-bold">Loading Developer Panel...</div>}>
        <DeveloperControlPanel onComplete={() => { window.location.href = '/'; }} />
      </Suspense>
    );
  }

  if (currentRoute === 'analytics') {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#FAF7EE] flex items-center justify-center text-xs font-bold">Loading Analytics...</div>}>
        <AnalyticsDashboard onClose={() => setCurrentRoute('main')} />
      </Suspense>
    );
  }

  if (currentRoute === 'auth_bridge') {
    return (
      <div className="fixed inset-0 z-[99999] h-[100dvh] w-[100dvw] bg-black overflow-y-auto">
        <Suspense fallback={null}>
          <FirebaseLogin onClose={() => { window.location.href = '/'; }} />
        </Suspense>
      </div>
    );
  }

  const [isOffline, setIsOffline] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('offline') === 'true' || params.get('offline') === '1') return true;
    } catch (e) {}
    return !navigator.onLine;
  });
  const [bypassOffline, setBypassOffline] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setBypassOffline(false);
    };
    const handleOffline = () => {
      setIsOffline(true);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOffline && !bypassOffline) {
    return (
      <Suspense fallback={null}>
        <OfflineReachoutScreen 
          onRetry={() => {
            if (navigator.onLine) {
              setIsOffline(false);
            }
          }} 
          onBypassOffline={() => setBypassOffline(true)} 
        />
      </Suspense>
    );
  }

  return (
    <QueryClientProvider client={seenlyQueryClient}>
      <SeenlyGlobalNotifier />
      <GlobalNetworkMonitor />
      <div style={{ position: 'relative', zIndex: 1 }} className={`app-root-container ${viewMode === 'phone' ? 'use-phone-layout' : 'use-desktop-layout'}`}>
        <PixelPerfectSocialApp viewMode={viewMode} setViewMode={handleToggleViewMode} />
      </div>
    </QueryClientProvider>
  );
}

export default App;

