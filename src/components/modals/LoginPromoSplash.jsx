import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Copy, Ticket } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatIDR } from '../../data/packageCatalog';
import { CheckIcon, XIcon } from '../icons';

const COUNTDOWN_MS = 2500;
const RING_SIZE = 36;
const RING_RADIUS = 15;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function formatVoucherBenefit(voucher) {
  if (!voucher) return '-';
  if (voucher.type === 'discount_percent') return `Diskon ${voucher.value}%`;
  if (voucher.type === 'discount_amount') return `Potongan ${formatIDR(voucher.value)}`;
  if (voucher.type === 'bonus_sessions') return `+${voucher.value} Sesi Gratis`;
  return voucher.benefitLabel || 'Benefit Khusus';
}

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
  const navigate = useNavigate();

  const [copied, setCopied] = useState(false);
  const [remainingMs, setRemainingMs] = useState(COUNTDOWN_MS);

  const studentVouchers = Array.isArray(user.vouchers) ? user.vouchers : [];
  const availableVouchers = studentVouchers.filter((v) => v.status !== 'applied');
  const activeVoucher = availableVouchers[0] || null;

  // ONLY open when student genuinely has an unused voucher assigned by Admin
  const isOpen = Boolean(isAuthenticated && !isAdmin && showLoginPromoSplash && activeVoucher);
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
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, canClose, dismissLoginPromoSplash]);

  if (!activeVoucher) return null;

  const isWali = role === 'wali';
  const voucherCode = activeVoucher.code || '';

  const handleCopyCode = async () => {
    if (!voucherCode) return;
    try {
      await navigator.clipboard.writeText(voucherCode);
      setCopied(true);
      showToast(`Kode voucher ${voucherCode} disalin.`, 'success');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(`Salin kode voucher: ${voucherCode}`, 'info');
    }
  };

  const handleOpenPackage = () => {
    dismissLoginPromoSplash();
    navigate('/paket');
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
            transition={{ duration: 0.16 }}
            onClick={() => {
              if (canClose) dismissLoginPromoSplash();
            }}
            className="absolute inset-0 bg-black/60"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-promo-splash-title"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="tactile-panel relative z-10 w-full max-w-[360px] overflow-hidden"
          >
            <div className="bg-[var(--bg-surface)] px-6 pt-5 pb-6 border-b border-[var(--border-hairline)]">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                  <Ticket size={14} strokeWidth={1.7} />
                  <span>{activeVoucher.eyebrow || 'Voucher Dimiliki'}</span>
                </span>

                <button
                  type="button"
                  disabled={!canClose}
                  onClick={dismissLoginPromoSplash}
                  aria-label={canClose ? 'Tutup promo' : `Tutup tersedia dalam ${secondsLeft} detik`}
                  className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                    canClose ? 'tactile-btn-secondary' : 'text-[var(--text-primary)] cursor-default'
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
                          stroke="var(--border-elevated)"
                          strokeWidth="2"
                        />
                        <circle
                          cx={RING_SIZE / 2}
                          cy={RING_SIZE / 2}
                          r={RING_RADIUS}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={RING_CIRCUMFERENCE}
                          strokeDashoffset={strokeDashoffset}
                        />
                      </svg>
                      <span className="absolute text-[12px] font-mono font-semibold tabular-nums leading-none">
                        {secondsLeft}
                      </span>
                    </>
                  ) : (
                    <XIcon size={16} />
                  )}
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                  Voucher Resmi KAVIO Academy
                </p>
                <h2
                  id="login-promo-splash-title"
                  className="text-[24px] font-semibold tracking-tight leading-snug text-[var(--text-primary)]"
                >
                  {activeVoucher.title}
                </h2>
                {activeVoucher.description && (
                  <p className="text-[13.5px] font-medium text-[var(--accent)] leading-5">
                    {activeVoucher.description}
                  </p>
                )}
              </div>

              <p className="text-[12.5px] text-[var(--text-secondary)] leading-5 mt-3">
                Halo {isWali ? user.guardianName : user.name}, voucher ini sudah tersimpan di akun
                Anda dan dapat digunakan sesuai arahan Admin KAVIO.
              </p>
            </div>

            <div className="p-5 space-y-4">
              <div className="tactile-well grid grid-cols-2 divide-x divide-[var(--border-hairline)]">
                <div className="p-3">
                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">Benefit</p>
                  <p className="text-[13px] font-semibold font-mono text-[var(--status-success)] mt-0.5 tabular-nums whitespace-nowrap">
                    {formatVoucherBenefit(activeVoucher)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">Masa Berlaku</p>
                  <p className="text-[12.5px] font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                    {activeVoucher.validUntilLabel || 'Aktif'}
                  </p>
                </div>
              </div>

              {voucherCode && (
                <div className="tactile-well !border-dashed !border-[var(--border-elevated)] px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Kode Voucher
                    </span>
                    <span className="font-mono text-[15px] font-semibold tracking-wider text-[var(--accent)]">
                      {voucherCode}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="tactile-btn-secondary h-8 px-3 text-[12px] shrink-0 whitespace-nowrap"
                  >
                    {copied ? <CheckIcon size={13} /> : <Copy size={13} strokeWidth={1.6} />}
                    <span>{copied ? 'Tersalin' : 'Salin'}</span>
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleOpenPackage}
                  className="tactile-btn-primary w-full h-11 text-[13.5px] whitespace-nowrap"
                >
                  <span>Lihat Paket &amp; Voucher Saya</span>
                  <ArrowUpRight size={15} strokeWidth={1.8} />
                </button>

                <button
                  type="button"
                  disabled={!canClose}
                  onClick={dismissLoginPromoSplash}
                  className={`w-full h-10 rounded-full text-[13px] font-medium transition-colors ${
                    canClose
                      ? 'tactile-btn-ghost'
                      : 'bg-transparent text-[var(--text-muted)] cursor-not-allowed'
                  }`}
                >
                  Tutup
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
