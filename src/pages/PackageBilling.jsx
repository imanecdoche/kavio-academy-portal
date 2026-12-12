import { useState } from 'react';
import {
  FileText,
  Download,
  Eye,
  Ticket,
  Gift,
  Copy,
  Loader2,
  Receipt,
  CalendarClock,
  ArrowUpRight,
} from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import ProgressBar from '../components/ui/ProgressBar';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';
import OfficialDocumentModal from '../components/documents/OfficialDocumentModal';
import { CheckIcon } from '../components/icons';
import { useApp } from '../context/AppContext';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
} from '../data/packageCatalog';
import { countCompletedSessions } from '../lib/scheduleUtils';
import { computePackageFinancials } from '../lib/billingEngine';
import {
  prepareOfficialInvoiceHtml,
  prepareOfficialReceiptHtml,
  downloadOfficialPdfFromHtml,
} from '../lib/pdfClient';

function voucherTypeSummary(v) {
  if (v.type === 'discount_percent') return `Potongan ${v.value}%`;
  if (v.type === 'discount_amount') return `Potongan ${formatIDR(v.value)}`;
  if (v.type === 'bonus_sessions') return `Gratis +${v.value} Sesi`;
  return v.benefitLabel || 'Benefit Khusus';
}

export default function PackageBilling() {
  const { user, role, schedules, payments, showToast } = useApp();
  const isWali = role === 'wali';

  const vouchers = Array.isArray(user.vouchers) ? user.vouchers : [];
  const pkg = computePackageFinancials(user.activePackage || {}, payments, vouchers);
  const activeTier = PACKAGE_TIERS[pkg.tierCode] || PACKAGE_TIERS.GROW;
  const activeDuration = DURATION_PACKAGES[pkg.durationCode] || DURATION_PACKAGES.FOUNDATION;

  const completedSessions =
    schedules.length > 0 ? countCompletedSessions(schedules) : pkg.completedSessions || 0;
  const sessionProgressPct =
    pkg.totalSessions > 0 ? Math.min(100, Math.round((completedSessions / pkg.totalSessions) * 100)) : 0;
  const totalBonusSessions = pkg.bonusSessions + pkg.voucherBonusSessions;

  const [docPreview, setDocPreview] = useState(null); // { mode: 'invoice' | 'receipt', payment?: obj }
  const [busyDocId, setBusyDocId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [showQris, setShowQris] = useState(false);

  const isLunas = pkg.remainingBalance === 0;
  const statusText = isLunas
    ? 'LUNAS'
    : pkg.paidAmountTotal > 0
    ? 'CICILAN / PARSIAL'
    : 'BELUM BAYAR';
  const statusColor = isLunas
    ? 'text-[var(--status-success)]'
    : pkg.paidAmountTotal > 0
    ? 'text-[var(--status-warning)]'
    : 'text-[var(--status-danger)]';

  const handleQuickDownloadInvoice = async () => {
    if (busyDocId) return;
    setBusyDocId('invoice');
    try {
      const html = await prepareOfficialInvoiceHtml({ student: user, payments, vouchers });
      const fileName = `E-Invoice_${String(pkg.invoiceNo).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(
        user.name || 'Siswa'
      ).replace(/\s+/g, '_')}.pdf`;
      await downloadOfficialPdfFromHtml(html, fileName);
      showToast('E-Invoice PDF resmi berhasil diunduh.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengunduh E-Invoice PDF.', 'info');
    } finally {
      setBusyDocId(null);
    }
  };

  const handleQuickDownloadReceipt = async (payment) => {
    if (busyDocId) return;
    setBusyDocId(payment.id);
    try {
      const html = await prepareOfficialReceiptHtml({
        student: user,
        payment,
        payments,
        vouchers,
      });
      const kwt = payment.receiptNo || payment.invoiceNo || payment.id;
      const fileName = `E-Kuitansi_${String(kwt).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(
        user.name || 'Siswa'
      ).replace(/\s+/g, '_')}.pdf`;
      await downloadOfficialPdfFromHtml(html, fileName);
      showToast(`E-Kuitansi ${kwt} berhasil diunduh.`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengunduh E-Kuitansi PDF.', 'info');
    } finally {
      setBusyDocId(null);
    }
  };

  const handleCopyAccount = async (ch) => {
    try {
      await navigator.clipboard.writeText(ch.accountNumber);
      setCopiedId(ch.id);
      showToast(`Nomor ${ch.name} disalin.`, 'success');
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast(`Salin manual: ${ch.accountNumber}`, 'info');
    }
  };

  const adminWaMsg = `Halo Admin KAVIO Academy, saya ${
    isWali ? `${user.guardianName} (Wali ${user.name})` : user.name
  } (${user.id}) ingin konfirmasi terkait E-Invoice ${pkg.invoiceNo} (Paket ${activeTier.name} ${
    pkg.durationMonths
  } Bulan, sisa kewajiban ${formatIDR(pkg.remainingBalance)}).`;
  const adminWaUrl = `https://wa.me/${user.adminWhatsApp || '6282111500190'}?text=${encodeURIComponent(
    adminWaMsg
  )}`;

  return (
    <div>
      <TopHeader title="Paket & Tagihan Investasi" showBack />

      <div className="px-4 pt-4 pb-10 space-y-5">
        {/* 1. DETAIL PAKET AKTIF */}
        <section className="tactile-panel p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Paket Belajar Aktif
              </p>
              <h2 className="text-[20px] font-semibold text-[var(--text-primary)] tracking-tight mt-0.5">
                Paket {activeTier.name}
              </h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {pkg.durationMonths} Bulan • {activeDuration.focus || activeTier.subtitle}
              </p>
            </div>
            <span
              className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 ${statusColor}`}
            >
              {statusText}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="tactile-well p-3">
              <p className="text-[10.5px] text-[var(--text-secondary)]">Investasi Bulanan</p>
              <p className="text-[14px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                {formatIDR(pkg.pricePerMonth)}/bln
              </p>
            </div>
            <div className="tactile-well p-3">
              <p className="text-[10.5px] text-[var(--text-secondary)]">Intensitas Sesi</p>
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
                {pkg.sessionsPerMonth} Sesi/Bln • {pkg.minutesPerSession} Mnt
              </p>
            </div>
            <div className="tactile-well p-3">
              <p className="text-[10.5px] text-[var(--text-secondary)]">Periode Aktif</p>
              <p className="text-[12px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums">
                {pkg.startDate} – {pkg.endDate}
              </p>
            </div>
            <div className="tactile-well p-3">
              <p className="text-[10.5px] text-[var(--text-secondary)]">Jatuh Tempo</p>
              <p
                className={`text-[12px] font-semibold mt-0.5 tabular-nums ${
                  !isLunas && pkg.dueDateLabel !== '-'
                    ? 'text-[var(--status-warning)]'
                    : 'text-[var(--text-primary)]'
                }`}
              >
                {pkg.dueDateLabel && pkg.dueDateLabel !== '-' ? pkg.dueDateLabel : 'Lunas / Fleksibel'}
              </p>
            </div>
          </div>

          {/* Kuota Sesi & Bonus */}
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
              <span className="tabular-nums">
                Pemakaian Sesi:{' '}
                <strong className="text-[var(--text-primary)]">{completedSessions}</strong> /{' '}
                {pkg.totalSessions} Sesi
                {totalBonusSessions > 0 && (
                  <span className="text-[var(--status-success)] font-semibold">
                    {' '}
                    (+{totalBonusSessions} Bonus)
                  </span>
                )}
              </span>
              <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                {sessionProgressPct}%
              </span>
            </div>
            <ProgressBar value={sessionProgressPct} />
          </div>

          {/* Benefit Khusus & Bonus Sesi */}
          {(totalBonusSessions > 0 || pkg.specialBenefits.length > 0) && (
            <div className="tactile-well p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--status-success)]">
                <Gift size={14} strokeWidth={1.7} />
                <span>Benefit Khusus &amp; Bonus Sesi Aktif</span>
              </div>
              <ul className="space-y-1 text-[12px] text-[var(--text-secondary)] pl-4 list-disc">
                {pkg.bonusSessions > 0 && (
                  <li>Bonus langsung +{pkg.bonusSessions} sesi bimbingan dari Admin KAVIO</li>
                )}
                {pkg.voucherBonusSessions > 0 && (
                  <li>
                    Voucher {pkg.appliedVoucherCode}: Gratis +{pkg.voucherBonusSessions} sesi tambahan
                  </li>
                )}
                {pkg.specialBenefits.map((benefit, idx) => (
                  <li key={`ben-${idx}`}>{benefit}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* 2. RINCIAN BIAYA INVESTASI & 1 E-INVOICE TERPUSAT */}
        <section className="tactile-card p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                E-Invoice Terpusat
              </p>
              <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                Rincian Biaya Investasi
              </h3>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[var(--accent)] whitespace-nowrap shrink-0">
              {pkg.invoiceNo}
            </span>
          </div>

          <div className="tactile-well p-4 space-y-2 text-[12.5px]">
            <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
              <span>
                Investasi Bulanan ({activeTier.name}) × {pkg.durationMonths} Bln
              </span>
              <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                {formatIDR(pkg.subtotalAmount)}
              </span>
            </div>

            {pkg.manualDiscountAmount > 0 && (
              <div className="flex items-center justify-between gap-2 text-[var(--status-success)]">
                <span>
                  Potongan / Diskon
                  {pkg.discountType === 'percent' ? ` (${pkg.discountValue}%)` : ''}
                </span>
                <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                  - {formatIDR(pkg.manualDiscountAmount)}
                </span>
              </div>
            )}

            {pkg.voucherDiscountAmount > 0 && (
              <div className="flex items-center justify-between gap-2 text-[var(--status-success)]">
                <span>Voucher ({pkg.appliedVoucherCode})</span>
                <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                  - {formatIDR(pkg.voucherDiscountAmount)}
                </span>
              </div>
            )}

            {pkg.taxPercent > 0 && (
              <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                <span>Pajak ({pkg.taxPercent}%)</span>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                  + {formatIDR(pkg.taxAmount)}
                </span>
              </div>
            )}

            <div className="pt-2.5 mt-1 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[13.5px] font-semibold text-[var(--text-primary)]">
              <span>Grand Total Kewajiban</span>
              <span className="font-mono tabular-nums whitespace-nowrap">
                {formatIDR(pkg.grandTotalAmount)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[var(--status-success)]">
              <span>Total Sudah Dibayar</span>
              <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                {formatIDR(pkg.paidAmountTotal)}
              </span>
            </div>

            <div className="pt-2.5 mt-1 border-t border-dashed border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[14.5px] font-semibold">
              <span className="text-[var(--text-primary)]">Sisa Kewajiban</span>
              <span
                className={`font-mono tabular-nums whitespace-nowrap ${
                  isLunas ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                }`}
              >
                {formatIDR(pkg.remainingBalance)}
              </span>
            </div>
          </div>

          {!isLunas && pkg.dueDateLabel && pkg.dueDateLabel !== '-' && (
            <div className="flex items-center gap-2 text-[12px] text-[var(--status-warning)] px-1">
              <CalendarClock size={15} className="shrink-0" />
              <span>
                Jatuh tempo pelunasan: <strong className="tabular-nums">{pkg.dueDateLabel}</strong>
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDocPreview({ mode: 'invoice' })}
              className="tactile-btn-secondary h-10 px-3 text-[12.5px] whitespace-nowrap"
            >
              <Eye size={15} />
              <span>Lihat E-Invoice</span>
            </button>
            <button
              type="button"
              disabled={busyDocId === 'invoice'}
              onClick={handleQuickDownloadInvoice}
              className="tactile-btn-primary h-10 px-3 text-[12.5px] whitespace-nowrap"
            >
              {busyDocId === 'invoice' ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Download size={15} />
              )}
              <span>{busyDocId === 'invoice' ? 'Menyiapkan...' : 'Unduh PDF'}</span>
            </button>
          </div>

          {/* Info Rekening Resmi (Hanya informasi referensi saat Sisa > 0, tanpa pembayaran mandiri) */}
          {!isLunas && (
            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                  Informasi Rekening Resmi KAVIO
                </p>
                <button
                  type="button"
                  onClick={() => setShowQris((v) => !v)}
                  className="text-[11.5px] font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {showQris ? 'Sembunyikan QRIS' : 'Lihat QRIS Resmi'}
                </button>
              </div>

              <div className="space-y-1.5">
                {PAYMENT_CHANNELS.filter((c) => !c.qrisImage).map((ch) => (
                  <div
                    key={ch.id}
                    className="tactile-well px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-[var(--text-secondary)]">{ch.name}</p>
                      <p className="text-[13px] font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                        {ch.accountNumber}
                      </p>
                      <p className="text-[10.5px] text-[var(--text-muted)]">a.n. {ch.accountHolder}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyAccount(ch)}
                      className="tactile-btn-secondary h-8 px-2.5 text-[11.5px] shrink-0 whitespace-nowrap"
                    >
                      {copiedId === ch.id ? <CheckIcon size={13} /> : <Copy size={13} />}
                      <span>{copiedId === ch.id ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                ))}
              </div>

              {showQris && (
                <div className="tactile-well p-4 flex flex-col items-center text-center space-y-2">
                  <p className="text-[12px] font-semibold text-[var(--text-primary)]">
                    QRIS Resmi PT Kavio Investama Global
                  </p>
                  <img
                    src="/qris-kavio.png"
                    alt="QRIS Resmi KAVIO Academy"
                    className="w-44 h-44 object-contain rounded-xl bg-white p-1.5 border border-[var(--border-hairline)]"
                  />
                </div>
              )}

              <a
                href={adminWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-btn-secondary w-full h-10 px-3 text-[12.5px] whitespace-nowrap"
              >
                <WhatsAppIcon size={15} />
                <span>Konfirmasi Pembayaran ke Admin</span>
                <ArrowUpRight size={14} />
              </a>
            </div>
          )}
        </section>

        {/* 3. VOUCHER & BENEFIT MILIK SISWA */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Voucher Saya
            </h3>
            <span className="text-[11.5px] font-mono text-[var(--text-muted)] tabular-nums">
              {vouchers.length} Voucher
            </span>
          </div>

          {vouchers.length === 0 ? (
            <div className="tactile-card p-4 text-center text-[12.5px] text-[var(--text-secondary)]">
              Belum ada voucher yang disematkan Admin pada akun ini.
            </div>
          ) : (
            <div className="space-y-2.5">
              {vouchers.map((v) => {
                const isApplied = v.status === 'applied';
                return (
                  <div
                    key={v.id}
                    className={`tactile-card border-l-[3px] p-4 space-y-1.5 ${
                      isApplied
                        ? '!border-l-[var(--status-success)]'
                        : '!border-l-[var(--accent)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-[var(--accent)]">
                        <Ticket size={14} strokeWidth={1.7} />
                        <span>{v.code}</span>
                      </span>
                      <span
                        className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap ${
                          isApplied
                            ? 'text-[var(--status-success)]'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {isApplied ? 'Diterapkan di Paket' : 'Belum Dipakai'}
                      </span>
                    </div>
                    <p className="text-[14px] font-semibold text-[var(--text-primary)]">{v.title}</p>
                    <p className="text-[12px] font-medium text-[var(--status-success)]">
                      {voucherTypeSummary(v)}
                    </p>
                    {v.description && (
                      <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                        {v.description}
                      </p>
                    )}
                    {(v.validUntilLabel || v.note) && (
                      <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-dashed border-[var(--border-hairline)]">
                        {v.validUntilLabel ? `Berlaku s.d. ${v.validUntilLabel}` : v.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. RIWAYAT PEMBAYARAN & E-KUITANSI DIGITAL PDF */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)]">
              Riwayat Pembayaran &amp; E-Kuitansi
            </h3>
            <span className="text-[11.5px] font-mono text-[var(--text-muted)] tabular-nums">
              {payments.length} Transaksi
            </span>
          </div>

          {payments.length === 0 ? (
            <div className="tactile-card p-5 text-center space-y-1">
              <Receipt size={22} className="mx-auto text-[var(--text-muted)]" />
              <p className="text-[13px] text-[var(--text-secondary)]">
                Belum ada riwayat pembayaran yang dicatat Admin.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {payments.map((pay) => {
                const kwtNo = pay.receiptNo || pay.invoiceNo;
                const tierName = PACKAGE_TIERS[pay.packageTier]?.name || pay.packageTier || activeTier.name;
                const remAfter =
                  pay.remainingBalanceAfter !== undefined
                    ? Number(pay.remainingBalanceAfter)
                    : Number(pay.remainingBalance || 0);
                const isDownloadingThis = busyDocId === pay.id;

                return (
                  <div key={pay.id} className="tactile-card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono font-semibold text-[var(--accent)]">
                          {kwtNo}
                        </p>
                        <p className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                          Paket {tierName} • {pay.durationMonths || pkg.durationMonths} Bulan
                        </p>
                        <p className="text-[11.5px] text-[var(--text-secondary)] mt-0.5">
                          {pay.paidAtLabel} • {pay.method}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[14.5px] font-semibold font-mono text-[var(--status-success)] tabular-nums whitespace-nowrap">
                          {formatIDR(pay.amount)}
                        </p>
                        <p className="text-[10.5px] font-medium text-[var(--text-muted)] tabular-nums whitespace-nowrap mt-0.5">
                          {remAfter === 0 ? 'Sisa Rp 0 (Lunas)' : `Sisa ${formatIDR(remAfter)}`}
                        </p>
                      </div>
                    </div>

                    {pay.note && (
                      <p className="text-[12px] text-[var(--text-secondary)] tactile-well px-3 py-2">
                        {pay.note}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-hairline)]">
                      <button
                        type="button"
                        onClick={() => setDocPreview({ mode: 'receipt', payment: pay })}
                        className="tactile-btn-secondary h-9 px-3 text-[12px] whitespace-nowrap"
                      >
                        <FileText size={14} />
                        <span>Lihat E-Kuitansi</span>
                      </button>
                      <button
                        type="button"
                        disabled={isDownloadingThis}
                        onClick={() => handleQuickDownloadReceipt(pay)}
                        className="tactile-btn-primary h-9 px-3 text-[12px] whitespace-nowrap"
                      >
                        {isDownloadingThis ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Download size={14} />
                        )}
                        <span>{isDownloadingThis ? 'Menyiapkan...' : 'Unduh PDF'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <OfficialDocumentModal
        isOpen={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        mode={docPreview?.mode || 'invoice'}
        student={user}
        payment={docPreview?.payment || null}
        payments={payments}
        vouchers={vouchers}
        showToast={showToast}
      />
    </div>
  );
}
