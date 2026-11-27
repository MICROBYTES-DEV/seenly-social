import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ZoomIn, ZoomOut, RotateCcw, Loader2 } from 'lucide-react';

// Ensure Promise.withResolvers exists on older mobile browsers (Chrome < 119 / Oppo A1k)
if (typeof Promise !== 'undefined' && typeof Promise.withResolvers !== 'function') {
  Promise.withResolvers = function () {
    let resolve, reject;
    const promise = new Promise((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const isLowRamDevice = () => {
  if (typeof navigator === 'undefined') return false;
  return Boolean(
    (navigator.deviceMemory && navigator.deviceMemory <= 3) ||
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4)
  );
};

/**
 * Memory-safe, virtualized PDF Canvas Viewer:
 * - Only renders pages near the viewport (prevents 2GB RAM OOM / blank canvases on Oppo A1k)
 * - Falls back to main-thread disableWorker if module Worker fails on older WebViews
 * - Only reports storage missing when HTTP 404/410 is genuinely returned
 */
export default function PdfCanvasViewer({ url, onLoadError, onUnsupportedFallback }) {
  const containerRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [renderError, setRenderError] = useState('');

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    let activeTask = null;

    setLoading(true);
    setRenderError('');
    setPdfDoc(null);
    setNumPages(0);

    const loadPdfBytes = async () => {
      // 1. Try direct fetch first
      try {
        const res = await fetch(url);
        if (res.ok) {
          return await res.arrayBuffer();
        }
        if (res.status === 404 || res.status === 410) {
          // Double check via proxy before declaring 404
          const proxyCheck = await fetch(`/api/pyq/proxy?url=${encodeURIComponent(url)}`).catch(() => null);
          if (proxyCheck?.ok) return await proxyCheck.arrayBuffer();
          throw new Error(`HTTP_${res.status}`);
        }
      } catch (directErr) {
        if (String(directErr?.message || '').startsWith('HTTP_404') || String(directErr?.message || '').startsWith('HTTP_410')) {
          throw directErr;
        }
      }

      // 2. Same-origin proxy fallback for CORS / network / non-404 issues
      const proxyRes = await fetch(`/api/pyq/proxy?url=${encodeURIComponent(url)}`);
      if (!proxyRes.ok) {
        throw new Error(`HTTP_${proxyRes.status}`);
      }
      return await proxyRes.arrayBuffer();
    };

    const openDocumentWithFallback = async (buffer) => {
      // Attempt 1: Standard Web Worker (or disable worker immediately on legacy browsers lacking withResolvers)
      const supportsModernWorker = typeof Promise.withResolvers === 'function' && !isLowRamDevice();
      if (supportsModernWorker) {
        try {
          activeTask = pdfjsLib.getDocument({ data: buffer.slice(0) });
          return await activeTask.promise;
        } catch (workerErr) {
          console.warn('PDF worker fallback to main thread:', workerErr?.message);
        }
      }
      // Attempt 2: Main-thread parsing (avoids module Worker ES2023 failures on older Android Chrome)
      activeTask = pdfjsLib.getDocument({ data: buffer, disableWorker: true });
      return await activeTask.promise;
    };

    (async () => {
      try {
        const buffer = await loadPdfBytes();
        if (cancelled) return;
        const doc = await openDocumentWithFallback(buffer);
        if (cancelled) {
          doc?.destroy?.();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages || 0);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        const raw = String(err?.message || '');
        if (raw === 'HTTP_404' || raw === 'HTTP_410') {
          const friendly = `File not found in cloud storage (${raw.replace('_', ' ')}). Admin can delete and re-upload this paper.`;
          setRenderError(friendly);
          setLoading(false);
          onLoadError?.(friendly);
          return;
        }
        // For browser/device compatibility issues (where file DOES exist and downloads fine), switch cleanly to fallback viewer
        setLoading(false);
        if (typeof onUnsupportedFallback === 'function') {
          onUnsupportedFallback();
        } else {
          const msg = 'Inline preview is not supported on this browser. Please use Download or Open in New Tab.';
          setRenderError(msg);
          onLoadError?.(msg);
        }
      }
    })();

    return () => {
      cancelled = true;
      try {
        activeTask?.destroy?.();
      } catch (_) {}
    };
  }, [url]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center w-full h-full min-h-[260px] gap-3 text-[#3A125E]">
        <Loader2 size={28} className="animate-spin" />
        <p className="text-xs font-bold tracking-wide text-gray-600">Loading PDF pages...</p>
      </div>
    );
  }

  if (renderError || !pdfDoc) {
    return null;
  }

  return (
    <div ref={containerRef} className="w-full h-full min-h-0 flex flex-col bg-[#e9e4d9]">
      {/* Compact Adaptive PDF Toolbar */}
      <div className="sticky top-0 z-10 px-3 py-2 bg-white border-b border-gray-200 flex items-center justify-between gap-2 text-xs shrink-0">
        <span className="font-mono font-bold text-[#2B2315]">
          {numPages} {numPages === 1 ? 'Page' : 'Pages'}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}
            title="Zoom Out"
            className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
          >
            <ZoomOut size={14} />
          </button>
          <span className="px-2 font-mono font-bold text-[11px] text-gray-700 min-w-[44px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(2)))}
            title="Zoom In"
            className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer"
          >
            <ZoomIn size={14} />
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset Zoom"
              className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer ml-1"
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Virtualized Scrollable PDF Pages (renders only visible/nearby pages to prevent blank OOM canvases) */}
      <div className="flex-1 min-h-0 overflow-auto p-2 sm:p-4 space-y-3">
        {Array.from({ length: numPages }, (_, idx) => (
          <PdfPageCanvas
            key={`${idx + 1}-${zoom}`}
            pdfDoc={pdfDoc}
            pageNumber={idx + 1}
            zoom={zoom}
            containerRef={containerRef}
          />
        ))}
      </div>
    </div>
  );
}

