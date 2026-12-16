import React from 'react';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { isAndroidWebView } from './safeStorage';

export interface PdfChapterEntry {
  title: string;
  startPage: number;
}

export interface GeneratedPdfResult {
  blob: Blob;
  blobUrl: string;
  fileName: string;
  pagePreviews: string[];
  pageCount: number;
  chapters?: PdfChapterEntry[];
}

export interface PageRenderSpec {
  id: string;
  title?: string;
  render: (pageNo: number, totalPages: number) => React.ReactNode;
}

function makeThumbnail(
  sourceCanvas: HTMLCanvasElement,
  targetWidth = 360,
  quality = 0.58
): string {
  const ratio = targetWidth / sourceCanvas.width;
  const thumbW = Math.max(1, Math.round(targetWidth));
  const thumbH = Math.max(1, Math.round(sourceCanvas.height * ratio));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = thumbW;
  thumbCanvas.height = thumbH;
  const ctx = thumbCanvas.getContext('2d');
  if (!ctx) {
    return sourceCanvas.toDataURL('image/jpeg', quality);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, thumbW, thumbH);
  ctx.drawImage(sourceCanvas, 0, 0, thumbW, thumbH);
  const url = thumbCanvas.toDataURL('image/jpeg', quality);
  thumbCanvas.width = 0;
  thumbCanvas.height = 0;
  return url;
}

function addCanvasToPdf(pdf: jsPDF, canvas: HTMLCanvasElement, jpegQuality: number, isFirst: boolean): void {
  const a4WidthMm = 210;
  const a4HeightMm = 297;
  const imgData = canvas.toDataURL('image/jpeg', jpegQuality);

  const rawImgHeightMm = (canvas.height * a4WidthMm) / canvas.width;
  let renderW = a4WidthMm;
  let renderH = rawImgHeightMm;
  let offsetX = 0;
  if (renderH > a4HeightMm) {
    const ratio = a4HeightMm / renderH;
    renderH = a4HeightMm;
    renderW = a4WidthMm * ratio;
    offsetX = (a4WidthMm - renderW) / 2;
  }

  if (!isFirst) {
    pdf.addPage('a4', 'portrait');
  }
  pdf.addImage(imgData, 'JPEG', offsetX, 0, renderW, renderH, undefined, 'FAST');
}

export async function generatePdfFromContainer(
  container: HTMLElement,
  fileName: string,
  onProgress?: (done: number, total: number) => void
): Promise<GeneratedPdfResult> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Wait two animation frames so offscreen React tree & SVGs are fully painted
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );

  const pageNodes = Array.from(
    container.querySelectorAll<HTMLElement>('[data-pdf-page]')
  );
  if (pageNodes.length === 0) {
    throw new Error('No PDF pages rendered');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pagePreviews: string[] = [];

  for (let i = 0; i < pageNodes.length; i++) {
    const node = pageNodes[i];
    onProgress?.(i, pageNodes.length);

    const canvas = await html2canvas(node, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#FFFFFF',
      logging: false,
      width: node.scrollWidth || 794,
      windowWidth: node.scrollWidth || 794,
    });

    pagePreviews.push(canvas.toDataURL('image/jpeg', 0.92));
    addCanvasToPdf(pdf, canvas, 0.93, i === 0);
    canvas.width = 0;
    canvas.height = 0;
    onProgress?.(i + 1, pageNodes.length);
  }

  const blob = pdf.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  return {
    blob,
    blobUrl,
    fileName,
    pagePreviews,
    pageCount: pageNodes.length,
  };
}

