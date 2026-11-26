import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { ZoomIn, ZoomOut, RotateCcw, Loader2 } from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

/**
 * Renders every page of a PDF onto responsive high-DPI canvases inside the app.
 * Works across mobile Chrome, iOS Safari, WebView, and desktop without blank iframes.
 */
export default function PdfCanvasViewer({ url, onLoadError }) {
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
        if (res.status === 404 || res.status === 403) {
          throw new Error(`HTTP_${res.status}`);
        }
      } catch (directErr) {
        if (String(directErr?.message || '').startsWith('HTTP_')) {
          throw directErr;
        }
        // 2. Same-origin Cloudflare Pages proxy fallback for CORS-restricted storage URLs
        const proxyUrl = `/api/pyq/proxy?url=${encodeURIComponent(url)}`;
        const proxyRes = await fetch(proxyUrl);
        if (!proxyRes.ok) {
          throw new Error(`HTTP_${proxyRes.status}`);
        }
        return await proxyRes.arrayBuffer();
      }
      throw new Error('Could not load PDF file');
    };

    (async () => {
      try {
        const buffer = await loadPdfBytes();
        if (cancelled) return;
        activeTask = pdfjsLib.getDocument({ data: buffer });
        const doc = await activeTask.promise;
        if (cancelled) {
          doc.destroy?.();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages || 0);
        setLoading(false);
      } catch (err) {
        if (cancelled) return;
        const raw = String(err?.message || '');
        const friendly = raw.startsWith('HTTP_')
          ? `File not found in cloud storage (${raw.replace('_', ' ')}). Admin can delete and re-upload this paper.`
          : 'Unable to preview this PDF inline. Try Download or Open in New Tab.';
        setRenderError(friendly);
        setLoading(false);
        if (typeof onLoadError === 'function') {
          onLoadError(friendly);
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
      <div className="flex flex-col items-center justify-center h-full min-h-[260px] gap-3 text-[#3A125E]">
        <Loader2 size={28} className="animate-spin" />
        <p className="text-xs font-bold tracking-wide text-gray-600">Rendering PDF pages...</p>
      </div>
    );
  }

  if (renderError || !pdfDoc) {
    return null;
  }

  return (
    <div ref={containerRef} className="w-full h-full flex flex-col bg-[#e9e4d9]">
      {/* Compact Adaptive PDF Toolbar */}
      <div className="sticky top-0 z-10 px-3 py-2 bg-white/95 backdrop-blur border-b border-gray-200 flex items-center justify-between gap-2 text-xs shrink-0">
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
            onClick={() => setZoom((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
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

      {/* Continuous Scrollable PDF Pages */}
      <div className="flex-1 overflow-auto p-2 sm:p-4 space-y-3">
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
  const canvasRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const containerWidth = Math.max(260, (containerRef.current?.clientWidth || 360) - 24);
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = Math.min(1.6, containerWidth / baseViewport.width);
        const finalScale = fitScale * zoom;
        const viewport = page.getViewport({ scale: finalScale });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch (_) {}
    })();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel?.();
      } catch (_) {}
    };
  }, [pdfDoc, pageNumber, zoom, containerRef]);

  return (
    <div className="flex flex-col items-center">
      <div className="bg-white rounded-xl shadow-md overflow-hidden border border-black/10">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>
      <span className="mt-1 text-[10px] font-mono text-gray-500">Page {pageNumber}</span>
    </div>
  );
}
