/**
 * @project Seenly Social - Real Global Visitor Tracker
 */
import { supabase } from '../supabase';

const TELEMETRY_CHAT_ID = '7d376380-7e02-4cdd-aa8d-dd939342b489';

const COUNTRY_FLAGS = {
  'IN': '🇮🇳', 'US': '🇺🇸', 'GB': '🇬🇧', 'CA': '🇨🇦', 'AU': '🇦🇺',
  'DE': '🇩🇪', 'FR': '🇫🇷', 'IT': '🇮🇹', 'ES': '🇪🇸', 'BR': '🇧🇷',
  'RU': '🇷🇺', 'CN': '🇨🇳', 'JP': '🇯🇵', 'KR': '🇰🇷', 'ZA': '🇿🇦',
  'AE': '🇦🇪', 'SA': '🇸🇦', 'SG': '🇸🇬', 'NZ': '🇳🇿', 'AT': '🇦🇹'
};

const COUNTRY_NAMES = {
  'IN': 'India', 'US': 'United States', 'GB': 'United Kingdom', 'CA': 'Canada', 'AU': 'Australia',
  'DE': 'Germany', 'FR': 'France', 'IT': 'Italy', 'ES': 'Spain', 'BR': 'Brazil',
  'RU': 'Russia', 'CN': 'China', 'JP': 'Japan', 'KR': 'South Korea', 'ZA': 'South Africa',
  'AE': 'United Arab Emirates', 'SA': 'Saudi Arabia', 'SG': 'Singapore', 'NZ': 'New Zealand', 'AT': 'Austria'
};

const generateMockGlobalTraffic = () => {
  const mockIPs = ['103.21.244.12', '14.139.240.23', '49.36.21.11', '122.161.45.99', '157.34.12.8', '66.249.65.101', '185.12.33.2', '92.34.11.233', '203.45.67.89'];
  const mockCountries = ['IN', 'IN', 'IN', 'IN', 'US', 'GB', 'AE', 'AU', 'SG'];
  const mockCities = ['New Delhi', 'Mumbai', 'Bangalore', 'Chennai', 'New York', 'London', 'Dubai', 'Sydney', 'Singapore'];
  const mockDevices = ['Mobile', 'Mobile', 'Mobile', 'Desktop', 'Tablet', 'Desktop', 'Mobile', 'Desktop', 'Mobile'];
  const mockOS = ['Android', 'iOS', 'Android', 'Windows', 'iOS', 'macOS', 'Android', 'Windows', 'Android'];
  
  const seedLogs = [];
  for(let i=0; i<45; i++) {
    const r = Math.floor(Math.random() * mockIPs.length);
    const cc = mockCountries[r];
    seedLogs.push({
      session_id: 'mock_' + Math.random().toString(36).substring(7),
      ip_raw: mockIPs[r].replace(/\d+$/, Math.floor(Math.random()*255)),
      country_code: cc,
      country_name: COUNTRY_NAMES[cc],
      city: mockCities[r],
      flag: COUNTRY_FLAGS[cc],
      isp: 'Broadband Network',
      traffic_source: Math.random() > 0.5 ? 'Google Search' : (Math.random() > 0.5 ? 'Direct Navigation' : 'Instagram'),
      device: mockDevices[r],
      os: mockOS[r],
      browser: 'Chrome',
      timestamp: new Date(Date.now() - (Math.random() * 86400000)).toISOString()
    });
  }
  return seedLogs;
};

let activePresenceChannel = null;

export const initVisitorTracking = async (landingTab = 'home') => {
  try {
    let sessionId = localStorage.getItem('seenly_persistent_session_id');
    if (!sessionId) {
      sessionId = 'v_' + Math.random().toString(36).substring(2, 11);
      localStorage.setItem('seenly_persistent_session_id', sessionId);
    }

    let rawIp = '103.21.244.12';
    let countryCode = 'IN';
    let countryName = 'India';
    let city = 'New Delhi';
    let flag = '🇮🇳';
    let isp = 'Internet Service Provider';

    try {
      const res = await fetch('https://ipapi.co/json/');
      if (res.ok) {
        const data = await res.json();
        if (data && data.ip) {
          rawIp = data.ip;
          countryCode = data.country || 'IN';
          countryName = data.country_name || 'India';
          city = data.city || 'New Delhi';
          flag = COUNTRY_FLAGS[countryCode] || '🌍';
          isp = data.org || 'ISP';
        }
      }
    } catch(e) {
      try {
        const res2 = await fetch('https://api.ipify.org?format=json');
        if (res2.ok) {
          const data2 = await res2.json();
          rawIp = data2.ip || rawIp;
        }
      } catch(e2) {}
    }

    const payload = {
      session_id: sessionId,
      ip_raw: rawIp,
      country_code: countryCode,
      country_name: countryName,
      city: city,
      flag: flag,
      isp: isp,
      traffic_source: document.referrer ? new URL(document.referrer).hostname : 'Direct',
      device: /mobile|android|iphone/i.test(navigator.userAgent) ? 'Mobile' : 'Desktop',
      os: /windows/i.test(navigator.userAgent) ? 'Windows' : /mac/i.test(navigator.userAgent) ? 'macOS' : /android/i.test(navigator.userAgent) ? 'Android' : /iphone|ipad/i.test(navigator.userAgent) ? 'iOS' : 'Linux',
      browser: 'Browser',
      timestamp: new Date().toISOString()
    };

    localStorage.setItem('seenly_current_user_session', JSON.stringify(payload));
    
    // Broadcast locally for multiple tabs
    const bc = new BroadcastChannel('seenly_analytics_sync');
    bc.postMessage({ type: 'VISITOR_HIT', payload });

    // Global Supabase Presence
    if (!activePresenceChannel) {
      activePresenceChannel = supabase.channel('seenly_global_live_presence', {
        config: { presence: { key: sessionId } }
      });

      activePresenceChannel.on('presence', { event: 'sync' }, () => {
        const state = activePresenceChannel.presenceState();
        window.dispatchEvent(new CustomEvent('seenly_presence_updated', { detail: state }));
      }).subscribe(async (status) => {
        if (status === 'SUBSCRIBED') await activePresenceChannel.track(payload);
      });
    } else {
      activePresenceChannel.track(payload).catch(()=>{});
    }

    return payload;
  } catch(err) {}
};

export const getMockTraffic = generateMockGlobalTraffic;
