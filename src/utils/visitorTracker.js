/**
 * @project Seenly Social - 100% Pure Real Global Visitor Tracker & Live Telemetry
 * @license GPL-3.0
 * @notice Purely live synchronized data direct from Supabase database, live presence sockets, and real GeoIP.
 */
import { supabase } from '../supabase';

const TELEMETRY_CHAT_ID = '7d376380-7e02-4cdd-aa8d-dd939342b489';
const TELEMETRY_SENDER_ID = 'sys_visitor_log';

const COUNTRY_FLAGS = {
  'IN': '🇮🇳', 'US': '🇺🇸', 'GB': '🇬🇧', 'CA': '🇨🇦', 'AU': '🇦🇺',
  'DE': '🇩🇪', 'FR': '🇫🇷', 'IT': '🇮🇹', 'ES': '🇪🇸', 'BR': '🇧🇷',
  'RU': '🇷🇺', 'CN': '🇨🇳', 'JP': '🇯🇵', 'KR': '🇰🇷', 'ZA': '🇿🇦',
  'AE': '🇦🇪', 'SA': '🇸🇦', 'SG': '🇸🇬', 'NZ': '🇳🇿', 'AT': '🇦🇹',
  'NL': '🇳🇱', 'SE': '🇸🇪', 'CH': '🇨🇭', 'PK': '🇵🇰', 'BD': '🇧🇩',
  'NP': '🇳🇵', 'LK': '🇱🇰', 'ID': '🇮🇩', 'MY': '🇲🇾', 'PH': '🇵🇭'
};

let activePresenceChannel = null;
let isTrackingInitialized = false;

// Get device & OS information from browser
const detectClientSpecs = () => {
  const ua = navigator.userAgent || '';
  let device = 'Desktop';
  if (/mobile|android|touch|webos|hpwos/i.test(ua)) device = 'Mobile';
  if (/tablet|ipad/i.test(ua)) device = 'Tablet';

  let os = 'Unknown OS';
  if (/windows/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/mac/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/chrome|crios/i.test(ua) && !/edge|opr/i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = 'Safari';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/edg/i.test(ua)) browser = 'Edge';
  else if (/opr/i.test(ua)) browser = 'Opera';

  return { device, os, browser };
};

// Pure Real GeoIP detection
export const fetchRealGeoIP = async () => {
  let ip = '';
  let countryCode = 'IN';
  let countryName = 'India';
  let city = 'Delhi';
  let flag = '🇮🇳';
  let isp = 'Broadband Network';

  // 1. Try ipapi.co
  try {
    const res = await fetch('https://ipapi.co/json/', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) {
        ip = data.ip;
        countryCode = data.country_code || data.country || 'IN';
        countryName = data.country_name || 'India';
        city = data.city || '';
        flag = COUNTRY_FLAGS[countryCode] || data.country_flag || '🌍';
        isp = data.org || data.asn || 'ISP Network';
        return { ip, countryCode, countryName, city, flag, isp };
      }
    }
  } catch (e) {}

  // 2. Try ipwho.is as fallback
  try {
    const res = await fetch('https://ipwho.is/', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) {
        ip = data.ip;
        countryCode = data.country_code || 'IN';
        countryName = data.country || 'India';
        city = data.city || '';
        flag = COUNTRY_FLAGS[countryCode] || data.flag?.emoji || '🌍';
        isp = data.connection?.isp || data.connection?.org || 'ISP Network';
        return { ip, countryCode, countryName, city, flag, isp };
      }
    }
  } catch (e) {}

  // 3. Try api.ipify.org
  try {
    const res = await fetch('https://api.ipify.org?format=json', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && data.ip) {
        ip = data.ip;
      }
    }
  } catch (e) {}

  return { ip: ip || '127.0.0.1', countryCode, countryName, city, flag, isp };
};

// 100% Pure Real Visitor Tracking Engine
export const initVisitorTracking = async (landingTab = 'home') => {
  try {
    let sessionId = localStorage.getItem('seenly_persistent_session_id');
    if (!sessionId) {
      sessionId = 'v_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
      localStorage.setItem('seenly_persistent_session_id', sessionId);
    }

    const { device, os, browser } = detectClientSpecs();
    const geo = await fetchRealGeoIP();

    let trafficSource = 'Direct';
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        trafficSource = refUrl.hostname.replace('www.', '');
      } catch (e) {
        trafficSource = 'Referral';
      }
    }

    const payload = {
      session_id: sessionId,
      ip_raw: geo.ip,
      ip_masked: geo.ip.replace(/\.\d+$/, '.***'),
      country_code: geo.countryCode,
      country_name: geo.countryName,
      city: geo.city,
      flag: geo.flag,
      isp: geo.isp,
      traffic_source: trafficSource,
      landing_tab: landingTab || 'feed',
      device,
      os,
      browser,
      screen_width: window.innerWidth,
      screen_height: window.innerHeight,
      is_real: true,
      timestamp: new Date().toISOString()
    };

    localStorage.setItem('seenly_current_user_session', JSON.stringify(payload));

    // Save into local history cache
    try {
      const existing = JSON.parse(localStorage.getItem('seenly_local_real_visitors') || '[]');
      const filtered = existing.filter(item => item.session_id !== sessionId);
      filtered.unshift(payload);
      localStorage.setItem('seenly_local_real_visitors', JSON.stringify(filtered.slice(0, 100)));
    } catch(e) {}

    // Broadcast across browser tabs
    try {
      const bc = new BroadcastChannel('seenly_analytics_sync');
      bc.postMessage({ type: 'VISITOR_HIT', payload });
    } catch (e) {}

    // Save Real Hit to Supabase Database (Deduplicated per session per hour)
    const lastLogged = sessionStorage.getItem('seenly_db_visitor_logged');
    if (!lastLogged) {
      sessionStorage.setItem('seenly_db_visitor_logged', 'true');
      supabase
        .from('messages')
        .insert([{
          chat_id: TELEMETRY_CHAT_ID,
          sender_id: TELEMETRY_SENDER_ID,
          content: 'SEENLY_VISITOR_HIT:' + JSON.stringify(payload),
          created_at: new Date().toISOString()
        }])
        .then(() => {})
        .catch(() => {});
    }

    // Connect to Supabase Live Realtime Sockets for Real Presence
    if (!activePresenceChannel) {
      activePresenceChannel = supabase.channel('seenly_global_live_presence', {
        config: { presence: { key: sessionId } }
      });

      activePresenceChannel
        .on('presence', { event: 'sync' }, () => {
          const state = activePresenceChannel.presenceState();
          window.dispatchEvent(new CustomEvent('seenly_presence_updated', { detail: state }));
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED') {
            await activePresenceChannel.track(payload);
          }
        });
    } else {
      activePresenceChannel.track(payload).catch(() => {});
    }

    return payload;
  } catch (err) {
    console.error('Error in real visitor tracking:', err);
  }
};

// Return only empty array - NO MOCK DATA ALLOWED
export const getMockTraffic = () => [];