export async function generateChunkedPdfFromSpecs(
  pages: PageRenderSpec[],
  fileName: string,
  onProgress?: (done: number, total: number) => void,
  chapters?: PdfChapterEntry[]
): Promise<GeneratedPdfResult> {
  if (pages.length === 0) {
    throw new Error('No PDF page specs provided');
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.className = 'no-print';
  host.style.position = 'fixed';
  host.style.left = '-12000px';
  host.style.top = '0';
  host.style.width = '794px';
  host.style.pointerEvents = 'none';
  host.style.zIndex = '-1';
  host.style.backgroundColor = '#FFFFFF';
  document.body.appendChild(host);

  const root = createRoot(host);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const total = pages.length;
  const pagePreviews: string[] = [];
  const batchSize = 2;

  try {
    onProgress?.(0, total);

    for (let start = 0; start < total; start += batchSize) {
      const batch = pages.slice(start, Math.min(total, start + batchSize));
      root.render(
        React.createElement(
          React.Fragment,
          null,
          ...batch.map((spec, idx) =>
            React.createElement(
              React.Fragment,
              { key: spec.id },
              spec.render(start + idx + 1, total)
            )
          )
        )
      );

      // Allow layout, Devanagari fonts & SVG charts to settle cleanly
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(resolve, 18))
        )
      );

      const pageNodes = Array.from(
        host.querySelectorAll<HTMLElement>('[data-pdf-page]')
      );

      for (let j = 0; j < pageNodes.length; j++) {
        const node = pageNodes[j];
        const pageIndex = start + j;
        const canvas = await html2canvas(node, {
          scale: 1.6,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#FFFFFF',
          logging: false,
          width: node.scrollWidth || 794,
          windowWidth: node.scrollWidth || 794,
        });

        pagePreviews.push(makeThumbnail(canvas, 360, 0.58));
        addCanvasToPdf(pdf, canvas, 0.85, pageIndex === 0);

        canvas.width = 0;
        canvas.height = 0;
        onProgress?.(pageIndex + 1, total);

        // Yield briefly to keep UI responsive on mobile & allow GC
        await new Promise<void>((resolve) => setTimeout(resolve, 6));
      }
    }

    const blob = pdf.output('blob');
    const blobUrl = URL.createObjectURL(blob);

    return {
      blob,
      blobUrl,
      fileName,
      pagePreviews,
      pageCount: total,
      chapters,
    };
  } finally {
    root.unmount();
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

export interface BlobDownloadOptions {
  blob?: Blob;
  mimeType?: string;
}

interface SSANativeBridge {
  isOfflineApk?: () => boolean;
  saveBase64File?: (fileName: string, mimeType: string, base64Data: string) => boolean;
  shareBase64File?: (fileName: string, mimeType: string, base64Data: string, title: string) => boolean;
}

function getNativeBridge(): SSANativeBridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as Window & { SSANative?: SSANativeBridge }).SSANative;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Failed to encode blob'));
        return;
      }
      const comma = reader.result.indexOf(',');
      resolve(comma >= 0 ? reader.result.slice(comma + 1) : reader.result);
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

export async function shareBlobFile(
  blob: Blob,
  fileName: string,
  title?: string
): Promise<boolean> {
  const nativeBridge = getNativeBridge();
  if (nativeBridge?.shareBase64File && blob.size > 0 && blob.size <= 24 * 1024 * 1024) {
    try {
      const base64 = await blobToBase64(blob);
      if (nativeBridge.shareBase64File(fileName, blob.type || 'application/pdf', base64, title || fileName)) {
        return true;
      }
    } catch {
      // Fall back to Web Share API
    }
  }
  if (typeof navigator === 'undefined' || typeof File === 'undefined') return false;
  try {
    const file = new File([blob], fileName, {
      type: blob.type || 'application/pdf',
    });
    const navWithShare = navigator as Navigator & {
      canShare?: (data: { files?: File[] }) => boolean;
    };
    if (
      typeof navigator.share === 'function' &&
      (!navWithShare.canShare || navWithShare.canShare({ files: [file] }))
    ) {
      await navigator.share({
        title: title || fileName,
        files: [file],
      });
      return true;
    }
  } catch {
    // User cancelled share or Web Share unavailable
  }
  return false;
}

export function triggerBlobDownload(
  blobUrl: string,
  fileName: string,
  options?: BlobDownloadOptions
): void {
  const nativeBridge = getNativeBridge();
  if (nativeBridge?.saveBase64File && options?.blob && options.blob.size > 0) {
    void blobToBase64(options.blob)
      .then((base64) => {
        const saved = nativeBridge.saveBase64File?.(
          fileName,
          options.mimeType || options.blob?.type || 'application/octet-stream',
          base64
        );
        if (saved) return;
      })
      .catch(() => {});
    return;
  }

  // Older Android WebViews often ignore blob: URL downloads on <a download>;
  // fallback to base64 Data URL for modestly sized files (< 8MB) inside wv.
  if (
    isAndroidWebView() &&
    options?.blob &&
    options.blob.size > 0 &&
    options.blob.size <= 8 * 1024 * 1024 &&
    typeof FileReader !== 'undefined'
  ) {
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : blobUrl;
        const wvLink = document.createElement('a');
        wvLink.href = dataUrl;
        wvLink.download = fileName;
        wvLink.rel = 'noopener noreferrer';
        wvLink.style.display = 'none';
        document.body.appendChild(wvLink);
        wvLink.click();
        setTimeout(() => {
          if (wvLink.parentNode) wvLink.parentNode.removeChild(wvLink);
        }, 1500);
      };
      reader.readAsDataURL(options.blob);
      return;
    } catch {
      // Fall back to standard blobUrl download below
    }
  }

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    if (link.parentNode) link.parentNode.removeChild(link);
  }, 1500);
}


