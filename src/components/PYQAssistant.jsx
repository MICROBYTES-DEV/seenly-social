/**
 * @project Seenly Social - Special DU PYQ Resource Engine
 * @license GPL-3.0
 * Features:
 * - Supabase Realtime Database + Cloudflare R2 / Appwrite Fallback
 * - Deep linking to specific papers via ?tab=pyq&paperId=...
 * - Beautiful share link generation with WhatsApp, Telegram, and Copy Link
 * - Download counter & Admin activity auditing
 */

import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { 
  FileText, Download, Share2, Copy, Check, Search, Upload, Trash2, Pencil,
  Sparkles, ExternalLink, GraduationCap, X, Send, Eye, ShieldCheck, RefreshCw, Bookmark, ArrowUpRight 
} from 'lucide-react';
import { supabase } from '../supabase';
import { auth } from '../firebase';
import { featureStorageService } from '../services/featureStorageService';
import { isVerifiedAdminSync } from '../utils/adminAuth';
import { uploadMediaToAppwrite } from '../utils/appwriteClient';
import {
  extractDuMeta,
  replaceRomanSemestersInText,
  parseSemesterToken,
  buildPyqSearchIndex,
  searchAndFilterPyqIndex,
  getSimilarPyqPapers,
  getPyqInterestProfile,
  recordPyqInterest
} from '../utils/pyqSearchUtils';
import { startRenderKeepAlive } from '../utils/renderKeepAlive';
import seenlyAppIcon from '../assets/seenlyAppIconLatest.js';
import { checkClientRateLimit } from '../utils/rateLimiter';
import { trackEvent } from '../utils/seenlyTracker';
const PdfCanvasViewer = React.lazy(() => import('./PdfCanvasViewer'));


// ── Seenly app-download strip + popup (PYQ page) ──────────────────────────
// Metadata (version, size) comes from /api/app/latest.json so what is shown
// is exactly what downloads from /download/seenly.apk (our own R2 via
// gateway). The strip sits on the page (cutting it hides it only for the
// current view — it returns on reload/navigation and on the next PDF
// download, never permanently suppressed); the
// bottom popup appears on EVERY PDF download click, even after it was
// dismissed before — dismissing only closes it for that moment, it never
// suppresses the next download's popup. Non-blocking either way.
const APP_APK_URL = '/download/seenly.apk?src=strip';
const APP_APK_POPUP_URL = '/download/seenly.apk?src=popup';

