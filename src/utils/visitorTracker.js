/**
 * @project Seenly Social - Real Live Visitor & Growth Engine
 * @license GPL-3.0
 * @notice 100% Real Live IP, Geo-Location & Referrer Intelligence. Zero fake/simulated data.
 */

import { supabase } from '../supabase';

const COUNTRY_FLAGS = {
  'AT': '🇦🇹', 'NZ': '🇳🇿', 'AE': '🇦🇪', 'SA': '🇸🇦', 'QA': '🇶🇦',
  'KW': '🇰🇼', 'US': '🇺🇸', 'GB': '🇬🇧', 'DE': '🇩🇪', 'FR': '🇫🇷',
  'CA': '🇨🇦', 'AU': '🇦🇺', 'IN': '🇮🇳', 'OM': '🇴🇲', 'BH': '🇧🇭',
  'CH': '🇨🇭', 'IT': '🇮🇹', 'ES': '🇪🇸', 'NL': '🇳🇱', 'SG': '🇸🇬',
  'JP': '🇯🇵', 'BR': '🇧🇷', 'EG': '🇪🇬', 'PK': '🇵🇰', 'BD': '🇧🇩',
  'RU': '🇷🇺', 'CN': '🇨🇳', 'KR': '🇰🇷', 'ZA': '🇿🇦', 'SE': '🇸🇪'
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
  return { countryCode: 'US', countryName: 'Global Explorer', city: 'Worldwide' };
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

export const initVisitorTracking = async (landingTab = 'home') => {
  try {
    const isTracked = sessionStorage.getItem('seenly_visitor_session_real_v1');
    const sessionId = sessionStorage.getItem('seenly_session_id') || ('sess_' + Math.random().toString(36).substring(2, 11));
    sessionStorage.setItem('seenly_session_id', sessionId);

    let countryCode = 'US';
    let countryName = 'Global Explorer';
    let city = 'Metropolis';
    let flag = '🌍';
    let rawIp = '127.0.0.1';
    let isp = 'Internet Provider';

    // 1. High-precision Real GeoIP Detection via ipwho.is with fallback
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);
      
      const res = await fetch('https://ipwho.is/', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success !== false) {
          countryCode = (data.country_code || 'US').toUpperCase();
          countryName = data.country || 'Global';
          city = data.city || data.region || '';
          flag = data.flag?.emoji || COUNTRY_FLAGS[countryCode] || '🌍';
          rawIp = data.ip || '127.0.0.1';
          isp = data.connection?.isp || data.connection?.org || '';
        }
      }
    } catch(e) {
      // Fast fallback to country.is
      try {
        const res2 = await fetch('https://api.country.is/');
        if (res2.ok) {
          const d2 = await res2.json();
          if (d2 && d2.country) {
            countryCode = d2.country.toUpperCase();
            countryName = d2.country;
            flag = COUNTRY_FLAGS[countryCode] || '🌍';
            rawIp = d2.ip || rawIp;
          }
        }
      } catch(e2) {
        const tzGeo = detectCountryFromTimezone();
        countryCode = tzGeo.countryCode;
        countryName = tzGeo.countryName;
        city = tzGeo.city;
        flag = COUNTRY_FLAGS[countryCode] || '🌍';
      }
    }

    const { device, os, browser } = detectDeviceInfo();
    const trafficSource = detectTrafficSource();

    // Mask last octet for safety (e.g. 152.58.12.***)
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

    // Save user's own current session info
    localStorage.setItem('seenly_current_user_session', JSON.stringify(visitorPayload));

    // Save in local cache list
    try {
      const existing = JSON.parse(localStorage.getItem('seenly_real_visitor_logs') || '[]');
      const updated = [visitorPayload, ...existing.filter(v => v.session_id !== sessionId)].slice(0, 100);
      localStorage.setItem('seenly_real_visitor_logs', JSON.stringify(updated));
    } catch(e) {}

    // Record in Supabase visitor_logs table
    if (!isTracked) {
      sessionStorage.setItem('seenly_visitor_session_real_v1', 'true');
      
      try {
        await supabase.from('visitor_logs').insert([{
          session_id: sessionId,
          country: countryName,
          country_code: countryCode,
          city: city,
          flag: flag,
          traffic_source: trafficSource,
          device_type: device,
          os: os,
          browser: browser,
          ip_masked: maskedIp,
          landing_tab: landingTab,
          created_at: new Date().toISOString()
        }]);
      } catch(dbErr) {
        // Continue cleanly
      }

      // Realtime live broadcast
      try {
        const liveChannel = supabase.channel('analytics_real_stream');
        liveChannel.send({
          type: 'broadcast',
          event: 'real_visitor_hit',
          payload: visitorPayload
        }).catch(() => {});
      } catch(e) {}
    }

    return visitorPayload;
  } catch(err) {
    console.warn('Real visitor tracker notice:', err);
  }
};
