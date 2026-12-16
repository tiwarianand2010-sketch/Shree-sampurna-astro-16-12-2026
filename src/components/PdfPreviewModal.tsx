import React, { useEffect, useRef, useState } from 'react';
import { Lang } from '../astro/strings';
import { tr } from '../astro/i18n_ui';
import {
  GeneratedPdfResult,
  shareBlobFile,
  triggerBlobDownload,
} from '../utils/pdfGenerator';
import {
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  Share2,
  X,
} from 'lucide-react';

interface PdfPreviewModalProps {
  result: GeneratedPdfResult | null;
  lang: Lang;
  onClose: () => void;
}

const PAGES_PER_SLICE = 10;

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  result,
  lang,
  onClose,
}) => {
  const [sliceIndex, setSliceIndex] = useState(0);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSliceIndex(0);
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, [result]);

  if (!result) return null;

  const totalPages = result.pagePreviews.length;
  const totalSlices = Math.max(1, Math.ceil(totalPages / PAGES_PER_SLICE));
  const safeSlice = Math.min(sliceIndex, totalSlices - 1);
  const startIdx = safeSlice * PAGES_PER_SLICE;
  const endIdx = Math.min(totalPages, startIdx + PAGES_PER_SLICE);
  const visiblePreviews = result.pagePreviews.slice(startIdx, endIdx);

  const goToSlice = (next: number) => {
    const clamped = Math.max(0, Math.min(totalSlices - 1, next));
    setSliceIndex(clamped);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  };

  const handleSaveDownload = () => {
    triggerBlobDownload(result.blobUrl, result.fileName, {
      blob: result.blob,
      mimeType: 'application/pdf',
    });
  };

  const handleSharePdf = async () => {
    const shared = await shareBlobFile(
      result.blob,
      result.fileName,
      tr(lang, 'श्री सम्पूर्ण कुंडली PDF', 'Shri Sampoorna Kundli PDF')
    );
    if (!shared) {
      handleSaveDownload();
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-[120] bg-black/65 backdrop-blur-xs flex items-center justify-center safe-modal-inset sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FFFDF9] border-2 border-[#D4AF37] rounded-2xl shadow-2xl w-full max-w-4xl modal-max-vh flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-[#F7F5EE] border-b border-[#D4AF37]/60 px-3 sm:px-4 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#6E1414] truncate">
                {tr(
                  lang,
                  `PDF रिपोर्ट तैयार है (${result.pageCount} पृष्ठ)`,
                  `PDF Report Ready (${result.pageCount} Pages)`
                )}
              </h3>
              <p className="text-[11px] text-[#5C4B3B] truncate font-mono">
                {result.fileName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={handleSaveDownload}
              className="min-h-[40px] inline-flex items-center gap-1.5 bg-[linear-gradient(135deg,#8B1E1E,#631010)] hover:brightness-110 text-white px-3 sm:px-3.5 py-2 rounded-xl font-bold text-xs shadow-sm transition-all"
            >
              <Download className="w-3.5 h-3.5 text-[#F5D076]" />
              <span>{tr(lang, 'PDF डाउनलोड करें', 'Save PDF File')}</span>
            </button>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleSharePdf}
                className="min-h-[40px] inline-flex items-center gap-1.5 bg-[#FAF6EE] hover:bg-[#F3E9D2] text-[#6E1414] border border-[#D4AF37] px-3 py-2 rounded-xl font-bold text-xs transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-[#8B1E1E]" />
                <span>{tr(lang, 'शेयर करें', 'Share PDF')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[40px] inline-flex items-center gap-1.5 bg-white hover:bg-[#FAF6EE] text-[#6E1414] border border-[#D4AF37] px-3 py-2 rounded-xl font-bold text-xs transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{tr(lang, 'प्रिंट / Save as PDF', 'Print / Save as PDF')}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={tr(lang, 'बंद करें', 'Close')}
              className="w-10 h-10 rounded-lg text-[#6E1414] hover:bg-[#FAF6EE] border border-transparent hover:border-[#D4AF37] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Paginated Toolbar for Large Multi-Page PDFs */}
        {totalPages > PAGES_PER_SLICE && (
          <div className="bg-[#FAF6EE] border-b border-[#D4AF37]/40 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safeSlice === 0}
                onClick={() => goToSlice(safeSlice - 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#D4AF37] text-[#6E1414] font-bold disabled:opacity-40"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{tr(lang, 'पिछला', 'Prev')}</span>
              </button>
              <span className="font-semibold text-[#6E1414] px-2">
                {tr(
                  lang,
                  `पृष्ठ ${startIdx + 1}–${endIdx} / ${totalPages}`,
                  `Pages ${startIdx + 1}–${endIdx} of ${totalPages}`
                )}
              </span>
              <button
                type="button"
                disabled={safeSlice >= totalSlices - 1}
                onClick={() => goToSlice(safeSlice + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#D4AF37] text-[#6E1414] font-bold disabled:opacity-40"
              >
                <span>{tr(lang, 'अगला', 'Next')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {result.chapters && result.chapters.length > 0 && (
              <div className="flex items-center gap-1.5 max-w-full">
                <span className="text-[11px] text-[#5C4B3B] font-semibold shrink-0">
                  {tr(lang, 'अध्याय:', 'Chapter:')}
                </span>
                <select
                  aria-label="Jump to Chapter"
                  value={
                    [...result.chapters]
                      .reverse()
                      .find((c) => c.startPage <= startIdx + 1)?.startPage ?? 1
                  }
                  onChange={(e) => {
                    const p = Number(e.target.value) || 1;
                    goToSlice(Math.floor((p - 1) / PAGES_PER_SLICE));
                  }}
                  className="bg-white border border-[#D4AF37] rounded-lg px-2 py-1 text-[11px] font-semibold text-[#6E1414] max-w-[230px]"
                >
                  {result.chapters.map((ch) => (
                    <option key={ch.startPage} value={ch.startPage}>
                      {tr(lang, `पृ.${ch.startPage}`, `P.${ch.startPage}`)} — {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* Scrollable A4 Page Previews */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto bg-[#EFE8DA] p-3 sm:p-5 space-y-4"
        >
          {visiblePreviews.map((src, localIdx) => {
            const pageNum = startIdx + localIdx + 1;
            return (
              <div
                key={pageNum}
                className="bg-white rounded-xl border border-[#D4AF37]/60 shadow-md overflow-hidden max-w-2xl mx-auto"
              >
                <div className="bg-[#FAF6EE] px-3 py-1 text-[10px] font-bold text-[#6E1414] border-b border-[#D4AF37]/30 flex justify-between">
                  <span>
                    {tr(
                      lang,
                      `पृष्ठ ${pageNum} / ${result.pageCount}`,
                      `Page ${pageNum} of ${result.pageCount}`
                    )}
                  </span>
                  <span>
                    {tr(
                      lang,
                      'आचार्य सम्पूर्णानन्द शास्त्री | +91 7275547797',
                      'Acharya Sampoornanand Shastri | +91 7275547797'
                    )}
                  </span>
                </div>
                <img
                  src={src}
                  alt={`Page ${pageNum}`}
                  loading="lazy"
                  className="w-full h-auto block"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

