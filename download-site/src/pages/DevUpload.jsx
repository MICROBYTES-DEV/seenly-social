import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileCheck, X, Loader2, Package, Tag, ShieldCheck, AlertTriangle } from 'lucide-react';
import { storage, databases, ID, BUCKET_ID, DB_ID, COLLECTION_ID } from '../appwrite';

export default function DevUpload() {
  const [file, setFile] = useState(null);
  const [customName, setCustomName] = useState('');
  const [version, setVersion] = useState('');
  const [changelog, setChangelog] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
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
      setFile(f);
      if (!customName) {
        setCustomName(f.name.replace('.apk', ''));
      }
    }
  }, [customName]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/vnd.android.package-archive': ['.apk'] },
    maxFiles: 1,
    maxSize: 200 * 1024 * 1024, // 200MB max
  });

  const removeFile = () => {
    setFile(null);
    setSuccess(false);
    setError('');
    setProgress(0);
  };

  const handleUpload = async () => {
    if (!file || !customName.trim()) {
      setError('Please select an APK file and enter a custom name.');
      return;
    }

    setUploading(true);
    setError('');
    setProgress(0);

    try {
      // Simulate progress for UX since Appwrite SDK doesn't expose upload progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + Math.random() * 15, 85));
      }, 300);

      // Upload APK to Appwrite Storage
      const fileId = ID.unique();
      const finalFileName = customName.trim().endsWith('.apk')
        ? customName.trim()
        : `${customName.trim()}.apk`;

      const uploadedFile = await storage.createFile(
        BUCKET_ID,
        fileId,
        file
      );

      clearInterval(progressInterval);
      setProgress(95);

      // Save metadata to Appwrite Database
      await databases.createDocument(
        DB_ID,
        COLLECTION_ID,
        ID.unique(),
        {
          fileId: uploadedFile.$id,
          fileName: finalFileName,
          version: version.trim() || '1.0.0',
          changelog: changelog.trim(),
          fileSize: file.size,
          downloads: 0,
          uploadedAt: new Date().toISOString(),
        }
      );

      setProgress(100);
      setSuccess(true);
    } catch (err) {
      console.error('Upload failed:', err);
      setError(`Upload failed: ${err.message}. Make sure the Appwrite bucket and collection exist.`);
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
            <h1 style={{ fontSize: '2rem', background: 'none', WebkitTextFillColor: 'initial', color: 'white', margin: 0 }}>Developer APK Upload</h1>
            <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0 0', fontSize: '0.9rem' }}>Upload and publish new APK releases</p>
          </div>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          style={{
            border: `2px dashed ${isDragActive ? 'var(--primary-color)' : file ? '#22c55e' : 'var(--glass-border)'}`,
            borderRadius: '16px',
            padding: '3rem 2rem',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            background: isDragActive ? 'rgba(14, 165, 233, 0.1)' : file ? 'rgba(34, 197, 94, 0.05)' : 'rgba(0,0,0,0.2)',
            marginBottom: '2rem',
          }}
        >
          <input {...getInputProps()} />
          {file ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <FileCheck size={48} color="#22c55e" />
              <div style={{ textAlign: 'left' }}>
                <p style={{ color: 'white', fontWeight: '600', fontSize: '1.1rem', margin: 0 }}>{file.name}</p>
                <p style={{ color: 'var(--text-muted)', margin: '0.25rem 0 0 0', fontSize: '0.85rem' }}>{formatFileSize(file.size)}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeFile(); }}
                style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', padding: '0.5rem', cursor: 'pointer', color: '#ef4444', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <>
              <Upload size={48} color={isDragActive ? 'var(--primary-color)' : 'var(--text-muted)'} style={{ marginBottom: '1rem' }} />
              <p style={{ color: 'white', fontSize: '1.1rem', fontWeight: '600', margin: '0 0 0.5rem 0' }}>
                {isDragActive ? 'Drop APK here...' : 'Drag & Drop your APK here'}
              </p>
              <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.85rem' }}>or click to browse • Only .apk files • Max 200MB</p>
            </>
          )}
        </div>

        {/* Form Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', marginBottom: '2rem' }}>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
              <Tag size={14} /> Custom APK Name
            </label>
            <input
              type="text"
              placeholder="e.g. Seenly-v2.0-release"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', fontSize: '1rem' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                <ShieldCheck size={14} /> Version
              </label>
              <input
                type="text"
                placeholder="e.g. 2.0.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
                style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', fontSize: '1rem' }}
              />
            </div>
          </div>

          <div>
            <label style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.5rem', display: 'block' }}>Changelog (optional)</label>
            <textarea
              placeholder="What's new in this version..."
              value={changelog}
              onChange={(e) => setChangelog(e.target.value)}
              rows={3}
              style={{ width: '100%', padding: '1rem', background: 'rgba(0,0,0,0.2)', border: '1px solid var(--glass-border)', borderRadius: '8px', color: 'white', outline: 'none', resize: 'vertical', fontSize: '1rem' }}
            />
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

        {/* Error */}
        {error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '8px', marginBottom: '1.5rem', color: '#ef4444' }}>
            <AlertTriangle size={20} />
            <span style={{ fontSize: '0.9rem' }}>{error}</span>
          </div>
        )}

        {/* Success */}
        {success && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', background: 'rgba(34, 197, 94, 0.1)', border: '1px solid rgba(34, 197, 94, 0.3)', borderRadius: '8px', marginBottom: '1.5rem', color: '#22c55e' }}>
            <FileCheck size={20} />
            <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>APK uploaded and published successfully! Users can now download it.</span>
          </div>
        )}

        {/* Upload Button */}
        <button
          className="btn-primary"
          disabled={!file || uploading}
          onClick={handleUpload}
          style={{
            width: '100%',
            justifyContent: 'center',
            padding: '1rem',
            fontSize: '1.1rem',
            opacity: (!file || uploading) ? 0.5 : 1,
            cursor: (!file || uploading) ? 'not-allowed' : 'pointer',
          }}
        >
          {uploading ? <><Loader2 size={22} className="spin" /> Uploading...</> : <><Upload size={22} /> Publish APK Release</>}
        </button>
      </div>
    </div>
  );
}
