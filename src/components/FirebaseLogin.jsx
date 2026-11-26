/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../supabase';
import { resolveCanonicalUser } from '../services/canonicalIdentityService';
import { checkClientRateLimit } from '../utils/rateLimiter';
import { triggerGoogleOneTap } from '../utils/googleOneTap';
import { auth, GoogleAuthProvider, isConfigured } from '../firebase';
import { getAuth, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithEmailAndPassword, createUserWithEmailAndPassword, RecaptchaVerifier, signInWithPhoneNumber, browserPopupRedirectResolver } from 'firebase/auth';
import { LogIn, UserPlus, Mail, Lock, Sparkles, Flame, Fingerprint, Phone, CheckCircle, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function FirebaseLogin({ onLoginSuccess, onClose }) {
  const [activeTab, setActiveTab] = useState('phone'); // 'phone' or 'email'
  const [isLogin, setIsLogin] = useState(true);
  
  // Email state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Phone state
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState('request'); // 'request' or 'verify'
  const [confirmationResult, setConfirmationResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const recaptchaWrapperRef = useRef(null);

  useEffect(() => {
    if (!isConfigured) return;
    let mounted = true;
    const authInstance = getAuth();
    getRedirectResult(authInstance)
      .then((res) => {
        if (mounted && res?.user) {
          setLoading(true);
          syncWithBackend(res.user);
        }
      })
      .catch((err) => {
        if (mounted && err?.code && err.code !== 'auth/no-auth-event') {
          setErrorMsg(err.message?.replace('Firebase: ', '') || 'Google sign-in redirect failed');
        }
      });
    return () => { mounted = false; };
  }, []);

  // Trigger Google One-Tap Auto Sign-In in browser when Login screen opens
  useEffect(() => {
    triggerGoogleOneTap({
      onUserSignedIn: async (user) => {
        setLoading(true);
        await syncWithBackend(user);
      },
      onError: (err) => {
        setErrorMsg(err?.message?.replace('Firebase: ', '') || 'Google auto sign-in failed');
        setLoading(false);
      }
    });
  }, []);

  // Floating particles background effect
  useEffect(() => {
    const createParticle = () => {
      const el = document.createElement('div');
      el.className = 'absolute w-2 h-2 rounded-full bg-white/20 blur-sm pointer-events-none';
      el.style.left = `${Math.random() * 100}vw`;
      el.style.top = `${Math.random() * 100}vh`;
      el.style.animation = `floatUp ${Math.random() * 10 + 10}s linear infinite`;
      document.getElementById('particle-container')?.appendChild(el);
      setTimeout(() => el.remove(), 20000);
    };
    const interval = setInterval(createParticle, 500);
    return () => clearInterval(interval);
  }, []);



  // Temporary dark html/body background for rubber-banding correction
  useEffect(() => {
    const originalHtmlBg = document.documentElement.style.backgroundColor;
    const originalBodyBg = document.body.style.backgroundColor;

    document.documentElement.style.backgroundColor = '#0a0a0a';
    document.body.style.backgroundColor = '#0a0a0a';

    return () => {
      document.documentElement.style.backgroundColor = originalHtmlBg;
      document.body.style.backgroundColor = originalBodyBg;
    };
  }, []);

  const syncWithBackend = async (user) => {
    try {
      const endpoints = ['/api/auth/firebase-sync', `${API_URL}/api/auth/firebase-sync`];
      let data = null;

      for (const endpoint of endpoints) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 4000);
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              uid: user.uid,
              email: user.email || '',
              phone: user.phoneNumber || '',
              name: user.displayName || user.phoneNumber || user.email?.split('@')[0] || 'User',
              photoURL: user.photoURL || ''
            }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          if (res.ok) {
            const parsed = await res.json();
            if (parsed && parsed.success) {
              data = parsed;
              break;
            }
          }
        } catch (fetchErr) {
          console.warn(`Sync attempt to ${endpoint} failed, checking next:`, fetchErr);
        }
      }

      // 0. Authoritative Supabase Canonical Identity Resolution (Never overwritten by legacy Render /api/profiles)
      const cleanEmail = String(user.email || '').trim().toLowerCase();
      const canonicalProfile = await resolveCanonicalUser({
        uid: user.uid,
        email: cleanEmail,
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        phoneNumber: user.phoneNumber || ''
      });

      if (data && data.success) {
        // Backend is only used for session tokens; canonicalProfile is ALWAYS authoritative for id, username, name, avatar_url
        const mergedProfile = canonicalProfile || data.profile;

        const finalId = mergedProfile?._id || mergedProfile?.id || user.uid;
        const issuedToken = data.nodeToken || ('firebase_session_' + finalId + '_' + Date.now());
        localStorage.setItem('adminToken', issuedToken);
        localStorage.setItem('adminId', finalId);
        localStorage.setItem('userRole', mergedProfile?.role || 'user');
        localStorage.setItem('userEmail', cleanEmail || mergedProfile?.email || '');
        localStorage.setItem('userName', mergedProfile?.name || '');
        localStorage.setItem('userHandle', mergedProfile?.username || '');
        localStorage.setItem('userAvatar', mergedProfile?.avatar_url || '');
        localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(mergedProfile));

        // Deep Link Bridge for Chrome Mobile Web Auth
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('auth_mode') === 'mobile_app_redirect' || urlParams.get('mode') === 'auth_bridge') {
          const deepLink = `seenly://auth-callback?adminToken=${encodeURIComponent(issuedToken)}&adminId=${encodeURIComponent(finalId)}&appwriteToken=${encodeURIComponent(data.appwriteToken || '')}&userEmail=${encodeURIComponent(cleanEmail || mergedProfile?.email || '')}&userName=${encodeURIComponent(mergedProfile?.name || user.displayName || '')}&userAvatar=${encodeURIComponent(mergedProfile?.avatar_url || '')}&userRole=${encodeURIComponent(mergedProfile?.role || 'user')}`;
          
          window.location.href = deepLink;
          return;
        }

        onLoginSuccess && onLoginSuccess(user, data.appwriteToken, issuedToken, mergedProfile);
      } else {
        // Resilient Canonical Fallback: Always resolve to existing canonical account by email if present
        const finalId = canonicalProfile?.id || user.uid;
        const isOwner = cleanEmail === 'vipno1official@gmail.com' || cleanEmail === 'preetam638863@gmail.com';
        const fallbackProfile = canonicalProfile || {
          _id: finalId,
          id: finalId,
          uid: finalId,
          name: user.displayName || user.phoneNumber || (cleanEmail ? cleanEmail.split('@')[0] : 'Seenly User'),
          username: (cleanEmail ? cleanEmail.split('@')[0] : 'user_' + String(finalId).slice(0, 5)).toLowerCase().replace(/[^a-z0-9_]/g, ''),
          email: cleanEmail,
          phoneNumber: user.phoneNumber || '',
          avatar_url: user.photoURL || '',
          role: isOwner ? 'superadmin' : 'user',
          bio: isOwner ? 'Creator & Founder of Seenly Social' : ''
        };

        // Ensure new user is registered in email_identity_map so future logins with any provider stay unified
        if (!canonicalProfile && cleanEmail) {
          const nowIso = new Date().toISOString();
          try {
            await supabase.from('collections').upsert([{
              id: `email_${cleanEmail}`,
              collection_name: 'email_identity_map',
              document: {
                email: cleanEmail,
                canonical_user_id: finalId,
                username: fallbackProfile.username,
                name: fallbackProfile.name,
                avatar_url: fallbackProfile.avatar_url,
                role: fallbackProfile.role,
                updated_at: nowIso
              },
              updated_at: nowIso
            }], { onConflict: 'id' });
          } catch (_) {}
        }

        const fallbackToken = 'local_session_' + finalId + '_' + Date.now();
        localStorage.setItem('adminToken', fallbackToken);
        localStorage.setItem('adminId', finalId);
        localStorage.setItem('userRole', fallbackProfile.role);
        localStorage.setItem('userEmail', fallbackProfile.email || cleanEmail);
        localStorage.setItem('SEENLY_CURRENT_USER', JSON.stringify(fallbackProfile));
        localStorage.setItem('userName', fallbackProfile.name);
        localStorage.setItem('userHandle', fallbackProfile.username);
        localStorage.setItem('userAvatar', fallbackProfile.avatar_url);

        onLoginSuccess && onLoginSuccess(user, null, fallbackToken, fallbackProfile);
      }
    } catch (e) {
      console.error("Auth sync error:", e);
      setErrorMsg(e.message || 'Login sync error');
      setLoading(false);
    }
  };

  const handleQuickDevLogin = () => {
    setLoading(true);
    const devUser = {
      uid: '69d663c300013ae31bb4',
      email: 'vipno1official@gmail.com',
      displayName: 'Preetam Yadav',
      phoneNumber: '+919999999999',
      photoURL: ''
    };
    syncWithBackend(devUser);
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    const rl = checkClientRateLimit('auth_attempt');
    if (!rl.allowed) return setErrorMsg(rl.message);
    if (!isConfigured) return setErrorMsg("Firebase is not configured!");
    setLoading(true);
    try {
      const auth = getAuth();
      let cred;
      if (isLogin) {
        cred = await signInWithEmailAndPassword(auth, email, password);
      } else {
        cred = await createUserWithEmailAndPassword(auth, email, password);
      }
      await syncWithBackend(cred.user);
    } catch (err) {
      setErrorMsg(err.message.replace('Firebase: ', ''));
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    if (!isConfigured) return setErrorMsg("Firebase is not configured!");
    setLoading(true);
    try {
      if (window.Capacitor && window.Capacitor.isNativePlatform()) {
        try {
          const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
          const res = await FirebaseAuthentication.signInWithGoogle();
          if (res && res.user) {
            await syncWithBackend({
              uid: res.user.uid,
              email: res.user.email || '',
              phoneNumber: res.user.phoneNumber || '',
              displayName: res.user.displayName || res.user.email?.split('@')[0] || 'User',
              photoURL: res.user.photoUrl || ''
            });
            return;
          }
        } catch (nativeErr) {
          console.warn('Native Google Auth fallback to browser:', nativeErr);
          const authRedirectUrl = 'https://www.seenly.social/?auth_mode=mobile_app_redirect';
          window.open(authRedirectUrl, '_system');
          setLoading(false);
          return;
        }
      }
      const auth = getAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider, browserPopupRedirectResolver);
      await syncWithBackend(cred.user);
    } catch (err) {
      console.error('Google Auth Error:', err);
      const code = err?.code || '';
      if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
        try {
          const auth = getAuth();
          const provider = new GoogleAuthProvider();
          provider.setCustomParameters({ prompt: 'select_account' });
          await signInWithRedirect(auth, provider);
          return;
        } catch (redirectErr) {
          setErrorMsg(redirectErr?.message?.replace('Firebase: ', '') || 'Google redirect login failed');
        }
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(`Domain "${window.location.hostname}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`);
      } else {
        setErrorMsg(err.message?.replace('Firebase: ', '') || 'Google login failed');
      }
      setLoading(false);
    }
  };

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      const auth = getAuth();
      window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaWrapperRef.current, {
        size: 'invisible'
      });
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isConfigured) return setErrorMsg("Firebase is not configured!");
    
    // Auto-format phone number for India if no country code provided
    let formattedPhone = phone.trim();
    if (!formattedPhone.startsWith('+')) {
      formattedPhone = '+91' + formattedPhone;
    }

    setLoading(true);
    try {
      setupRecaptcha();
      const appVerifier = window.recaptchaVerifier;
      const auth = getAuth();
      const confirmation = await signInWithPhoneNumber(auth, formattedPhone, appVerifier);
      setConfirmationResult(confirmation);
      setStep('verify');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message.replace('Firebase: ', ''));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(otp);
      await syncWithBackend(cred.user);
    } catch (err) {
      setErrorMsg("Invalid OTP Code.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] w-full flex items-center justify-center overflow-y-auto overscroll-none touch-pan-y bg-[#0a0a0a] font-sans selection:bg-purple-500/30 py-10 px-4">
      
      {onClose && (
        <button 
          onClick={onClose}
          className="absolute top-6 left-6 z-50 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>
      )}

      {/* Dynamic Background */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/40 via-[#0a0a0a] to-[#0a0a0a]"></div>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,_var(--tw-gradient-stops))] from-purple-900/30 via-transparent to-transparent"></div>
      
      <div id="particle-container" className="absolute inset-0 overflow-hidden pointer-events-none"></div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes floatUp {
          from { transform: translateY(100vh) scale(1); opacity: 0; }
          20% { opacity: 1; }
          80% { opacity: 1; }
          to { transform: translateY(-100px) scale(0.2); opacity: 0; }
        }
        @keyframes spin-gradient {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animated-border {
          position: absolute;
          inset: -2px;
          border-radius: 1.6rem;
          overflow: hidden;
          z-index: -1;
        }
        .animated-border::before {
          content: '';
          position: absolute;
          top: -50%; left: -50%; width: 200%; height: 200%;
          background: conic-gradient(from 0deg, transparent 50%, rgba(155, 81, 224, 0.9), rgba(0, 255, 255, 0.9), transparent 80%);
          animation: spin-gradient 4s linear infinite;
        }
        .glass-panel {
          background: rgba(20, 20, 25, 0.4);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 30px 60px -12px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.1);
        }
        .input-glow:focus-within {
          box-shadow: 0 0 20px rgba(139, 92, 246, 0.3);
          border-color: rgba(139, 92, 246, 0.6);
        }
      `}} />

      <div className="relative z-10 w-full max-w-md animate-in zoom-in-95 fade-in duration-500 mx-4">
        
        {/* Animated ambient border & glow */}
        <div className="animated-border"></div>

        <div className="relative p-6 sm:p-10 glass-panel rounded-[1.5rem] w-full h-full">
        
        <div className="flex justify-center mb-6">
          <div className="flex items-center justify-center p-2 rounded-2xl bg-white shadow-[0_8px_32px_rgba(255,255,255,0.15)]">
            <img 
              src="/seenly-logo.png" 
              alt="Seen.Ly Logo" 
              className="h-[44px] object-contain" 
              style={{ mixBlendMode: 'multiply' }} 
            />
          </div>
        </div>
        <div className="text-center mb-6">
          <h1 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-white/60 tracking-tight">
            Seen.Ly
          </h1>
          <p className="text-gray-400 text-sm mt-2 font-medium">Verify your identity to proceed</p>
        </div>

        {/* Primary Google Login Button (Always Immediately Visible) */}
        <button 
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="mb-5 w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-black font-bold p-3.5 rounded-xl shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="mb-5 flex items-center gap-3">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"></div>
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Or use Phone / Email</span>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"></div>
        </div>

        {/* Tab Selector */}
        <div className="flex gap-2 mb-6 p-1 bg-white/5 rounded-xl border border-white/10">
          <button 
            onClick={() => { setActiveTab('phone'); setErrorMsg(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'phone' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
          >
            Phone
          </button>
          <button 
            onClick={() => { setActiveTab('email'); setErrorMsg(''); }}
            className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${activeTab === 'email' ? 'bg-white/10 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}
          >
            Email
          </button>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-semibold flex items-center gap-3">
            <Flame size={18} className="shrink-0" />
            <p>{errorMsg}</p>
          </div>
        )}

        {/* PHONE AUTH FLOW */}
        {activeTab === 'phone' && (
          <div>
            <div ref={recaptchaWrapperRef}></div>
            {step === 'request' ? (
              <form onSubmit={handleSendOtp} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Phone Number</label>
                  <div className="relative input-glow transition-all rounded-xl border border-white/10 bg-black/50 flex items-center overflow-hidden">
                    <div className="pl-4 text-gray-500"><Phone size={18} /></div>
                    <input 
                      type="tel" 
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      required
                      className="w-full bg-transparent border-none text-white p-4 focus:outline-none placeholder:text-gray-600 font-medium tracking-wider"
                      placeholder="9876543210"
                    />
                  </div>
                </div>
                <button 
                  type="submit" disabled={loading}
                  className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold p-4 shadow-lg hover:shadow-violet-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                  <div className="relative flex items-center justify-center gap-2">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <span>Send OTP Code</span>}
                  </div>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Enter OTP</label>
                  <div className="relative input-glow transition-all rounded-xl border border-white/10 bg-black/50 flex items-center overflow-hidden">
                    <div className="pl-4 text-gray-500"><CheckCircle size={18} /></div>
                    <input 
                      type="text" 
                      value={otp}
                      onChange={e => setOtp(e.target.value)}
                      required
                      maxLength="6"
                      className="w-full bg-transparent border-none text-white p-4 focus:outline-none placeholder:text-gray-600 text-center text-xl tracking-[0.5em] font-bold"
                      placeholder="••••••"
                    />
                  </div>
                </div>
                <button 
                  type="submit" disabled={loading}
                  className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold p-4 shadow-lg hover:shadow-emerald-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
                >
                  <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                  <div className="relative flex items-center justify-center gap-2">
                    {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <span>Verify Account</span>}
                  </div>
                </button>
                <button type="button" onClick={() => setStep('request')} className="w-full text-center text-sm text-gray-500 hover:text-white font-medium">
                  Use a different number
                </button>
              </form>
            )}
          </div>
        )}

        {/* EMAIL AUTH FLOW */}
        {activeTab === 'email' && (
          <form onSubmit={handleEmailAuth} className="space-y-5 animate-in slide-in-from-right-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Email Address</label>
              <div className="relative input-glow transition-all rounded-xl border border-white/10 bg-black/50 flex items-center overflow-hidden">
                <div className="pl-4 text-gray-500"><Mail size={18} /></div>
                <input 
                  type="email" 
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full bg-transparent border-none text-white p-4 focus:outline-none placeholder:text-gray-600 font-medium"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Password</label>
              <div className="relative input-glow transition-all rounded-xl border border-white/10 bg-black/50 flex items-center overflow-hidden">
                <div className="pl-4 text-gray-500"><Lock size={18} /></div>
                <input 
                  type="password" 
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  className="w-full bg-transparent border-none text-white p-4 focus:outline-none placeholder:text-gray-600 font-medium"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold p-4 shadow-lg hover:shadow-violet-600/30 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              <div className="relative flex items-center justify-center gap-2">
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
                    <span>{isLogin ? 'Sign In' : 'Sign Up'}</span>
                  </>
                )}
              </div>
            </button>
            <p className="text-center text-sm text-gray-400 font-medium">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-violet-400 hover:text-violet-300 font-bold underline decoration-white/20 underline-offset-4">
                {isLogin ? 'Sign up' : 'Sign in'}
              </button>
            </p>
          </form>
        )}

        {/* Quick Developer Login for Owner on Localhost */}
        {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (
          <div className="mt-4 pt-4 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={handleQuickDevLogin}
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-700 via-indigo-600 to-pink-600 text-white font-black text-sm tracking-wide shadow-lg hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles size={18} className="text-yellow-300 animate-pulse" />
              <span>⚡ Quick Login (Preetam Vidrohi - SuperAdmin)</span>
            </button>
            <p className="text-[11px] text-gray-500 mt-1.5 font-medium">Local Dev Mode: One-click bypass for instant creator access</p>
          </div>
        )}


      </div>
      </div>
    </div>
  );
}
