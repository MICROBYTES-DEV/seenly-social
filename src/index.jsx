/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';

// Polyfills for older Android Chrome / WebViews (e.g. Oppo A1k / Chrome < 119) required by pdfjs-dist
if (typeof Promise !== 'undefined' && typeof Promise.withResolvers !== 'function') {
  Promise.withResolvers = function () {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}
if (typeof Array !== 'undefined' && typeof Array.prototype.at !== 'function') {
  // eslint-disable-next-line no-extend-native
  Array.prototype.at = function (n) {
    const idx = Math.trunc(n) || 0;
    const k = idx < 0 ? this.length + idx : idx;
    return k < 0 || k >= this.length ? undefined : this[k];
  };
}
if (typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 3) {
  document.documentElement.classList.add('low-ram-device');
}
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import { initAnalytics } from './utils/analyticsTracker';

const queryClient = new QueryClient();

// Initialize analytics (error tracking, feature usage, crash detection)
initAnalytics();

const root = ReactDOM.createRoot(document.getElementById('root'));

const syncStandaloneClass = () => {
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  document.documentElement.classList.toggle('standalone-mode', isStandalone);
  document.body.classList.toggle('standalone-mode', isStandalone);
};

syncStandaloneClass();
window.matchMedia('(display-mode: standalone)').addEventListener?.('change', syncStandaloneClass);

// Remove the crawler-friendly HTML fallback natively so users don't see it, but crawlers index it!
const seoFallback = document.getElementById('seo-fallback');
if (seoFallback) {
  seoFallback.remove();
}

root.render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
// Reload active PWA tab cleanly whenever a new Service Worker takes control
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadedForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloadedForUpdate) {
      reloadedForUpdate = true;
      window.location.reload();
    }
  });
}

reportWebVitals();