// One shared fetch for strip + popup (module-level promise, fetched once).
let appMetaPromise = null;
function useAppMeta() {
  const [meta, setMeta] = useState(null);
  useEffect(() => {
    let alive = true;
    if (!appMetaPromise) {
      appMetaPromise = fetch('/api/app/latest.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => (j?.ok ? j : null))
        .catch(() => null);
    }
    appMetaPromise.then((j) => { if (alive && j) setMeta(j); });
    return () => { alive = false; };
  }, []);
  return meta;
}
function appMetaLine(meta) {
  const parts = ['Android app'];
  if (meta?.version) parts.push(`v${meta.version}`);
  if (meta?.size_bytes) parts.push(`${(meta.size_bytes / 1048576).toFixed(1)} MB`);
  return parts.join(' · ');
}

// Slim strip on the PYQ page (below the header card).
function AppDownloadBanner({ resetSignal = 0 }) {
  const meta = useAppMeta();
  // Cut hides the strip only for this view. No localStorage snooze: reload,
  // navigation back to PYQ, or the next PDF download brings it back.
  const [hidden, setHidden] = useState(false);
  useEffect(() => { if (resetSignal > 0) setHidden(false); }, [resetSignal]);
  if (hidden) return null;
  const dismiss = () => setHidden(true);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/35 bg-gradient-to-r from-[#142a20] via-[#1c412f] to-[#3a125e] text-white shadow-md">
      <div aria-hidden="true" className="pointer-events-none absolute -top-10 -right-6 w-28 h-28 rounded-full bg-[#d4af37]/20 blur-2xl" />
      <div className="relative flex items-center gap-2.5 sm:gap-3 px-3 py-2.5 sm:px-4">
        <img
          src={seenlyAppIcon}
          alt="Seenly app icon"
          width="40"
          height="40"
          loading="lazy"
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] object-cover shrink-0 ring-1 ring-white/25 shadow"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] sm:text-sm font-black leading-tight">
            Seenly app me PYQ aur smooth chalega
          </p>
          <p className="text-[11px] sm:text-xs text-white/75 font-medium leading-snug truncate">
            {appMetaLine(meta)} · Papers fast khulenge, download asaan
          </p>
        </div>
        <a
          href={APP_APK_URL}
          download
          onClick={dismiss}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#d4af37] hover:bg-[#e3be46] active:scale-[0.98] text-[#142a20] text-xs sm:text-[13px] font-black px-3.5 py-2 transition"
        >
          <Download size={15} />
          <span>Get the app</span>
        </a>
        <button
          type="button"
          aria-label="Dismiss app banner"
          onClick={dismiss}
          className="shrink-0 -mr-1 p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}

// Slim Instagram-style bottom sheet. No backdrop and pointer-events only on
// the sheet itself, so it never blocks the page or the PDF download behind
// it. z-index sits above the paper viewer (z-[1200]) because downloads also
// start from inside the viewer. Auto-hides after 15s; the next PDF download
// shows it again regardless.
function AppDownloadPopup({ open, onDismiss, onAutoClose }) {
  const meta = useAppMeta();
  const onAutoCloseRef = useRef(onAutoClose);
  onAutoCloseRef.current = onAutoClose;
  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => onAutoCloseRef.current(), 15000);
    return () => clearTimeout(timer);
  }, [open]);
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-label="Download the Seenly app"
      className="seenly-app-popup fixed inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[380px] z-[1400] pointer-events-none"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <style>{`
        @keyframes seenlyAppPopupIn {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .seenly-app-popup { animation: seenlyAppPopupIn 0.35s cubic-bezier(0.16, 1, 0.3, 1); }
        @media (prefers-reduced-motion: reduce) {
          .seenly-app-popup { animation: none; }
        }
      `}</style>
      <div className="pointer-events-auto relative overflow-hidden rounded-[24px] border border-[#d4af37]/40 bg-gradient-to-br from-[#142a20] via-[#1c412f] to-[#3a125e] text-white shadow-2xl">
        <div aria-hidden="true" className="pointer-events-none absolute -top-12 -right-8 w-32 h-32 rounded-full bg-[#d4af37]/20 blur-2xl" />
        <div className="relative px-4 pt-2.5 pb-4">
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/25" />
          <button
            type="button"
            aria-label="Dismiss app popup"
            onClick={onDismiss}
            className="absolute top-2.5 right-2.5 p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
          <div className="flex items-center gap-3 pr-6">
            <img
              src={seenlyAppIcon}
              alt="Seenly app icon"
              width="52"
              height="52"
              className="w-[52px] h-[52px] rounded-[14px] object-cover shrink-0 ring-1 ring-white/25 shadow"
            />
            <div className="min-w-0">
              <p className="text-[15px] font-black leading-tight">
                Seenly app me PYQ aur smooth chalega
              </p>
              <p className="text-xs text-white/75 font-medium leading-snug mt-1">
                PDF download ho raha hai — app me papers aur fast khulenge.
              </p>
              <p className="text-[11px] text-[#f3d678] font-bold mt-1">
                {appMetaLine(meta)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 mt-3.5">
            <a
              href={APP_APK_POPUP_URL}
              download
              onClick={onDismiss}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#d4af37] hover:bg-[#e3be46] active:scale-[0.98] text-[#142a20] text-[13px] font-black px-4 py-2.5 transition"
            >
              <Download size={15} />
              <span>Get the app</span>
            </a>
            <button
              type="button"
              onClick={onDismiss}
              className="shrink-0 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white/85 text-[13px] font-bold px-4 py-2.5 transition-colors cursor-pointer"
            >
              Abhi nahi
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PYQAssistant({ adminData }) {
  // Rewrite legacy mismatched videostories r2.dev/pyq/... URLs to our live /api/pyq/file?key=pyq/... endpoint
  const resolvePyqFileUrl = (itemOrUrl) => {
    const raw = typeof itemOrUrl === 'string'
      ? itemOrUrl
      : (itemOrUrl?.file_url || itemOrUrl?.fileId || '');
    if (!raw) return '';
    if (raw.includes('pub-08619822795846bca32d9bb9bf054717.r2.dev/pyq/')) {
      const key = 'pyq/' + raw.split('pub-08619822795846bca32d9bb9bf054717.r2.dev/pyq/')[1].split('?')[0];
      return `/api/pyq/file?key=${encodeURIComponent(key)}`;
    }
    return raw;
  };
  const [libraryItems, setLibraryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [selectedSem, setSelectedSem] = useState('ALL');
  const visitLoggedRef = useRef(false);
  const [showAppPopup, setShowAppPopup] = useState(false);
  // Show the app popup on every PDF download click — no session guard, no
  // dismiss snooze. Synchronous + non-blocking: the PDF download proceeds
  // as-is, and cutting the popup never stops it coming back next download.
  const [appStripResetSignal, setAppStripResetSignal] = useState(0);
  const showAppPopupOnDownload = () => {
    setShowAppPopup(true);
    setAppStripResetSignal((n) => n + 1); // strip returns with the popup
  };
  const dismissAppPopup = () => setShowAppPopup(false);
  const lastLoggedSearchRef = useRef('');

  // Deep linked paper
  const [highlightedPaperId, setHighlightedPaperId] = useState(null);
  const [activeSharePaper, setActiveSharePaper] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // In-app viewer & Cloud-saved PYQs
  const [viewingPaper, setViewingPaper] = useState(null);
  const [useGoogleViewer, setUseGoogleViewer] = useState(false);
  const [viewerFileError, setViewerFileError] = useState('');
  const [savedPyqIds, setSavedPyqIds] = useState([]);
  const [savingPyqId, setSavingPyqId] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [deleteConfirmPaper, setDeleteConfirmPaper] = useState(null);
  const [deletingPyqId, setDeletingPyqId] = useState('');
  const [editingPaper, setEditingPaper] = useState(null);
  const [editForm, setEditForm] = useState({ dept: '', course: '', subject: '', keywords: '', file_name: '' });
  const [savingEdit, setSavingEdit] = useState(false);
  const [fbAuthTick, setFbAuthTick] = useState(0);

  // Multi-select & Group Bundle Share (?papers=id1,id2,...)
  const [selectMode, setSelectMode] = useState(false);
  const [selectedPaperIds, setSelectedPaperIds] = useState([]);
  const [bundleSharePapers, setBundleSharePapers] = useState(null);
  const [bundleFilterIds, setBundleFilterIds] = useState([]);
  const [sharedSessionIds, setSharedSessionIds] = useState(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const multi = (p.get('papers') || '').split(',').map((s) => s.trim()).filter(Boolean);
      const single = p.get('paperId') || p.get('pyqId') || p.get('id');
      if (multi.length > 0) return multi;
      if (single) return [String(single).trim()];
      return [];
    } catch {
      return [];
    }
  });
  const [interestTick, setInterestTick] = useState(0);
  const [copiedBundleLink, setCopiedBundleLink] = useState(false);
  const initialPageSize = typeof navigator !== 'undefined' && navigator.deviceMemory && navigator.deviceMemory <= 3 ? 15 : 25;
  const [visibleCount, setVisibleCount] = useState(initialPageSize);

  useEffect(() => {
    setVisibleCount(searchQuery.trim() ? Math.max(initialPageSize, 60) : initialPageSize);
  }, [searchQuery, selectedDept, selectedYear, selectedSem, showSavedOnly, bundleFilterIds.length, initialPageSize]);

  useEffect(() => {
    if (!auth?.onAuthStateChanged) return;
    const unsub = auth.onAuthStateChanged(() => setFbAuthTick((t) => t + 1));
    return () => unsub();
  }, []);

  // Wake up Render backend immediately on PYQ visit & keep it awake every 3 minutes for the rest of the site
  useEffect(() => {
    startRenderKeepAlive();
  }, []);

  // Native Browser Back support for PYQ modals (Viewer / Share / Bundle / Delete)
  useEffect(() => {
    const anyModalOpen = Boolean(viewingPaper || activeSharePaper || bundleSharePapers || deleteConfirmPaper);
    if (typeof window === 'undefined') return;
    window.__SEENLY_PYQ_MODAL_OPEN__ = anyModalOpen;
    if (anyModalOpen && !window.history.state?.pyqModal) {
      window.history.pushState({ ...(window.history.state || {}), pyqModal: true }, '');
    }
    const onPopState = () => {
      if (deleteConfirmPaper) {
        setDeleteConfirmPaper(null);
      } else if (bundleSharePapers) {
        setBundleSharePapers(null);
      } else if (activeSharePaper) {
        setActiveSharePaper(null);
      } else if (viewingPaper) {
        setViewingPaper(null);
      }
      window.__SEENLY_PYQ_MODAL_OPEN__ = false;
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (!viewingPaper && !activeSharePaper && !bundleSharePapers && !deleteConfirmPaper) {
        window.__SEENLY_PYQ_MODAL_OPEN__ = false;
      }
    };
  }, [viewingPaper, activeSharePaper, bundleSharePapers, deleteConfirmPaper]);

  // Upload States (supports single or multi-file bulk DU upload with UPC, Semester & Year)
  const [libDept, setLibDept] = useState('');
  const [libCourse, setLibCourse] = useState('');
  const [libSubject, setLibSubject] = useState('');
  const [libUpc, setLibUpc] = useState('');
  const [libSem, setLibSem] = useState('');
  const [libYear, setLibYear] = useState('');
  const [libKeywords, setLibKeywords] = useState('');
  const [libFile, setLibFile] = useState(null);
  const [libFiles, setLibFiles] = useState([]);
  const [libLoading, setLibLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const paperRefs = useRef({});

  // 1. Initial Load & Deep Link Parsing
  useEffect(() => {
    fetchLibrary();

    if (!visitLoggedRef.current) {
      visitLoggedRef.current = true;
      try {
        featureStorageService.logFeatureActivity({
          userId: adminData?.id || 'guest',
          username: adminData?.username || 'user',
          featureName: 'pyq',
          action: 'visit_pyq_page',
          details: {
            path: typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/pyq'
          }
        });
      } catch (_) {}
    }

    // One-time deep-link capture: keep shared papers pinned #1..#N for this open, then clean URL so Refresh returns to normal
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const paperId = params.get('paperId') || params.get('pyqId') || params.get('id');
      const multiRaw = params.get('papers') || '';
      if (paperId) {
        setHighlightedPaperId(paperId);
      }
      if (paperId || multiRaw) {
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('paperId');
          cleanUrl.searchParams.delete('pyqId');
          cleanUrl.searchParams.delete('id');
          cleanUrl.searchParams.delete('papers');
          window.history.replaceState(window.history.state, '', cleanUrl.pathname + (cleanUrl.search || ''));
        } catch (_) {}
      }
    }

    // Subscribe to realtime updates for PYQ papers
    const channel = supabase
      .channel('public:pyq_documents:live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pyq_documents' }, () => {
        fetchLibrary(false);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Keep shared/deep-linked paper pinned at top of list (no jarring scroll to bottom of 1350+ list)
  useEffect(() => {
    if (highlightedPaperId && libraryItems.length > 0 && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [highlightedPaperId, libraryItems.length]);

  const fetchLibrary = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setLoadError(false);
    const mapRows = (rows) => rows.map(d => ({ ...d, $id: d.id, fileName: d.file_name, $createdAt: d.created_at }));
    // Small pages + retry: one 1000-row (~540KB) response failing on a
    // mobile connection used to leave the page at "0 Papers" with no retry.
    const pageSize = 250;
    const fetchPage = async (from) => {
      let lastErr = null;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const res = await supabase
            .from('pyq_documents')
            .select('*', from === 0 ? { count: 'exact' } : {})
            .order('created_at', { ascending: false })
            .range(from, from + pageSize - 1);
          if (res.error) throw res.error;
          return res;
        } catch (err) {
          lastErr = err;
          await new Promise(r => setTimeout(r, 600 * (attempt + 1)));
        }
      }
      throw lastErr;
    };
    try {
      const first = await fetchPage(0);
      const allRows = Array.isArray(first.data) ? [...first.data] : [];
      const totalCount = typeof first.count === 'number' ? first.count : allRows.length;
      setLibraryItems(mapRows(allRows));
      const offsets = [];
      for (let from = pageSize; from < totalCount; from += pageSize) offsets.push(from);
      const pages = await Promise.all(offsets.map(async (from) => {
        try { const r = await fetchPage(from); return Array.isArray(r.data) ? r.data : []; }
        catch (_) { return []; }
      }));
      pages.forEach(rows => allRows.push(...rows));
      if (allRows.length) setLibraryItems(mapRows(allRows));
      if (!allRows.length && totalCount > 0) setLoadError(true);
      return;
    } catch (err) {
      console.error('Error fetching PYQ items:', err);
      // Fallback: app gateway (same D1), 100-row pages.
      try {
        const rows = [];
        for (let offset = 0; offset < 3000; offset += 100) {
          const r = await fetch(`https://seenly-app-api.vipno1official.workers.dev/pyq?limit=100&offset=${offset}`);
          if (!r.ok) break;
          const j = await r.json();
          const batch = Array.isArray(j.data) ? j.data : [];
          rows.push(...batch);
          if (rows.length) setLibraryItems(mapRows(rows));
          if (batch.length < 100) break;
        }
        if (!rows.length) setLoadError(true);
      } catch (_) {
        setLoadError(true);
      }
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  const canUploadPyq = isVerifiedAdminSync(adminData);

  const handleLibraryUpload = async (e) => {
    e.preventDefault();
    if (!canUploadPyq) {
      alert("Unauthorized: Only verified Seenly Admins can upload PYQ papers.");
      return;
    }
    const rl = checkClientRateLimit('pyq_upload');
    if (!rl.allowed) {
      alert(rl.message);
      return;
    }
    const filesToUpload = libFiles.length > 0 ? libFiles : (libFile ? [libFile] : []);
    if (!libDept || !libCourse || !libSubject || filesToUpload.length === 0) {
      alert("Please fill Dept, Course, Subject and select at least one PDF/image file.");
      return;
    }

    setLibLoading(true);
    setIsUploading(true);
    setUploadProgress(10);

    try {
      let uploadedCount = 0;
      const CONCURRENCY = 5;
      const rowsToInsert = [];

      const uploadSingleFile = async (currentFile, i) => {
        const fileName = currentFile.name;
        const autoMeta = extractDuMeta({ file_name: fileName });
        const finalUpc = libUpc.trim() || autoMeta.upc;
        const finalSem = libSem.trim() || autoMeta.sem;
        const finalYear = libYear.trim() || autoMeta.year;
        const combinedKeywords = [
          finalUpc ? `UPC:${finalUpc}` : '',
          finalSem,
          finalYear,
          libKeywords.trim()
        ].filter(Boolean).join(' | ');

        const subjectTitle = filesToUpload.length > 1
          ? `${libSubject.trim()}${finalYear ? ` (${finalYear})` : ` (${i + 1})`}`
          : libSubject.trim();

        let uploadedFileUrl = '';

        // 1. Try same-origin Cloudflare Pages Function (/api/pyq/upload -> R2)
        try {
          const formData = new FormData();
          formData.append('file', currentFile);
          formData.append('dept', libDept);
          formData.append('course', libCourse);
          formData.append('subject', subjectTitle);
          formData.append('keywords', combinedKeywords);

          const cfRes = await fetch('/api/pyq/upload', {
            method: 'POST',
            body: formData
          });
          if (cfRes.ok) {
            const parsed = await cfRes.json().catch(() => null);
            if (parsed?.data?.file_url) {
              uploadedFileUrl = parsed.data.file_url;
            }
          }
        } catch (err) {
          console.warn('Cloudflare Pages R2 upload skipped, using direct cloud storage:', err.message);
        }

        // 2. Real Upload to Supabase Storage `media` bucket
        if (!uploadedFileUrl) {
          const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `pyq/${Date.now()}_${i}_${safeName}`;
          const { error: uploadErr } = await supabase.storage
            .from('media')
            .upload(storagePath, currentFile, {
              cacheControl: '3600',
              contentType: currentFile.type || 'application/pdf',
              upsert: false
            });

          if (!uploadErr) {
            const { data: pub } = supabase.storage.from('media').getPublicUrl(storagePath);
            if (pub?.publicUrl) {
              uploadedFileUrl = pub.publicUrl;
            }
          }
        }

        // 3. Fallback to Multi-Tier Upload (Go Engine / Appwrite)
        if (!uploadedFileUrl) {
          uploadedFileUrl = await uploadMediaToAppwrite(currentFile, 'media');
        }

        if (!uploadedFileUrl || uploadedFileUrl.startsWith('data:')) {
          throw new Error(`Could not upload "${fileName}" to cloud storage.`);
        }

        rowsToInsert.push({
          dept: libDept.trim().toUpperCase(),
          course: libCourse.trim().toUpperCase(),
          subject: subjectTitle,
          keywords: combinedKeywords,
          file_name: fileName,
          file_url: uploadedFileUrl,
          uploaded_by: adminData?.username || adminData?.name || 'admin'
        });
        uploadedCount += 1;
        setUploadProgress(Math.round((uploadedCount / filesToUpload.length) * 85) + 10);
      };

      for (let start = 0; start < filesToUpload.length; start += CONCURRENCY) {
        const batch = filesToUpload.slice(start, start + CONCURRENCY);
        await Promise.all(batch.map((file, idx) => uploadSingleFile(file, start + idx)));
      }

      if (rowsToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('pyq_documents')
          .insert(rowsToInsert);
        if (insertError) throw insertError;
      }

      try {
        await featureStorageService.logFeatureActivity({
          userId: adminData?.id || 'admin',
          username: adminData?.username || 'admin',
          featureName: 'pyq',
          action: 'upload_pyq_document',
          details: { subject: libSubject, course: libCourse, count: uploadedCount }
        });
      } catch (_) {}

      setUploadProgress(100);
      alert(`${uploadedCount} DU PYQ ${uploadedCount === 1 ? 'Paper' : 'Papers'} uploaded to database successfully!`);
      setLibDept(''); setLibCourse(''); setLibSubject(''); setLibUpc(''); setLibSem(''); setLibYear(''); setLibKeywords(''); setLibFile(null); setLibFiles([]);
      await fetchLibrary(false);
    } catch (err) {
      console.error('Upload Error:', err);
      alert('Upload failed: ' + (err.message || 'Network error'));
    } finally {
      setLibLoading(false);
      setTimeout(() => { setIsUploading(false); setUploadProgress(0); }, 1000);
    }
  };

  const handleOpenEditPaper = (item) => {
    setEditingPaper(item);
    setEditForm({
      dept: item.dept || '',
      course: item.course || '',
      subject: item.subject || '',
      keywords: item.keywords || '',
      file_name: item.file_name || item.fileName || ''
    });
  };

  const handleSaveEditPaper = async (e) => {
    e.preventDefault();
    if (!canUploadPyq || !editingPaper) return;
    setSavingEdit(true);
    try {
      const id = editingPaper.id || editingPaper.$id;
      const updates = {
        dept: editForm.dept.trim().toUpperCase(),
        course: editForm.course.trim().toUpperCase(),
        subject: editForm.subject.trim(),
        keywords: editForm.keywords.trim(),
        file_name: editForm.file_name.trim()
      };
      const { error } = await supabase
        .from('pyq_documents')
        .update(updates)
        .eq('id', id);
      if (error) throw error;

      setLibraryItems((prev) =>
        prev.map((p) => (String(p.id || p.$id) === String(id) ? { ...p, ...updates, fileName: updates.file_name } : p))
      );
      setEditingPaper(null);
    } catch (err) {
      alert('Update failed: ' + (err?.message || 'Error'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDownload = async (item) => {
    const rl = checkClientRateLimit('pyq_download');
    if (!rl.allowed) {
      alert(rl.message);
      return;
    }
    const url = resolvePyqFileUrl(item);
    if (!url) {
      alert('Download link is not available for this paper.');
      return;
    }
    trackEvent('pyq_download', { contentId: item.id || item.$id, contentKind: 'pyq',
      screen: 'pyq', meta: { subject: String(item.subject || '').slice(0, 80),
        upc: String(item.upc || item.upc_code || '').slice(0, 20) } });

    // App popup: show immediately, never awaited — download continues below.
    showAppPopupOnDownload();

    // Increment download count in Supabase & log download activity
    try {
      await supabase
        .from('pyq_documents')
        .update({ downloads_count: (item.downloads_count || 0) + 1 })
        .eq('id', item.id || item.$id);

      try {
        const meta = extractDuMeta(item);
        recordPyqInterest('download', { dept: item.dept, semNumber: meta.semNumber, subject: item.subject });
        setInterestTick(t => t + 1);
      } catch (_) {}

      featureStorageService.logFeatureActivity({
        userId: adminData?.id || 'guest',
        username: adminData?.username || 'user',
        featureName: 'pyq',
        action: 'download_pyq_document',
        details: {
          paper_id: item.id || item.$id,
          subject: item.subject,
          dept: item.dept,
          course: item.course
        }
      });
    } catch (_) {}

    const fileName = item.file_name || item.fileName || `${item.subject || 'PYQ'}.pdf`;

    // Real Blob download (direct fetch + same-origin Cloudflare proxy fallback so cross-origin files always download)
    try {
      let response = await fetch(url).catch(() => null);
      if (!response || !response.ok) {
        response = await fetch(`/api/pyq/proxy?url=${encodeURIComponent(url)}`);
      }
      if (!response.ok) {
        throw new Error(`File unavailable (HTTP ${response.status}). Please ask Admin to re-upload this paper.`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
    } catch (err) {
      if (err?.message?.includes('HTTP 404')) {
        alert(err.message);
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  // Share Entire PYQ PARKING Section (Canonical SEO Landing Link: /pyq)
  const buildSectionShareText = () => {
    const sectionUrl = typeof window !== 'undefined' ? `${window.location.origin}/pyq` : 'https://www.seenly.social/pyq';
    return `🎓 *PYQ PARKING — Delhi University (DU)*\n━━━━━━━━━━━━━━━━━━\n📚 Subject, UPC Code, Year & Semester-wise Previous Year Question Papers\n✅ Instant In-App PDF View & Free Download\n\n🔗 *Open PYQ PARKING:*\n${sectionUrl}\n\n— Shared via *Seenly Social*`;
  };

  const handleShareSection = async () => {
    if (typeof window === 'undefined') return;
    const sectionUrl = `${window.location.origin}/pyq`;
    const shareText = buildSectionShareText();
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'PYQ PARKING — Delhi University Question Papers',
          text: shareText,
          url: sectionUrl
        });
        return;
      }
    } catch (_) {}

    try {
      await navigator.clipboard?.writeText(shareText);
      alert(`PYQ PARKING share card copied!\n${sectionUrl}`);
    } catch (_) {
      alert(`Share PYQ PARKING link:\n${sectionUrl}`);
    }
  };

  // Canonical Deep Link (/pyq?paperId=...)
  const getShareUrl = (paperId) => {
    if (typeof window === 'undefined') return '';
    const origin = window.location.origin;
    return `${origin}/pyq?paperId=${encodeURIComponent(paperId)}`;
  };

  const buildPaperShareMessage = (paper) => {
    if (!paper) return '';
    const url = getShareUrl(paper.id || paper.$id);
    const meta = extractDuMeta(paper);
    const cleanSubject = String(paper.subject || paper.file_name || 'Question Paper').split('//SEO//')[0].trim();
    const lines = [
      `📄 *${cleanSubject}*`,
      `━━━━━━━━━━━━━━━━━━`,
      `🏛️ *University:* Delhi University (DU)`,
      `📚 *Dept / Course:* ${paper.dept || 'DU'} • ${paper.course || 'Course'}`,
    ];
    if (meta.upc) lines.push(`🏷️ *UPC Code:* #${meta.upc}`);
    if (meta.sem) lines.push(`📖 *Semester:* ${meta.sem}`);
    if (meta.year) lines.push(`📅 *Year:* ${meta.year}`);
    lines.push('', `🔗 *Open PDF View & Download:*`, url, '', `✨ *PYQ PARKING* • Seenly Social`);
    return lines.join('\n');
  };

  const handleOpenShareModal = (item) => {
    setActiveSharePaper(item);
    setCopiedLink(false);

    // Increment share counter in database
    try {
      supabase
        .from('pyq_documents')
        .update({ shares_count: (item.shares_count || 0) + 1 })
        .eq('id', item.id || item.$id)
        .then(() => {});

      featureStorageService.logFeatureActivity({
        userId: adminData?.id || 'guest',
        username: adminData?.username || 'user',
        featureName: 'pyq',
        action: 'share_pyq_link',
        details: { paper_id: item.id || item.$id, subject: item.subject }
      });
    } catch (_) {}
  };

  const handleCopyLink = () => {
    if (!activeSharePaper) return;
    const url = getShareUrl(activeSharePaper.id || activeSharePaper.$id);
    navigator.clipboard?.writeText(url);
    setCopiedLink('link');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleCopyShareMessage = () => {
    if (!activeSharePaper) return;
    const msg = buildPaperShareMessage(activeSharePaper);
    navigator.clipboard?.writeText(msg);
    setCopiedLink('msg');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleWhatsAppShare = () => {
    if (!activeSharePaper) return;
    const text = buildPaperShareMessage(activeSharePaper);
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleTelegramShare = () => {
    if (!activeSharePaper) return;
    const url = getShareUrl(activeSharePaper.id || activeSharePaper.$id);
    const meta = extractDuMeta(activeSharePaper);
    const cleanSubject = String(activeSharePaper.subject || 'DU PYQ').split('//SEO//')[0].trim();
    const parts = [cleanSubject, activeSharePaper.course || activeSharePaper.dept, meta.upc ? `#${meta.upc}` : '', meta.year].filter(Boolean);
    const text = `🎓 PYQ PARKING • ${parts.join(' | ')}`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleNativeShare = async () => {
    if (!activeSharePaper) return;
    const url = getShareUrl(activeSharePaper.id || activeSharePaper.$id);
    const cleanSubject = String(activeSharePaper.subject || 'DU PYQ').split('//SEO//')[0].trim();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${cleanSubject} — PYQ PARKING (DU)`,
          text: buildPaperShareMessage(activeSharePaper),
          url
        });
      } catch (_) {}
    } else {
      handleCopyShareMessage();
    }
  };

  // Load user's Cloud-Saved PYQs from Supabase collections
  useEffect(() => {
    const uid = adminData?.id || (typeof window !== 'undefined' ? localStorage.getItem('adminId') : '');
    if (!uid) {
      setSavedPyqIds([]);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from('collections')
          .select('document')
          .eq('collection_name', 'saved_pyq')
          .eq('document->>user_id', String(uid));
        if (!error && Array.isArray(data) && !cancelled) {
          const ids = data
            .map((row) => String(row?.document?.paper_id || ''))
            .filter(Boolean);
          setSavedPyqIds(ids);
        }
      } catch (err) {
        console.warn('Could not load saved PYQs:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [adminData?.id]);

  // Cloud Save / Unsave PYQ Paper
  const toggleSavePyq = async (item) => {
    const uid = adminData?.id || (typeof window !== 'undefined' ? localStorage.getItem('adminId') : '');
    if (!uid) {
      alert('Please sign in to save PYQs to your cloud library.');
      return;
    }
    const paperId = String(item.id || item.$id || '');
    if (!paperId) return;
    const docId = `pyq_${uid}__${paperId}`;
    const alreadySaved = savedPyqIds.includes(paperId);

    setSavingPyqId(paperId);
    try {
      if (alreadySaved) {
        const { error } = await supabase
          .from('collections')
          .delete()
          .eq('id', docId);
        if (error) throw error;
        setSavedPyqIds((prev) => prev.filter((id) => id !== paperId));
        featureStorageService.logFeatureActivity({
          userId: uid,
          username: adminData?.username || 'user',
          featureName: 'pyq',
          action: 'unsave_pyq_document',
          details: { paper_id: paperId, subject: item.subject }
        });
      } else {
        const nowIso = new Date().toISOString();
        const { error } = await supabase
          .from('collections')
          .upsert(
            [
              {
                id: docId,
                collection_name: 'saved_pyq',
                document: {
                  user_id: String(uid),
                  paper_id: paperId,
                  paper_data: item,
                  saved_at: nowIso
                },
                updated_at: nowIso
              }
            ],
            { onConflict: 'id' }
          );
        if (error) throw error;
        setSavedPyqIds((prev) => (prev.includes(paperId) ? prev : [...prev, paperId]));
        featureStorageService.logFeatureActivity({
          userId: uid,
          username: adminData?.username || 'user',
          featureName: 'pyq',
          action: 'save_pyq_document',
          details: { paper_id: paperId, subject: item.subject }
        });
      }
    } catch (err) {
      console.error('PYQ cloud save error:', err);
      alert('Could not update saved PYQ in cloud. Please try again.');
    } finally {
      setSavingPyqId('');
    }
  };

  // Admin Deep Clean Delete (DB + Storage + Saved Bookmarks)
  const handleConfirmDeletePyq = async () => {
    const item = deleteConfirmPaper;
    if (!item) return;
    if (!canUploadPyq) {
      alert("Unauthorized: Only verified Seenly Admins can delete PYQ papers.");
      setDeleteConfirmPaper(null);
      return;
    }

    const paperId = String(item.id || item.$id || '');
    if (!paperId) return;
    const fileUrl = String(item.file_url || item.fileId || '');
    const fileName = String(item.file_name || item.fileName || '');

    setDeletingPyqId(paperId);
    let storageDeleted = false;

    try {
      // 1. Delete physical file from Cloudflare Pages R2 Function (/api/pyq/delete)
      if (fileUrl.includes('.r2.dev/') || fileUrl.includes('/api/pyq/file')) {
        try {
          let key = '';
          if (fileUrl.includes('/api/pyq/file')) {
            key = new URL(fileUrl, window.location.origin).searchParams.get('key') || '';
          } else {
            key = fileUrl.split('.r2.dev/')[1].split('?')[0];
          }
          const delRes = await fetch('/api/pyq/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: paperId, file_url: fileUrl, key })
          });
          if (delRes.ok) storageDeleted = true;
        } catch (_) {}
      }

      // 2. If file is hosted in Supabase Storage, remove it directly from bucket
      if (fileUrl.includes('/storage/v1/object/public/')) {
        try {
          const afterPublic = fileUrl.split('/storage/v1/object/public/')[1] || '';
          const slashIdx = afterPublic.indexOf('/');
          if (slashIdx > 0) {
            const bucket = afterPublic.slice(0, slashIdx);
            const objectPath = decodeURIComponent(afterPublic.slice(slashIdx + 1).split('?')[0]);
            const { error: stErr } = await supabase.storage.from(bucket).remove([objectPath]);
            if (!stErr) storageDeleted = true;
          }
        } catch (_) {}
      }

      // 3. Delete main row from Supabase pyq_documents
      const { error: dbErr } = await supabase
        .from('pyq_documents')
        .delete()
        .eq('id', paperId);
      if (dbErr) throw dbErr;

      // 4. Deep-clean all users' cloud bookmarks referencing this paper
      try {
        await supabase
          .from('collections')
          .delete()
          .eq('collection_name', 'saved_pyq')
          .eq('document->>paper_id', paperId);
      } catch (_) {}

      // 5. Log Admin audit activity
      try {
        featureStorageService.logFeatureActivity({
          userId: adminData?.id || 'admin',
          username: adminData?.username || 'admin',
          featureName: 'pyq',
          action: 'deep_delete_pyq_document',
          details: { paper_id: paperId, subject: item.subject, file_url: fileUrl, storage_cleaned: storageDeleted }
        });
      } catch (_) {}

      // 6. Update UI state immediately
      setLibraryItems((prev) => prev.filter((p) => String(p.id || p.$id) !== paperId));
      setSavedPyqIds((prev) => prev.filter((id) => id !== paperId));
      if (viewingPaper && String(viewingPaper.id || viewingPaper.$id) === paperId) {
        setViewingPaper(null);
      }
      setDeleteConfirmPaper(null);
      alert(`PYQ "${item.subject || fileName}" permanently deleted from Database & Storage.`);
    } catch (err) {
      console.error('Deep clean PYQ delete failed:', err);
      alert('Delete failed: ' + (err?.message || 'Could not remove paper from database.'));
    } finally {
      setDeletingPyqId('');
    }
  };

  // In-app View Handler (with live availability check so 404 HTML never shows raw inside iframe)
  const handleViewPaper = (item) => {
    trackEvent('pyq_open', { contentId: item.id || item.$id, contentKind: 'pyq',
      screen: 'pyq', meta: { subject: String(item.subject || '').slice(0, 80),
        upc: String(item.upc || item.upc_code || '').slice(0, 20) } });
    setUseGoogleViewer(false);
    setViewerFileError('');
    setViewingPaper(item);
    const url = resolvePyqFileUrl(item);
    if (url) {
      fetch(url, { method: 'HEAD' })
        .then((res) => {
          if (!res.ok) {
            setViewerFileError(`File not found in cloud storage (HTTP ${res.status}). Admin can delete and re-upload this paper.`);
          }
        })
        .catch(() => {});
    }
    try {
      const meta = extractDuMeta(item);
      recordPyqInterest('view', { dept: item.dept, semNumber: meta.semNumber, subject: item.subject });
      setInterestTick(t => t + 1);
      featureStorageService.logFeatureActivity({
        userId: adminData?.id || 'guest',
        username: adminData?.username || 'user',
        featureName: 'pyq',
        action: 'view_pyq_document',
        details: { paper_id: item.id || item.$id, subject: item.subject }
      });
    } catch (_) {}
  };

  // Multi-Select & Group Bundle Share Helpers
  const toggleSelectPaper = (paperId) => {
    const id = String(paperId || '');
    if (!id) return;
    setSelectedPaperIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const getBundleShareUrl = (papers) => {
    if (typeof window === 'undefined') return '';
    const ids = (papers || []).map((p) => String(p.id || p.$id)).filter(Boolean);
    return `${window.location.origin}/pyq?papers=${encodeURIComponent(ids.join(','))}`;
  };

  const handleOpenBundleShare = () => {
    const chosen = libraryItems.filter((item) => selectedPaperIds.includes(String(item.id || item.$id)));
    if (chosen.length === 0) return;
    setCopiedBundleLink(false);
    setBundleSharePapers(chosen);
  };

  const buildBundleShareText = (papers) => {
    if (!papers?.length) return '';
    const bundleUrl = getBundleShareUrl(papers);
    const listText = papers
      .map((p, idx) => {
        const meta = extractDuMeta(p);
        const info = [p.course || p.dept, meta.upc ? `#${meta.upc}` : '', meta.sem, meta.year].filter(Boolean).join(' • ');
        const singleUrl = getShareUrl(p.id || p.$id);
        return `${idx + 1}. *${replaceRomanSemestersInText(p.subject?.split('//SEO//')[0].trim())}*\n   _${info}_\n   🔗 ${singleUrl}`;
      })
      .join('\n\n');
    return `🎓 *PYQ PARKING — ${papers.length} Papers Bundle*\n━━━━━━━━━━━━━━━━━━\n${listText}\n\n📦 *Open All ${papers.length} Papers Together:*\n${bundleUrl}\n\n✨ Shared via *PYQ PARKING* • Seenly Social`;
  };

  const handleCopyBundleLink = () => {
    if (!bundleSharePapers?.length) return;
    const url = getBundleShareUrl(bundleSharePapers);
    navigator.clipboard?.writeText(url);
    setCopiedBundleLink('link');
    setTimeout(() => setCopiedBundleLink(false), 2500);
  };

  const handleCopyBundleMessage = () => {
    if (!bundleSharePapers?.length) return;
    navigator.clipboard?.writeText(buildBundleShareText(bundleSharePapers));
    setCopiedBundleLink('msg');
    setTimeout(() => setCopiedBundleLink(false), 2500);
  };

  const handleWhatsAppBundleShare = () => {
    if (!bundleSharePapers?.length) return;
    const text = buildBundleShareText(bundleSharePapers);
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleTelegramBundleShare = () => {
    if (!bundleSharePapers?.length) return;
    const url = getBundleShareUrl(bundleSharePapers);
    const text = buildBundleShareText(bundleSharePapers);
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank');
  };

  // Filter Items (pre-indexed smart fuzzy/similar search across all papers + Dept + Year + Semester)
  const interestProfile = useMemo(() => getPyqInterestProfile(), [interestTick]);
  const indexedLibraryItems = useMemo(() => buildPyqSearchIndex(libraryItems), [libraryItems]);
  const filteredItems = useMemo(() => {
    return searchAndFilterPyqIndex(indexedLibraryItems, {
      searchQuery,
      selectedDept,
      selectedYear,
      selectedSem,
      savedPyqIds,
      showSavedOnly,
      sharedSessionIds,
      interestProfile
    });
  }, [indexedLibraryItems, searchQuery, selectedDept, selectedYear, selectedSem, savedPyqIds, showSavedOnly, sharedSessionIds, interestProfile]);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2 || loading) return;
    const key = `${trimmed.toLowerCase()}|${selectedDept}|${selectedYear}|${selectedSem}`;
    if (lastLoggedSearchRef.current === key) return;

    const timer = setTimeout(() => {
      lastLoggedSearchRef.current = key;
      try {
        recordPyqInterest('search', {
          dept: selectedDept,
          semNumber: parseSemesterToken(selectedSem.split(' ')[0]) || 0,
          query: trimmed
        });
        featureStorageService.logFeatureActivity({
          userId: adminData?.id || 'guest',
          username: adminData?.username || 'user',
          featureName: 'pyq',
          action: 'search_pyq_documents',
          details: {
            query: trimmed,
            results_count: filteredItems.length,
            dept: selectedDept,
            year: selectedYear,
            sem: selectedSem
          }
        });
      } catch (_) {}
    }, 1200);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedDept, selectedYear, selectedSem, filteredItems.length, loading]);

  const targetIndex = highlightedPaperId
    ? filteredItems.findIndex((item) => String(item.id || item.$id) === String(highlightedPaperId))
    : -1;
  const effectiveVisibleCount = targetIndex >= 0 ? Math.max(visibleCount, targetIndex + 1) : visibleCount;
  const visibleItems = filteredItems.slice(0, effectiveVisibleCount);

  const allDepts = ['ALL', ...new Set(libraryItems.map(i => i.dept).filter(Boolean))];
  const allYears = ['ALL', ...new Set(libraryItems.map(i => extractDuMeta(i).year).filter(Boolean))].sort((a, b) => (a === 'ALL' ? -1 : b === 'ALL' ? 1 : b.localeCompare(a)));
  const allSems = ['ALL', ...new Set(libraryItems.map(i => extractDuMeta(i).sem).filter(Boolean))].sort((a, b) => {
    if (a === 'ALL') return -1;
    if (b === 'ALL') return 1;
    const numA = parseSemesterToken(a.split(' ')[0]) || 99;
    const numB = parseSemesterToken(b.split(' ')[0]) || 99;
    return numA - numB;
  });

  const similarSharedPapers = useMemo(() => {
    const refs = bundleFilterIds.length > 0
      ? libraryItems.filter((i) => bundleFilterIds.includes(String(i.id || i.$id)))
      : highlightedPaperId
        ? libraryItems.filter((i) => String(i.id || i.$id) === String(highlightedPaperId))
        : [];
    if (refs.length === 0) return [];
    return getSimilarPyqPapers(refs, libraryItems, 6);
  }, [bundleFilterIds, highlightedPaperId, libraryItems]);

  const similarViewingPapers = useMemo(() => {
    if (!viewingPaper) return [];
    return getSimilarPyqPapers([viewingPaper], libraryItems, 4);
  }, [viewingPaper, libraryItems]);

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 sm:gap-5 text-[#2B2315] font-sans pb-20">
      
      {/* 1. Modern 2-Row Mobile-First Header Card (Zero overlap or truncation on any screen) */}
      <div className="rounded-2xl p-4 sm:px-5 sm:py-4 bg-[#142a20] text-[#f5ebd8] shadow-md border border-[#244737]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {/* Top / Left: Icon + Full Title + Count */}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#d4af37] text-[#142a20] flex items-center justify-center shadow-sm shrink-0">
                <GraduationCap size={20} className="stroke-[2.3]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-serif font-black tracking-tight text-white">
                    PYQ PARKING
                  </h2>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/15 text-[#d7ebe0] font-semibold">
                    {libraryItems.length} {libraryItems.length === 1 ? 'Paper' : 'Papers'}
                  </span>
                </div>
              </div>
            </div>

            {/* Mobile-only Sync button on Row 1 right */}
            <button
              onClick={() => fetchLibrary(true)}
              disabled={loading}
              title="Sync Papers"
              className="sm:hidden p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#f5ebd8] transition-colors cursor-pointer border border-white/15 shrink-0"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Bottom / Right: Insta Follow + Share + Desktop Sync */}
          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2.5 sm:pt-0 border-t border-white/10 sm:border-t-0">
            <a
              href="https://www.instagram.com/preetam_vidrohi/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-pink-200 hover:text-white transition-colors"
            >
              <svg className="w-3.5 h-3.5 shrink-0 text-pink-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
              <span>Follow @preetam_vidrohi</span>
              <ArrowUpRight size={13} className="shrink-0 text-pink-300" />
            </a>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleShareSection}
                title="Share PYQ PARKING"
                className="px-3 py-1.5 rounded-xl bg-[#d4af37] hover:bg-[#e3be46] text-[#142a20] text-xs font-black flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
              >
                <Share2 size={13} />
                <span>Share</span>
              </button>
              <button
                onClick={() => fetchLibrary(true)}
                disabled={loading}
                title="Sync Papers"
                className="hidden sm:flex px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#f5ebd8] text-xs font-bold items-center gap-1.5 transition-colors cursor-pointer border border-white/15"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                <span>Sync</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <AppDownloadBanner resetSignal={appStripResetSignal} />
      <AppDownloadPopup
        open={showAppPopup}
        onDismiss={dismissAppPopup}
        onAutoClose={() => setShowAppPopup(false)}
      />

      {/* 2. Search & Department Filter */}
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search subject, course or code..."
            className="w-full pl-10 pr-9 py-3 rounded-2xl bg-white border border-[#2B2315]/12 text-[#2B2315] placeholder-gray-400 text-[13px] font-semibold shadow-xs focus:outline-none focus:border-[#3A125E] focus:ring-2 focus:ring-[#3A125E]/10 transition-all"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-gray-500 hover:text-black bg-gray-100 rounded-full w-5 h-5 flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>

        {/* Multi-Share Active Bundle Dock (Directly below Search Bar so always visible) */}
        {selectMode && (
          <div className="sticky top-2 z-[90] w-full bg-[#142a20] text-white rounded-2xl p-3 shadow-xl border border-[#d4af37]/50 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-[#d4af37] text-[#142a20] font-black">
                  {selectedPaperIds.length} Selected
                </span>
                <span className="text-[#d7ebe0] text-[11px]">Tap papers below to add/remove from bundle</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedPaperIds(filteredItems.map((i) => String(i.id || i.$id)))}
                  className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                >
                  All ({filteredItems.length})
                </button>
                {selectedPaperIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPaperIds([])}
                    className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-red-200 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  disabled={selectedPaperIds.length === 0}
                  onClick={handleOpenBundleShare}
                  className="px-3 py-1.5 rounded-xl bg-[#d4af37] hover:bg-[#e3be46] text-[#142a20] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                >
                  <Share2 size={13} />
                  Share Bundle ({selectedPaperIds.length})
                </button>
              </div>
            </div>

            {selectedPaperIds.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 hide-scrollbar">
                {libraryItems
                  .filter((p) => selectedPaperIds.includes(String(p.id || p.$id)))
                  .map((p) => {
                    const pid = String(p.id || p.$id);
                    const pMeta = extractDuMeta(p);
                    return (
                      <span
                        key={`sel-${pid}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 border border-[#d4af37]/35 text-[11px] font-semibold text-[#f5ebd8] shrink-0 max-w-[220px]"
                      >
                        <span className="truncate">
                          {replaceRomanSemestersInText(p.subject?.split('//SEO//')[0].trim())}
                          {pMeta.sem ? ` (${pMeta.sem})` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleSelectPaper(pid)}
                          className="text-[#f3d678] hover:text-white font-black cursor-pointer"
                          title="Remove"
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* Dept + Year + Semester Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {allDepts.length > 1 && (
            <div className="flex gap-1.5 overflow-x-auto hide-scrollbar pb-0.5 flex-1 min-w-0">
              {allDepts.map(dept => (
                <button
                  key={dept}
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase transition-all whitespace-nowrap cursor-pointer ${
                    selectedDept === dept 
                      ? 'bg-[#3A125E] text-white shadow-xs' 
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          )}

          {(allYears.length > 1 || allSems.length > 1) && (
            <div className="flex items-center gap-1.5 shrink-0">
              {allYears.length > 1 && (
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="px-2.5 py-1 rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-[#2B2315] outline-none cursor-pointer"
                >
                  {allYears.map((y) => (
                    <option key={y} value={y}>{y === 'ALL' ? 'All Years' : y}</option>
                  ))}
                </select>
              )}
              {allSems.length > 1 && (
                <select
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(e.target.value)}
                  className="px-2.5 py-1 rounded-xl bg-white border border-gray-200 text-[11px] font-bold text-[#2B2315] outline-none cursor-pointer"
                >
                  {allSems.map((s) => (
                    <option key={s} value={s}>{s === 'ALL' ? 'All Semesters' : s}</option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 3. Admin Upload Terminal (Bulk Multi-PDF + Auto UPC/Sem/Year Detection) */}
      {canUploadPyq && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#142a20] border border-[#d4af37]/40 text-white shadow-lg">
          <div className="flex items-center justify-between gap-2 text-[#e7c766] text-xs font-bold uppercase tracking-wider mb-3">
            <span className="flex items-center gap-2">
              <Upload size={14} />
              Admin Bulk PYQ Upload (Cloudflare R2 + Auto UPC/Year/Sem)
            </span>
          </div>
          <form onSubmit={handleLibraryUpload} className="flex flex-col gap-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <input 
                type="text" 
                required 
                placeholder="Dept (AEC, COMMERCE, CS)" 
                value={libDept} 
                onChange={e => setLibDept(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
              />
              <input 
                type="text" 
                required 
                placeholder="Course (B.COM, B.A, COMMON)" 
                value={libCourse} 
                onChange={e => setLibCourse(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
              />
              <input 
                type="text" 
                required 
                placeholder="Subject Name" 
                value={libSubject} 
                onChange={e => setLibSubject(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37] col-span-2 sm:col-span-1"
              />
              <input 
                type="text" 
                placeholder="UPC Code (auto from file)" 
                value={libUpc} 
                onChange={e => setLibUpc(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
              />
              <input 
                type="text" 
                placeholder="Semester (e.g. Sem III)" 
                value={libSem} 
                onChange={e => setLibSem(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
              />
              <input 
                type="text" 
                placeholder="Year (e.g. 2025)" 
                value={libYear} 
                onChange={e => setLibYear(e.target.value)} 
                className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
              />
            </div>
            <input 
              type="text" 
              placeholder="Extra Keywords / Tags (optional)" 
              value={libKeywords} 
              onChange={e => setLibKeywords(e.target.value)} 
              className="p-2.5 rounded-xl bg-black/40 border border-white/20 text-white text-xs outline-none focus:border-[#d4af37]"
            />

            <div className="flex items-center gap-3 bg-black/30 p-2.5 rounded-xl border border-white/10 flex-wrap">
              <input 
                type="file" 
                multiple
                accept=".pdf,image/*"
                required 
                onChange={e => {
                  const chosen = Array.from(e.target.files || []);
                  setLibFiles(chosen);
                  setLibFile(chosen[0] || null);
                }} 
                className="flex-1 text-xs text-white/80"
              />
              <button 
                type="submit" 
                disabled={libLoading}
                className="px-5 py-2 rounded-xl bg-[#d4af37] hover:bg-[#e3be46] text-[#142a20] font-black text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
              >
                {libLoading ? "Uploading..." : (libFiles.length > 1 ? `Publish ${libFiles.length} Papers` : "Publish Paper")}
              </button>
            </div>

            {isUploading && (
              <div className="w-full bg-black/60 p-2 rounded-lg border border-white/10">
                <div className="flex justify-between text-[11px] text-emerald-400 font-bold mb-1">
                  <span>Uploading to Database & Storage...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 transition-all duration-200" style={{ width: `${uploadProgress}%` }}></div>
                </div>
              </div>
            )}
          </form>
        </div>
      )}

      {/* 4. Directory Papers List */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2B2315]/10 pb-2.5">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <h3 className="font-serif font-black text-base sm:text-lg text-[#2B2315] truncate">
            Question Papers
          </h3>
          <span className="text-[#9333ea] text-xs font-sans font-bold shrink-0">
            ({filteredItems.length})
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectMode((m) => !m);
              if (selectMode) setSelectedPaperIds([]);
            }}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer border ${
              selectMode
                ? 'bg-[#3A125E] text-white border-[#3A125E]'
                : 'bg-white text-[#3A125E] border-[#3A125E]/25 hover:bg-purple-50'
            }`}
          >
            <Check size={12} />
            {selectMode ? 'Done' : 'Multi-Share'}
          </button>
          <div className="flex items-center gap-1 bg-[#f3ede2] p-0.5 rounded-xl border border-[#e5d9c3]">
          <button
            type="button"
            onClick={() => setShowSavedOnly(false)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              !showSavedOnly
                ? 'bg-[#3A125E] text-white shadow-xs'
                : 'text-[#5b4d37] hover:bg-white/60'
            }`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setShowSavedOnly(true)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
              showSavedOnly
                ? 'bg-[#3A125E] text-white shadow-xs'
                : 'text-[#5b4d37] hover:bg-white/60'
            }`}
          >
            <Bookmark size={11} className={showSavedOnly ? 'fill-current' : ''} />
            Saved ({savedPyqIds.length})
          </button>
          </div>
        </div>
        {sharedSessionIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setSharedSessionIds([]);
              setHighlightedPaperId(null);
            }}
            className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-100 hover:bg-purple-200 text-[#3A125E] font-bold cursor-pointer"
            title="Clear shared pinning & return to normal order"
          >
            ★ {sharedSessionIds.length} Shared ×
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[1, 2].map((n) => (
            <div key={n} className="p-4 rounded-2xl bg-white border border-gray-200 animate-pulse space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-200 rounded w-1/3" />
                  <div className="h-4 bg-gray-200 rounded w-3/4" />
                </div>
              </div>
              <div className="h-8 bg-gray-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300 p-8">
          <div className="text-4xl mb-2">📂</div>
          <h4 className="font-bold text-gray-800">{loadError ? 'Papers could not load' : 'No question papers found'}</h4>
          <p className="text-xs text-gray-500 mt-1">{loadError ? 'Network issue — papers are safe. Tap retry.' : 'Try searching another subject or clear filter'}</p>
          {loadError && (
            <button onClick={() => fetchLibrary()} className="mt-4 px-5 py-2 rounded-full bg-[#0a2b21] text-white text-sm font-bold">Retry</button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-1 gap-3.5">
            {visibleItems.map(item => {
            const itemId = String(item.id || item.$id);
            const sharedRank = sharedSessionIds.indexOf(itemId);
            const isTargeted = sharedRank >= 0 || (highlightedPaperId && itemId === String(highlightedPaperId));
            const isSelected = selectedPaperIds.includes(itemId);
            return (
              <div 
                key={itemId}
                ref={el => (paperRefs.current[itemId] = el)}
                onClick={selectMode ? () => toggleSelectPaper(itemId) : undefined}
                style={{
                  contentVisibility: 'auto',
                  containIntrinsicSize: '170px',
                  backgroundImage:
                    'radial-gradient(circle at 100% 0%, rgba(212, 175, 55, 0.16) 0%, transparent 45%), repeating-linear-gradient(45deg, rgba(212, 175, 55, 0.035) 0px, rgba(212, 175, 55, 0.035) 1px, transparent 1px, transparent 10px)'
                }}
                className={`p-4 rounded-2xl bg-[#5c0d1b] text-[#fdf8ee] border transition-all duration-200 flex flex-col justify-between shadow-md relative overflow-hidden ${
                  selectMode ? 'cursor-pointer ' : ''
                }${
                  isSelected
                    ? 'border-[#f3d678] ring-2 ring-[#d4af37]/60 shadow-lg'
                    : isTargeted 
                    ? 'border-[#f3d678] ring-4 ring-[#d4af37]/40 shadow-xl -translate-y-0.5' 
                    : 'border-[#d4af37]/40 hover:border-[#f3d678] hover:shadow-lg'
                }`}
              >
                {isTargeted && (
                  <div className="absolute top-0 right-0 bg-[#d4af37] text-[#3a0710] text-[9px] font-black uppercase px-3 py-0.5 rounded-bl-lg tracking-wider shadow">
                    {sharedRank >= 0 && sharedSessionIds.length > 1 ? `#${sharedRank + 1} Shared` : 'Shared Paper'}
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {/* Left Royal Gold Document Icon Badge */}
                  <div className="w-10 h-10 rounded-xl bg-[#d4af37]/20 border border-[#d4af37]/45 flex items-center justify-center text-[#f3d678] shrink-0 mt-0.5 shadow-inner">
                    <FileText size={18} />
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Badges (Dept, Course, UPC, Sem, Year) & Single-Line Date + Inline Checkbox */}
                    {(() => {
                      const meta = extractDuMeta(item);
                      return (
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                            <span className="px-2 py-0.5 rounded-md bg-[#d4af37]/20 text-[#f7de88] border border-[#d4af37]/35 font-black text-[10px] uppercase font-mono">
                              {item.dept}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-white/10 text-[#fdf8ee] border border-white/15 font-extrabold text-[10px] uppercase font-mono">
                              {item.course}
                            </span>
                            {meta.upc && (
                              <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[#e7c766] border border-[#d4af37]/25 font-mono text-[9.5px]">
                                #{meta.upc}
                              </span>
                            )}
                            {meta.sem && (
                              <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-white/90 font-mono text-[9.5px]">
                                {meta.sem}
                              </span>
                            )}
                            {meta.year && (
                              <span className="px-1.5 py-0.5 rounded-md bg-[#123524] text-[#b7e4c7] border border-emerald-400/25 font-mono text-[9.5px] font-bold">
                                {meta.year}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] text-[#e7c766]/85 font-mono whitespace-nowrap">
                              {new Date(item.created_at || item.$createdAt || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                            </span>
                            {selectMode && (
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                                isSelected ? 'bg-[#d4af37] border-[#f3d678] text-[#3a0710]' : 'bg-white/15 border-white/40'
                              }`}>
                                {isSelected && <Check size={12} strokeWidth={3} />}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Subject Title */}
                    <h4 className="font-serif font-bold text-[15px] sm:text-base text-white leading-snug line-clamp-2">
                      {replaceRomanSemestersInText(item.subject?.split('//SEO//')[0].trim())}
                    </h4>

                    {/* Clean File Name & Keywords */}
                    <p className="text-[11px] text-[#f5ebd8]/75 font-mono mt-0.5 truncate">
                      {replaceRomanSemestersInText(item.file_name || item.fileName || 'Question_Paper.pdf')}
                      {item.keywords ? ` • ${replaceRomanSemestersInText(item.keywords)}` : ''}
                    </p>
                  </div>
                </div>

                {/* Clean Unified Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-[#d4af37]/20">
                  <div className="flex items-center gap-1.5">
                    {/* Cloud Save / Bookmark Button */}
                    {(() => {
                      const paperKey = String(item.id || item.$id);
                      const isSaved = savedPyqIds.includes(paperKey);
                      const isSaving = savingPyqId === paperKey;
                      return (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); toggleSavePyq(item); }}
                          disabled={isSaving}
                          title={isSaved ? "Saved in Cloud" : "Save PYQ to Cloud"}
                          className={`px-2.5 py-1.5 rounded-xl font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors border ${
                            isSaved
                              ? 'bg-[#d4af37] text-[#3a0710] border-[#f3d678]'
                              : 'bg-white/12 hover:bg-white/20 text-[#fdf8ee] border-white/15'
                          }`}
                        >
                          <Bookmark size={12} className={isSaved ? 'fill-current' : ''} />
                          <span className="hidden xs:inline">{isSaving ? '...' : isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      );
                    })()}

                    {/* In-App View Button */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleViewPaper(item); }}
                      title="View Paper Inside App"
                      className="px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye size={12} />
                      View
                    </button>

                    {/* Sundar Share Button */}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleOpenShareModal(item); }}
                      title="Share Link"
                      className="px-2 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 text-[#f3d678] border border-[#d4af37]/30 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Share2 size={12} />
                    </button>

                    {/* Admin-Only Edit & Deep Clean Delete Buttons */}
                    {canUploadPyq && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleOpenEditPaper(item); }}
                          title="Admin: Edit PYQ Details"
                          className="px-2 py-1.5 rounded-xl bg-black/30 hover:bg-black/50 text-amber-200 border border-amber-300/30 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setDeleteConfirmPaper(item); }}
                          disabled={deletingPyqId === String(item.id || item.$id)}
                          title="Admin: Deep Clean Delete (DB + Storage)"
                          className="px-2 py-1.5 rounded-xl bg-black/30 hover:bg-black/50 text-red-200 border border-red-300/30 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Trash2 size={12} />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Primary Download CTA (Royal Emerald Green + Royal Gold) */}
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleDownload(item); }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#123524] hover:bg-[#194731] text-[#f3d678] border border-[#d4af37]/65 font-black text-[11px] flex items-center gap-1.5 shadow-md cursor-pointer active:scale-95 transition-all shrink-0"
                  >
                    <Download size={12} />
                    Download
                  </button>
                </div>
              </div>
            );
          })}
          </div>
          {filteredItems.length > effectiveVisibleCount && (
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 pb-4">
              <button
                type="button"
                onClick={() => setVisibleCount(prev => prev + 40)}
                className="px-5 py-2.5 rounded-xl bg-[#142a20] hover:bg-[#1e3d2f] text-[#f5ebd8] border border-[#d4af37]/40 font-bold text-xs shadow-sm cursor-pointer transition-colors"
              >
                Load More Papers ({filteredItems.length - effectiveVisibleCount} remaining)
              </button>
              <button
                type="button"
                onClick={() => setVisibleCount(filteredItems.length)}
                className="px-4 py-2.5 rounded-xl bg-[#FAF7EE] hover:bg-[#f0e9d2] text-[#2B2315] border border-[#d4af37]/45 font-bold text-xs cursor-pointer transition-colors"
              >
                Show All ({filteredItems.length})
              </button>
            </div>
          )}

          {/* Similar & Same-Semester PYQs Suggestions (for Shared Papers / Bundles) */}
          {similarSharedPapers.length > 0 && (
            <div className="mt-4 rounded-2xl border border-[#d4af37]/40 bg-[#FAF7EE] p-4 space-y-3 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-serif font-black text-sm text-[#142a20] flex items-center gap-1.5">
                    <Sparkles size={14} className="text-[#d4af37]" />
                    Similar &amp; Same-Semester PYQs
                  </h4>
                  <p className="text-[11px] text-[#2B2315]/70">
                    Closest related papers matching semester, department &amp; subject
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#142a20] text-[#f3d678]">
                  {similarSharedPapers.length} Suggested
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {similarSharedPapers.map((sim) => {
                  const sMeta = extractDuMeta(sim);
                  return (
                    <div key={`sim-${sim.id || sim.$id}`} className="p-3 rounded-xl bg-white border border-[#e5d9c3] flex items-center justify-between gap-2 shadow-xs">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 flex-wrap mb-0.5">
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#142a20]/10 text-[#142a20] uppercase">{sim.dept}</span>
                          {sMeta.sem && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-[#3A125E]">{sMeta.sem}</span>}
                          {sMeta.year && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">{sMeta.year}</span>}
                        </div>
                        <p className="text-xs font-bold text-[#2B2315] truncate">
                          {replaceRomanSemestersInText(sim.subject?.split('//SEO//')[0].trim())}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleViewPaper(sim)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#3A125E] hover:bg-[#2b0f42] text-white text-[10px] font-bold cursor-pointer"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownload(sim)}
                          className="px-2 py-1.5 rounded-lg bg-[#142a20] hover:bg-[#1e3d2f] text-[#f3d678] text-[10px] font-bold cursor-pointer"
                          title="Download"
                        >
                          <Download size={11} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. PYQ PARKING ROYAL SHARE CARD & DEEP LINK MODAL */}
      {activeSharePaper && (() => {
        const meta = extractDuMeta(activeSharePaper);
        const cleanSubject = String(activeSharePaper.subject || 'Question Paper').split('//SEO//')[0].trim();
        const shareUrl = getShareUrl(activeSharePaper.id || activeSharePaper.$id);
        return (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[99999] flex items-center justify-center p-3 animate-in fade-in duration-200" onClick={() => setActiveSharePaper(null)}>
            <div className="w-full max-w-md bg-[#FAF7EE] rounded-3xl overflow-hidden shadow-2xl border border-[#d4af37]/30 text-[#2B2315] animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
              
              {/* Header */}
              <div className="px-4 py-3.5 bg-[#142a20] text-white flex items-center justify-between border-b border-[#d4af37]/30">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#d4af37] text-[#142a20] flex items-center justify-center font-black shrink-0">
                    <GraduationCap size={17} />
                  </div>
                  <div>
                    <h4 className="font-serif font-black text-sm text-white tracking-tight">PYQ PARKING • Share Card</h4>
                    <p className="text-[10px] text-[#b7d4c2]">Direct View & Instant PDF Download Card</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={() => setActiveSharePaper(null)}
                  className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-4 flex flex-col gap-3.5">
                {/* Royal Red + Gold Visual Preview Card */}
                <div className="p-4 rounded-2xl bg-[#5c0d1b] text-[#fdf8ee] border border-[#d4af37]/50 shadow-md flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black tracking-wider uppercase text-[#f3d678] flex items-center gap-1">
                      🎓 PYQ PARKING • DU
                    </span>
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="px-2 py-0.5 rounded bg-[#d4af37]/20 text-[#f7de88] font-mono text-[9.5px] font-bold">
                        {activeSharePaper.dept}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white/10 text-white font-mono text-[9.5px] font-bold">
                        {activeSharePaper.course}
                      </span>
                    </div>
                  </div>
                  <h5 className="font-serif font-bold text-base text-white leading-snug line-clamp-2">
                    {cleanSubject}
                  </h5>
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
                    {meta.upc && <span className="px-2 py-0.5 rounded bg-black/30 text-[#f3d678]">UPC #{meta.upc}</span>}
                    {meta.sem && <span className="px-2 py-0.5 rounded bg-white/10 text-white">{meta.sem}</span>}
                    {meta.year && <span className="px-2 py-0.5 rounded bg-[#123524] text-[#b7e4c7] font-bold">{meta.year}</span>}
                  </div>
                  <p className="text-[10px] text-[#f5ebd8]/75 font-mono truncate pt-1 border-t border-[#d4af37]/20">
                    {activeSharePaper.file_name || activeSharePaper.fileName || 'Question_Paper.pdf'}
                  </p>
                </div>

                {/* Formatted Card Message Copy + Link Copy */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-gray-600 uppercase font-mono">
                      Direct Paper Link
                    </label>
                    <button
                      type="button"
                      onClick={handleCopyShareMessage}
                      className="text-[11px] font-bold text-[#142a20] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      {copiedLink === 'msg' ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                      {copiedLink === 'msg' ? 'Card Message Copied!' : 'Copy Formatted Card Msg'}
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-white border border-gray-200">
                    <input
                      type="text"
                      readOnly
                      value={shareUrl}
                      className="w-full bg-transparent text-xs font-mono text-gray-700 outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={handleCopyLink}
                      className="px-3 py-1.5 rounded-lg bg-[#142a20] hover:bg-[#1e3d2f] text-[#f3d678] font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer active:scale-95 transition-transform"
                    >
                      {copiedLink === 'link' || copiedLink === true ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                      {copiedLink === 'link' || copiedLink === true ? 'Copied' : 'Copy Link'}
                    </button>
                  </div>
                </div>

                {/* Instant Social Channels */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="py-2.5 rounded-xl bg-[#123524] hover:bg-[#17442e] text-[#b7e4c7] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Send size={13} />
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={handleTelegramShare}
                    className="py-2.5 rounded-xl bg-[#0c4a6e] hover:bg-[#0e5a85] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Send size={13} />
                    Telegram
                  </button>
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="py-2.5 rounded-xl bg-white hover:bg-gray-100 border border-gray-300 text-[#2B2315] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Share2 size={13} />
                    More
                  </button>
                </div>

                {copiedLink && (
                  <div className="text-center text-xs font-bold text-emerald-700 bg-emerald-50 py-1.5 rounded-lg border border-emerald-200">
                    {copiedLink === 'msg' ? 'Formatted PYQ PARKING card message copied!' : 'Direct paper link copied!'}
                  </div>
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* 6. In-App PYQ Document Viewer Modal */}
      {viewingPaper && (() => {
        const paperKey = String(viewingPaper.id || viewingPaper.$id || '');
        const isSaved = savedPyqIds.includes(paperKey);
        const isSaving = savingPyqId === paperKey;
        const fileUrl = resolvePyqFileUrl(viewingPaper);
        const fileName = viewingPaper.file_name || viewingPaper.fileName || `${viewingPaper.subject || 'PYQ'}.pdf`;
        const isImage = /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$)/i.test(fileUrl) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(fileName);

        return (
          <div className="fixed inset-0 z-[1200] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-fade-in">
            <div className="w-full max-w-4xl h-[88vh] bg-[#fcfaf5] border border-[#e5d9c3] rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
              {/* Viewer Header (Solid high-contrast dark green so text & buttons are always crystal clear) */}
              <div className="bg-[#142a20] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-white shrink-0 border-b border-[#244737]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#e7c766] uppercase">
                    <span className="px-2 py-0.5 rounded bg-white/15 font-bold text-[#f5ebd8]">{viewingPaper.dept || 'PYQ'}</span>
                    <span className="truncate">{viewingPaper.course || 'Question Paper'}</span>
                  </div>
                  <h4 className="font-serif font-black text-base sm:text-lg text-white truncate mt-0.5">
                    {viewingPaper.subject || fileName}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleSavePyq(viewingPaper)}
                    disabled={isSaving}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      isSaved
                        ? 'bg-[#d4af37] text-[#142a20]'
                        : 'bg-white/15 hover:bg-white/25 text-white border border-white/15'
                    }`}
                  >
                    <Bookmark size={13} className={isSaved ? 'fill-current' : ''} />
                    {isSaving ? '...' : isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenShareModal(viewingPaper)}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/15 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Share2 size={13} />
                    <span className="hidden sm:inline">Share</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownload(viewingPaper)}
                    className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-[#d4af37] hover:bg-[#e3be46] text-[#142a20] text-xs font-black flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download size={13} />
                    <span className="hidden sm:inline">Download</span>
                  </button>
                  {canUploadPyq && (
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmPaper(viewingPaper)}
                      title="Admin: Deep Clean Delete"
                      className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 size={13} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingPaper(null)}
                    aria-label="Close document viewer"
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/15 cursor-pointer transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {/* Viewer Body */}
              <div className="flex-1 min-h-0 bg-[#f0ece1] relative overflow-auto flex flex-col items-stretch justify-start">
                {!fileUrl ? (
                  <div className="text-center p-6 text-gray-600 text-sm my-auto">
                    Document file URL is unavailable for this paper.
                  </div>
                ) : viewerFileError ? (
                  <div className="max-w-sm mx-auto my-auto p-6 rounded-2xl bg-white border border-red-200 shadow-lg text-center space-y-3">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
                      <FileText size={24} />
                    </div>
                    <h5 className="font-bold text-sm text-gray-900">File Not Available in Storage</h5>
                    <p className="text-xs text-gray-600 leading-relaxed">{viewerFileError}</p>
                    {canUploadPyq && (
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmPaper(viewingPaper)}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        Delete Broken Entry
                      </button>
                    )}
                  </div>
                ) : isImage ? (
                  <img
                    src={fileUrl}
                    alt={viewingPaper.subject || fileName}
                    className="max-w-full max-h-full object-contain p-3 m-auto"
                  />
                ) : useGoogleViewer ? (
                  <iframe
                    src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(fileUrl.startsWith('/') ? `${window.location.origin}${fileUrl}` : fileUrl)}`}
                    title={viewingPaper.subject || fileName}
                    className="w-full h-full flex-1 border-0 bg-white"
                  />
                ) : (
                  <Suspense fallback={<div className="p-8 text-center text-xs font-bold text-gray-500 my-auto">Loading PDF Viewer...</div>}>
                    <PdfCanvasViewer
                      url={fileUrl}
                      onLoadError={(msg) => setViewerFileError(msg)}
                      onUnsupportedFallback={() => setUseGoogleViewer(true)}
                    />
                  </Suspense>
                )}
              </div>

              {/* Viewer Footer */}
              {fileUrl && (
                <div className="px-4 py-2.5 bg-white border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 shrink-0">
                  <span className="font-mono truncate max-w-[200px] sm:max-w-sm">📄 {fileName}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    {!isImage && (
                      <button
                        type="button"
                        onClick={() => setUseGoogleViewer((v) => !v)}
                        className="font-bold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {useGoogleViewer ? 'Use Built-in PDF Viewer' : 'Switch to Google Viewer'}
                      </button>
                    )}
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-[#3A125E] hover:underline shrink-0"
                    >
                      <ExternalLink size={12} />
                      Open in New Tab
                    </a>
                  </div>
                </div>
              )}

              {/* Similar / Same-Semester PYQs inside Viewer */}
              {similarViewingPapers.length > 0 && (
                <div className="px-4 py-2.5 bg-[#FAF7EE] border-t border-[#e5d9c3] shrink-0">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[#142a20] mb-1.5 flex items-center gap-1">
                    <Sparkles size={11} className="text-[#d4af37]" />
                    Similar Same-Semester PYQs
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {similarViewingPapers.map((sim) => {
                      const sMeta = extractDuMeta(sim);
                      return (
                        <button
                          key={`vsim-${sim.id || sim.$id}`}
                          type="button"
                          onClick={() => handleViewPaper(sim)}
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#d4af37]/40 text-left shrink-0 max-w-[220px] cursor-pointer transition-colors"
                        >
                          <p className="text-[11px] font-bold text-[#2B2315] truncate">
                            {replaceRomanSemestersInText(sim.subject?.split('//SEO//')[0].trim())}
                          </p>
                          <p className="text-[9px] text-[#3A125E] font-mono truncate">
                            {[sim.course || sim.dept, sMeta.sem, sMeta.year].filter(Boolean).join(' • ')}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 7. Admin Deep-Clean Delete Confirmation Modal */}
      {deleteConfirmPaper && canUploadPyq && (
        <div className="fixed inset-0 z-[1300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#fcfaf5] border border-red-200 rounded-3xl shadow-2xl overflow-hidden">
            <div className="bg-[#991b1b] px-5 py-4 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <Trash2 size={18} />
                <h4 className="font-serif font-black text-base">Deep Clean Delete PYQ</h4>
              </div>
              <button
                type="button"
                onClick={() => !deletingPyqId && setDeleteConfirmPaper(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200/80 text-xs text-red-900 space-y-1">
                <p className="font-bold text-sm text-red-950">
                  {deleteConfirmPaper.subject || deleteConfirmPaper.file_name || 'Question Paper'}
                </p>
                <p className="font-mono text-[11px] text-red-700">
                  {deleteConfirmPaper.course} • {deleteConfirmPaper.dept}
                </p>
                <p className="text-[11px] text-red-700/90 pt-1">
                  यह पेपर <strong>Database (pyq_documents)</strong>, <strong>Cloud Storage (R2 / Supabase)</strong>, और सभी users के <strong>Saved Bookmarks</strong> से हमेशा के लिए हटा दिया जाएगा।
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={Boolean(deletingPyqId)}
                  onClick={() => setDeleteConfirmPaper(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={Boolean(deletingPyqId)}
                  onClick={handleConfirmDeletePyq}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  {deletingPyqId ? 'Deleting...' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Multi-PDF Group Bundle Share Modal */}
      {bundleSharePapers && bundleSharePapers.length > 0 && (
        <div className="fixed inset-0 z-[1250] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#fcfaf5] border border-[#e5d9c3] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#142a20] px-5 py-4 flex items-center justify-between text-white">
              <div>
                <h4 className="font-serif font-black text-base text-white">
                  Share PYQ Bundle ({bundleSharePapers.length} Papers)
                </h4>
                <p className="text-[11px] text-[#b7d4c2]">One single link opens all selected PDFs together</p>
              </div>
              <button
                type="button"
                onClick={() => setBundleSharePapers(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {bundleSharePapers.map((p, idx) => (
                  <div key={p.id || p.$id || idx} className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-xs flex items-center justify-between gap-2">
                    <span className="font-bold text-[#2B2315] truncate">
                      {idx + 1}. {p.subject?.split('//SEO//')[0].trim()}
                    </span>
                    <span className="text-[10px] font-mono text-[#3A125E] shrink-0">{p.course || p.dept}</span>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-1.5 p-2 rounded-xl bg-gray-100 border border-gray-200">
                <input
                  type="text"
                  readOnly
                  value={getBundleShareUrl(bundleSharePapers)}
                  className="w-full bg-transparent text-xs font-mono text-gray-700 outline-none truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyBundleLink}
                  className="px-3 py-1.5 rounded-lg bg-[#3A125E] hover:bg-[#2b0f42] text-white font-bold text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  {copiedBundleLink === 'link' ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                  {copiedBundleLink === 'link' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyBundleMessage}
                className="w-full py-2.5 rounded-xl bg-[#142a20] hover:bg-[#1e3d2f] text-[#f3d678] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedBundleLink === 'msg' ? <Check size={13} /> : <Copy size={13} />}
                {copiedBundleLink === 'msg' ? 'All Subject Links + Bundle Link Copied!' : 'Copy All Individual Links + Bundle Link'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleWhatsAppBundleShare}
                  className="py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 text-[#075E54] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send size={13} className="text-[#25D366]" />
                  WhatsApp Bundle
                </button>
                <button
                  type="button"
                  onClick={handleTelegramBundleShare}
                  className="py-2.5 rounded-xl bg-[#0088cc]/15 hover:bg-[#0088cc]/25 border border-[#0088cc]/30 text-[#0088cc] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send size={13} className="text-[#0088cc]" />
                  Telegram Bundle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit PYQ Details Modal */}
      {editingPaper && canUploadPyq && (
        <div className="fixed inset-0 z-[1300] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <form
            onSubmit={handleSaveEditPaper}
            className="w-full max-w-md bg-[#fcfaf5] border border-[#e5d9c3] rounded-3xl shadow-2xl overflow-hidden flex flex-col"
          >
            <div className="bg-[#142a20] px-5 py-4 flex items-center justify-between text-white">
              <div>
                <h4 className="font-serif font-black text-base text-white">Edit PYQ Details</h4>
                <p className="text-[11px] text-[#b7d4c2]">Update subject, department, course, semester/UPC keywords</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPaper(null)}
                className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-[#2B2315] block mb-1">Department</label>
                  <input
                    type="text"
                    required
                    value={editForm.dept}
                    onChange={(e) => setEditForm((f) => ({ ...f, dept: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-[#2B2315] font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#2B2315] block mb-1">Course</label>
                  <input
                    type="text"
                    required
                    value={editForm.course}
                    onChange={(e) => setEditForm((f) => ({ ...f, course: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-[#2B2315] font-semibold"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-[#2B2315] block mb-1">Subject Title</label>
                <input
                  type="text"
                  required
                  value={editForm.subject}
                  onChange={(e) => setEditForm((f) => ({ ...f, subject: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-[#2B2315] font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-[#2B2315] block mb-1">Keywords (UPC, Semester, Year)</label>
                <input
                  type="text"
                  value={editForm.keywords}
                  onChange={(e) => setEditForm((f) => ({ ...f, keywords: e.target.value }))}
                  placeholder="e.g. UPC:2053100026 | Sem III | 2025"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-[#2B2315] font-semibold"
                />
              </div>
              <div>
                <label className="font-bold text-[#2B2315] block mb-1">File Name</label>
                <input
                  type="text"
                  value={editForm.file_name}
                  onChange={(e) => setEditForm((f) => ({ ...f, file_name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-gray-300 text-[#2B2315] font-mono"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPaper(null)}
                  className="px-4 py-2 rounded-xl bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 rounded-xl bg-[#142a20] hover:bg-[#1e3d2f] text-[#f3d678] font-black cursor-pointer disabled:opacity-50"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
