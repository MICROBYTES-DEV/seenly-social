import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileCheck, X, Loader2, Package, Tag, ShieldCheck, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { storage, databases, ID, BUCKET_ID, DB_ID, COLLECTION_ID } from '../appwrite';

export default function DevUpload() {
  const [apkFile, setApkFile] = useState(null);
  const [iconFile, setIconFile] = useState(null);
  const [iconPreview, setIconPreview] = useState(null);
  
  const [customName, setCustomName] = useState('');
  const [version, setVersion] = useState('');
  const [changelog, setChangelog] = useState('');
  
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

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
      if (!customName) {
        setCustomName(f.name.replace('.apk', ''));
      }
    }
  }, [customName]);

  const onDropIcon = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      setIconFile(file);
      const previewUrl = URL.createObjectURL(file);
      setIconPreview(previewUrl);
    }
  }, []);

  const { getRootProps: getApkRootProps, getInputProps: getApkInputProps, isDragActive: isApkDragActive } = useDropzone({
    onDrop: onDropApk,
    accept: { 'application/vnd.android.package-archive': ['.apk'] },
    maxFiles: 1,
    maxSize: 200 * 1024 * 1024, // 200MB max
  });

  const { getRootProps: getIconRootProps, getInputProps: getIconInputProps, isDragActive: isIconDragActive } = useDropzone({
    onDrop: onDropIcon,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB max
  });

  const removeApk = () => {
    setApkFile(null);
    setSuccess(false);
    setError('');
    setProgress(0);
  };

  const removeIcon = () => {
    setIconFile(null);
    if (iconPreview) URL.revokeObjectURL(iconPreview);
    setIconPreview(null);
  };

  const handleUpload = async () => {
    if (!apkFile || !customName.trim()) {
      setError('Please select an APK file and enter a custom name.');
      return;
    }

    setUploading(true);
    setError('');
    setProgress(0);

    try {
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + Math.random() * 15, 85));
      }, 300);

      // 1. Upload Icon (optional)
      let uploadedIconId = null;
      if (iconFile) {
        const uploadedIcon = await storage.createFile(
          BUCKET_ID,
          ID.unique(),
          iconFile
        );
        uploadedIconId = uploadedIcon.$id;
      }

      // 2. Upload APK
      const fileId = ID.unique();
      const finalFileName = customName.trim().endsWith('.apk')
        ? customName.trim()
        : `${customName.trim()}.apk`;

      const uploadedFile = await storage.createFile(
        BUCKET_ID,
        fileId,
        apkFile
      );

      clearInterval(progressInterval);
      setProgress(95);

      // 3. Save metadata
      await databases.createDocument(
        DB_ID,
        COLLECTION_ID,
        ID.unique(),
        {
          fileId: uploadedFile.$id,
          iconId: uploadedIconId, // Save the icon ID to use in Home
          fileName: finalFileName,
          version: version.trim() || '1.0.0',
          changelog: changelog.trim(),
          fileSize: apkFile.size,
          downloads: 0,
          uploadedAt: new Date().toISOString(),
        }
      );

      setProgress(100);
      setSuccess(true);
    } catch (err) {
      console.error('Upload failed:', err);
      setError(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={{ maxWidth: '800px', margin: '4rem auto', padding: '0 1.5rem' }}>
      <div className="glass-panel" style={{ padding: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <Package size={40} color="var(--primary-color)" />
          <div>
            <h1 style={{ fontSize: '2rem', background: 'none', WebkitTextFillColor: 'initial', color: 'white', margin: 0 }}>Developer Panel</h1>
            <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Upload new APK releases and App Icons</p>
          </div>
        </div>

        {/* Layout for Icon and APK dropzones */}
        <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
          
          {/* Icon Dropzone */}
          <div style={{ flex: '1', minWidth: '200px' }}>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>App Icon (Optional)</label>
            <div
              {...getIconRootProps()}
              style={{
                border: `2px dashed ${isIconDragActive ? 'var(--primary-color)' : iconFile ? '#22c55e' : 'var(--glass-border)'}`,
                borderRadius: '16px',
                padding: iconPreview ? '1rem' : '2rem 1rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: isIconDragActive ? 'rgba(14, 165, 233, 0.1)' : iconFile ? 'rgba(34, 197, 94, 0.05)' : 'rgba(0,0,0,0.2)',
                height: '180px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              <input {...getIconInputProps()} />
              {iconPreview ? (
                <>
                  <img src={iconPreview} alt="App Icon" style={{ width: '80px', height: '80px', borderRadius: '20px', objectFit: 'cover', marginBottom: '0.5rem' }} />
                  <p style={{ color: 'white', fontSize: '0.85rem', margin: 0 }}>{iconFile.name}</p>
                  <button onClick={(e) => { e.stopPropagation(); removeIcon(); }} style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(239, 68, 68, 0.8)', border: 'none', borderRadius: '8px', padding: '0.25rem', cursor: 'pointer', color: 'white' }}><X size={16} /></button>
                </>
              ) : (
                <>
                  <ImageIcon size={32} color={isIconDragActive ? 'var(--primary-color)' : 'var(--text-muted)'} style={{ marginBottom: '0.5rem' }} />
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>Drop App Icon image here</p>
                </>
              )}
            </div>
          </div>

          {/* APK Dropzone */}
          <div style={{ flex: '2', minWidth: '300px' }}>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>APK File (Required)</label>
            <div
              {...getApkRootProps()}
              style={{
                border: `2px dashed ${isApkDragActive ? 'var(--primary-color)' : apkFile ? '#22c55e' : 'var(--glass-border)'}`,
                borderRadius: '16px',
                padding: '2rem 1rem',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: isApkDragActive ? 'rgba(14, 165, 233, 0.1)' : apkFile ? 'rgba(34, 197, 94, 0.05)' : 'rgba(0,0,0,0.2)',
                height: '180px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              <input {...getApkInputProps()} />
              {apkFile ? (
                <>
                  <FileCheck size={40} color="#22c55e" style={{ marginBottom: '0.5rem' }} />
                  <p style={{ color: 'white', fontWeight: '600', fontSize: '1rem', margin: '0 0 0.25rem 0' }}>{apkFile.name}</p>
                  <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.85rem' }}>{formatFileSize(apkFile.size)}</p>
                  <button onClick={(e) => { e.stopPropagation(); removeApk(); }} style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(239, 68, 68, 0.8)', border: 'none', borderRadius: '8px', padding: '0.25rem', cursor: 'pointer', color: 'white' }}><X size={16} /></button>
                </>
              ) : (
                <>
                  <Upload size={32} color={isApkDragActive ? 'var(--primary-color)' : 'var(--text-muted)'} style={{ marginBottom: '0.5rem' }} />
                  <p style={{ color: 'white', fontSize: '1rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>Drop APK here</p>
                  <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.85rem' }}>or click to browse • Max 200MB</p>
                </>
              )}
            </div>
          </div>

        </div>

        {/* Form Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <Tag size={14} /> Custom APK Name
            </label>
            <input type="text" placeholder="e.g. Seenly-v2.0-release" value={customName} onChange={(e) => setCustomName(e.target.value)} style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', fontSize: '1rem' }} />
          </div>

          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <ShieldCheck size={14} /> Version
            </label>
            <input type="text" placeholder="e.g. 2.0.0" value={version} onChange={(e) => setVersion(e.target.value)} style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', fontSize: '1rem' }} />
          </div>

          <div>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>Changelog (optional)</label>
            <textarea placeholder="What's new in this version..." value={changelog} onChange={(e) => setChangelog(e.target.value)} rows={3} style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', resize: 'vertical', fontSize: '1rem' }} />
          </div>
        </div>

        {/* Progress bar */}
        {uploading && (
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Uploading...</span>
              <span style={{ color: 'var(--primary-color)', fontSize: '0.85rem', fontWeight: '600' }}>{Math.round(progress)}%</span>
            </div>
            <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
              <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary-color), #22c55e)', borderRadius: '3px', transition: 'width 0.3s ease' }} />
            </div>
          </div>
        )}

        {/* Messages */}
        {error && <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', marginBottom: '1.5rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.75rem' }}><AlertTriangle size={20} /><span style={{ fontSize: '0.9rem' }}>{error}</span></div>}
        {success && <div style={{ padding: '1rem', background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '8px', marginBottom: '1.5rem', color: '#22c55e', display: 'flex', alignItems: 'center', gap: '0.75rem' }}><FileCheck size={20} /><span style={{ fontSize: '0.9rem', fontWeight: '600' }}>APK & Icon published successfully!</span></div>}

        {/* Upload Button */}
        <button className="btn-primary" disabled={!apkFile || uploading} onClick={handleUpload} style={{ width: '100%', justifyContent: 'center', padding: '1rem', fontSize: '1.1rem', opacity: (!apkFile || uploading) ? 0.5 : 1, cursor: (!apkFile || uploading) ? 'not-allowed' : 'pointer' }}>
          {uploading ? <><Loader2 size={22} className="spin" /> Uploading...</> : <><Upload size={22} /> Publish Release</>}
        </button>
      </div>
    </div>
  );
}
