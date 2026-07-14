import React, { useState, useEffect } from 'react';
import { Download, Zap, ShieldCheck, Smartphone, Monitor, Clock, FileDown, TrendingUp, Sparkles } from 'lucide-react';
import { storage, databases, Query, BUCKET_ID, DB_ID, COLLECTION_ID } from '../appwrite';

export default function Home() {
  const [latestRelease, setLatestRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    fetchLatestRelease();
  }, []);

  const fetchLatestRelease = async () => {
    try {
      const res = await databases.listDocuments(DB_ID, COLLECTION_ID, [
        Query.orderDesc('$createdAt'),
        Query.limit(1),
      ]);
      if (res.documents.length > 0) {
        setLatestRelease(res.documents[0]);
      }
    } catch (err) {
      console.log('No releases found yet or collection not set up:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!latestRelease || isDownloading) return;
    
    setIsDownloading(true);
    try {
      // Trigger download
      const url = storage.getFileDownload(BUCKET_ID, latestRelease.fileId);
      window.open(url, '_blank');

      // Optimistically update UI
      setLatestRelease(prev => ({
        ...prev,
        downloads: (prev.downloads || 0) + 1
      }));

      // Update count in database
      await databases.updateDocument(DB_ID, COLLECTION_ID, latestRelease.$id, {
        downloads: (latestRelease.downloads || 0) + 1
      });
    } catch (err) {
      console.error('Failed to update download count:', err);
    } finally {
      setTimeout(() => setIsDownloading(false), 2000); // Prevent spam clicks
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ padding: '0 1.5rem', overflow: 'hidden' }}>
      {/* Background glow effects */}
      <div className="glow-orb" style={{ top: '10%', left: '20%' }}></div>
      <div className="glow-orb" style={{ top: '40%', right: '10%', background: 'rgba(139, 92, 246, 0.4)' }}></div>

      {/* Hero Section */}
      <section style={{ maxWidth: '1200px', margin: '4rem auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', position: 'relative', zIndex: 10 }}>
        
        {/* Sleek App Icon Presentation (Dynamic or Default) */}
        <div style={{ 
          background: 'rgba(255,255,255,0.02)', 
          padding: '1.25rem', 
          borderRadius: '40px', 
          boxShadow: '0 20px 50px rgba(14, 165, 233, 0.25), inset 0 2px 4px rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)',
          marginBottom: '2rem',
          position: 'relative'
        }}>
          <img
            src={latestRelease?.iconId ? storage.getFileView(BUCKET_ID, latestRelease.iconId) : "/logo.png"}
            alt="App Icon"
            style={{
              width: '120px',
              height: '120px',
              borderRadius: '28px', // Squircle-like for app icon
              objectFit: 'cover',
              boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            }}
          />
        </div>
        
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.2)', color: '#38bdf8', padding: '0.5rem 1rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '1.5rem' }}>
          <Sparkles size={16} /> Welcome to the Next Generation
        </div>

        <h1 style={{ marginBottom: '1.5rem', fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}>
          Experience <span style={{ color: 'var(--primary-color)' }}>Seenly</span>
        </h1>
        
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)', maxWidth: '600px', marginBottom: '3.5rem', lineHeight: '1.6', fontWeight: '300' }}>
          Connect, share clips, and interact with the world through a pixel-perfect interface designed for speed and breathtaking beauty.
        </p>
        
        <div className="hero-card" style={{ padding: '3rem', width: '100%', maxWidth: '550px' }}>
          
          {/* Dynamic download button */}
          {latestRelease ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: '500', color: '#e2e8f0' }}>Latest Release: {latestRelease.fileName}</span>
                <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <ShieldCheck size={16} color="#22c55e" /> v{latestRelease.version}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <FileDown size={16} /> {formatFileSize(latestRelease.fileSize)}
                  </span>
                </div>
              </div>

              <button 
                className="btn-download" 
                onClick={handleDownload}
                disabled={isDownloading}
              >
                <Download size={24} className={isDownloading ? "pulse-anim" : ""} /> 
                {isDownloading ? 'Downloading...' : 'Download APK Now'}
              </button>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', width: '100%', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={24} color="#38bdf8" />
                  <span style={{ fontSize: '1.5rem', fontWeight: '700', color: '#f8fafc' }}>
                    {(latestRelease.downloads || 0).toLocaleString()}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Downloads</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock size={24} color="#a78bfa" />
                  <span style={{ fontSize: '1.1rem', fontWeight: '600', color: '#f8fafc', marginTop: '0.2rem' }}>
                    {new Date(latestRelease.uploadedAt || latestRelease.$createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '0.1rem' }}>Updated</span>
                </div>
              </div>

              {latestRelease.changelog && (
                <div className="changelog-box">
                  <span style={{ color: '#38bdf8', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700', display: 'block', marginBottom: '0.5rem' }}>What's New</span>
                  <p style={{ color: '#cbd5e1', fontSize: '0.9rem', margin: 0, lineHeight: '1.5' }}>{latestRelease.changelog}</p>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '3rem 0' }}>
              <div className="spin" style={{ display: 'inline-block', marginBottom: '1rem', color: 'var(--primary-color)' }}>
                <Zap size={32} />
              </div>
              <p style={{ color: 'var(--text-muted)' }}>{loading ? 'Fetching latest release...' : 'No releases available yet.'}</p>
            </div>
          )}
        </div>
      </section>

      {/* Premium Features Grid */}
      <section style={{ maxWidth: '1200px', margin: '8rem auto 6rem', position: 'relative', zIndex: 10 }}>
        <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '4rem', fontWeight: '700' }}>Engineered for Perfection</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem' }}>
          
          <div className="feature-card">
            <div className="feature-icon" style={{ background: 'rgba(14, 165, 233, 0.1)', color: '#38bdf8' }}>
              <Zap size={28} />
            </div>
            <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', color: '#f8fafc' }}>Lightning Fast</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', fontSize: '0.95rem' }}>Native GPU rendering ensures perfectly smooth scrolling and instant, buffer-free video playback across all devices.</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon" style={{ background: 'rgba(167, 139, 250, 0.1)', color: '#a78bfa' }}>
              <Monitor size={28} />
            </div>
            <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', color: '#f8fafc' }}>Cross-Platform UI</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', fontSize: '0.95rem' }}>A beautifully adaptive, fluid interface that scales flawlessly, looking stunning on mobile screens and PC monitors alike.</p>
          </div>
          
          <div className="feature-card">
            <div className="feature-icon" style={{ background: 'rgba(34, 197, 94, 0.1)', color: '#4ade80' }}>
              <ShieldCheck size={28} />
            </div>
            <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', color: '#f8fafc' }}>Privacy Focused</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', fontSize: '0.95rem' }}>Built with strict data protection protocols, ensuring your media, interactions, and personal information stay completely yours.</p>
          </div>

        </div>
      </section>
    </div>
  );
}
