import React, { useState, useEffect } from 'react';
import { Download, Zap, ShieldCheck, Monitor, Clock, FileDown, TrendingUp, Sparkles, Star, MessageSquare, Info } from 'lucide-react';
import { storage, databases, Query, ID, BUCKET_ID, DB_ID, COLLECTION_ID, REVIEWS_COLLECTION_ID, CONTENT_COLLECTION_ID } from '../appwrite';

export default function Home() {
  const [latestRelease, setLatestRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // CMS State
    const [siteLayout, setSiteLayout] = useState({
      heroTitle: "Experience Seenly",
      heroSubtitle: "Connect, share clips, and interact with the world through a pixel-perfect interface designed for speed and breathtaking beauty.",
      buttonText: "Download APK Now",
      publisherName: "MicrobyteS",
      aboutText: "Seenly is the most advanced social platform, delivering lightning-fast connections and unparalleled multimedia experiences to everyone.",
      features: [
        { title: "Lightning Fast", desc: "Native GPU rendering ensures perfectly smooth scrolling and instant, buffer-free video playback across all devices." },
        { title: "Cross-Platform UI", desc: "A beautifully adaptive, fluid interface that scales flawlessly, looking stunning on mobile screens and PC monitors alike." },
        { title: "Privacy Focused", desc: "Built with strict data protection protocols, ensuring your media, interactions, and personal information stay completely yours." }
    ]
  });

  // Reviews State
  const [reviews, setReviews] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    fetchSiteContent();
    fetchLatestRelease();
    fetchReviews();
  }, []);

  const fetchSiteContent = async () => {
    try {
      const res = await databases.listDocuments(DB_ID, CONTENT_COLLECTION_ID, [Query.limit(1)]);
      if (res.documents.length > 0) {
        setSiteLayout(JSON.parse(res.documents[0].layoutData));
      }
    } catch (err) { console.log('Using default content'); }
  };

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
      console.log('No releases found', err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await databases.listDocuments(DB_ID, REVIEWS_COLLECTION_ID, [Query.orderDesc('createdAt'), Query.limit(10)]);
      setReviews(res.documents);
    } catch (err) { console.log('Failed to fetch reviews', err); }
  };

  const handleDownload = async () => {
    if (!latestRelease || isDownloading) return;
    setIsDownloading(true);
    try {
      const url = storage.getFileDownload(BUCKET_ID, latestRelease.fileId);
      window.open(url, '_blank');
      setLatestRelease(prev => ({ ...prev, downloads: (prev.downloads || 0) + 1 }));
      await databases.updateDocument(DB_ID, COLLECTION_ID, latestRelease.$id, { downloads: (latestRelease.downloads || 0) + 1 });
    } catch (err) { console.error('Failed to update download count:', err); } 
    finally { setTimeout(() => setIsDownloading(false), 2000); }
  };

  const handleSubmitReview = async () => {
    if (!reviewText.trim()) return;
    setSubmittingReview(true);
    try {
      const newReview = {
        text: reviewText.trim(),
        rating: reviewRating,
        createdAt: new Date().toISOString(),
        appVersion: latestRelease?.version || 'Unknown'
      };
      const res = await databases.createDocument(DB_ID, REVIEWS_COLLECTION_ID, ID.unique(), newReview);
      setReviews([res, ...reviews]);
      setReviewText('');
      setReviewRating(5);
    } catch (err) {
      alert("Failed to submit review: " + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Helper icons for dynamic features
  const featureIcons = [<Zap size={28} />, <Monitor size={28} />, <ShieldCheck size={28} />];
  const featureColors = [{bg: 'rgba(14, 165, 233, 0.1)', fg: '#38bdf8'}, {bg: 'rgba(167, 139, 250, 0.1)', fg: '#a78bfa'}, {bg: 'rgba(34, 197, 94, 0.1)', fg: '#4ade80'}];

  return (
    <div style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
      <div style={{ padding: '0 1rem' }}>
        <div className="glow-orb" style={{ top: '10%', left: '10%', transform: 'translate(-50%, 0)' }}></div>
        <div className="glow-orb" style={{ top: '40%', right: '10%', background: 'rgba(139, 92, 246, 0.4)', transform: 'translate(50%, 0)' }}></div>

      {/* Hero Section */}
      <section style={{ maxWidth: '1200px', margin: '4rem auto', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', position: 'relative', zIndex: 10 }}>
        
        {/* Dynamic App Icon */}
        <div style={{ background: 'rgba(255,255,255,0.6)', padding: '1.25rem', borderRadius: '40px', boxShadow: '0 20px 50px rgba(14, 165, 233, 0.25), inset 0 2px 4px rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '2rem' }}>
          <img
            src={latestRelease?.iconId ? storage.getFileView(BUCKET_ID, latestRelease.iconId) : "/brown-logo.jpg"}
            alt="App Icon"
            style={{ width: '120px', height: '120px', borderRadius: '28px', objectFit: 'cover', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}
          />
        </div>
        
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', border: '1px solid rgba(14, 165, 233, 0.2)', color: '#38bdf8', padding: '0.5rem 1rem', borderRadius: '99px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '1.5rem' }}>
          <Sparkles size={16} /> Welcome to the Next Generation
        </div>

        {/* Dynamic CMS Text */}
        <h1 style={{ marginBottom: '1.5rem', fontSize: 'clamp(2.5rem, 5vw, 4rem)' }}>
          {siteLayout.heroTitle}
        </h1>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)', maxWidth: '600px', marginBottom: '2rem', lineHeight: '1.6', fontWeight: '300' }}>
          {siteLayout.heroSubtitle}
        </p>

        {/* Publisher Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '3.5rem', color: '#94a3b8', fontSize: '1.1rem' }}>
          <span>By <strong>{siteLayout.publisherName || 'MicrobyteS'}</strong></span>
          {(siteLayout.aboutText || '') && (
            <div className="tooltip-container" style={{ position: 'relative', display: 'flex', alignItems: 'center', cursor: 'help' }} title={siteLayout.aboutText}>
              <Info size={18} color="#38bdf8" />
            </div>
          )}
        </div>
        
        <div className="hero-card" style={{ padding: 'clamp(1.5rem, 5vw, 3rem)', width: '100%', maxWidth: '550px' }}>
          {latestRelease ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: '500', color: 'var(--text-light)' }}>Latest Release: {latestRelease.fileName}</span>
                <div style={{ display: 'flex', gap: '1.5rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><ShieldCheck size={16} color="#22c55e" /> v{latestRelease.version}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}><FileDown size={16} /> {formatFileSize(latestRelease.fileSize)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', marginTop: '1rem' }}>
                <button className="btn-download" onClick={handleDownload} disabled={isDownloading}>
                  <Download size={24} className={isDownloading ? "pulse-anim" : ""} /> 
                  {isDownloading ? 'Downloading...' : siteLayout.buttonText + ' (Server 1)'}
                </button>
                
                <a href="https://github.com/YADAV-IN/dencewance/raw/main/app-release.apk" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', width: '100%' }}>
                  <button className="btn-download" style={{ background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)', color: 'white', backdropFilter: 'blur(10px)', width: '100%' }}>
                    <Zap size={24} /> 
                    Download (Server 2 - Fast)
                  </button>
                </a>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', width: '100%', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <TrendingUp size={24} color="#38bdf8" />
                  <span style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--text-light)' }}>{(latestRelease?.downloads || 0).toLocaleString()}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Downloads</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <Clock size={24} color="#a78bfa" />
                  <span style={{ fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-light)', marginTop: '0.2rem' }}>
                    {latestRelease ? new Date(latestRelease.uploadedAt || latestRelease.$createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Today'}
                  </span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '0.1rem' }}>Updated</span>
                </div>
              </div>

              {latestRelease?.changelog && (
                <div className="changelog-box">
                  <span style={{ color: '#38bdf8', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700', display: 'block', marginBottom: '0.5rem' }}>What's New</span>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0, lineHeight: '1.5' }}>{latestRelease.changelog}</p>
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '3rem 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: '500', color: 'var(--text-light)' }}>Latest Release: v1.0.0</span>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', marginTop: '1rem' }}>
                <a href="https://github.com/YADAV-IN/dencewance/raw/main/app-release.apk" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', width: '100%' }}>
                  <button className="btn-download" style={{ width: '100%' }}>
                    <Download size={24} /> 
                    {siteLayout.buttonText} (Server 1)
                  </button>
                </a>
                
                <a href="https://github.com/YADAV-IN/dencewance/raw/main/app-release.apk" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', width: '100%' }}>
                  <button className="btn-download" style={{ background: 'rgba(255, 255, 255, 0.1)', border: '1px solid rgba(255, 255, 255, 0.2)', color: 'white', backdropFilter: 'blur(10px)', width: '100%' }}>
                    <Zap size={24} /> 
                    Download (Server 2 - Fast)
                  </button>
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Play Store Style Screenshot Slider */}
      {latestRelease?.screenshotIds && latestRelease.screenshotIds.length > 0 && (
        <section style={{ maxWidth: '1200px', margin: '4rem auto', position: 'relative', zIndex: 10 }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1.5rem', fontWeight: '600' }}>App Screenshots</h2>
          <div className="slider-container" style={{ display: 'flex', gap: '1.5rem', overflowX: 'auto', paddingBottom: '2rem', scrollSnapType: 'x mandatory', WebkitOverflowScrolling: 'touch' }}>
            {latestRelease.screenshotIds.map((id, index) => (
              <img 
                key={index} 
                src={storage.getFileView(BUCKET_ID, id)} 
                alt={`Screenshot ${index+1}`} 
                style={{ height: '400px', borderRadius: '16px', border: '1px solid var(--glass-border)', objectFit: 'cover', scrollSnapAlign: 'start', boxShadow: '0 10px 30px rgba(0,0,0,0.3)' }} 
              />
            ))}
          </div>
        </section>
      )}

      {/* Features Grid (Dynamic from CMS) */}
      <section style={{ maxWidth: '1200px', margin: '6rem auto', position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem' }}>
          {siteLayout.features.map((feat, idx) => (
            <div key={idx} className="feature-card">
              <div className="feature-icon" style={{ background: featureColors[idx%3].bg, color: featureColors[idx%3].fg }}>
                {featureIcons[idx%3] || <Sparkles size={28}/>}
              </div>
              <h3 style={{ fontSize: '1.35rem', marginBottom: '1rem', color: 'var(--text-light)' }}>{feat.title}</h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', fontSize: '0.95rem' }}>{feat.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Reviews Section */}
      <section style={{ maxWidth: '1200px', margin: '6rem auto 4rem', position: 'relative', zIndex: 10, background: 'rgba(255, 255, 255, 0.4)', borderRadius: '32px', border: '1px solid var(--glass-border)', padding: 'clamp(1.5rem, 5vw, 4rem)' }}>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem', fontWeight: '700', textAlign: 'center' }}>Community Feedback</h2>
        <p style={{ color: 'var(--text-muted)', textAlign: 'center', marginBottom: '3rem' }}>See what others are saying or leave your own anonymous review.</p>
        
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '3rem', maxWidth: '800px', margin: '0 auto' }}>
          {/* Submit Review */}
          <div className="glass-panel" style={{ padding: 'clamp(1rem, 3vw, 2rem)' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MessageSquare size={20}/> Write a Review</h3>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
              {[1,2,3,4,5].map(star => (
                <button key={star} onClick={() => setReviewRating(star)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: star <= reviewRating ? '#fbbf24' : '#475569' }}>
                  <Star size={28} fill={star <= reviewRating ? '#fbbf24' : 'none'} />
                </button>
              ))}
            </div>
            <textarea 
              placeholder="What do you think of this version? (Anonymous)" 
              value={reviewText} 
              onChange={e => setReviewText(e.target.value)} 
              className="input-field" 
              rows={3} 
              style={{ resize: 'vertical' }}
            />
            <button className="btn-primary" onClick={handleSubmitReview} disabled={!reviewText.trim() || submittingReview} style={{ marginTop: '1rem' }}>
              {submittingReview ? 'Submitting...' : 'Submit Anonymous Review'}
            </button>
          </div>

          {/* Review List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {reviews.map(review => (
              <div key={review.$id} style={{ background: 'rgba(255, 255, 255, 0.5)', padding: 'clamp(1rem, 3vw, 1.5rem)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', gap: '0.2rem', color: '#fbbf24' }}>
                    {[...Array(5)].map((_, i) => <Star key={i} size={16} fill={i < review.rating ? '#fbbf24' : 'none'} />)}
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(review.createdAt).toLocaleDateString()} • v{review.appVersion}</span>
                </div>
                <p style={{ color: 'var(--text-light)', lineHeight: '1.6', fontSize: '1rem', margin: '0 0 1rem 0' }}>"{review.text}"</p>
                
                {review.reply && (
                  <div style={{ background: 'rgba(34, 197, 94, 0.05)', borderLeft: '3px solid #22c55e', padding: '1rem', borderRadius: '0 8px 8px 0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <ShieldCheck size={16} color="#22c55e" />
                      <span style={{ color: '#22c55e', fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase' }}>Developer Response</span>
                    </div>
                    <p style={{ color: 'var(--text-light)', margin: 0, fontSize: '0.95rem', lineHeight: '1.5' }}>{review.reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}
