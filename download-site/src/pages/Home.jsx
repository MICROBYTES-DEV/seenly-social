import React, { useState, useEffect } from 'react';
import { Download, Star, Zap, ShieldCheck, Smartphone, Monitor, Clock, FileDown } from 'lucide-react';
import { storage, databases, Query, BUCKET_ID, DB_ID, COLLECTION_ID } from '../appwrite';

export default function Home() {
  const [downloads] = useState(14528);
  const [latestRelease, setLatestRelease] = useState(null);
  const [loading, setLoading] = useState(true);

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

  const handleDownload = () => {
    if (latestRelease) {
      const url = storage.getFileDownload(BUCKET_ID, latestRelease.fileId);
      window.open(url, '_blank');
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ padding: '0 1.5rem' }}>
      {/* Hero Section */}
      <section style={{ maxWidth: '1200px', margin: '4rem auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
        
        {/* Logo */}
        <img
          src="/logo.png"
          alt="Seenly Logo"
          style={{
            width: '100px',
            height: '100px',
            borderRadius: '24px',
            marginBottom: '1.5rem',
            boxShadow: '0 8px 32px rgba(14, 165, 233, 0.3)',
            border: '2px solid rgba(255,255,255,0.15)',
          }}
        />
        
        <h1 style={{ marginBottom: '1.5rem' }}>Experience the Ultimate Social Network</h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)', maxWidth: '600px', marginBottom: '3rem', lineHeight: '1.6' }}>
          Connect, share clips, and interact with the world through a pixel-perfect interface designed for speed and beauty.
        </p>
        
        <div className="glass-panel" style={{ padding: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', width: '100%', maxWidth: '500px' }}>
          
          {/* Dynamic download button */}
          {latestRelease ? (
            <>
              <button className="btn-primary" onClick={handleDownload} style={{ fontSize: '1.25rem', padding: '1rem 3rem' }}>
                <Download size={24} /> Download {latestRelease.fileName}
              </button>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <ShieldCheck size={14} /> v{latestRelease.version}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <FileDown size={14} /> {formatFileSize(latestRelease.fileSize)}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Clock size={14} /> {new Date(latestRelease.uploadedAt || latestRelease.$createdAt).toLocaleDateString()}
                </span>
              </div>
              {latestRelease.changelog && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', background: 'rgba(0,0,0,0.2)', padding: '0.75rem 1rem', borderRadius: '8px', width: '100%', textAlign: 'left' }}>
                  <strong style={{ color: 'white' }}>What's New:</strong> {latestRelease.changelog}
                </p>
              )}
            </>
          ) : (
            <button className="btn-primary" style={{ fontSize: '1.25rem', padding: '1rem 3rem', opacity: loading ? 0.5 : 1 }}>
              <Download size={24} /> {loading ? 'Loading...' : 'Download APK'}
            </button>
          )}
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', color: '#fbbf24' }}>
              {[1, 2, 3, 4, 5].map(i => <Star key={i} size={16} fill="currentColor" />)}
            </div>
            <span>4.9/5 Rating</span>
            <span>•</span>
            <span style={{ fontWeight: 'bold', color: 'var(--text-light)' }}>{downloads.toLocaleString()}+</span> Downloads
          </div>
          
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <Smartphone size={16} /> Android 10+
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              <ShieldCheck size={16} /> Verified Secure
            </span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section style={{ maxWidth: '1200px', margin: '6rem auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: '2.25rem', marginBottom: '3rem' }}>Advanced Features</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
          
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <Zap size={32} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Lightning Fast</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Native GPU rendering for perfectly smooth scrolling and instant video playback.</p>
          </div>
          
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <Monitor size={32} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Cross-Platform UI</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>A beautiful adaptive interface that looks stunning on mobile devices and PCs alike.</p>
          </div>
          
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <ShieldCheck size={32} color="var(--primary-color)" style={{ marginBottom: '1rem' }} />
            <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem' }}>Privacy Focused</h3>
            <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>Strict end-to-end data protection ensuring your media and personal info stays yours.</p>
          </div>

        </div>
      </section>

      {/* Feedback Section */}
      <section style={{ maxWidth: '800px', margin: '6rem auto' }}>
        <div className="glass-panel" style={{ padding: '3rem' }}>
          <h2 style={{ fontSize: '2rem', marginBottom: '1rem', textAlign: 'center' }}>We Value Your Feedback</h2>
          <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: '2rem' }}>Help us make Seenly even better. Report bugs or request new features.</p>
          
          <form style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} onSubmit={(e) => e.preventDefault()}>
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <input type="text" placeholder="Your Name" style={{ flex: '1', minWidth: '200px', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none' }} />
              <input type="email" placeholder="Email Address" style={{ flex: '1', minWidth: '200px', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none' }} />
            </div>
            <textarea placeholder="Describe your experience or suggest a feature..." rows={5} style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', resize: 'vertical' }}></textarea>
            <button className="btn-primary" style={{ alignSelf: 'flex-start', padding: '0.75rem 2rem' }}>Submit Feedback</button>
          </form>
        </div>
      </section>
    </div>
  );
}
