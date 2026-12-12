import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, ZoomIn, ZoomOut, RotateCcw, Loader2, FileText } from 'lucide-react';
import { XIcon } from '../icons';
import {
  prepareOfficialInvoiceHtml,
  prepareOfficialReceiptHtml,
  downloadOfficialPdfFromHtml,
} from '../../lib/pdfClient';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export default function OfficialDocumentModal({
  isOpen,
  onClose,
  mode = 'invoice', // 'invoice' | 'receipt'
  student,
  payment = null,
  payments = [],
  vouchers = [],
  showToast,
}) {
  const [html, setHtml] = useState('');
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [zoomMul, setZoomMul] = useState(1);
  const [baseScale, setBaseScale] = useState(0.5);
  const stageRef = useRef(null);
  const iframeRef = useRef(null);

  const docNo =
    mode === 'receipt'
      ? payment?.receiptNo || payment?.invoiceNo || 'E-Kuitansi'
      : student?.activePackage?.invoiceNo || 'E-Invoice';

  const fileName =
    mode === 'receipt'
      ? `E-Kuitansi_${String(docNo).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(student?.name || 'Siswa').replace(/\s+/g, '_')}.pdf`
      : `E-Invoice_${String(docNo).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(student?.name || 'Siswa').replace(/\s+/g, '_')}.pdf`;

  useEffect(() => {
    if (!isOpen || !student) return;
    let active = true;
    setLoading(true);
    setZoomMul(1);

    const build =
      mode === 'receipt'
        ? prepareOfficialReceiptHtml({ student, payment, payments, vouchers })
        : prepareOfficialInvoiceHtml({ student, payments, vouchers });

    build
      .then((builtHtml) => {
        if (active) setHtml(builtHtml);
      })
      .catch((err) => {
        console.error('Document build error:', err);
        showToast?.('Gagal menyiapkan pratinjau dokumen resmi.', 'info');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, mode, student, payment, payments, vouchers, showToast]);

  useEffect(() => {
    if (!isOpen) return;
    const updateScale = () => {
      const containerW = stageRef.current?.clientWidth || window.innerWidth - 32;
      const fit = Math.min(1, Math.max(0.32, (containerW - 24) / A4_WIDTH_PX));
      setBaseScale(fit);
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', updateScale);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveScale = Math.min(1.5, Math.max(0.3, baseScale * zoomMul));

  const handleDownloadPdf = async () => {
    if (!html || downloading) return;
    setDownloading(true);
    try {
      const result = await downloadOfficialPdfFromHtml(html, fileName);
      showToast?.(
        result?.engine === 'chromium-vector'
          ? 'PDF resmi vektor berhasil diunduh.'
          : 'PDF resmi berhasil diunduh.',
        'success'
      );
    } catch (err) {
      console.error('PDF download error:', err);
      showToast?.('Gagal mengunduh PDF. Coba lagi.', 'info');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = () => {
    try {
      iframeRef.current?.contentWindow?.focus();
      iframeRef.current?.contentWindow?.print();
    } catch {
      showToast?.('Gunakan tombol Unduh PDF untuk mencetak dokumen.', 'info');
    }
  };

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-black/75 flex flex-col items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tactile-panel w-full max-w-[960px] h-[100dvh] sm:h-[92vh] !rounded-none sm:!rounded-2xl flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-3 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--bg-track)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
              <FileText size={17} className="text-[var(--accent)]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] sm:text-[15.5px] font-semibold text-[var(--text-primary)] truncate">
                {mode === 'receipt' ? 'E-Kuitansi Pembayaran Resmi' : 'E-Invoice Terpusat Resmi'}
              </h3>
              <p className="text-[11.5px] font-mono text-[var(--text-secondary)] truncate">
                {docNo} • {student?.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={() => setZoomMul((z) => Math.max(0.7, +(z - 0.15).toFixed(2)))}
                aria-label="Perkecil"
                className="tactile-btn-secondary w-8 h-8 !rounded-lg"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                onClick={() => setZoomMul(1)}
                aria-label="Reset zoom"
                className="tactile-btn-secondary w-8 h-8 !rounded-lg"
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                onClick={() => setZoomMul((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
                aria-label="Perbesar"
                className="tactile-btn-secondary w-8 h-8 !rounded-lg"
              >
                <ZoomIn size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              disabled={loading || !html}
              className="hidden md:inline-flex tactile-btn-secondary h-9 px-3 text-[12px] whitespace-nowrap"
            >
              <Printer size={14} />
              <span>Cetak</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={loading || downloading || !html}
              className="tactile-btn-primary h-9 px-3.5 text-[12px] sm:text-[12.5px] whitespace-nowrap"
            >
              {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
              <span>{downloading ? 'Merender PDF...' : 'Unduh PDF'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="tactile-btn-secondary w-9 h-9"
            >
              <XIcon size={16} />
            </button>
          </div>
        </div>

        {/* Document Stage (exact A4 aspect ratio identical to PDF export) */}
        <div
          ref={stageRef}
          className="flex-1 overflow-auto bg-[#18181b] p-3 sm:p-6 flex justify-center items-start"
        >
          {loading ? (
            <div className="my-auto flex flex-col items-center gap-3 text-[var(--text-secondary)]">
              <Loader2 size={26} className="animate-spin text-[var(--accent)]" />
              <p className="text-[13px]">Menyiapkan dokumen resmi A4...</p>
            </div>
          ) : (
            <div
              style={{
                width: `${Math.round(A4_WIDTH_PX * effectiveScale)}px`,
                height: `${Math.round(A4_HEIGHT_PX * effectiveScale)}px`,
              }}
              className="relative shrink-0 shadow-[0_20px_60px_rgba(0,0,0,0.65)] rounded-[4px] overflow-hidden bg-white"
            >
              <iframe
                ref={iframeRef}
                title={docNo}
                srcDoc={html}
                style={{
                  width: `${A4_WIDTH_PX}px`,
                  height: `${A4_HEIGHT_PX}px`,
                  transform: `scale(${effectiveScale})`,
                  transformOrigin: 'top left',
                  border: 0,
                  display: 'block',
                  background: '#ffffff',
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
