/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice The core backend services, algorithms, and databases are proprietary.
 * This client is designed to interface exclusively with the official Seenly infrastructure.
 */

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Image as ImageIcon, Camera } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'https://alok-backend-qyll.onrender.com';

export default function OnboardingSetupModal({ adminData, token, onComplete }) {
  const [username, setUsername] = useState(adminData?.username || '');
  const [name, setName] = useState(adminData?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(adminData?.avatar_url || '');
  const [status, setStatus] = useState({ checking: false, available: null, reason: '' });
  const [isSaving, setIsSaving] = useState(false);
  
  const debounceRef = useRef(null);

  const checkUsernameAvailability = (val) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(clean);
    
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (clean.length < 3) {
      setStatus({ checking: false, available: false, reason: 'Username too short' });
      return;
    }
    
    setStatus({ checking: true, available: null, reason: '' });
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/check-username?username=${encodeURIComponent(clean)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.available) {
          setStatus({ checking: false, available: true, reason: '' });
        } else {
          setStatus({ checking: false, available: false, reason: data.reason === 'invalid_format' ? 'Invalid format' : 'Username is taken' });
        }
      } catch (err) {
        setStatus({ checking: false, available: null, reason: 'Error checking username' });
      }
    }, 500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (status.available === false || username.length < 3) return;
    
    setIsSaving(true);
    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          requires_setup: false,
          username,
          name,
          avatar_url: avatarUrl
        })
      });
      if (res.ok) {
        onComplete();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to update profile');
      }
    } catch (err) {
      alert('Error updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-500 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-900/40 via-transparent to-transparent pointer-events-none"></div>
      
      <div className="relative z-10 w-full max-w-md p-8 animate-in zoom-in-95 duration-700">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white/10 mb-4 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
            <Sparkles size={32} className="text-purple-400" />
          </div>
          <h1 className="text-3xl font-black text-white mb-2">Welcome!</h1>
          <p className="text-gray-400 font-medium text-sm">Let's setup your creator profile before you dive in.</p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1 block">Full Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. John Doe"
              className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-purple-500/50 transition-all font-medium"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1 block">Choose a Username</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">@</span>
              <input 
                type="text" 
                required
                value={username}
                onChange={(e) => checkUsernameAvailability(e.target.value)}
                placeholder="username"
                className={`w-full bg-white/5 border rounded-xl p-4 pl-8 text-white focus:outline-none transition-all font-medium ${
                  status.available === true ? 'border-green-500/50 focus:border-green-400' :
                  status.available === false ? 'border-red-500/50 focus:border-red-400' :
                  'border-white/10 focus:border-purple-500/50'
                }`}
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                {status.checking && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>}
                {!status.checking && status.available === true && <span className="text-green-400">✓</span>}
                {!status.checking && status.available === false && <span className="text-red-400">✗</span>}
              </div>
            </div>
            {status.reason && <p className="text-red-400 text-xs pl-1 font-semibold">{status.reason}</p>}
            {status.available && <p className="text-green-400 text-xs pl-1 font-semibold">Username is available!</p>}
          </div>

          <button 
            type="submit" 
            disabled={isSaving || status.available === false || username.length < 3}
            className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-bold p-4 shadow-lg hover:shadow-violet-600/30 transition-all active:scale-[0.98] disabled:opacity-50 mt-4"
          >
            <div className="absolute inset-0 w-full h-full bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <div className="relative flex items-center justify-center gap-2">
              {isSaving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <span>Complete Profile</span>}
            </div>
          </button>
        </form>
      </div>
    </div>
  );
}
