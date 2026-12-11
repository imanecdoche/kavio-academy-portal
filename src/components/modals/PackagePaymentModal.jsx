import { useState, useEffect } from 'react';
import { Copy, ArrowUpRight, Clock } from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import WhatsAppIcon from '../ui/WhatsAppIcon';
import { CheckIcon, CreditCardIcon, BookOpenIcon, CalendarIcon } from '../icons';
import { useApp } from '../../context/AppContext';
import { countCompletedSessions } from '../../lib/scheduleUtils';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
  computePackageQuote,
  buildPackageChangeWhatsAppUrl,
} from '../../data/packageCatalog';

const TIER_LIST = Object.values(PACKAGE_TIERS);
const DURATION_LIST = Object.values(DURATION_PACKAGES);

function statusLabelMap(status) {
  if (status === 'lunas') {
    return { text: 'LUNAS', cls: 'text-[var(--status-success)]' };
  }
  if (status === 'dp_terbayar') {
    return { text: 'DP TERBAYAR', cls: 'text-[var(--status-warning)]' };
  }
  if (status === 'menunggu_verifikasi') {
    return { text: 'MENUNGGU VERIFIKASI', cls: 'text-[var(--accent)]' };
  }
  return { text: 'AKTIF', cls: 'text-[var(--text-secondary)]' };
}

