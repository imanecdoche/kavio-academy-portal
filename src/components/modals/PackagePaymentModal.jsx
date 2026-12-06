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
    return { text: 'LUNAS', cls: 'text-[#0F766E]' };
  }
  if (status === 'dp_terbayar') {
    return { text: 'DP TERBAYAR', cls: 'text-[#B45309]' };
  }
  if (status === 'menunggu_verifikasi') {
    return { text: 'MENUNGGU VERIFIKASI', cls: 'text-[#1D4ED8]' };
  }
  return { text: 'AKTIF', cls: 'text-[#4B5563]' };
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
            className="w-full h-11 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[13.5px] font-semibold flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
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
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EFECE6]">
            <button
              type="button"
              onClick={() => setActiveTab('ringkasan')}
              className={`py-2 px-3 rounded-lg text-[12.5px] font-semibold transition whitespace-nowrap cursor-pointer ${
                activeTab === 'ringkasan'
                  ? 'bg-[#0F294A] text-white'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Paket & Riwayat
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kelola')}
              className={`py-2 px-3 rounded-lg text-[12.5px] font-semibold transition whitespace-nowrap cursor-pointer ${
                activeTab === 'kelola'
                  ? 'bg-[#0F294A] text-white'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Perpanjang / Ganti
            </button>
          </div>
        )}

        {activeTab === 'ringkasan' && (
          <div className="space-y-4">
            {isWali && (lastCreatedPayment || pkg.pendingRequest) && (
              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] border-l-4 border-l-[#1D4ED8] p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
                    Pengajuan Pembayaran Tercatat
                  </p>
                  <p className="text-[13.5px] font-semibold text-[#111827] mt-0.5 tabular-nums">
                    {(lastCreatedPayment || pkg.pendingRequest).invoiceNo} •{' '}
                    {formatIDR(
                      (lastCreatedPayment || pkg.pendingRequest).amount ??
                        (lastCreatedPayment || pkg.pendingRequest).amountDue
                    )}
                  </p>
                  <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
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
                  className="w-full h-10 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-[12.5px] font-semibold flex items-center justify-center gap-2 transition whitespace-nowrap"
                >
                  <WhatsAppIcon size={15} />
                  <span>Kirim Bukti via WhatsApp Admin</span>
                  <ArrowUpRight size={14} />
                </a>
              </div>
            )}

            {/* Active Package Card */}
            <section className="rounded-2xl bg-[#0F294A] text-white p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
                    Paket Pembelajaran Aktif
                  </p>
                  <h3 className="text-[18px] font-semibold tracking-tight mt-0.5">
                    Paket {activeTier.name}
                  </h3>
                  <p className="text-[12px] text-white/80">
                    {activeDuration.name} ({pkg.durationMonths} Bulan • {activeDuration.focus})
                  </p>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/90 whitespace-nowrap">
                  {billingStatus.text}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="text-[10.5px] text-white/70">Intensitas & Durasi</p>
                  <p className="text-[13px] font-semibold mt-0.5 tabular-nums whitespace-nowrap">
                    {pkg.sessionsPerMonth} Sesi/Bln • {pkg.minutesPerSession} Mnt
                  </p>
                </div>
                <div className="rounded-xl bg-white/10 px-3 py-2">
                  <p className="text-[10.5px] text-white/70">Biaya Bulanan</p>
                  <p className="text-[13px] font-semibold mt-0.5 tabular-nums whitespace-nowrap">
                    {formatIDR(pkg.pricePerMonth)}/bln
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[12px] text-white/80">
                  <span>
                    Pemakaian Sesi: <strong className="text-white">{completedSessionsCount}</strong> /{' '}
                    {pkg.totalSessions} Sesi
                  </span>
                  <span className="font-semibold text-white tabular-nums">{sessionProgressPct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0F766E] transition-all"
                    style={{ width: `${sessionProgressPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-white/70 pt-0.5 tabular-nums">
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
                    className="h-10 px-3 rounded-xl bg-[#FFFFFF] text-[#0F294A] hover:bg-[#EFECE6] text-[12.5px] font-semibold transition whitespace-nowrap cursor-pointer"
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
                    className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-[12.5px] font-semibold transition whitespace-nowrap cursor-pointer"
                  >
                    Ganti Paket
                  </button>
                </div>
              )}
            </section>

            {/* Reference List */}
            <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <BookOpenIcon size={16} className="text-[#0F294A]" />
                <h4 className="text-[13.5px] font-semibold text-[#111827]">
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
                          ? 'bg-[#EFECE6] border-[#0F294A]'
                          : 'bg-[#F7F6F2] border-[#E5E1D8]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12.5px] font-semibold text-[#0F294A]">
                          {tier.name}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1D4ED8] whitespace-nowrap">
                            Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-[12.5px] font-semibold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(tier.pricePerMonth)}/bln
                      </p>
                      <p className="text-[11px] text-[#6B7280] mt-0.5">{tier.sessionLabel}</p>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#6B7280] leading-relaxed pt-0.5">
                Durasi kurikulum: <strong className="text-[#111827]">Foundation (3 Bln)</strong>,{' '}
                <strong className="text-[#111827]">Literacy (6 Bln)</strong>,{' '}
                <strong className="text-[#111827]">Full Fluency (12 Bln)</strong>, atau perpanjangan
                fleksibel mulai 1 bulan.
              </p>
            </section>

            {/* Payment History Section */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between px-0.5">
                <h4 className="text-[13.5px] font-semibold text-[#111827]">Riwayat Pembayaran</h4>
                <span className="text-[11.5px] font-medium text-[#6B7280] tabular-nums whitespace-nowrap">
                  {payments.length} Transaksi
                </span>
              </div>

              {payments.length === 0 ? (
                <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 text-center text-[12.5px] text-[#6B7280]">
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
                      <div
                        key={pay.id}
                        className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono text-[#6B7280]">
                              {pay.invoiceNo}
                            </p>
                            <p className="text-[13.5px] font-semibold text-[#111827] mt-0.5">
                              Paket {payTier} • {payDur}
                            </p>
                          </div>
                          <span
                            className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap ${statusObj.cls}`}
                          >
                            {statusObj.text}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[12px] pt-2 border-t border-[#E5E1D8]">
                          <div>
                            <p className="text-[#6B7280] text-[11px]">
                              {pay.paidAtLabel} • {pay.method}
                            </p>
                            {pay.remainingBalance > 0 && (
                              <p className="text-[11px] font-semibold text-[#B45309] mt-0.5 tabular-nums">
                                Sisa pelunasan: {formatIDR(pay.remainingBalance)} (Jatuh tempo{' '}
                                {pay.dueDateLabel})
                              </p>
                            )}
                          </div>
                          <p className="text-[14px] font-semibold text-[#0F294A] tabular-nums whitespace-nowrap">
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
              <p className="text-[12px] font-semibold text-[#111827]">1. Pilih Keperluan</p>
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
                      ? 'bg-[#0F294A] border-[#0F294A] text-white'
                      : 'bg-[#FFFFFF] border-[#E5E1D8] text-[#111827] hover:bg-[#EFECE6]'
                  }`}
                >
                  <p className="text-[13px] font-semibold">Perpanjang Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'perpanjang' ? 'text-white/75' : 'text-[#6B7280]'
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
                      ? 'bg-[#0F294A] border-[#0F294A] text-white'
                      : 'bg-[#FFFFFF] border-[#E5E1D8] text-[#111827] hover:bg-[#EFECE6]'
                  }`}
                >
                  <p className="text-[13px] font-semibold">Ganti Paket</p>
                  <p
                    className={`text-[11px] mt-0.5 ${
                      actionType === 'ganti_paket' ? 'text-white/75' : 'text-[#6B7280]'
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
                      ? 'bg-[#B45309] border-[#B45309] text-white'
                      : 'bg-[#FFFFFF] border-[#E5E1D8] text-[#B45309] hover:bg-[#EFECE6]'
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
                    <p className="text-[12px] font-semibold text-[#111827]">
                      2. Paket Intensitas Bulanan
                    </p>
                    {actionType === 'perpanjang' && (
                      <button
                        type="button"
                        onClick={() => setActionType('ganti_paket')}
                        className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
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
                              ? 'bg-[#EFECE6] border-[#0F294A]'
                              : isDisabled
                              ? 'bg-[#EFECE6] border-[#E5E1D8] opacity-50 cursor-not-allowed'
                              : 'bg-[#FFFFFF] border-[#E5E1D8] hover:bg-[#EFECE6] cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[13px] font-semibold text-[#0F294A]">
                              {tier.name}
                            </span>
                            {isSelected && <CheckIcon size={14} className="text-[#0F294A]" />}
                          </div>
                          <p className="text-[12.5px] font-semibold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
                            {formatIDR(tier.pricePerMonth)}/bln
                          </p>
                          <p className="text-[10.5px] text-[#6B7280] mt-0.5">{tier.sessionLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <CalendarIcon size={14} className="text-[#0F294A]" />
                    <p className="text-[12px] font-semibold text-[#111827]">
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
                              ? 'bg-[#EFECE6] border-[#0F294A]'
                              : 'bg-[#FFFFFF] border-[#E5E1D8] hover:bg-[#EFECE6]'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-semibold text-[#111827]">
                              {dur.name}{' '}
                              <span className="text-[11px] font-medium text-[#6B7280] tabular-nums">
                                ({dur.months} Bln • {estSessions} Sesi)
                              </span>
                            </p>
                            <p className="text-[11px] text-[#6B7280] truncate mt-0.5">
                              {dur.focus} — {dur.note}
                            </p>
                          </div>
                          <span className="text-[12.5px] font-semibold text-[#0F294A] tabular-nums whitespace-nowrap">
                            {formatIDR(estPrice)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#111827]">
                    4. Skema Pembayaran (Sesuai S&K KAVIO)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('lunas')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        paymentScheme === 'lunas'
                          ? 'bg-[#EFECE6] border-[#0F294A]'
                          : 'bg-[#FFFFFF] border-[#E5E1D8] hover:bg-[#EFECE6]'
                      }`}
                    >
                      <p className="text-[12.5px] font-semibold text-[#111827]">Lunas 100%</p>
                      <p className="text-[11.5px] text-[#6B7280] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(quote.totalPackageAmount)}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentScheme('dp_30')}
                      className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                        paymentScheme === 'dp_30'
                          ? 'bg-[#EFECE6] border-[#0F294A]'
                          : 'bg-[#FFFFFF] border-[#E5E1D8] hover:bg-[#EFECE6]'
                      }`}
                    >
                      <p className="text-[12.5px] font-semibold text-[#111827]">DP Minimal 30%</p>
                      <p className="text-[11.5px] text-[#6B7280] mt-0.5 tabular-nums whitespace-nowrap">
                        {formatIDR(Math.round(quote.totalPackageAmount * 0.3))}
                      </p>
                    </button>
                  </div>
                  {paymentScheme === 'dp_30' && (
                    <p className="text-[11px] text-[#B45309] px-1">
                      Pelunasan sisa {formatIDR(quote.remainingBalance)} maksimal 7 hari kalender atau
                      sebelum sesi ke-2.
                    </p>
                  )}
                </div>
              </>
            )}

            <div className="space-y-2">
              <p className="text-[12px] font-semibold text-[#111827]">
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
                          ? 'bg-[#0F294A] border-[#0F294A] text-white'
                          : 'bg-[#FFFFFF] border-[#E5E1D8] text-[#111827] hover:bg-[#EFECE6]'
                      }`}
                    >
                      <p className="text-[12px] font-semibold truncate">{ch.name}</p>
                      <p
                        className={`text-[10.5px] font-mono mt-0.5 truncate ${
                          active ? 'text-white/75' : 'text-[#6B7280]'
                        }`}
                      >
                        {ch.accountNumber}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-3.5 space-y-2.5">
                {activeChannel.qrisImage ? (
                  <div className="flex flex-col items-center text-center space-y-2">
                    <p className="text-[12px] font-semibold text-[#111827]">
                      QRIS Resmi PT Kavio Investama Global
                    </p>
                    <img
                      src={activeChannel.qrisImage}
                      alt="QRIS Resmi KAVIO Academy"
                      className="w-44 h-44 object-contain rounded-xl bg-[#FFFFFF] p-1 border border-[#E5E1D8]"
                    />
                    <p className="text-[11px] text-[#6B7280]">
                      Pindai dengan mobile banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, BCA Mobile).
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#6B7280]">{activeChannel.name}</p>
                      <p className="text-[15px] font-mono font-semibold text-[#0F294A] mt-0.5">
                        {activeChannel.accountNumber}
                      </p>
                      <p className="text-[11px] font-medium text-[#4B5563]">
                        a.n. {activeChannel.accountHolder}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(activeChannel)}
                      className="px-3 py-2 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] text-[11.5px] font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition cursor-pointer"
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

            <div className="rounded-2xl bg-[#EFECE6] border border-[#E5E1D8] p-3.5 space-y-1.5 text-[12px]">
              {actionType === 'pelunasan' && outstandingDpPayment ? (
                <>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Tagihan Referensi</span>
                    <span className="font-mono font-semibold text-[#111827]">
                      {outstandingDpPayment.invoiceNo}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Sudah Dibayar</span>
                    <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {formatIDR(outstandingDpPayment.amount)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Paket Pilihan</span>
                    <span className="font-semibold text-[#111827]">
                      {quote.tier.name} • {quote.duration.shortName}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Total Kuota Sesi</span>
                    <span className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                      {quote.totalSessions} Sesi
                    </span>
                  </div>
                </>
              )}
              <div className="flex justify-between text-[#111827] pt-2 border-t border-[#E5E1D8] text-[13.5px] font-semibold">
                <span>Total Dibayar Sekarang</span>
                <span className="text-[#0F294A] tabular-nums whitespace-nowrap">
                  {formatIDR(
                    actionType === 'pelunasan' && outstandingDpPayment
                      ? outstandingDpPayment.remainingBalance
                      : quote.amountDue
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] pt-1">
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
