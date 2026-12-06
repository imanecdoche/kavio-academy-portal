import { useState, useEffect } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  Layers,
  Clock,
  ArrowUpRight,
  Receipt,
  CalendarRange,
} from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import WhatsAppIcon from '../ui/WhatsAppIcon';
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
    return { text: 'Lunas', cls: 'bg-[#ECFDF5] text-[#047857]' };
  }
  if (status === 'dp_terbayar') {
    return { text: 'DP Terbayar', cls: 'bg-amber-50 text-amber-800' };
  }
  if (status === 'menunggu_verifikasi') {
    return { text: 'Menunggu Verifikasi', cls: 'bg-blue-50 text-[#1D4ED8]' };
  }
  return { text: 'Aktif', cls: 'bg-slate-100 text-slate-700' };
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
      setSelectedDuration(initialActionType === 'perpanjang' ? 'RENEWAL_1M' : pkg.durationCode || 'FOUNDATION');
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

  const billingBadge = statusLabelMap(pkg.billingStatus);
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
        isWali
          ? `Wali Murid • Ananda ${user.name}`
          : `${user.name} • ${user.level}`
      }
      footer={
        isWali && activeTab === 'kelola' ? (
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleConfirmPayment}
              className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-bold flex items-center justify-center gap-2 shadow-[0_4px_0_0_#1E40AF] active:translate-y-[2px] active:shadow-[0_2px_0_0_#1E40AF] transition-all cursor-pointer"
            >
              <CreditCard size={17} />
              <span>
                Konfirmasi & Catat Pembayaran ({formatIDR(
                  actionType === 'pelunasan' && outstandingDpPayment
                    ? outstandingDpPayment.remainingBalance
                    : quote.amountDue
                )})
              </span>
            </button>
          </div>
        ) : null
      }
    >
      <div className="space-y-4">
        {/* Top Switcher Tabs (Wali Murid only) */}
        {isWali && (
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-200/75">
            <button
              type="button"
              onClick={() => setActiveTab('ringkasan')}
              className={`py-2 px-3 rounded-xl text-[12.5px] font-bold transition whitespace-nowrap ${
                activeTab === 'ringkasan'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Paket & Riwayat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kelola')}
              className={`py-2 px-3 rounded-xl text-[12.5px] font-bold transition whitespace-nowrap ${
                activeTab === 'kelola'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Perpanjang / Ganti
            </button>
          </div>
        )}

        {/* TAB 1: RINGKASAN PAKET AKTIF & RIWAYAT PEMBAYARAN */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-4">
            {/* Newly Created Payment Confirmation Banner (Wali) */}
            {isWali && (lastCreatedPayment || pkg.pendingRequest) && (
              <div className="rounded-2xl bg-[#EFF6FF] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                      Pengajuan Pembayaran Tercatat
                    </p>
                    <p className="text-[13px] font-bold text-[#0F172A] mt-0.5">
                      {(lastCreatedPayment || pkg.pendingRequest).invoiceNo} •{' '}
                      {formatIDR(
                        (lastCreatedPayment || pkg.pendingRequest).amount ??
                          (lastCreatedPayment || pkg.pendingRequest).amountDue
                      )}
                    </p>
                    <p className="text-[11.5px] text-[#475569] mt-0.5">
                      Metode: {(lastCreatedPayment || pkg.pendingRequest).method}. Kirim bukti transfer ke WhatsApp Admin agar status paket segera diperbarui.
                    </p>
                  </div>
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
                  className="w-full py-2.5 px-3.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold flex items-center justify-center gap-2 transition"
                >
                  <WhatsAppIcon size={16} />
                  <span>Kirim Bukti via WhatsApp Admin</span>
                  <ArrowUpRight size={15} />
                </a>
              </div>
            )}

            {/* Active Package Card */}
            <section className="rounded-3xl bg-[#0F294A] text-white p-4 shadow-[0_10px_28px_-10px_rgba(15,41,74,0.45)] space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Paket Pembelajaran Aktif
                  </p>
                  <h3 className="text-[20px] font-extrabold tracking-tight mt-0.5">
                    Paket {activeTier.name}
                  </h3>
                  <p className="text-[12.5px] text-slate-200">
                    {activeDuration.name} ({pkg.durationMonths} Bulan • {activeDuration.focus})
                  </p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${billingBadge.cls}`}
                >
                  {billingBadge.text}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-2xl bg-white/10 px-3 py-2.5">
                  <p className="text-[10.5px] text-slate-300">Intensitas & Durasi</p>
                  <p className="text-[13px] font-bold mt-0.5">
                    {pkg.sessionsPerMonth} Sesi/Bln • {pkg.minutesPerSession} Mnt
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 px-3 py-2.5">
                  <p className="text-[10.5px] text-slate-300">Biaya Bulanan</p>
                  <p className="text-[13px] font-bold mt-0.5">
                    {formatIDR(pkg.pricePerMonth)}/bln
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11.5px] text-slate-200">
                  <span>
                    Pemakaian Sesi: <strong className="text-white">{completedSessionsCount}</strong> /{' '}
                    {pkg.totalSessions} Sesi
                  </span>
                  <span className="font-bold text-white tabular-nums">{sessionProgressPct}%</span>
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#10B981] transition-all"
                    style={{ width: `${sessionProgressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-300 pt-0.5">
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
                    className="py-2.5 px-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12.5px] font-bold shadow-[0_4px_0_0_#1E40AF] active:translate-y-[2px] active:shadow-[0_2px_0_0_#1E40AF] transition-all whitespace-nowrap cursor-pointer"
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
                    className="py-2.5 px-3 rounded-xl bg-white text-[#0F294A] text-[12.5px] font-bold shadow-[0_4px_0_0_#CBD5E1] active:translate-y-[2px] active:shadow-[0_2px_0_0_#CBD5E1] transition-all whitespace-nowrap cursor-pointer"
                  >
                    Ganti Paket
                  </button>
                </div>
              )}
            </section>

            {/* Reference List of Official KAVIO Packages */}
            <section className="rounded-2xl bg-white p-4 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.06)] space-y-2.5">
              <div className="flex items-center gap-2">
                <Layers size={16} className="text-[#0F294A]" />
                <h4 className="text-[13.5px] font-bold text-[#0F172A]">
                  Daftar Paket Resmi KAVIO Academy
                </h4>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TIER_LIST.map((tier) => {
                  const isCurrent = tier.code === pkg.tierCode;
                  return (
                    <div
                      key={tier.code}
                      className={`rounded-xl p-2.5 ${
                        isCurrent ? 'bg-[#EFF6FF]' : 'bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-extrabold text-[#0F294A]">
                          {tier.name}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-bold text-[#2563EB] whitespace-nowrap">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] font-bold text-[#0F172A] mt-0.5">
                        {formatIDR(tier.pricePerMonth)}/bln
                      </p>
                      <p className="text-[10.5px] text-[#475569] mt-0.5">{tier.sessionLabel}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed pt-0.5">
                Durasi kurikulum: <strong className="text-[#0F172A]">Foundation (3 Bln)</strong>,{' '}
                <strong className="text-[#0F172A]">Literacy (6 Bln)</strong>,{' '}
                <strong className="text-[#0F172A]">Full Fluency (12 Bln)</strong>, atau perpanjangan fleksibel mulai 1 bulan.
              </p>
            </section>

            {/* Payment History Section */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2">
                  <Receipt size={16} className="text-[#0F294A]" />
                  <h4 className="text-[14px] font-bold text-[#0F172A]">Riwayat Pembayaran</h4>
                </div>
                <span className="text-[11.5px] font-semibold text-[#64748B]">
                  {payments.length} Transaksi
                </span>
              </div>

              {payments.length === 0 ? (
                <div className="rounded-2xl bg-white p-4 text-center text-[12.5px] text-[#64748B]">
                  Belum ada catatan pembayaran.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {payments.map((pay) => {
                    const badge = statusLabelMap(pay.status);
                    const payTier = PACKAGE_TIERS[pay.packageTier]?.name || pay.packageTier;
                    const payDur = DURATION_PACKAGES[pay.durationCode]?.shortName || `${pay.durationMonths} Bulan`;
                    return (
                      <div
                        key={pay.id}
                        className="rounded-2xl bg-white p-3.5 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.07)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono font-semibold text-[#64748B]">
                              {pay.invoiceNo}
                            </p>
                            <p className="text-[13.5px] font-bold text-[#0F172A] mt-0.5">
                              Paket {payTier} • {payDur}
                            </p>
                          </div>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${badge.cls}`}
                          >
                            {badge.text}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[12px] pt-1 border-t border-slate-100">
                          <div>
                            <p className="text-[#64748B] text-[11px]">
                              {pay.paidAtLabel} • {pay.method}
                            </p>
                            {pay.remainingBalance > 0 && (
                              <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                                Sisa pelunasan: {formatIDR(pay.remainingBalance)} (Jatuh tempo {pay.dueDateLabel})
                              </p>
                            )}
                          </div>
                          <p className="text-[14px] font-extrabold text-[#0F294A] tabular-nums">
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

        {/* TAB 2: PERPANJANG / GANTI PAKET / BAYAR (WALI ONLY) */}
        {isWali && activeTab === 'kelola' && (
          <div className="space-y-4">
            {/* Action Type Switch */}
            <div className="space-y-1.5">
              <p className="text-[12px] font-bold text-[#0F172A]">1. Pilih Keperluan</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActionType('perpanjang');
                    setSelectedTier(pkg.tierCode || 'GROW');
                    setSelectedDuration('RENEWAL_1M');
                  }}
                  className={`p-3 rounded-2xl text-left transition ${
                    actionType === 'perpanjang'
                      ? 'bg-[#0F294A] text-white shadow-sm'
                      : 'bg-white text-[#0F172A] shadow-xs'
                  }`}
                >
                  <p className="text-[13px] font-bold">Perpanjang Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'perpanjang' ? 'text-slate-300' : 'text-[#64748B]'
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
                  className={`p-3 rounded-2xl text-left transition ${
                    actionType === 'ganti_paket'
                      ? 'bg-[#0F294A] text-white shadow-sm'
                      : 'bg-white text-[#0F172A] shadow-xs'
                  }`}
                >
                  <p className="text-[13px] font-bold">Ganti Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'ganti_paket' ? 'text-slate-300' : 'text-[#64748B]'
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
                  className={`w-full p-2.5 rounded-xl text-left text-[12px] font-bold transition ${
                    actionType === 'pelunasan'
                      ? 'bg-amber-600 text-white'
                      : 'bg-amber-50 text-amber-900'
                  }`}
                >
                  Pelunasan Sisa DP ({outstandingDpPayment.invoiceNo} •{' '}
                  {formatIDR(outstandingDpPayment.remainingBalance)})
                </button>
              )}
            </div>

            {actionType !== 'pelunasan' && (
              <>
                {/* Tier Selection (editable when Ganti Paket, locked summary on Perpanjang) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12px] font-bold text-[#0F172A]">
                      2. Paket Intensitas Bulanan
                    </p>
                    {actionType === 'perpanjang' && (
                      <button
                        type="button"
                        onClick={() => setActionType('ganti_paket')}
                        className="text-[11px] font-bold text-[#2563EB] hover:underline"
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
                          className={`p-3 rounded-2xl text-left transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] ring-2 ring-[#2563EB]'
                              : isDisabled
                              ? 'bg-slate-100 opacity-50 cursor-not-allowed'
                              : 'bg-white shadow-xs hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-extrabold text-[#0F294A]">
                              {tier.name}
                            </span>
                            {isSelected && <Check size={14} className="text-[#2563EB]" />}
                          </div>
                          <p className="text-[12.5px] font-bold text-[#0F172A] mt-0.5">
                            {formatIDR(tier.pricePerMonth)}/bln
                          </p>
                          <p className="text-[10.5px] text-[#475569] mt-0.5">{tier.sessionLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Duration Package Selection */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <CalendarRange size={14} className="text-[#0F294A]" />
                    <p className="text-[12px] font-bold text-[#0F172A]">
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
                          className={`w-full p-3 rounded-2xl text-left flex items-center justify-between gap-2 transition ${
                            isSelected
                              ? 'bg-[#EFF6FF] ring-2 ring-[#2563EB]'
                              : 'bg-white shadow-xs hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-[#0F172A]">
                              {dur.name}{' '}
                              <span className="text-[11px] font-semibold text-[#475569]">
                                ({dur.months} Bln • {estSessions} Sesi)
                              </span>
                            </p>
                            <p className="text-[11px] text-[#64748B] truncate mt-0.5">
                              {dur.focus} — {dur.note}
                            </p>
                          </div>
                          <span className="text-[12.5px] font-extrabold text-[#0F294A] whitespace-nowrap">
                            {formatIDR(estPrice)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Payment Scheme (Full vs DP 30%) */}
                <div className="space-y-1.5">
                  <p className="text-[12px] font-bold text-[#0F172A]">
                    4. Skema Pembayaran (Sesuai S&K KAVIO)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('lunas')}
                      className={`p-3 rounded-2xl text-left transition ${
                        paymentScheme === 'lunas'
                          ? 'bg-[#EFF6FF] ring-2 ring-[#2563EB]'
                          : 'bg-white shadow-xs'
                      }`}
                    >
                      <p className="text-[12.5px] font-bold text-[#0F172A]">Lunas 100%</p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {formatIDR(quote.totalPackageAmount)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('dp_30')}
                      className={`p-3 rounded-2xl text-left transition ${
                        paymentScheme === 'dp_30'
                          ? 'bg-[#EFF6FF] ring-2 ring-[#2563EB]'
                          : 'bg-white shadow-xs'
                      }`}
                    >
                      <p className="text-[12.5px] font-bold text-[#0F172A]">DP Minimal 30%</p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        {formatIDR(Math.round(quote.totalPackageAmount * 0.3))}
                      </p>
                    </button>
                  </div>
                  {paymentScheme === 'dp_30' && (
                    <p className="text-[11px] text-amber-700 px-1">
                      Pelunasan sisa {formatIDR(quote.remainingBalance)} maksimal 7 hari kalender atau sebelum sesi ke-2.
                    </p>
                  )}
                </div>
              </>
            )}

            {/* Payment Method / Rekening Resmi */}
            <div className="space-y-2">
              <p className="text-[12px] font-bold text-[#0F172A]">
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
                      className={`p-2.5 rounded-xl text-left transition ${
                        active ? 'bg-[#0F294A] text-white' : 'bg-white text-[#0F172A] shadow-xs'
                      }`}
                    >
                      <p className="text-[12px] font-bold truncate">{ch.name}</p>
                      <p
                        className={`text-[10.5px] font-mono mt-0.5 truncate ${
                          active ? 'text-slate-300' : 'text-[#64748B]'
                        }`}
                      >
                        {ch.accountNumber}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Channel Detail Box */}
              <div className="rounded-2xl bg-white p-3.5 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.08)] space-y-2.5">
                {activeChannel.qrisImage ? (
                  <div className="flex flex-col items-center text-center space-y-2">
                    <p className="text-[12px] font-bold text-[#0F172A]">
                      QRIS Resmi PT Kavio Investama Global
                    </p>
                    <img
                      src={activeChannel.qrisImage}
                      alt="QRIS Resmi KAVIO Academy"
                      className="w-44 h-44 object-contain rounded-xl bg-white p-1 shadow-xs"
                    />
                    <p className="text-[11px] text-[#64748B]">
                      Pindai dengan mobile banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, BCA Mobile).
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#64748B]">{activeChannel.name}</p>
                      <p className="text-[15px] font-mono font-extrabold text-[#0F294A] mt-0.5">
                        {activeChannel.accountNumber}
                      </p>
                      <p className="text-[11px] font-medium text-[#475569]">
                        a.n. {activeChannel.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(activeChannel)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-[11.5px] font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition"
                    >
                      {copiedId === activeChannel.id ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedId === activeChannel.id ? 'Tersalin' : 'Salin'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Summary Card */}
            <div className="rounded-2xl bg-slate-100 p-3.5 space-y-1.5 text-[12px]">
              {actionType === 'pelunasan' && outstandingDpPayment ? (
                <>
                  <div className="flex justify-between text-[#475569]">
                    <span>Tagihan Referensi</span>
                    <span className="font-mono font-bold text-[#0F172A]">
                      {outstandingDpPayment.invoiceNo}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#475569]">
                    <span>Sudah Dibayar</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatIDR(outstandingDpPayment.amount)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-[#475569]">
                    <span>Paket Pilihan</span>
                    <span className="font-bold text-[#0F172A]">
                      {quote.tier.name} • {quote.duration.shortName}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#475569]">
                    <span>Total Kuota Sesi</span>
                    <span className="font-semibold text-[#0F172A]">{quote.totalSessions} Sesi</span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-[#0F172A] pt-1.5 border-t border-slate-200 text-[13.5px] font-extrabold">
                <span>Total Dibayar Sekarang</span>
                <span className="text-[#0F294A]">
                  {formatIDR(
                    actionType === 'pelunasan' && outstandingDpPayment
                      ? outstandingDpPayment.remainingBalance
                      : quote.amountDue
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[10.5px] text-[#64748B] pt-1">
                <Clock size={12} className="shrink-0" />
                <span>Setelah transfer, klik konfirmasi lalu kirim bukti ke Admin WhatsApp.</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </SlideOverPanel>
  );
}