export default function PackagePaymentModal({
  isOpen,
  onClose,
  initialTab = 'ringkasan',
  initialActionType = 'perpanjang',
}) {
  const { user, role, schedules, payments, showToast, submitPackageAction } = useApp();
  const isWali = role === 'wali';

  const pkg = user.activePackage || {
    tierCode: 'GROW',
    durationCode: 'FOUNDATION',
    durationMonths: 3,
    sessionsPerMonth: 4,
    minutesPerSession: 60,
    pricePerMonth: 200000,
    totalSessions: 12,
    completedSessions: 3,
    startDate: '14 Nov 2026',
    endDate: '06 Feb 2027',
    status: 'aktif',
    billingStatus: 'lunas',
    pendingRequest: null,
  };

  const activeTier = PACKAGE_TIERS[pkg.tierCode] || PACKAGE_TIERS.GROW;
  const activeDuration = DURATION_PACKAGES[pkg.durationCode] || DURATION_PACKAGES.FOUNDATION;

  const [activeTab, setActiveTab] = useState(initialTab);
  const [actionType, setActionType] = useState(initialActionType); // 'perpanjang' | 'ganti_paket' | 'pelunasan'
  const [selectedTier, setSelectedTier] = useState(pkg.tierCode || 'GROW');
  const [selectedDuration, setSelectedDuration] = useState('RENEWAL_1M');
  const [paymentScheme, setPaymentScheme] = useState('lunas'); // 'lunas' | 'dp_30'
  const [selectedChannelId, setSelectedChannelId] = useState('bca');
  const [copiedId, setCopiedId] = useState(null);
  const [lastCreatedPayment, setLastCreatedPayment] = useState(null);

  const outstandingDpPayment = payments.find(
    (p) => p.status === 'dp_terbayar' && Number(p.remainingBalance) > 0
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(isWali ? initialTab : 'ringkasan');
      setActionType(initialActionType);
      setSelectedTier(pkg.tierCode || 'GROW');
      setSelectedDuration(
        initialActionType === 'perpanjang' ? 'RENEWAL_1M' : pkg.durationCode || 'FOUNDATION'
      );
      setPaymentScheme('lunas');
      setLastCreatedPayment(null);
    }
  }, [isOpen, isWali, initialTab, initialActionType, pkg.tierCode, pkg.durationCode]);

  const effectiveTierCode = actionType === 'perpanjang' ? pkg.tierCode : selectedTier;
  const quote = computePackageQuote(effectiveTierCode, selectedDuration, paymentScheme);
  const activeChannel =
    PAYMENT_CHANNELS.find((c) => c.id === selectedChannelId) || PAYMENT_CHANNELS[0];

  const handleCopyAccount = async (channel) => {
    try {
      await navigator.clipboard.writeText(channel.accountNumber);
      setCopiedId(channel.id);
      showToast(`Nomor ${channel.name} disalin.`, 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast(`Salin manual: ${channel.accountNumber}`, 'info');
    }
  };

  const handleConfirmPayment = () => {
    if (!isWali) return;
    const isPelunasan = actionType === 'pelunasan' && outstandingDpPayment;
    const created = submitPackageAction({
      actionType,
      tierCode: isPelunasan ? outstandingDpPayment.packageTier : effectiveTierCode,
      durationCode: isPelunasan ? outstandingDpPayment.durationCode : selectedDuration,
      paymentScheme: isPelunasan ? 'pelunasan' : paymentScheme,
      method: activeChannel.name,
    });
    if (created) {
      setLastCreatedPayment(created);
      setActiveTab('ringkasan');
    }
  };

  const billingStatus = statusLabelMap(pkg.billingStatus);
  const completedSessionsCount =
    schedules.length > 0 ? countCompletedSessions(schedules) : pkg.completedSessions || 0;
  const sessionProgressPct =
    pkg.totalSessions > 0
      ? Math.min(100, Math.round((completedSessionsCount / pkg.totalSessions) * 100))
      : 0;

  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Paket Belajar & Pembayaran"
      subtitle={
        isWali ? `Wali Murid • Ananda ${user.name}` : `${user.name} • ${user.level}`
      }
      footer={
        isWali && activeTab === 'kelola' ? (
          <button
            type="button"
            onClick={handleConfirmPayment}
            className="tactile-btn-primary w-full h-11 px-4 text-[13.5px] whitespace-nowrap"
          >
            <CreditCardIcon size={16} />
            <span className="tabular-nums">
              Konfirmasi Pembayaran (
              {formatIDR(
                actionType === 'pelunasan' && outstandingDpPayment
                  ? outstandingDpPayment.remainingBalance
                  : quote.amountDue
              )}
              )
            </span>
          </button>
        ) : null
      }
    >
      <div className="space-y-4">
        {isWali && (
          <div role="tablist" aria-label="Menu paket" className="segmented-track w-full grid grid-cols-2">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ringkasan'}
              onClick={() => setActiveTab('ringkasan')}
              className="segmented-item text-[12.5px] whitespace-nowrap"
            >
              Paket & Riwayat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'kelola'}
              onClick={() => setActiveTab('kelola')}
              className="segmented-item text-[12.5px] whitespace-nowrap"
            >
              Perpanjang / Ganti
            </button>
          </div>
        )}

        {activeTab === 'ringkasan' && (
          <div className="space-y-4">
            {isWali && (lastCreatedPayment || pkg.pendingRequest) && (
              <div className="tactile-card border-l-[3px] !border-l-[var(--accent)] p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Pengajuan Pembayaran Tercatat
                  </p>
                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums">
                    {(lastCreatedPayment || pkg.pendingRequest).invoiceNo} •{' '}
                    {formatIDR(
                      (lastCreatedPayment || pkg.pendingRequest).amount ??
                        (lastCreatedPayment || pkg.pendingRequest).amountDue
                    )}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] mt-1 leading-relaxed">
                    Metode: {(lastCreatedPayment || pkg.pendingRequest).method}. Kirim bukti transfer
                    ke WhatsApp Admin agar status paket segera diperbarui.
                  </p>
                </div>
                <a
                  href={buildPackageChangeWhatsAppUrl({
                    studentName: user.name,
                    guardianName: user.guardianName,
                    actionLabel:
                      (lastCreatedPayment || pkg.pendingRequest).actionType === 'ganti_paket'
                        ? 'Ganti Paket'
                        : (lastCreatedPayment || pkg.pendingRequest).actionType === 'pelunasan'
                        ? 'Pelunasan Paket'
                        : 'Perpanjang Paket',
                    tierCode:
                      (lastCreatedPayment || pkg.pendingRequest).packageTier ||
                      (lastCreatedPayment || pkg.pendingRequest).tierCode,
                    durationCode: (lastCreatedPayment || pkg.pendingRequest).durationCode,
                    scheme:
                      (lastCreatedPayment || pkg.pendingRequest).paymentScheme ||
                      (lastCreatedPayment || pkg.pendingRequest).scheme,
                    amountDue:
                      (lastCreatedPayment || pkg.pendingRequest).amount ??
                      (lastCreatedPayment || pkg.pendingRequest).amountDue,
                    totalPackageAmount: (lastCreatedPayment || pkg.pendingRequest).totalPackageAmount,
                    methodName: (lastCreatedPayment || pkg.pendingRequest).method,
                    invoiceNo: (lastCreatedPayment || pkg.pendingRequest).invoiceNo,
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tactile-btn-primary w-full h-10 px-3.5 text-[12.5px] whitespace-nowrap"
                >
                  <WhatsAppIcon size={15} />
                  <span>Kirim Bukti via WhatsApp Admin</span>
                  <ArrowUpRight size={14} />
                </a>
              </div>
            )}

            {/* Active Package Card */}
            <section className="tactile-panel p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Paket Pembelajaran Aktif
                  </p>
                  <h3 className="text-[18px] font-semibold text-[var(--text-primary)] tracking-tight mt-0.5">
                    Paket {activeTier.name}
                  </h3>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    {activeDuration.name} ({pkg.durationMonths} Bulan • {activeDuration.focus})
                  </p>
                </div>
                <span className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${billingStatus.cls}`}>
                  {billingStatus.text}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="tactile-well px-3 py-2">
                  <p className="text-[10.5px] text-[var(--text-secondary)]">Intensitas & Durasi</p>
                  <p className="text-[13px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                    {pkg.sessionsPerMonth} Sesi/Bln • {pkg.minutesPerSession} Mnt
                  </p>
                </div>
                <div className="tactile-well px-3 py-2">
                  <p className="text-[10.5px] text-[var(--text-secondary)]">Biaya Bulanan</p>
                  <p className="text-[13px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                    {formatIDR(pkg.pricePerMonth)}/bln
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
                  <span>
                    Pemakaian Sesi: <strong className="text-[var(--text-primary)]">{completedSessionsCount}</strong> /{' '}
                    {pkg.totalSessions} Sesi
                  </span>
                  <span className="font-semibold font-mono text-[var(--accent)] tabular-nums">
                    {sessionProgressPct}%
                  </span>
                </div>
                <div className="tactile-well h-1.5 !rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${sessionProgressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[var(--text-muted)] pt-0.5 tabular-nums">
                  Periode aktif: {pkg.startDate} – {pkg.endDate}
                </p>
              </div>

              {isWali && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActionType('perpanjang');
                      setSelectedDuration('RENEWAL_1M');
                      setActiveTab('kelola');
                    }}
                    className="tactile-btn-primary h-10 px-3 text-[12.5px] whitespace-nowrap"
                  >
                    Perpanjang Paket
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActionType('ganti_paket');
                      setSelectedDuration(pkg.durationCode || 'FOUNDATION');
                      setActiveTab('kelola');
                    }}
                    className="tactile-btn-secondary h-10 px-3 text-[12.5px] whitespace-nowrap"
                  >
                    Ganti Paket
                  </button>
                </div>
              )}
            </section>

            {/* Reference List */}
            <section className="tactile-card p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <BookOpenIcon size={16} className="text-[var(--accent)]" />
                <h4 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                  Daftar Paket Resmi KAVIO Academy
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TIER_LIST.map((tier) => {
                  const isCurrent = tier.code === pkg.tierCode;
                  return (
                    <div
                      key={tier.code}
                      className={`rounded-xl p-3 border ${
                        isCurrent
                          ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-track)] border-[var(--border-hairline)] shadow-[var(--shadow-recessed)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                          {tier.name}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--accent)] whitespace-nowrap">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(tier.pricePerMonth)}/bln
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">{tier.sessionLabel}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed pt-0.5">
                Durasi kurikulum: <strong className="text-[var(--text-primary)]">Foundation (3 Bln)</strong>,{' '}
                <strong className="text-[var(--text-primary)]">Literacy (6 Bln)</strong>,{' '}
                <strong className="text-[var(--text-primary)]">Full Fluency (12 Bln)</strong>, atau perpanjangan
                fleksibel mulai 1 bulan.
              </p>
            </section>

            {/* Payment History Section */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h4 className="text-[13.5px] font-semibold text-[var(--text-primary)]">Riwayat Pembayaran</h4>
                <span className="text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                  {payments.length} Transaksi
                </span>
              </div>

              {payments.length === 0 ? (
                <div className="tactile-card p-4 text-center text-[12.5px] text-[var(--text-secondary)]">
                  Belum ada catatan pembayaran.
                </div>
              ) : (
                <div className="space-y-2">
                  {payments.map((pay) => {
                    const statusObj = statusLabelMap(pay.status);
                    const payTier = PACKAGE_TIERS[pay.packageTier]?.name || pay.packageTier;
                    const payDur =
                      DURATION_PACKAGES[pay.durationCode]?.shortName || `${pay.durationMonths} Bulan`;
                    return (
                      <div key={pay.id} className="tactile-card p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono text-[var(--text-muted)]">
                              {pay.invoiceNo}
                            </p>
                            <p className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                              Paket {payTier} • {payDur}
                            </p>
                          </div>
                          <span
                            className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap ${statusObj.cls}`}
                          >
                            {statusObj.text}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[var(--border-hairline)]">
                          <div>
                            <p className="text-[var(--text-secondary)] text-[11px]">
                              {pay.paidAtLabel} • {pay.method}
                            </p>
                            {pay.remainingBalance > 0 && (
                              <p className="text-[11px] font-semibold text-[var(--status-warning)] mt-0.5 tabular-nums">
                                Sisa pelunasan: {formatIDR(pay.remainingBalance)} (Jatuh tempo{' '}
                                {pay.dueDateLabel})
                              </p>
                            )}
                          </div>
                          <p className="text-[14px] font-semibold font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
                            {formatIDR(pay.amount)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {isWali && activeTab === 'kelola' && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-[12px] font-semibold text-[var(--text-primary)]">1. Pilih Keperluan</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionType('perpanjang');
                    setSelectedTier(pkg.tierCode || 'GROW');
                    setSelectedDuration('RENEWAL_1M');
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    actionType === 'perpanjang'
                      ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)] shadow-[var(--shadow-elevated)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                  }`}
                >
                  <p className="text-[13px] font-semibold">Perpanjang Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'perpanjang' ? 'opacity-80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Lanjut paket {activeTier.name}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionType('ganti_paket');
                    setSelectedDuration(pkg.durationCode || 'FOUNDATION');
                  }}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    actionType === 'ganti_paket'
                      ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)] shadow-[var(--shadow-elevated)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                  }`}
                >
                  <p className="text-[13px] font-semibold">Ganti Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'ganti_paket' ? 'opacity-80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Upgrade / sesuaikan sesi
                  </p>
                </button>
              </div>
              {outstandingDpPayment && (
                <button
                  type="button"
                  onClick={() => setActionType('pelunasan')}
                  className={`w-full p-2.5 rounded-xl border text-left text-[12px] font-semibold transition cursor-pointer ${
                    actionType === 'pelunasan'
                      ? 'bg-[var(--status-warning)] border-transparent text-[var(--accent-fg)]'
                      : 'bg-[var(--bg-surface)] border-[var(--status-warning-border)] text-[var(--status-warning)] hover:bg-[var(--status-warning-bg)]'
                  }`}
                >
                  Pelunasan Sisa DP ({outstandingDpPayment.invoiceNo} •{' '}
                  {formatIDR(outstandingDpPayment.remainingBalance)})
                </button>
              )}
            </div>

            {actionType !== 'pelunasan' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                      2. Paket Intensitas Bulanan
                    </p>
                    {actionType === 'perpanjang' && (
                      <button
                        type="button"
                        onClick={() => setActionType('ganti_paket')}
                        className="text-[11px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        Ingin ganti intensitas?
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {TIER_LIST.map((tier) => {
                      const isSelected = effectiveTierCode === tier.code;
                      const isDisabled = actionType === 'perpanjang' && tier.code !== pkg.tierCode;
                      return (
                        <button
                          key={tier.code}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => setSelectedTier(tier.code)}
                          className={`p-3 rounded-xl border text-left transition ${
                            isSelected
                              ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                              : isDisabled
                              ? 'bg-[var(--bg-track)] border-[var(--border-hairline)] opacity-50 cursor-not-allowed'
                              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-elevated)] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {tier.name}
                            </span>
                            {isSelected && <CheckIcon size={14} className="text-[var(--accent)]" />}
                          </div>
                          <p className="text-[12.5px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                            {formatIDR(tier.pricePerMonth)}/bln
                          </p>
                          <p className="text-[10.5px] text-[var(--text-secondary)] mt-0.5">{tier.sessionLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <CalendarIcon size={14} className="text-[var(--accent)]" />
                    <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                      3. Paket Durasi & Kurikulum
                    </p>
                  </div>

                  <div className="space-y-2">
                    {DURATION_LIST.map((dur) => {
                      const isSelected = selectedDuration === dur.code;
                      const estPrice =
                        (PACKAGE_TIERS[effectiveTierCode]?.pricePerMonth || 200000) * dur.months;
                      const estSessions =
                        (PACKAGE_TIERS[effectiveTierCode]?.sessionsPerMonth || 4) * dur.months;
                      return (
                        <button
                          key={dur.code}
                          type="button"
                          onClick={() => setSelectedDuration(dur.code)}
                          className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                            isSelected
                              ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                              : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-elevated)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[var(--text-primary)]">
                              {dur.name}{' '}
                              <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                                ({dur.months} Bln • {estSessions} Sesi)
                              </span>
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                              {dur.focus} — {dur.note}
                            </p>
                          </div>
                          <span className="text-[12.5px] font-semibold font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
                            {formatIDR(estPrice)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                    4. Skema Pembayaran (Sesuai S&K KAVIO)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('lunas')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        paymentScheme === 'lunas'
                          ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-elevated)]'
                      }`}
                    >
                      <p className="text-[12.5px] font-semibold text-[var(--text-primary)]">Lunas 100%</p>
                      <p className="text-[11.5px] font-mono text-[var(--text-secondary)] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(quote.totalPackageAmount)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('dp_30')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        paymentScheme === 'dp_30'
                          ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--bg-surface-elevated)]'
                      }`}
                    >
                      <p className="text-[12.5px] font-semibold text-[var(--text-primary)]">DP Minimal 30%</p>
                      <p className="text-[11.5px] font-mono text-[var(--text-secondary)] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(Math.round(quote.totalPackageAmount * 0.3))}
                      </p>
                    </button>
                  </div>
                  {paymentScheme === 'dp_30' && (
                    <p className="text-[11px] text-[var(--status-warning)] px-1">
                      Pelunasan sisa {formatIDR(quote.remainingBalance)} maksimal 7 hari kalender atau
                      sebelum sesi ke-2.
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-2">
              <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                5. Metode & Rekening Resmi KAVIO Academy
              </p>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_CHANNELS.map((ch) => {
                  const active = selectedChannelId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setSelectedChannelId(ch.id)}
                      className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]'
                      }`}
                    >
                      <p className="text-[12px] font-semibold truncate">{ch.name}</p>
                      <p
                        className={`text-[10.5px] font-mono mt-0.5 truncate ${
                          active ? 'opacity-80' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {ch.accountNumber}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="tactile-card p-3.5 space-y-2.5">
                {activeChannel.qrisImage ? (
                  <div className="flex flex-col items-center text-center space-y-2">
                    <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                      QRIS Resmi PT Kavio Investama Global
                    </p>
                    <img
                      src={activeChannel.qrisImage}
                      alt="QRIS Resmi KAVIO Academy"
                      className="w-44 h-44 object-contain rounded-xl bg-white p-1.5 border border-[var(--border-hairline)]"
                    />
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      Pindai dengan mobile banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, BCA Mobile).
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[var(--text-muted)]">{activeChannel.name}</p>
                      <p className="text-[15px] font-mono font-semibold text-[var(--text-primary)] mt-0.5">
                        {activeChannel.accountNumber}
                      </p>
                      <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                        a.n. {activeChannel.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(activeChannel)}
                      className="tactile-btn-secondary px-3 py-2 text-[11.5px] shrink-0 whitespace-nowrap"
                    >
                      {copiedId === activeChannel.id ? (
                        <CheckIcon size={14} />
                      ) : (
                        <Copy size={14} strokeWidth={1.6} />
                      )}
                      <span>{copiedId === activeChannel.id ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="tactile-well p-3.5 space-y-1.5 text-[12px]">
              {actionType === 'pelunasan' && outstandingDpPayment ? (
                <>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Tagihan Referensi</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {outstandingDpPayment.invoiceNo}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Sudah Dibayar</span>
                    <span className="font-semibold font-mono text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      {formatIDR(outstandingDpPayment.amount)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Paket Pilihan</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {quote.tier.name} • {quote.duration.shortName}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Total Kuota Sesi</span>
                    <span className="font-semibold font-mono text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      {quote.totalSessions} Sesi
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-[var(--text-primary)] pt-2 border-t border-[var(--border-hairline)] text-[13.5px] font-semibold">
                <span>Total Dibayar Sekarang</span>
                <span className="text-[var(--accent)] font-mono tabular-nums whitespace-nowrap">
                  {formatIDR(
                    actionType === 'pelunasan' && outstandingDpPayment
                      ? outstandingDpPayment.remainingBalance
                      : quote.amountDue
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-1">
                <Clock size={12} strokeWidth={1.6} className="shrink-0" />
                <span>Setelah transfer, klik konfirmasi lalu kirim bukti ke Admin WhatsApp.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </SlideOverPanel>
  );
}
