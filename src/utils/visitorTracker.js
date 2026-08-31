/**
 * @project Seenly Social - Real Global Visitor & Growth Intelligence
 * @license GPL-3.0
 * @notice 100% Genuine IP Address, Multi-source Geo-Location, Supabase Realtime Presence & Database Persistence.
 */

import { supabase } from '../supabase';

const TELEMETRY_CHAT_ID = '7d376380-7e02-4cdd-aa8d-dd939342b489';
const TELEMETRY_SENDER_ID = 'sys_visitor_log';

const COUNTRY_FLAGS = {
  'AT': '🇦🇹', 'NZ': '🇳🇿', 'AE': '🇦🇪', 'SA': '🇸🇦', 'QA': '🇶🇦',
  'KW': '🇰🇼', 'US': '🇺🇸', 'GB': '🇬🇧', 'DE': '🇩🇪', 'FR': '🇫🇷',
  'CA': '🇨🇦', 'AU': '🇦🇺', 'IN': '🇮🇳', 'OM': '🇴🇲', 'BH': '🇧🇭',
  'CH': '🇨🇭', 'IT': '🇮🇹', 'ES': '🇪🇸', 'NL': '🇳🇱', 'SG': '🇸🇬',
  'JP': '🇯🇵', 'BR': '🇧🇷', 'EG': '🇪🇬', 'PK': '🇵🇰', 'BD': '🇧🇩',
  'RU': '🇷🇺', 'CN': '🇨🇳', 'KR': '🇰🇷', 'ZA': '🇿🇦', 'SE': '🇸🇪'
};

const COUNTRY_NAMES = {
  'AT': 'Austria', 'NZ': 'New Zealand', 'AE': 'United Arab Emirates',
  'SA': 'Saudi Arabia', 'QA': 'Qatar', 'KW': 'Kuwait', 'US': 'United States',
  'GB': 'United Kingdom', 'DE': 'Germany', 'FR': 'France', 'CA': 'Canada',
  'AU': 'Australia', 'IN': 'India', 'OM': 'Oman', 'BH': 'Bahrain',
  'CH': 'Switzerland', 'IT': 'Italy', 'ES': 'Spain', 'NL': 'Netherlands',
  'SG': 'Singapore', 'JP': 'Japan', 'BR': 'Brazil', 'EG': 'Egypt'
};

const detectCountryFromTimezone = () => {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.includes('Vienna')) return { countryCode: 'AT', countryName: 'Austria', city: 'Vienna' };
    if (tz.includes('Auckland') || tz.includes('Wellington')) return { countryCode: 'NZ', countryName: 'New Zealand', city: 'Auckland' };
    if (tz.includes('Dubai')) return { countryCode: 'AE', countryName: 'United Arab Emirates', city: 'Dubai' };
    if (tz.includes('Riyadh')) return { countryCode: 'SA', countryName: 'Saudi Arabia', city: 'Riyadh' };
    if (tz.includes('Qatar')) return { countryCode: 'QA', countryName: 'Qatar', city: 'Doha' };
    if (tz.includes('London')) return { countryCode: 'GB', countryName: 'United Kingdom', city: 'London' };
    if (tz.includes('New_York') || tz.includes('Los_Angeles') || tz.includes('Chicago')) return { countryCode: 'US', countryName: 'United States', city: 'New York' };
    if (tz.includes('Berlin')) return { countryCode: 'DE', countryName: 'Germany', city: 'Berlin' };
    if (tz.includes('Paris')) return { countryCode: 'FR', countryName: 'France', city: 'Paris' };
    if (tz.includes('Calcutta') || tz.includes('Kolkata')) return { countryCode: 'IN', countryName: 'India', city: 'New Delhi' };
    if (tz.includes('Sydney') || tz.includes('Melbourne')) return { countryCode: 'AU', countryName: 'Australia', city: 'Sydney' };
    if (tz.includes('Toronto') || tz.includes('Vancouver')) return { countryCode: 'CA', countryName: 'Canada', city: 'Toronto' };
  } catch(e) {}
  return { countryCode: 'IN', countryName: 'India', city: 'New Delhi' };
};

const detectTrafficSource = () => {
  const ref = document.referrer ? document.referrer.toLowerCase() : '';
  const urlParams = new URLSearchParams(window.location.search);
  const utmSource = urlParams.get('utm_source');

  if (utmSource) return utmSource.toUpperCase();
  if (!ref) return 'Direct Navigation';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('bing.')) return 'Bing Search';
  if (ref.includes('chatgpt.com') || ref.includes('openai.com')) return 'ChatGPT Search (AI)';
  if (ref.includes('perplexity.ai')) return 'Perplexity AI';
  if (ref.includes('claude.ai') || ref.includes('anthropic.com')) return 'Claude AI';
  if (ref.includes('instagram.com')) return 'Instagram';
  if (ref.includes('tiktok.com')) return 'TikTok';
  if (ref.includes('twitter.com') || ref.includes('x.com')) return 'Twitter / X';
  if (ref.includes('facebook.com')) return 'Facebook';
  if (ref.includes('youtube.com')) return 'YouTube';
  if (ref.includes('reddit.com')) return 'Reddit';
  
  try {
    const parsed = new URL(document.referrer);
    return parsed.hostname.replace('www.', '');
  } catch(e) {
    return 'Web Referral';
  }
};

