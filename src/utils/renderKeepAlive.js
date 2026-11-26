const RENDER_BACKEND_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';
const THREE_MINUTES_MS = 3 * 60 * 1000;

let keepAliveTimer = null;

/**
 * Pings the Render backend immediately once, then every 3 minutes
 * so the rest of the Seenly site never hits a sleeping Render cold start.
 */
export function pingRenderBackendOnce() {
  if (typeof window === 'undefined') return;
  const base = String(RENDER_BACKEND_URL || '').replace(/\/+$/, '');
  if (!base) return;

  // Use lightweight GET with no-cors fallback so CORS never blocks a wake-up ping
  fetch(`${base}/api/health`, { method: 'GET', mode: 'no-cors', cache: 'no-store' }).catch(() => {});
}

export function startRenderKeepAlive() {
  if (typeof window === 'undefined') return;
  pingRenderBackendOnce();

  if (!keepAliveTimer) {
    keepAliveTimer = window.setInterval(() => {
      pingRenderBackendOnce();
    }, THREE_MINUTES_MS);
  }
}
