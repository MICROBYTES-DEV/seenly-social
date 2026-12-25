/**
 * Seenly full tracking (2026-12-22) — Instagram/Google style pipeline:
 * events queue in memory, flush in batches (20 events / 15s / page hide),
 * sendBeacon on exit, offline queue in localStorage with backoff retry.
 * Never blocks UI, never sends password/OTP/email or typed text.
 */
const ENDPOINT = 'https://seenly-app-api.vipno1official.workers.dev/tracking/batch';
const QUEUE_KEY = 'seenly_track_queue_v1';
const DEVICE_KEY = 'seenly_track_device_v1';
const MAX_QUEUE = 500;
const BATCH_SIZE = 20;
const FLUSH_MS = 15000;

let queue = [];
let timer = null;
let started = false;
let sessionId = '';
let deviceId = '';
let currentScreen = '';
let screenStart = 0;
let maxScrollPct = 0;
let sessionStart = 0;
let backoffMs = 30000;
let flushing = false;

const rid = (p) => p + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function loadQueue() {
  try { queue = JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch { queue = []; }
  if (!Array.isArray(queue)) queue = [];
}
function saveQueue() {
  try { localStorage.setItem(QUEUE_KEY, JSON.stringify(queue.slice(-MAX_QUEUE))); } catch {}
}

export function trackEvent(eventType, opts = {}) {
  try {
    if (/bot|crawler|spider|headless|preview/i.test(navigator.userAgent || '')) return;
    queue.push({
      client_event_id: rid('ce_'),
      tracking_id: deviceId,
      device_id: deviceId,
      guest_id: deviceId,
      session_id: sessionId,
      event_type: String(eventType).slice(0, 60),
      content_id: opts.contentId ? String(opts.contentId).slice(0, 120) : '',
      content_kind: opts.contentKind ? String(opts.contentKind).slice(0, 30) : '',
      source: 'site',
      screen: opts.screen || currentScreen || screenName(),
      dwell_sec: typeof opts.dwellSec === 'number' ? Math.round(opts.dwellSec * 10) / 10 : undefined,
      ts: Date.now(),
      meta: { ...(opts.meta || {}), path: location.pathname.slice(0, 80) },
    });
    if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
    saveQueue();
    if (queue.length >= BATCH_SIZE) flush();
  } catch {}
}

function authHeader() {
  try {
    const t = localStorage.getItem('seenly_session_token') ||
      localStorage.getItem('session_token') || '';
    return t ? { Authorization: 'Bearer ' + t } : {};
  } catch { return {}; }
}

export function flush(useBeacon = false) {
  if (!queue.length || flushing) return;
  const batch = queue.slice(0, 50);
  const body = JSON.stringify({ guest_id: deviceId, device_id: deviceId, events: batch });
  if (useBeacon && navigator.sendBeacon) {
    const ok = navigator.sendBeacon(ENDPOINT,
      new Blob([body], { type: 'application/json' }));
    if (ok) { queue = queue.slice(batch.length); saveQueue(); }
    return;
  }
  flushing = true;
  fetch(ENDPOINT, {
    method: 'POST', keepalive: true,
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body,
  }).then((r) => {
    flushing = false;
    if (r.ok) {
      queue = queue.slice(batch.length); saveQueue();
      backoffMs = 30000;
      if (queue.length >= BATCH_SIZE) flush();
    } else { scheduleRetry(); }
  }).catch(() => { flushing = false; scheduleRetry(); });
}
function scheduleRetry() {
  setTimeout(() => flush(), backoffMs);
  backoffMs = Math.min(backoffMs * 2, 240000);
}

function screenName() {
  const p = location.pathname.replace(/^\/+|\/+$/g, '');
  return (p || 'home').slice(0, 40);
}

function enterScreen(name) {
  const now = Date.now();
  if (currentScreen && screenStart) {
    trackEvent('screen_exit', {
      screen: currentScreen,
      dwellSec: (now - screenStart) / 1000,
      meta: { scroll_pct: maxScrollPct },
    });
  }
  currentScreen = name || screenName();
  screenStart = now;
  maxScrollPct = 0;
  trackEvent('screen_view', { screen: currentScreen });
}

function featureName(el) {
  const tagged = el.closest('[data-track]');
  if (tagged) return tagged.getAttribute('data-track').slice(0, 60);
  const btn = el.closest('button,a,[role="button"]');
  if (!btn) return '';
  const label = (btn.getAttribute('aria-label') || btn.title ||
    (btn.innerText || '').trim().replace(/\s+/g, ' ')).slice(0, 40);
  return label ? label.toLowerCase().replace(/[^a-z0-9 ]/gi, '').trim().replace(/\s+/g, '_') : '';
}

export function initSeenlyTracking() {
  if (started || typeof window === 'undefined') return;
  started = true;
  try {
    deviceId = localStorage.getItem(DEVICE_KEY) || '';
    if (!deviceId) { deviceId = rid('web_'); localStorage.setItem(DEVICE_KEY, deviceId); }
  } catch { deviceId = rid('web_'); }
  sessionId = rid('ses_');
  sessionStart = Date.now();
  loadQueue();
  trackEvent('session_start', { meta: { referrer_host: (() => {
    try { return document.referrer ? new URL(document.referrer).hostname : ''; }
    catch { return ''; } })() } });
  enterScreen(screenName());
  timer = setInterval(() => flush(), FLUSH_MS);
  flush(); // offline bache hue events bhej do

  // SPA route badlav: history patch + popstate
  const origPush = history.pushState;
  history.pushState = function (...a) {
    const r = origPush.apply(this, a);
    setTimeout(() => { const s = screenName(); if (s !== currentScreen) enterScreen(s); }, 0);
    return r;
  };
  window.addEventListener('popstate', () => {
    const s = screenName(); if (s !== currentScreen) enterScreen(s);
  });

  // Feature clicks (capture, throttled per feature 1s)
  const lastClick = {};
  document.addEventListener('click', (e) => {
    try {
      const f = featureName(e.target);
      if (!f) return;
      const now = Date.now();
      if (lastClick[f] && now - lastClick[f] < 1000) return;
      lastClick[f] = now;
      trackEvent('feature_click', { meta: { feature: f } });
    } catch {}
  }, { capture: true, passive: true });

  // Scroll depth (throttled)
  let scrollTick = false;
  document.addEventListener('scroll', () => {
    if (scrollTick) return;
    scrollTick = true;
    setTimeout(() => {
      scrollTick = false;
      try {
        const h = document.documentElement;
        const max = h.scrollHeight - h.clientHeight;
        if (max > 0) {
          const pct = Math.min(100, Math.round((h.scrollTop / max) * 100));
          if (pct > maxScrollPct) maxScrollPct = pct;
        }
      } catch {}
    }, 500);
  }, { capture: true, passive: true });

  // Exit: dwell + session_end + beacon flush (Google/Insta wala tareeka)
  const onHide = () => {
    if (document.visibilityState === 'hidden') {
      const now = Date.now();
      if (currentScreen && screenStart) {
        trackEvent('screen_exit', { screen: currentScreen,
          dwellSec: (now - screenStart) / 1000, meta: { scroll_pct: maxScrollPct } });
        screenStart = now;
      }
      trackEvent('session_end', { meta: {
        session_sec: Math.round((now - sessionStart) / 1000) } });
      flush(true);
    } else if (document.visibilityState === 'visible') {
      sessionStart = Date.now();
      trackEvent('session_start', { meta: { resumed: 1 } });
      enterScreen(screenName());
    }
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', () => { onHide(); flush(true); });
  window.addEventListener('online', () => flush());

  // JS errors face kiye to record (message kata hua, koi personal data nahi)
  // Identity link (2026-12-25): har API request pehchan ke saath jaye —
  // guest pehchan header me, login ho to token ke saath. Login milte hi
  // purani guest activity usi login ID me merge (server backfill).
  try {
    const origFetch = window.fetch;
    window.fetch = function (input, init = {}) {
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (/seenly-app-api|seenly\.social\/api/.test(url)) {
          const headers = new Headers(init.headers || (typeof input !== 'string' && input.headers) || {});
          if (deviceId) headers.set('X-Seenly-Guest-Id', deviceId);
          init = { ...init, headers };
        }
      } catch {}
      return origFetch.call(this, input, init);
    };
  } catch {}
  let linkedFor = '';
  const tryLink = () => {
    try {
      const t = localStorage.getItem('seenly_session_token') ||
        localStorage.getItem('session_token') || '';
      if (!t || !deviceId || linkedFor === t) return;
      linkedFor = t;
      fetch('https://seenly-app-api.vipno1official.workers.dev/tracking/identity-link', {
        method: 'POST', keepalive: true,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
        body: JSON.stringify({ guest_id: deviceId, device_id: deviceId, source: 'site' }),
      }).then(() => flush()).catch(() => { linkedFor = ''; });
    } catch {}
  };
  tryLink();
  setInterval(tryLink, 5000);
  window.addEventListener('storage', tryLink);
  // APK download link par guest pehchan jodo taaki download bhi jude.
  document.addEventListener('click', (e) => {
    try {
      const a = e.target.closest && e.target.closest('a[href*="seenly.apk"],a[href*="/app/download"]');
      if (a && deviceId && !/[?&]gid=/.test(a.href))
        a.href += (a.href.includes('?') ? '&' : '?') + 'gid=' + encodeURIComponent(deviceId);
    } catch {}
  }, { capture: true, passive: true });

  window.addEventListener('error', (e) => {
    trackEvent('client_error', { meta: {
      message: String(e.message || '').slice(0, 160) } });
  });
}
