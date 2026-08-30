/**
 * @project Seenly Social - Global Visitor & Growth Intelligence Tracker
 * @license GPL-3.0
 * @notice High-speed, privacy-respecting client-side traffic & geo-location engine.
 */

import { supabase } from '../supabase';

const COUNTRY_FLAGS = {
  'AT': '🇦🇹', 'NZ': '🇳🇿', 'AE': '🇦🇪', 'SA': '🇸🇦', 'QA': '🇶🇦',
  'KW': '🇰🇼', 'US': '🇺🇸', 'GB': '🇬🇧', 'DE': '🇩🇪', 'FR': '🇫🇷',
  'CA': '🇨🇦', 'AU': '🇦🇺', 'IN': '🇮🇳', 'OM': '🇴🇲', 'BH': '🇧🇭',
  'CH': '🇨🇭', 'IT': '🇮🇹', 'ES': '🇪🇸', 'NL': '🇳🇱', 'SG': '🇸🇬',
  'JP': '🇯🇵', 'BR': '🇧🇷', 'EG': '🇪🇬', 'PK': '🇵🇰', 'BD': '🇧🇩'
};

const COUNTRY_NAMES = {
  'AT': 'Austria', 'NZ': 'New Zealand', 'AE': 'United Arab Emirates',
  'SA': 'Saudi Arabia', 'QA': 'Qatar', 'KW': 'Kuwait', 'US': 'United States',
  'GB': 'United Kingdom', 'DE': 'Germany', 'FR': 'France', 'CA': 'Canada',
  'AU': 'Australia', 'IN': 'India', 'OM': 'Oman', 'BH': 'Bahrain',
  'CH': 'Switzerland', 'IT': 'Italy', 'ES': 'Spain', 'NL': 'Netherlands',
  'SG': 'Singapore', 'JP': 'Japan', 'BR': 'Brazil', 'EG': 'Egypt'
};

// Fallback country detection from browser timezone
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
    if (tz.includes('Calcutta') || tz.includes('Kolkata')) return { countryCode: 'IN', countryName: 'India', city: 'Mumbai' };
    if (tz.includes('Sydney') || tz.includes('Melbourne')) return { countryCode: 'AU', countryName: 'Australia', city: 'Sydney' };
    if (tz.includes('Toronto') || tz.includes('Vancouver')) return { countryCode: 'CA', countryName: 'Canada', city: 'Toronto' };
  } catch(e) {}
  return { countryCode: 'US', countryName: 'Global Explorer', city: 'International' };
};

// Detect Referrer and Traffic Origin
const detectTrafficSource = () => {
  const ref = document.referrer ? document.referrer.toLowerCase() : '';
  const urlParams = new URLSearchParams(window.location.search);
  const utmSource = urlParams.get('utm_source');

  if (utmSource) return utmSource.toUpperCase();
  if (!ref) return 'Direct / Bookmark';
  if (ref.includes('google.')) return 'Google Organic Search';
  if (ref.includes('bing.')) return 'Bing Search';
  if (ref.includes('chatgpt.com') || ref.includes('openai.com')) return 'ChatGPT Search (AI)';
  if (ref.includes('perplexity.ai')) return 'Perplexity AI Search';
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
    return 'Referral';
  }
};

// Detect Device & Browser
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
    const isTracked = sessionStorage.getItem('seenly_visitor_session_v1');
    const sessionId = sessionStorage.getItem('seenly_session_id') || ('sess_' + Math.random().toString(36).substring(2, 11));
    sessionStorage.setItem('seenly_session_id', sessionId);

    // 1. Fetch Geo Location (Timeout 1.5s so site never waits or lags)
    let geo = detectCountryFromTimezone();
    let clientIp = '127.0.0.1';

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1800);
      
      const res = await fetch('https://api.country.is/', { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const data = await res.json();
        if (data && data.country) {
          const code = data.country.toUpperCase();
          geo.countryCode = code;
          geo.countryName = COUNTRY_NAMES[code] || code;
          clientIp = data.ip || 'Masked IP';
        }
      }
    } catch(e) {
      // Fallback gracefully to timezone detection
    }

    const { device, os, browser } = detectDeviceInfo();
    const trafficSource = detectTrafficSource();
    const flag = COUNTRY_FLAGS[geo.countryCode] || '🌍';

    // Mask IP for privacy (e.g., 185.220.***.***)
    const maskedIp = clientIp.includes('.') 
      ? clientIp.split('.').slice(0, 2).join('.') + '.***.***'
      : (clientIp.length > 8 ? clientIp.substring(0, 8) + '...' : 'Protected IP');

    const visitorPayload = {
      session_id: sessionId,
      ip_masked: maskedIp,
      country_code: geo.countryCode,
      country_name: geo.countryName,
      city: geo.city || 'Metropolis',
      flag: flag,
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

    // Save locally in recent logs cache
    try {
      const existing = JSON.parse(localStorage.getItem('seenly_visitor_logs_cache') || '[]');
      const updated = [visitorPayload, ...existing.filter(v => v.session_id !== sessionId)].slice(0, 100);
      localStorage.setItem('seenly_visitor_logs_cache', JSON.stringify(updated));
      
      // Increment all-time counter
      const totalVisits = Number(localStorage.getItem('seenly_total_visit_counter') || 0) + (isTracked ? 0 : 1);
      localStorage.setItem('seenly_total_visit_counter', totalVisits.toString());
    } catch(e) {}

    // 2. Broadcast via Supabase Realtime & Store in Database if table available
    if (!isTracked) {
      sessionStorage.setItem('seenly_visitor_session_v1', 'true');
      
      try {
        await supabase.from('visitor_logs').insert([{
          session_id: sessionId,
          country: geo.countryName,
          country_code: geo.countryCode,
          city: geo.city || '',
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
        // Table might not exist yet, cache handles visualization
      }

      // Broadcast to live admin channels
      try {
        const liveChannel = supabase.channel('analytics_live_stream');
        liveChannel.send({
          type: 'broadcast',
          event: 'new_visitor_arrived',
          payload: visitorPayload
        }).catch(() => {});
      } catch(e) {}
    }

    return visitorPayload;
  } catch(err) {
    console.warn('Visitor tracker notice:', err);
  }
};