function PdfPageCanvas({ pdfDoc, pageNumber, zoom, containerRef }) {
  const wrapperRef = useRef(null);
  const canvasRef = useRef(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          setShouldRender(entry.isIntersecting);
        });
      },
      {
        root: null,
        rootMargin: '450px 0px',
        threshold: 0.01,
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldRender) {
      // Free GPU canvas backing store when far off-screen so low-RAM phones never blank out visible pages
      if (canvasRef.current) {
        canvasRef.current.width = 0;
        canvasRef.current.height = 0;
      }
      setRendered(false);
      return;
    }

    let cancelled = false;
    let renderTask = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const containerWidth = Math.max(260, (containerRef.current?.clientWidth || window.innerWidth || 360) - 24);
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(1.5, containerWidth / baseViewport.width);
        const finalScale = fitScale * zoom;
        const viewport = page.getViewport({ scale: finalScale });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        // Cap DPR on low-RAM / small-screen Android phones so Skia never evicts the canvas to blank white
        const maxDpr = isLowRamDevice() || window.innerWidth <= 480 ? 1.25 : 1.75;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

        canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (!cancelled) setRendered(true);
      } catch (err) {
        if (!cancelled) console.warn(`PDF page ${pageNumber} render notice:`, err?.message);
      }
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel?.();
      } catch (_) {}
    };
  }, [pdfDoc, pageNumber, zoom, containerRef, shouldRender]);

  return (
    <div ref={wrapperRef} className="flex flex-col items-center min-h-[340px]">
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-black/10 relative">
        {!rendered && (
          <div className="w-[280px] sm:w-[420px] h-[360px] flex items-center justify-center text-[11px] font-mono text-gray-400">
            Rendering Page {pageNumber}...
          </div>
        )}
        <canvas ref={canvasRef} className={`block max-w-full ${rendered ? '' : 'hidden'}`} />
      </div>
      <span className="mt-1 text-[10px] font-mono text-gray-500">Page {pageNumber}</span>
    </div>
  );
}