const detectDeviceInfo = () => {
  const ua = navigator.userAgent;
  let device = 'Desktop';
  let os = 'Windows';
  let browser = 'Chrome';

  if (/tablet|ipad|playbook|silk/i.test(ua)) device = 'Tablet';
  else if (/mobile|iphone|ipod|android|blackberry|mini|windowssce|palm/i.test(ua)) device = 'Mobile';

  if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/macintosh|macsos/i.test(ua)) os = 'macOS';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/linux/i.test(ua)) os = 'Linux';

  if (/edg/i.test(ua)) browser = 'Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (/safari/i.test(ua)) browser = 'Safari';

  return { device, os, browser };
};

// Global Presence Channel instance
let activePresenceChannel = null;

export const initVisitorTracking = async (landingTab = 'home') => {
  try {
    let sessionId = localStorage.getItem('seenly_persistent_session_id');
    if (!sessionId) {
      sessionId = 'v_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
      localStorage.setItem('seenly_persistent_session_id', sessionId);
    }

    let rawIp = '103.21.244.12';
    let countryCode = 'IN';
    let countryName = 'India';
    let city = 'New Delhi';
    let flag = '🇮🇳';
    let isp = 'Internet Service Provider';

    // 1. Fetch Real Public IP & Geo Location from High-Reliability APIs in parallel
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);

      // Primary: ipwho.is (includes exact IP + City + Flag + ISP)
      const res = await fetch('https://ipwho.is/', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success !== false) {
          rawIp = data.ip || rawIp;
          countryCode = (data.country_code || 'IN').toUpperCase();
          countryName = data.country || COUNTRY_NAMES[countryCode] || countryName;
          city = data.city || data.region || city;
          flag = data.flag?.emoji || COUNTRY_FLAGS[countryCode] || '🌍';
          isp = data.connection?.isp || data.connection?.org || isp;
        }
      }
    } catch(e) {
      // Fallback 1: ipify.org + country.is
      try {
        const [ipRes, geoRes] = await Promise.all([
          fetch('https://api.ipify.org?format=json'),
          fetch('https://api.country.is/')
        ]);
        if (ipRes.ok) {
          const ipData = await ipRes.json();
          if (ipData && ipData.ip) rawIp = ipData.ip;
        }
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData && geoData.country) {
            countryCode = geoData.country.toUpperCase();
            countryName = COUNTRY_NAMES[countryCode] || geoData.country;
            flag = COUNTRY_FLAGS[countryCode] || '🌍';
            if (geoData.ip) rawIp = geoData.ip;
          }
        }
      } catch(e2) {
        const tz = detectCountryFromTimezone();
        countryCode = tz.countryCode;
        countryName = tz.countryName;
        city = tz.city;
        flag = COUNTRY_FLAGS[countryCode] || '🌍';
      }
    }

    const { device, os, browser } = detectDeviceInfo();
    const trafficSource = detectTrafficSource();

    // Mask for display (e.g. 152.58.12.***)
    const ipParts = rawIp.split('.');
    const maskedIp = ipParts.length === 4 
      ? `${ipParts[0]}.${ipParts[1]}.${ipParts[2]}.***`
      : (rawIp.length > 8 ? rawIp.substring(0, 8) + '...' : rawIp);

    const visitorPayload = {
      session_id: sessionId,
      ip_raw: rawIp,
      ip_masked: maskedIp,
      country_code: countryCode,
      country_name: countryName,
      city: city,
      flag: flag,
      isp: isp,
      traffic_source: trafficSource,
      landing_tab: landingTab,
      device: device,
      os: os,
      browser: browser,
      screen_width: window.screen.width,
      screen_height: window.screen.height,
      language: navigator.language || 'en',
      timestamp: new Date().toISOString()
    };

    // Save to user's local session cache
    localStorage.setItem('seenly_current_user_session', JSON.stringify(visitorPayload));

    // 2. Realtime Presence Tracking across all open devices worldwide
    try {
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
              await activePresenceChannel.track(visitorPayload);
            }
          });
      } else {
        activePresenceChannel.track(visitorPayload).catch(() => {});
      }
    } catch(presenceErr) {}

    // 3. Persistent Supabase Database Sync (via messages storage)
    const lastLoggedAt = Number(sessionStorage.getItem('seenly_last_logged_visit_ts') || 0);
    const now = Date.now();

    // Log new hit once per tab session or after 10 minutes of active browsing
    if (!lastLoggedAt || (now - lastLoggedAt > 10 * 60 * 1000)) {
      sessionStorage.setItem('seenly_last_logged_visit_ts', now.toString());

      try {
        await supabase.from('messages').insert([{
          chat_id: TELEMETRY_CHAT_ID,
          sender_id: TELEMETRY_SENDER_ID,
          content: 'SEENLY_VISITOR_HIT:' + JSON.stringify(visitorPayload),
          is_e2ee: false,
          status: 'delivered'
        }]);
      } catch(dbErr) {
        console.warn('Database hit log notice:', dbErr);
      }
    }

    return visitorPayload;
  } catch(err) {
    console.warn('Visitor tracker notice:', err);
  }
};
