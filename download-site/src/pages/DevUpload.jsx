import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileCheck, X, Loader2, Package, Tag, ShieldCheck, AlertTriangle, Image as ImageIcon, Layout, MessageSquare, Save, CheckCircle, Edit3 } from 'lucide-react';
import { storage, databases, ID, Query, BUCKET_ID, DB_ID, COLLECTION_ID, REVIEWS_COLLECTION_ID, CONTENT_COLLECTION_ID } from '../appwrite';

export default function DevUpload() {
  const [activeTab, setActiveTab] = useState('release');

  // --- TAB 1: APK RELEASE STATE ---
  const [apkFile, setApkFile] = useState(null);
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState(null);
  const [screenshotFiles, setScreenshotFiles] = useState([]); // new
  
  const [customName, setCustomName] = useState('');
  const [version, setVersion] = useState('');
  const [changelog, setChangelog] = useState('');
  
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // --- TAB 2: SITE CONTENT (CMS) STATE ---
  const [contentDocId, setContentDocId] = useState(null);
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
  const [savingContent, setSavingContent] = useState(false);
  const [contentSaved, setContentSaved] = useState(false);

  // --- TAB 3: REVIEWS STATE ---
  const [reviews, setReviews] = useState([]);
  const [replyText, setReplyText] = useState({});
  const [savingReply, setSavingReply] = useState(null);

  useEffect(() => {
    if (activeTab === 'content') fetchSiteContent();
    if (activeTab === 'reviews') fetchReviews();
  }, [activeTab]);

  // --- TAB 1: APK RELEASE LOGIC ---
  const onDropApk = useCallback((acceptedFiles, rejectedFiles) => {
    setError('');
    if (rejectedFiles.length > 0) {
      setError('Only .apk files are allowed!');
      return;
    }
    const f = acceptedFiles[0];
    if (f) {
      if (!f.name.endsWith('.apk')) {
        setError('Invalid file format. Only .apk files are accepted.');
        return;
      }
      setApkFile(f);
      if (!customName) setCustomName(f.name.replace('.apk', ''));
    }
  }, [customName]);

  const onDropIcon = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setIconFile(file);
      setIconPreview(URL.createObjectURL(file));
    }
  }, []);

  const onDropScreenshots = useCallback((acceptedFiles) => {
    const newFiles = acceptedFiles.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));
    setScreenshotFiles(prev => [...prev, ...newFiles]);
  }, []);

  const { getRootProps: getApkRootProps, getInputProps: getApkInputProps, isDragActive: isApkDragActive } = useDropzone({
    onDrop: onDropApk,
    accept: { 'application/vnd.android.package-archive': ['.apk'] },
    maxFiles: 1,
    maxSize: 200 * 1024 * 1024,
  });

  const { getRootProps: getIconRootProps, getInputProps: getIconInputProps, isDragActive: isIconDragActive } = useDropzone({
    onDrop: onDropIcon,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  const { getRootProps: getScreenshotsRootProps, getInputProps: getScreenshotsInputProps, isDragActive: isScreenshotsDragActive } = useDropzone({
    onDrop: onDropScreenshots,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 5,
    maxSize: 5 * 1024 * 1024,
  });

  const removeApk = () => { setApkFile(null); setSuccess(false); setError(''); setProgress(0); };
  const removeIcon = () => { setIconFile(null); if (iconPreview) URL.revokeObjectURL(iconPreview); setIconPreview(null); };
  const removeScreenshot = (index) => {
    const newFiles = [...screenshotFiles];
    URL.revokeObjectURL(newFiles[index].preview);
    newFiles.splice(index, 1);
    setScreenshotFiles(newFiles);
  };

  const handleUploadRelease = async () => {
    if (!apkFile || !customName.trim()) {
      setError('Please select an APK file and enter a custom name.');
      return;
    }
    setUploading(true); setError(''); setProgress(0);

    try {
      const progressInterval = setInterval(() => { setProgress(p => Math.min(p + Math.random() * 15, 80)); }, 300);

      // 1. Upload Icon
      let uploadedIconId = null;
      if (iconFile) {
        const up = await storage.createFile(BUCKET_ID, ID.unique(), iconFile);
        uploadedIconId = up.$id;
      }

      // 2. Upload Screenshots
      const uploadedScreenshotIds = [];
      for (const item of screenshotFiles) {
        const up = await storage.createFile(BUCKET_ID, ID.unique(), item.file);
        uploadedScreenshotIds.push(up.$id);
      }

      // 3. Upload APK
      const finalFileName = customName.trim().endsWith('.apk') ? customName.trim() : `${customName.trim()}.apk`;
      const uploadedFile = await storage.createFile(BUCKET_ID, ID.unique(), apkFile);

      clearInterval(progressInterval); setProgress(95);

      // 4. Save metadata
      await databases.createDocument(DB_ID, COLLECTION_ID, ID.unique(), {
        fileId: uploadedFile.$id,
        iconId: uploadedIconId,
        fileName: finalFileName,
        version: version.trim() || '1.0.0',
        changelog: changelog.trim(),
        fileSize: apkFile.size,
        downloads: 0,
        screenshotIds: uploadedScreenshotIds,
        uploadedAt: new Date().toISOString(),
      });

      setProgress(100); setSuccess(true);
      setTimeout(() => { setSuccess(false); removeApk(); removeIcon(); setScreenshotFiles([]); }, 3000);
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  // --- TAB 2: SITE CONTENT LOGIC ---
  const fetchSiteContent = async () => {
    try {
      const res = await databases.listDocuments(DB_ID, CONTENT_COLLECTION_ID, [Query.limit(1)]);
      if (res.documents.length > 0) {
        setContentDocId(res.documents[0].$id);
        setSiteLayout(JSON.parse(res.documents[0].layoutData));
      }
    } catch (err) { console.log('Failed to fetch content, collection might be empty', err); }
  };

  const handleSaveContent = async () => {
    setSavingContent(true);
    try {
      const layoutDataStr = JSON.stringify(siteLayout);
      if (contentDocId) {
        await databases.updateDocument(DB_ID, CONTENT_COLLECTION_ID, contentDocId, { layoutData: layoutDataStr, updatedAt: new Date().toISOString() });
      } else {
        const res = await databases.createDocument(DB_ID, CONTENT_COLLECTION_ID, 'main-layout', { layoutData: layoutDataStr, updatedAt: new Date().toISOString() });
        setContentDocId(res.$id);
      }
      setContentSaved(true);
      setTimeout(() => setContentSaved(false), 3000);
    } catch (err) {
      alert("Error saving content: " + err.message);
    } finally {
      setSavingContent(false);
    }
  };

  const updateFeature = (index, field, value) => {
    const newFeatures = [...siteLayout.features];
    newFeatures[index][field] = value;
    setSiteLayout({ ...siteLayout, features: newFeatures });
  };

  // --- TAB 3: REVIEWS LOGIC ---
  const fetchReviews = async () => {
    try {
      const res = await databases.listDocuments(DB_ID, REVIEWS_COLLECTION_ID, [Query.orderDesc('createdAt')]);
      setReviews(res.documents);
    } catch (err) { console.log('Failed to fetch reviews', err); }
  };

  const submitReply = async (reviewId) => {
    if (!replyText[reviewId]) return;
    setSavingReply(reviewId);
    try {
      await databases.updateDocument(DB_ID, REVIEWS_COLLECTION_ID, reviewId, { reply: replyText[reviewId] });
      setReviews(reviews.map(r => r.$id === reviewId ? { ...r, reply: replyText[reviewId] } : r));
    } catch (err) {
      alert("Failed to submit reply: " + err.message);
    } finally {
      setSavingReply(null);
    }
  };


  return (
    <div style={{ maxWidth: '900px', margin: '4rem auto', padding: '0 1.5rem' }}>
      <div className="glass-panel" style={{ overflow: 'hidden' }}>
        
        {/* TABS HEADER */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--glass-border)', background: 'rgba(255, 255, 255, 0.5)' }}>
          <button onClick={() => setActiveTab('release')} style={{ flex: 1, padding: '1.25rem', border: 'none', background: activeTab === 'release' ? 'rgba(14, 165, 233, 0.15)' : 'transparent', color: activeTab === 'release' ? 'var(--primary-color)' : 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', transition: 'all 0.2s', borderBottom: activeTab === 'release' ? '2px solid var(--primary-color)' : '2px solid transparent' }}>
            <Package size={20} /> Release APK
          </button>
          <button onClick={() => setActiveTab('content')} style={{ flex: 1, padding: '1.25rem', border: 'none', background: activeTab === 'content' ? 'rgba(14, 165, 233, 0.15)' : 'transparent', color: activeTab === 'content' ? 'var(--primary-color)' : 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', transition: 'all 0.2s', borderBottom: activeTab === 'content' ? '2px solid var(--primary-color)' : '2px solid transparent' }}>
            <Layout size={20} /> Site Customizer
          </button>
          <button onClick={() => setActiveTab('reviews')} style={{ flex: 1, padding: '1.25rem', border: 'none', background: activeTab === 'reviews' ? 'rgba(14, 165, 233, 0.15)' : 'transparent', color: activeTab === 'reviews' ? 'var(--primary-color)' : 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', transition: 'all 0.2s', borderBottom: activeTab === 'reviews' ? '2px solid var(--primary-color)' : '2px solid transparent' }}>
            <MessageSquare size={20} /> Reviews
          </button>
        </div>

        <div style={{ padding: '3rem' }}>
          
          {/* ================= TAB 1: RELEASE APK ================= */}
          {activeTab === 'release' && (
            <div className="fade-in">
              <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-light)' }}>Publish New Update</h2>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                {/* Icon Dropzone */}
                <div>
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>App Icon</label>
                  <div {...getIconRootProps()} className={`dropzone ${isIconDragActive ? 'active' : ''} ${iconFile ? 'has-file' : ''}`}>
                    <input {...getIconInputProps()} />
                    {iconPreview ? (
                      <div style={{ position: 'relative' }}>
                        <img src={iconPreview} alt="App Icon" style={{ width: '80px', height: '80px', borderRadius: '20px', objectFit: 'cover' }} />
                        <button onClick={(e) => { e.stopPropagation(); removeIcon(); }} className="close-btn"><X size={14} /></button>
                      </div>
                    ) : (
                      <><ImageIcon size={28} style={{ marginBottom: '0.5rem' }} /><p style={{ fontSize: '0.8rem', margin: 0 }}>Icon Image</p></>
                    )}
                  </div>
                </div>

                {/* APK Dropzone */}
                <div>
                  <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>APK File (Required)</label>
                  <div {...getApkRootProps()} className={`dropzone ${isApkDragActive ? 'active' : ''} ${apkFile ? 'has-file' : ''}`}>
                    <input {...getApkInputProps()} />
                    {apkFile ? (
                      <div style={{ position: 'relative' }}>
                        <FileCheck size={40} color="#22c55e" style={{ marginBottom: '0.5rem' }} />
                        <p style={{ color: 'var(--text-light)', fontWeight: '600', fontSize: '1rem', margin: 0 }}>{apkFile.name}</p>
                        <button onClick={(e) => { e.stopPropagation(); removeApk(); }} className="close-btn"><X size={16} /></button>
                      </div>
                    ) : (
                      <><Upload size={32} style={{ marginBottom: '0.5rem' }} /><p style={{ fontSize: '1rem', fontWeight: '600', margin: '0 0 0.25rem' }}>Drop APK here</p></>
                    )}
                  </div>
                </div>
              </div>

              {/* Screenshots Dropzone */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>App Screenshots (Optional)</label>
                <div {...getScreenshotsRootProps()} className={`dropzone ${isScreenshotsDragActive ? 'active' : ''}`} style={{ height: 'auto', minHeight: '120px', padding: '1.5rem', flexDirection: 'row', flexWrap: 'wrap', gap: '1rem', justifyContent: 'flex-start' }}>
                  <input {...getScreenshotsInputProps()} />
                  {screenshotFiles.length === 0 && (
                     <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                       <ImageIcon size={28} color="var(--text-muted)" style={{ marginBottom: '0.5rem' }} />
                       <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>Drop screenshot images here</p>
                     </div>
                  )}
                  {screenshotFiles.map((item, index) => (
                    <div key={index} style={{ position: 'relative', width: '80px', height: '140px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
                      <img src={item.preview} alt={`Screenshot ${index}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button onClick={(e) => { e.stopPropagation(); removeScreenshot(index); }} className="close-btn"><X size={14} /></button>
                    </div>
                  ))}
                  {screenshotFiles.length > 0 && screenshotFiles.length < 5 && (
                    <div style={{ width: '80px', height: '140px', borderRadius: '12px', border: '2px dashed var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255, 255, 255, 0.5)' }}>
                      <Upload size={24} color="var(--text-muted)" />
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
                <input type="text" placeholder="Custom APK Name" value={customName} onChange={(e) => setCustomName(e.target.value)} className="input-field" />
                <input type="text" placeholder="Version (e.g. 2.0.0)" value={version} onChange={(e) => setVersion(e.target.value)} className="input-field" />
                <textarea placeholder="Changelog (What's new...)" value={changelog} onChange={(e) => setChangelog(e.target.value)} rows={3} className="input-field" style={{ resize: 'vertical' }} />
              </div>

              {uploading && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Uploading...</span>
                    <span style={{ color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: '600' }}>{Math.round(progress)}%</span>
                  </div>
                  <div className="progress-bar"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>
                </div>
              )}

              {error && <div className="alert error"><AlertTriangle size={20} /><span>{error}</span></div>}
              {success && <div className="alert success"><FileCheck size={20} /><span>APK published successfully!</span></div>}

              <button className="btn-primary" disabled={!apkFile || uploading} onClick={handleUploadRelease} style={{ width: '100%', justifyContent: 'center', padding: '1rem', opacity: (!apkFile || uploading) ? 0.5 : 1 }}>
                {uploading ? <><Loader2 size={22} className="spin" /> Uploading...</> : <><Upload size={22} /> Publish Release</>}
              </button>
            </div>
          )}

          {/* ================= TAB 2: SITE CUSTOMIZER ================= */}
          {activeTab === 'content' && (
            <div className="fade-in">
              <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Edit3 size={24} color="var(--primary-color)" /> Edit Site Content</h2>
              <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Any changes saved here will immediately update the public download site.</p>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
                <div>
                  <label className="input-label">Main Title</label>
                  <input type="text" value={siteLayout.heroTitle} onChange={(e) => setSiteLayout({...siteLayout, heroTitle: e.target.value})} className="input-field" />
                </div>
                <div>
                  <label className="input-label">Subtitle Description</label>
                  <textarea value={siteLayout.heroSubtitle} onChange={(e) => setSiteLayout({...siteLayout, heroSubtitle: e.target.value})} className="input-field" rows={3} />
                </div>
                <div>
                  <label className="input-label">Download Button Text</label>
                  <input type="text" value={siteLayout.buttonText} onChange={(e) => setSiteLayout({...siteLayout, buttonText: e.target.value})} className="input-field" />
                </div>
                <div>
                  <label className="input-label">Publisher Name</label>
                  <input type="text" value={siteLayout.publisherName || ''} onChange={(e) => setSiteLayout({...siteLayout, publisherName: e.target.value})} className="input-field" placeholder="MicrobyteS" />
                </div>
                <div>
                  <label className="input-label">About App / Publisher</label>
                  <textarea value={siteLayout.aboutText || ''} onChange={(e) => setSiteLayout({...siteLayout, aboutText: e.target.value})} className="input-field" rows={3} placeholder="Seenly is the most advanced social platform..." />
                </div>

                <h3 style={{ color: 'var(--text-light)', marginTop: '1rem', fontSize: '1.1rem', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem' }}>Feature Cards</h3>
                {siteLayout.features.map((feat, idx) => (
                  <div key={idx} style={{ background: 'rgba(0,0,0,0.15)', padding: '1.5rem', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <label className="input-label">Feature {idx + 1} Title</label>
                    <input type="text" value={feat.title} onChange={(e) => updateFeature(idx, 'title', e.target.value)} className="input-field" style={{ marginBottom: '1rem' }} />
                    <label className="input-label">Description</label>
                    <textarea value={feat.desc} onChange={(e) => updateFeature(idx, 'desc', e.target.value)} className="input-field" rows={2} />
                  </div>
                ))}
              </div>

              {contentSaved && <div className="alert success" style={{ marginBottom: '1.5rem' }}><CheckCircle size={20} /><span>Site content updated live!</span></div>}

              <button className="btn-download" disabled={savingContent} onClick={handleSaveContent} style={{ width: '100%', justifyContent: 'center', padding: '1rem', borderRadius: '12px' }}>
                {savingContent ? <Loader2 className="spin" size={22} /> : <Save size={22} />} Save & Sync Content
              </button>
            </div>
          )}

          {/* ================= TAB 3: REVIEWS MANAGER ================= */}
          {activeTab === 'reviews' && (
            <div className="fade-in">
              <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><MessageSquare size={24} color="#a78bfa" /> Manage Reviews</h2>
              
              {reviews.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '3rem 0' }}>No reviews yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {reviews.map(review => (
                    <div key={review.$id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: '16px', padding: '1.5rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                        <span style={{ color: '#fbbf24', fontSize: '1.1rem' }}>{"★".repeat(review.rating)}{"☆".repeat(5-review.rating)}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(review.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p style={{ color: 'var(--text-light)', fontSize: '1rem', margin: '0 0 1rem 0', lineHeight: '1.5' }}>"{review.text}"</p>
                      
                      {review.reply ? (
                        <div style={{ background: 'rgba(34, 197, 94, 0.1)', borderLeft: '3px solid #22c55e', padding: '1rem', borderRadius: '0 8px 8px 0', marginTop: '1rem' }}>
                          <span style={{ display: 'block', color: '#22c55e', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.25rem', textTransform: 'uppercase' }}>Developer Response</span>
                          <p style={{ color: 'var(--text-light)', margin: 0, fontSize: '0.9rem' }}>{review.reply}</p>
                        </div>
                      ) : (
                        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                          <input 
                            type="text" 
                            placeholder="Write a public reply..." 
                            className="input-field" 
                            style={{ margin: 0 }}
                            value={replyText[review.$id] || ''}
                            onChange={(e) => setReplyText({...replyText, [review.$id]: e.target.value})}
                          />
                          <button 
                            className="btn-primary" 
                            style={{ padding: '0 1.5rem', borderRadius: '8px' }}
                            onClick={() => submitReply(review.$id)}
                            disabled={savingReply === review.$id}
                          >
                            {savingReply === review.$id ? <Loader2 className="spin" size={18} /> : 'Reply'}
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
