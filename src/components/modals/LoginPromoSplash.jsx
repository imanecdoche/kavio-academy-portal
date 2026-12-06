import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Copy, Ticket } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import WhatsAppIcon from '../ui/WhatsAppIcon';
import { CheckIcon, XIcon } from '../icons';

const PROMO_CODE = 'KAVIO-PLUS3';
const COUNTDOWN_MS = 3000;
const RING_SIZE = 36;
const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function LoginPromoSplash() {
  const {
    isAuthenticated,
    isAdmin,
    user,
    role,
    showLoginPromoSplash,
    dismissLoginPromoSplash,
    lockScroll,
    unlockScroll,
    showToast,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(COUNTDOWN_MS);
  const isOpen = Boolean(isAuthenticated && !isAdmin && showLoginPromoSplash);
  const canClose = remainingMs <= 0;

  useEffect(() => {
    if (!isOpen) return;
    setCopied(false);
    setRemainingMs(COUNTDOWN_MS);
    const startAt = Date.now();
    const timerId = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      const next = Math.max(0, COUNTDOWN_MS - elapsed);
      setRemainingMs(next);
      if (next <= 0) {
        window.clearInterval(timerId);
      }
    }, 40);

    lockScroll();
    return () => {
      window.clearInterval(timerId);
      unlockScroll();
    };
  }, [isOpen, lockScroll, unlockScroll]);

  useEffect(() => {
    if (!isOpen || !canClose) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') dismissLoginPromoSplash();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, canClose, dismissLoginPromoSplash]);

  const isWali = role === 'wali';
  const studentVouchers = Array.isArray(user.vouchers) ? user.vouchers : [];
  const activeVoucher = studentVouchers[0] || {
    code: PROMO_CODE,
    title: 'Gratis 3 Sesi Tambahan',
    description: 'Dengan memperpanjang paket +2 bulan',
  };

  const voucherCode = activeVoucher.code || PROMO_CODE;
  const claimMessage = `Halo Admin KAVIO Academy, saya ${
    isWali ? `${user.guardianName} (Wali ${user.name})` : user.name
  } (${user.id}) ingin klaim promo ${activeVoucher.title} dengan perpanjangan paket +2 bulan (Kode: ${voucherCode}).`;
  const claimWhatsAppUrl = `https://wa.me/${
    user.adminWhatsApp || '6289506100075'
  }?text=${encodeURIComponent(claimMessage)}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopied(true);
      showToast(`Kode promo ${voucherCode} disalin.`, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(`Salin kode promo: ${voucherCode}`, 'info');
    }
  };

  const secondsLeft = Math.ceil(remainingMs / 1000);
  const progressRatio = Math.max(0, Math.min(1, remainingMs / COUNTDOWN_MS));
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (canClose) dismissLoginPromoSplash();
            }}
            className="absolute inset-0 bg-black/60"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-promo-splash-title"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[360px] rounded-2xl overflow-hidden bg-[#F7F6F2] border border-[#E5E1D8]"
          >
            {/* Hero Poster Header */}
            <div className="bg-[#0F294A] text-white px-6 pt-5 pb-6">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#5EEAD4]">
                  <Ticket size={14} strokeWidth={1.7} />
                  <span>Penawaran Spesial</span>
                </span>

                <button
                  type="button"
                  disabled={!canClose}
                  onClick={dismissLoginPromoSplash}
                  aria-label={canClose ? 'Tutup promo' : `Tutup tersedia dalam ${secondsLeft} detik`}
                  className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                    canClose
                      ? 'bg-white/10 hover:bg-white/20 text-white cursor-pointer'
                      : 'text-white cursor-default'
                  }`}
                >
                  {!canClose ? (
                    <>
                      <svg
                        width={RING_SIZE}
                        height={RING_SIZE}
                        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
                        className="-rotate-90"
                        aria-hidden="true"
                      >
                        <circle
                          cx={RING_SIZE / 2}
                          cy={RING_SIZE / 2}
                          r={RING_RADIUS}
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.18)"
                          strokeWidth="2"
                        />
                        <circle
                          cx={RING_SIZE / 2}
                          cy={RING_SIZE / 2}
                          r={RING_RADIUS}
                          fill="none"
                          stroke="#5EEAD4"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={RING_CIRCUMFERENCE}
                          strokeDashoffset={strokeDashoffset}
                        />
                      </svg>
                      <span className="absolute text-[12px] font-bold tabular-nums leading-none">
                        {secondsLeft}
                      </span>
                    </>
                  ) : (
                    <XIcon size={16} />
                  )}
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                  Promo Perpanjangan Paket
                </p>
                <h2
                  id="login-promo-splash-title"
                  className="text-[36px] font-bold tracking-tight leading-none text-white tabular-nums"
                >
                  Gratis 3 Sesi
                </h2>
                <p className="text-[16px] font-semibold text-[#5EEAD4] leading-6">
                  Untuk perpanjangan +2 bulan
                </p>
              </div>

              <p className="text-[12.5px] text-white/80 leading-5 mt-3">
                Halo {isWali ? user.guardianName : user.name}, tambah 3 sesi bimbingan gratis
                langsung saat memperpanjang paket belajar +2 bulan.
              </p>
            </div>

            {/* Accent Structural Seam */}
            <div className="h-1 w-full bg-[#0F766E]" />

            {/* Lower Paper Coupon Body */}
            <div className="p-5 space-y-4">
              {/* Highlight Breakdown */}
              <div className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-xl grid grid-cols-2 divide-x divide-[#E5E1D8]">
                <div className="p-3">
                  <p className="text-[11px] font-medium text-[#6B7280]">Bonus Langsung</p>
                  <p className="text-[14px] font-bold text-[#0F766E] mt-0.5 tabular-nums whitespace-nowrap">
                    +3 Sesi Gratis
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] font-medium text-[#6B7280]">Ketentuan</p>
                  <p className="text-[14px] font-bold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
                    Perpanjang +2 Bln
                  </p>
                </div>
              </div>

              {/* Coupon Code Strip */}
              <div className="bg-[#FFFFFF] border border-dashed border-[#C7C1B5] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    Kode Voucher
                  </span>
                  <span className="font-mono text-[15px] font-bold tracking-wider text-[#0F294A]">
                    {voucherCode}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="h-8 px-3 rounded-lg bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {copied ? <CheckIcon size={13} /> : <Copy size={13} strokeWidth={1.6} />}
                  <span>{copied ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <a
                  href={claimWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={dismissLoginPromoSplash}
                  className="w-full h-11 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.99] text-white text-[13.5px] font-bold flex items-center justify-center gap-2 transition whitespace-nowrap"
                >
                  <WhatsAppIcon size={16} />
                  <span>Klaim Promo Sekarang</span>
                  <ArrowUpRight size={15} strokeWidth={1.8} />
                </a>

                <button
                  type="button"
                  disabled={!canClose}
                  onClick={dismissLoginPromoSplash}
                  className={`w-full h-10 rounded-xl text-[13px] font-semibold transition-colors ${
                    canClose
                      ? 'bg-transparent hover:bg-[#EFECE6] text-[#4B5563] hover:text-[#111827] cursor-pointer'
                      : 'bg-transparent text-[#9CA3AF] cursor-not-allowed'
                  }`}
                >
                  Nanti Saja
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
