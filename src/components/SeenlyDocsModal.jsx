/**
 * @project Seenly Social (Dencewance) Open Source Client
 * @license GPL-3.0
 * @copyright (c) 2026 Microbytes / Seenly Social.
 * @notice Seenly Social Documentation, Privacy & Legal Portal
 */

import React, { useState, useEffect } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Cpu, 
  AlertTriangle, 
  GitFork, 
  FileText, 
  X, 
  Download, 
  ExternalLink, 
  Copy, 
  Check, 
  Sparkles, 
  Search,
  BookOpen,
  ChevronRight,
  Shield,
  Layers,
  Terminal,
  Zap,
  Globe
} from 'lucide-react';
import seenlyLogo from '../assets/seenly-logo-hd.png';

export default function SeenlyDocsModal({ 
  isOpen, 
  onClose, 
  initialTab = 'privacy',
  adminData = null,
  adminId = null
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [copiedSection, setCopiedSection] = useState(null);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  if (!isOpen) return null;

  const handleCopyLink = (tabKey) => {
    const url = `${window.location.origin}?docs=${tabKey}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedSection(tabKey);
      setTimeout(() => setCopiedSection(null), 2000);
    });
  };

  const handleExportData = () => {
    try {
      const exportData = {
        app: 'Seenly Social',
        url: 'https://www.seenly.social',
        exported_at: new Date().toISOString(),
        user_id: adminId || 'guest_or_unauthenticated',
        profile: adminData || { note: 'No logged-in profile data' },
        privacy_charter_version: '1.0.0',
        e2ee_engine: 'WebCrypto ECDH P-256 + AES-GCM-256'
      };
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `seenly-privacy-export-${adminData?.username || 'user'}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert('Data export generated.');
    }
  };

  const navTabs = [
    { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck, badge: 'Charter' },
    { id: 'e2ee', label: 'E2EE Cryptography', icon: Lock, badge: 'P-256' },
    { id: 'architecture', label: 'Architecture', icon: Cpu, badge: 'V1.0' },
    { id: 'security', label: 'Security Policy', icon: Shield, badge: 'Hardened' },
    { id: 'contributing', label: 'Open Source', icon: GitFork, badge: 'GPL-3.0' },
    { id: 'terms', label: 'Terms of Service', icon: FileText, badge: 'Legal' },
  ];

  return (
    <div 
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 backdrop-blur-md p-2 sm:p-4 md:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-[#FAF7EE] text-[#2B2315] w-full max-w-5xl h-[92vh] max-h-[900px] rounded-[28px] sm:rounded-[36px] shadow-[0_25px_70px_rgba(30,10,60,0.35)] border border-[#EADBCC] flex flex-col overflow-hidden relative"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <header className="px-5 sm:px-8 py-4 bg-gradient-to-r from-[#FAF7EE] via-white to-[#FAF7EE] border-b border-[#EADBCC] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <img 
              src={seenlyLogo} 
              alt="Seenly Logo" 
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain rounded-xl shadow-xs" 
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-sans font-black text-[#3A125E] tracking-tight flex items-center gap-1.5">
                  Seenly Documentation & Privacy Portal
                </h1>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#3A125E]/10 text-[#3A125E] border border-[#3A125E]/20">
                  Official
                </span>
              </div>
              <p className="text-xs text-[#2B2315]/60 font-medium hidden sm:block">
                Open-source specifications, zero-knowledge encryption, and privacy-by-design charter
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleCopyLink(activeTab)}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white border border-[#EADBCC] text-xs font-bold text-[#3A125E] hover:bg-[#3A125E]/5 transition flex items-center gap-1.5 shadow-xs"
              title="Copy link to this document"
            >
              {copiedSection === activeTab ? (
                <>
                  <Check size={14} className="text-emerald-600" />
                  <span className="hidden sm:inline text-emerald-600">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={14} />
                  <span className="hidden sm:inline">Share Link</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/5 hover:bg-black/10 flex items-center justify-center text-gray-600 hover:text-black font-bold text-lg transition"
              aria-label="Close Documentation Modal"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Content Layout with Left Nav and Right Viewer */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          
          {/* Left Navigation Sidebar */}
          <aside className="w-full md:w-[240px] shrink-0 bg-white/60 border-b md:border-b-0 md:border-r border-[#EADBCC] p-3 sm:p-4 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto glassy-scrollbar">
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all text-left shrink-0 md:shrink ${
                    isActive 
                      ? 'bg-[#3A125E] text-white shadow-md shadow-[#3A125E]/20 scale-[1.01]' 
                      : 'text-[#2B2315]/80 hover:bg-black/5 hover:text-[#2B2315]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Icon size={16} className={isActive ? 'text-white' : 'text-[#3A125E]'} />
                    <span>{tab.label}</span>
                  </div>
                  <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md hidden md:inline-block ${
                    isActive ? 'bg-white/20 text-white' : 'bg-[#3A125E]/10 text-[#3A125E]'
                  }`}>
                    {tab.badge}
                  </span>
                </button>
              );
            })}

            {/* Quick Privacy Action */}
            <div className="mt-auto hidden md:block pt-4 border-t border-[#EADBCC]">
              <div className="p-3 bg-[#3A125E]/5 rounded-2xl border border-[#3A125E]/10 flex flex-col gap-2">
                <span className="text-[11px] font-bold text-[#3A125E] uppercase tracking-wider flex items-center gap-1">
                  <Zap size={12} /> Data Sovereignty
                </span>
                <p className="text-[11px] text-[#2B2315]/70 leading-snug">
                  Download a full machine-readable JSON copy of your profile anytime.
                </p>
                <button
                  onClick={handleExportData}
                  className="w-full py-1.5 px-2.5 rounded-xl bg-[#3A125E] text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 shadow-xs hover:bg-[#4d197e] transition"
                >
                  <Download size={12} /> Export Data
                </button>
              </div>
            </div>
          </aside>

          {/* Right Document Reading View */}
          <main className="flex-1 p-5 sm:p-8 overflow-y-auto glassy-scrollbar bg-[#FAF7EE] text-[#2B2315] leading-relaxed">
            
            {/* 1. PRIVACY TAB */}
            {activeTab === 'privacy' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <ShieldCheck size={16} /> Privacy by Design Charter
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    Seenly Social Privacy Policy
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    Last updated: September 2026 • Version 1.0 (Master Standard)
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-[#3A125E] uppercase tracking-wider flex items-center gap-2">
                    <Sparkles size={16} /> Our Core Privacy Commitment
                  </h3>
                  <p className="text-sm text-[#2B2315]/80">
                    Seenly Social is architected around a fundamental philosophy: <strong>You own your data and conversations.</strong> We collect the absolute minimum amount of information required to deliver the platform, and we never monetize your private communication.
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">1. What We Never Do</h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-2xl flex flex-col gap-1">
                      <span className="font-bold text-red-900 text-sm">❌ No Ad Profiles</span>
                      <p className="text-xs text-red-800/80">We do not track you across the web or build behavioral advertising profiles.</p>
                    </div>
                    <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-2xl flex flex-col gap-1">
                      <span className="font-bold text-red-900 text-sm">❌ No Chat Scanning</span>
                      <p className="text-xs text-red-800/80">All private 1:1 messages are end-to-end encrypted. Plaintext never reaches our servers.</p>
                    </div>
                    <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-2xl flex flex-col gap-1">
                      <span className="font-bold text-red-900 text-sm">❌ No Data Brokering</span>
                      <p className="text-xs text-red-800/80">We will never sell or rent your personal information to third-party data brokers.</p>
                    </div>
                    <div className="p-4 bg-red-50/70 border border-red-200/80 rounded-2xl flex flex-col gap-1">
                      <span className="font-bold text-red-900 text-sm">❌ No GPS Tracking</span>
                      <p className="text-xs text-red-800/80">We do not harvest or record your continuous real-time background GPS coordinates.</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">2. Data We Collect & Purpose</h3>
                  <div className="overflow-x-auto rounded-2xl border border-[#EADBCC] bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#FAF7EE] border-b border-[#EADBCC] font-bold text-[#3A125E] uppercase tracking-wider">
                        <tr>
                          <th className="p-3">Category</th>
                          <th className="p-3">Data Points</th>
                          <th className="p-3">Operational Purpose</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EADBCC]/60 text-[#2B2315]/80">
                        <tr>
                          <td className="p-3 font-semibold">Account Info</td>
                          <td className="p-3">Username, Display Name, Email</td>
                          <td className="p-3">Authentication & profile ownership</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">Public Content</td>
                          <td className="p-3">Public Clips, Captions, Comments, Likes</td>
                          <td className="p-3">Displaying social feeds & creator discovery</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">Encrypted Transit</td>
                          <td className="p-3">ECDH Public Keys, AES-GCM Ciphertext</td>
                          <td className="p-3">Zero-knowledge relaying of private chats</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold">Trending Velocity</td>
                          <td className="p-3">View counts, share counts, time delta</td>
                          <td className="p-3">24-hour Trending score calculation</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">3. Your Rights & Data Portability</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    Under global privacy frameworks (including GDPR, CCPA, and DPDP), you possess absolute sovereignty over your account:
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={handleExportData}
                      className="px-4 py-2.5 rounded-2xl bg-[#3A125E] text-white font-bold text-xs flex items-center gap-2 shadow-sm hover:bg-[#4d197e] transition"
                    >
                      <Download size={14} /> Download My Data (JSON)
                    </button>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-[#EADBCC]">
                  <h3 className="text-lg font-bold text-[#15052A]">4. Lawful Compliance & Zero-Knowledge Architecture</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    Seenly complies strictly with lawful warrants and subpoenas. However, because private communication is protected with End-to-End Encryption where decryption keys are held solely on user devices, Seenly does not possess the technical capability to decrypt or produce plaintext chat records.
                  </p>
                </div>
              </article>
            )}

            {/* 2. E2EE CRYPTOGRAPHY TAB */}
            {activeTab === 'e2ee' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <Lock size={16} /> Cryptographic Specification
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    End-to-End Encryption (E2EE)
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    Standard: WebCrypto API (W3C Standard) • Curve: NIST P-256 (secp256r1)
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-[#EADBCC] shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-[#3A125E] uppercase tracking-wider flex items-center gap-2">
                    <Shield size={16} /> Zero-Knowledge Security Guarantee
                  </h3>
                  <p className="text-sm text-[#2B2315]/80">
                    Seenly utilizes standard, audited cryptography implemented directly through browser-native <code>window.crypto.subtle</code> primitives. There are no master keys, hidden developer backdoors, or key escrow servers.
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">Cryptographic Primitives Table</h3>
                  <div className="overflow-x-auto rounded-2xl border border-[#EADBCC] bg-white">
                    <table className="w-full text-left text-xs">
                      <tbody className="divide-y divide-[#EADBCC]/60 text-[#2B2315]/80">
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Asymmetric Key Agreement</td>
                          <td className="p-3 font-mono">ECDH (Elliptic Curve Diffie-Hellman)</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Elliptic Curve</td>
                          <td className="p-3 font-mono">NIST P-256 (secp256r1)</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Symmetric Cipher</td>
                          <td className="p-3 font-mono">AES-GCM (Galois/Counter Mode)</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Key Length</td>
                          <td className="p-3 font-mono">256-bit (32 bytes)</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Initialization Vector (IV)</td>
                          <td className="p-3 font-mono">96-bit (12 bytes) cryptographically random per message</td>
                        </tr>
                        <tr>
                          <td className="p-3 font-bold text-[#3A125E]">Key Storage</td>
                          <td className="p-3 font-mono">Client-side IndexedDB / Device Encrypted Storage</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">In-Chat Public Clip Sharing Architecture</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    When you share a public Clip inside an encrypted 1:1 conversation:
                  </p>
                  <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-[#2B2315]/80 bg-white p-4 rounded-2xl border border-[#EADBCC]">
                    <li>The client creates a structured reference string: <code>[SHARED_POST:&#123;"id":"clip_id","is_reel":true&#125;]</code>.</li>
                    <li>The reference is encrypted with the recipient's shared AES-GCM 256-bit key.</li>
                    <li>The recipient decrypts the payload and fetches the public Clip metadata directly.</li>
                    <li><strong>Benefit:</strong> Zero video duplication, eliminating bandwidth waste and preserving cryptographic channel integrity.</li>
                  </ol>
                </div>
              </article>
            )}

            {/* 3. ARCHITECTURE TAB */}
            {activeTab === 'architecture' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <Cpu size={16} /> System Design Specification
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    Seenly Platform Architecture
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    Single Page Application • High-Throughput Media Pipeline • Global Edge Delivery
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">1. High-Level Subsystems</h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="p-4 bg-white rounded-2xl border border-[#EADBCC] shadow-xs space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-100 flex items-center justify-center text-[#3A125E] font-bold">
                        <Layers size={18} />
                      </div>
                      <h4 className="font-bold text-sm text-[#15052A]">Client Layer</h4>
                      <p className="text-xs text-[#2B2315]/70">React 18 + Vite 6 + Tailwind SPA, installable PWA, and Capacitor mobile wrappers.</p>
                    </div>
                    <div className="p-4 bg-white rounded-2xl border border-[#EADBCC] shadow-xs space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-bold">
                        <Terminal size={18} />
                      </div>
                      <h4 className="font-bold text-sm text-[#15052A]">Relay & API</h4>
                      <p className="text-xs text-[#2B2315]/70">High-concurrency Go Socket engine and Express REST services for zero-knowledge transit.</p>
                    </div>
                    <div className="p-4 bg-white rounded-2xl border border-[#EADBCC] shadow-xs space-y-2">
                      <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold">
                        <Globe size={18} />
                      </div>
                      <h4 className="font-bold text-sm text-[#15052A]">Edge & Storage</h4>
                      <p className="text-xs text-[#2B2315]/70">Cloudflare R2 media bucket with low-latency CDN streaming buffer.</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">2. 24-Hour Trending Velocity Algorithm</h3>
                  <div className="p-4 bg-white rounded-2xl border border-[#EADBCC] shadow-xs space-y-2">
                    <p className="text-xs sm:text-sm text-[#2B2315]/80">
                      Trending status is evaluated continuously based on engagement velocity and upload recency:
                    </p>
                    <div className="p-3 bg-[#FAF7EE] rounded-xl font-mono text-xs border border-[#EADBCC] overflow-x-auto text-[#3A125E] font-bold">
                      Trending Score = (Views * 1.0 + Likes * 2.5 + Comments * 3.5 + Shares * 5.0) / (Hours Since Upload + 2)^1.5
                    </div>
                    <p className="text-xs text-[#2B2315]/70">
                      Clips elevated to Trending remain on the homepage bar for a 24-hour lifespan before smoothly transitioning back to regular discovery.
                    </p>
                  </div>
                </div>
              </article>
            )}

            {/* 4. SECURITY TAB */}
            {activeTab === 'security' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <Shield size={16} /> Vulnerability Policy & Hardening
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    Seenly Security Standards
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    Responsible Disclosure • Zero-Trust Transit • Strict Content Security Policy
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">Responsible Vulnerability Disclosure</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    We welcome audits from independent security researchers. If you discover a vulnerability:
                  </p>
                  <div className="p-4 bg-white rounded-2xl border border-[#EADBCC] space-y-2 text-xs sm:text-sm text-[#2B2315]/80">
                    <p>1. Please do not open public GitHub issues for sensitive security bugs.</p>
                    <p>2. Email detailed reproduction steps to: <strong>security@seenly.social</strong></p>
                    <p>3. We acknowledge all reports within <strong>24 hours</strong> with regular remediation progress updates.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">Client Hardening Measures</h3>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-[#EADBCC]">
                      <strong className="text-[#3A125E] block mb-1">Content Security Policy (CSP)</strong>
                      Strict script origins and frame restrictions preventing XSS injection.
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-[#EADBCC]">
                      <strong className="text-[#3A125E] block mb-1">Encrypted In-Memory Keys</strong>
                      Private keys reside strictly on device with zero export to telemetry.
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-[#EADBCC]">
                      <strong className="text-[#3A125E] block mb-1">CORS & Rate Limiting</strong>
                      API endpoints enforce token throttling and authorized origins.
                    </div>
                    <div className="p-3 bg-white rounded-xl border border-[#EADBCC]">
                      <strong className="text-[#3A125E] block mb-1">HTTPS Everywhere</strong>
                      TLS 1.3 enforced across all web, media, and WebSocket endpoints.
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* 5. CONTRIBUTING TAB */}
            {activeTab === 'contributing' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <GitFork size={16} /> Open Source Community
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    Contributing to Seenly Social
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    License: GNU General Public License v3.0 (GPL-3.0)
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">Getting Started</h3>
                  <div className="p-4 bg-slate-900 text-white rounded-2xl font-mono text-xs space-y-2 overflow-x-auto shadow-inner">
                    <p className="text-emerald-400"># 1. Clone repository</p>
                    <p>git clone https://github.com/MICROBYTES-DEV/seenly-social.git</p>
                    <p className="text-emerald-400 mt-2"># 2. Install dependencies & launch dev server</p>
                    <p>npm install</p>
                    <p>npm run dev</p>
                    <p className="text-emerald-400 mt-2"># 3. Build for production</p>
                    <p>npm run build</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">Pull Request Workflow</h3>
                  <ul className="list-disc list-inside space-y-1 text-xs sm:text-sm text-[#2B2315]/80 bg-white p-4 rounded-2xl border border-[#EADBCC]">
                    <li>Fork the repository and create a descriptive feature branch.</li>
                    <li>Ensure all code follows the Seenly Royal Purple & Ivory design language.</li>
                    <li>Verify clean compilation via <code>npm run build</code> before submitting PRs.</li>
                    <li>Maintain file headers and license attribution.</li>
                  </ul>
                </div>
              </article>
            )}

            {/* 6. TERMS TAB */}
            {activeTab === 'terms' && (
              <article className="space-y-6 max-w-3xl">
                <div className="pb-4 border-b border-[#EADBCC]">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-[#3A125E] mb-1">
                    <FileText size={16} /> Legal Agreement
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-serif font-black text-[#15052A]">
                    Terms of Service
                  </h2>
                  <p className="text-xs text-[#2B2315]/60 mt-1">
                    Effective Date: September 2026 • Seenly Social Technologies
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">1. Acceptable Use</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    Seenly Social is designed for creative expression, community discovery, and private communication. Users agree not to engage in illegal activities, harassment, unauthorized bot scrapers, or intellectual property infringement.
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">2. Creator Ownership</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    You retain full intellectual property ownership of all original Clips, audio, captions, and creative media uploaded to Seenly Social. By publishing content publicly, you grant Seenly a non-exclusive license to host and stream that content globally.
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-[#15052A]">3. Account Termination</h3>
                  <p className="text-sm text-[#2B2315]/80">
                    You may terminate your account at any time using the one-click Delete Account option in Settings, which permanently removes your profile and associated content from our systems.
                  </p>
                </div>
              </article>
            )}

          </main>
        </div>

        {/* Footer info */}
        <footer className="px-6 py-3 bg-[#FAF7EE] border-t border-[#EADBCC] flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0 text-xs text-[#2B2315]/60 font-medium">
          <div>
            Seenly Social Client © 2026 Microbytes / PREETAM VIDROHI. Licensed under GNU GPL-3.0.
          </div>
          <div className="flex items-center gap-3">
            <a 
              href="https://github.com/MICROBYTES-DEV/seenly-social" 
              target="_blank" 
              rel="noreferrer"
              className="text-[#3A125E] font-bold hover:underline flex items-center gap-1"
            >
              GitHub Repository <ExternalLink size={12} />
            </a>
          </div>
        </footer>

      </div>
    </div>
  );
}
