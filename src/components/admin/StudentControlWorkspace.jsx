import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  FileText,
  Download,
  BellRing,
  Pencil,
  Trash2,
  Plus,
  Ticket,
  Gift,
  RefreshCw,
  ClipboardPlus,
  Loader2,
  CheckCircle2,
  CreditCard,
  Sparkles,
  CalendarClock,
} from 'lucide-react';
import CustomSelect from '../ui/CustomSelect';
import CurrencyInput from '../ui/CurrencyInput';
import OfficialDocumentModal from '../documents/OfficialDocumentModal';
import { CheckIcon, XIcon } from '../icons';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
} from '../../data/packageCatalog';
import {
  computePackageFinancials,
  toDateKey,
  parseDateKeyToShortLabel,
  normalizeSpecialBenefits,
} from '../../lib/billingEngine';
import {
  adminSavePackageBilling,
  adminRecordPaymentEntry,
  adminSendDueReminderNow,
  adminAssignVoucherToStudents,
  adminToggleApplyVoucherToPackage,
  adminUpdateStudentVouchers,
} from '../../lib/adminService';
import {
  prepareOfficialInvoiceHtml,
  prepareOfficialReceiptHtml,
  downloadOfficialPdfFromHtml,
} from '../../lib/pdfClient';
import { getTodayDateKey, countCompletedSessions } from '../../lib/scheduleUtils';
import { isImageAttachment, openAttachmentInNewTab } from '../../lib/mediaUtils';

const TIERS = Object.values(PACKAGE_TIERS);
const DURATIONS = Object.values(DURATION_PACKAGES);

function voucherTypeBadgeText(v) {
  if (v.type === 'discount_percent') return `Diskon ${v.value}%`;
  if (v.type === 'discount_amount') return `Potongan ${formatIDR(v.value)}`;
  if (v.type === 'bonus_sessions') return `Gratis +${v.value} Sesi`;
  return v.benefitLabel || 'Benefit Khusus';
}

export default function StudentControlWorkspace({
  student,
  voucherCatalog = [],
  onBack,
  onReload,
  onEditStudent,
  onDeleteStudent,
  onEditPayment,
  onDeletePayment,
  onCreateTask,
  onToggleSchedule,
  onResolveReschedule,
  onSaveModule,
  onSaveGrade,
  onOpenLightbox,
  showToast,
}) {
  const [subTab, setSubTab] = useState('billing'); // 'billing' | 'payments' | 'vouchers' | 'schedules' | 'academics'
  const [docPreview, setDocPreview] = useState(null);
  const [busyPdfId, setBusyPdfId] = useState(null);
  const [sendingReminder, setSendingReminder] = useState(false);

  // Package & Investment Form
  const [pkgForm, setPkgForm] = useState({
    tierCode: 'GROW',
    durationCode: 'FOUNDATION',
    durationMonths: '3',
    sessionsPerMonth: '4',
    minutesPerSession: '60',
    pricePerMonth: '200000',
    bonusSessions: '0',
    discountType: 'none',
    discountValue: '0',
    appliedVoucherId: '',
    taxPercent: '0',
    startDate: '',
    endDate: '',
    endDateKey: '',
    dueDateKey: '',
    status: 'aktif',
    specialBenefits: [],
  });
  const [newBenefitText, setNewBenefitText] = useState('');
  const [savingPkg, setSavingPkg] = useState(false);
  const [confirmNewCycle, setConfirmNewCycle] = useState(false);

  // Payment Input Form
  const [payForm, setPayForm] = useState({
    amount: '',
    method: PAYMENT_CHANNELS[0].name,
    paidDateKey: toDateKey(),
    note: '',
  });
  const [savingPay, setSavingPay] = useState(false);

  // Voucher Assign / Custom Create Form
  const [selectedCatalogId, setSelectedCatalogId] = useState('');
  const [assigningCatalog, setAssigningCatalog] = useState(false);
  const [customVoucher, setCustomVoucher] = useState({
    code: '',
    type: 'discount_percent',
    value: '10',
    benefitLabel: '',
    title: '',
    description: '',
    validUntilKey: '',
    note: '',
  });
  const [savingVoucher, setSavingVoucher] = useState(false);

  // Academics drafts
  const [moduleDrafts, setModuleDrafts] = useState({});
  const [gradeDrafts, setGradeDrafts] = useState({});

  const vouchers = Array.isArray(student?.user?.vouchers) ? student.user.vouchers : [];
  const payments = Array.isArray(student?.payments) ? student.payments : [];

  useEffect(() => {
    if (!student) return;
    const calc = computePackageFinancials(student.user.activePackage || {}, payments, vouchers);
    setPkgForm({
      tierCode: calc.tierCode,
      durationCode: calc.durationCode,
      durationMonths: String(calc.durationMonths),
      sessionsPerMonth: String(calc.sessionsPerMonth),
      minutesPerSession: String(calc.minutesPerSession),
      pricePerMonth: String(calc.pricePerMonth),
      bonusSessions: String(calc.bonusSessions),
      discountType: calc.discountType,
      discountValue: String(calc.discountValue || 0),
      appliedVoucherId: calc.appliedVoucherId || '',
      taxPercent: String(calc.taxPercent || 0),
      startDate: calc.startDate || '',
      endDate: calc.endDate || '-',
      endDateKey: calc.endDateKey || '',
      dueDateKey: calc.dueDateKey || '',
      status: calc.status || 'aktif',
      specialBenefits: calc.specialBenefits || [],
    });
    setConfirmNewCycle(false);
    setPayForm((prev) => ({
      ...prev,
      amount: calc.remainingBalance > 0 ? String(calc.remainingBalance) : '',
      paidDateKey: toDateKey(),
      note: '',
    }));
  }, [student]);

  const liveCalc = useMemo(() => {
    const basePkg = student?.user?.activePackage || {};
    return computePackageFinancials(
      {
        ...basePkg,
        ...pkgForm,
        durationMonths: Number(pkgForm.durationMonths) || 1,
        sessionsPerMonth: Number(pkgForm.sessionsPerMonth) || 4,
        minutesPerSession: Number(pkgForm.minutesPerSession) || 60,
        pricePerMonth: Number(pkgForm.pricePerMonth) || 0,
        bonusSessions: Number(pkgForm.bonusSessions) || 0,
        discountValue: Number(pkgForm.discountValue) || 0,
        taxPercent: Number(pkgForm.taxPercent) || 0,
        appliedVoucherId: pkgForm.appliedVoucherId || null,
        specialBenefits: normalizeSpecialBenefits(pkgForm.specialBenefits),
      },
      payments,
      vouchers
    );
  }, [student, pkgForm, payments, vouchers]);

  const persistedCalc = useMemo(
    () => computePackageFinancials(student?.user?.activePackage || {}, payments, vouchers),
    [student, payments, vouchers]
  );

  if (!student) return null;

  const completedSessions =
    student.schedules.length > 0
      ? countCompletedSessions(student.schedules)
      : persistedCalc.completedSessions;
  const isLunas = persistedCalc.remainingBalance === 0;

  const inputPayNumeric = Math.max(0, Math.round(Number(payForm.amount) || 0));
  const simulatedRemaining = Math.max(0, persistedCalc.remainingBalance - inputPayNumeric);

  const handleSavePackage = async (startNewCycle = false) => {
    if (savingPkg) return;
    setSavingPkg(true);
    try {
      await adminSavePackageBilling(
        student,
        {
          ...pkgForm,
          durationMonths: Number(pkgForm.durationMonths) || 1,
          sessionsPerMonth: Number(pkgForm.sessionsPerMonth) || 4,
          minutesPerSession: Number(pkgForm.minutesPerSession) || 60,
          pricePerMonth: Number(pkgForm.pricePerMonth) || 0,
          bonusSessions: Number(pkgForm.bonusSessions) || 0,
          discountValue: Number(pkgForm.discountValue) || 0,
          taxPercent: Number(pkgForm.taxPercent) || 0,
          appliedVoucherId: pkgForm.appliedVoucherId || null,
        },
        { startNewCycle }
      );
      showToast(
        startNewCycle
          ? `Siklus paket baru & E-Invoice baru untuk ${student.user.name} diterbitkan.`
          : `Paket & kewajiban pembayaran ${student.user.name} berhasil disimpan.`,
        'success'
      );
      setConfirmNewCycle(false);
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan paket siswa.', 'info');
    } finally {
      setSavingPkg(false);
    }
  };

  const handleRecordPayment = async (e) => {
    e?.preventDefault();
    if (savingPay) return;
    if (inputPayNumeric <= 0) {
      showToast('Masukkan nominal pembayaran lebih dari Rp 0.', 'info');
      return;
    }
    setSavingPay(true);
    try {
      const res = await adminRecordPaymentEntry(student, {
        amount: inputPayNumeric,
        method: payForm.method,
        paidDateKey: payForm.paidDateKey,
        note: payForm.note,
      });
      showToast(
        `Pembayaran ${formatIDR(inputPayNumeric)} dicatat. E-Kuitansi ${res.payment.receiptNo} terbit!`,
        'success'
      );
      setPayForm((p) => ({ ...p, amount: '', note: '' }));
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal mencatat pembayaran.', 'info');
    } finally {
      setSavingPay(false);
    }
  };

  const handleSendReminder = async () => {
    if (sendingReminder) return;
    setSendingReminder(true);
    try {
      const res = await adminSendDueReminderNow(student);
      if (res?.ok && res.sent > 0) {
        showToast(`Pengingat jatuh tempo terkirim ke ${res.sent} perangkat siswa/wali.`, 'success');
      } else {
        showToast(
          'Pengingat jatuh tempo dicatat di notifikasi portal (belum ada perangkat push aktif).',
          'info'
        );
      }
    } catch (err) {
      showToast(err?.message || 'Gagal mengirim pengingat jatuh tempo.', 'info');
    } finally {
      setSendingReminder(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (busyPdfId) return;
    setBusyPdfId('invoice');
    try {
      const html = await prepareOfficialInvoiceHtml({
        student: student.user,
        payments,
        vouchers,
      });
      const fileName = `E-Invoice_${String(persistedCalc.invoiceNo).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(
        student.user.name
      ).replace(/\s+/g, '_')}.pdf`;
      await downloadOfficialPdfFromHtml(html, fileName);
      showToast('E-Invoice PDF resmi berhasil diunduh.', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengunduh E-Invoice PDF.', 'info');
    } finally {
      setBusyPdfId(null);
    }
  };

  const handleDownloadReceipt = async (payment) => {
    if (busyPdfId) return;
    setBusyPdfId(payment.id);
    try {
      const html = await prepareOfficialReceiptHtml({
        student: student.user,
        payment,
        payments,
        vouchers,
      });
      const kwt = payment.receiptNo || payment.invoiceNo || payment.id;
      const fileName = `E-Kuitansi_${String(kwt).replace(/[^a-zA-Z0-9-]+/g, '_')}_${String(
        student.user.name
      ).replace(/\s+/g, '_')}.pdf`;
      await downloadOfficialPdfFromHtml(html, fileName);
      showToast(`E-Kuitansi ${kwt} berhasil diunduh.`, 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengunduh E-Kuitansi PDF.', 'info');
    } finally {
      setBusyPdfId(null);
    }
  };

  const handleAssignFromCatalog = async () => {
    const template = voucherCatalog.find((v) => v.id === selectedCatalogId);
    if (!template || assigningCatalog) return;
    setAssigningCatalog(true);
    try {
      await adminAssignVoucherToStudents(template, [student]);
      showToast(`Voucher ${template.code} disematkan ke ${student.user.name}.`, 'success');
      setSelectedCatalogId('');
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menyematkan voucher.', 'info');
    } finally {
      setAssigningCatalog(false);
    }
  };

  const handleAddCustomVoucher = async (e) => {
    e?.preventDefault();
    if (!customVoucher.code.trim() || !customVoucher.title.trim() || savingVoucher) {
      showToast('Kode dan judul voucher wajib diisi.', 'info');
      return;
    }
    setSavingVoucher(true);
    try {
      const newEntry = {
        id: `voucher-${Date.now()}`,
        catalogId: null,
        code: customVoucher.code.trim().toUpperCase(),
        type: customVoucher.type,
        value: Number(customVoucher.value) || 0,
        benefitLabel: customVoucher.benefitLabel.trim(),
        eyebrow: 'Voucher Dimiliki',
        title: customVoucher.title.trim(),
        description: customVoucher.description.trim(),
        validUntilKey: customVoucher.validUntilKey,
        validUntilLabel: customVoucher.validUntilKey
          ? parseDateKeyToShortLabel(customVoucher.validUntilKey)
          : '',
        note: customVoucher.note.trim(),
        status: 'available',
        appliedCycleId: null,
        assignedAtMs: Date.now(),
      };
      await adminUpdateStudentVouchers(student, [newEntry, ...vouchers], {
        notifyNewVoucher: newEntry,
      });
      showToast(`Voucher ${newEntry.code} ditambahkan ke akun ${student.user.name}.`, 'success');
      setCustomVoucher({
        code: '',
        type: 'discount_percent',
        value: '10',
        benefitLabel: '',
        title: '',
        description: '',
        validUntilKey: '',
        note: '',
      });
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menambah voucher.', 'info');
    } finally {
      setSavingVoucher(false);
    }
  };

  const handleToggleApplyVoucher = async (voucher) => {
    try {
      const res = await adminToggleApplyVoucherToPackage(student, voucher.id);
      showToast(
        res?.applied
          ? `Voucher ${voucher.code} diterapkan ke Paket Aktif.`
          : `Voucher ${voucher.code} dilepas dari Paket Aktif.`,
        'success'
      );
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal mengubah status voucher.', 'info');
    }
  };

  const handleDeleteStudentVoucher = async (voucher) => {
    try {
      const next = vouchers.filter((v) => v.id !== voucher.id);
      await adminUpdateStudentVouchers(student, next);
      showToast(`Voucher ${voucher.code} dihapus dari siswa.`, 'success');
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus voucher.', 'info');
    }
  };

  const addBenefitItem = () => {
    const clean = newBenefitText.trim();
    if (!clean) return;
    setPkgForm((p) => ({
      ...p,
      specialBenefits: [...(p.specialBenefits || []), clean],
    }));
    setNewBenefitText('');
  };

  const removeBenefitItem = (idx) => {
    setPkgForm((p) => ({
      ...p,
      specialBenefits: (p.specialBenefits || []).filter((_, i) => i !== idx),
    }));
  };

  const voucherSelectOptions = [
    { value: '', label: 'Tanpa Voucher Diterapkan' },
    ...vouchers.map((v) => ({
      value: v.id,
      label: `${v.code} — ${voucherTypeBadgeText(v)} (${v.title})`,
    })),
  ];

  const catalogOptions = [
    { value: '', label: 'Pilih voucher dari Master Katalog...' },
    ...voucherCatalog.map((c) => ({
      value: c.id,
      label: `${c.code} • ${voucherTypeBadgeText(c)} — ${c.title}`,
    })),
  ];

  const moduleStatusOptions = [
    { value: 'selesai', label: 'Selesai' },
    { value: 'berlangsung', label: 'Berlangsung' },
    { value: 'terkunci', label: 'Terkunci' },
  ];

  const subTabs = [
    { id: 'billing', label: 'Paket & E-Invoice' },
    { id: 'payments', label: `Pembayaran & Kuitansi (${payments.length})` },
    { id: 'vouchers', label: `Voucher (${vouchers.length})` },
    { id: 'schedules', label: `Jadwal (${student.schedules.length})` },
    { id: 'academics', label: `Modul & Tugas (${student.tasks.length})` },
  ];

  return (
    <div className="space-y-5">
      {/* Top Identity & Command Header */}
      <section className="tactile-panel p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke daftar siswa"
              className="tactile-btn-secondary w-10 h-10 shrink-0"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <h2 className="text-[18px] sm:text-[20px] font-semibold text-[var(--text-primary)] truncate">
                  {student.user.name}
                </h2>
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  {student.studentId}
                </span>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                Wali: <strong className="text-[var(--text-primary)]">{student.user.guardianName || '-'}</strong> •{' '}
                {student.user.level} • HP: {student.user.phone}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDocPreview({ mode: 'invoice' })}
              className="tactile-btn-secondary h-9 px-3 text-[12px] whitespace-nowrap"
            >
              <FileText size={14} />
              <span>E-Invoice</span>
            </button>
            <button
              type="button"
              disabled={sendingReminder}
              onClick={handleSendReminder}
              className="tactile-btn-secondary h-9 px-3 text-[12px] text-[var(--status-warning)] whitespace-nowrap"
            >
              {sendingReminder ? <Loader2 size={14} className="animate-spin" /> : <BellRing size={14} />}
              <span>Kirim Pengingat</span>
            </button>
            <button
              type="button"
              onClick={() => onEditStudent(student)}
              className="tactile-btn-secondary h-9 px-3 text-[12px] whitespace-nowrap"
            >
              <Pencil size={14} />
              <span>Edit Profil</span>
            </button>
            <button
              type="button"
              onClick={() => onDeleteStudent(student)}
              className="tactile-btn-danger h-9 px-3 text-[12px] whitespace-nowrap"
            >
              <Trash2 size={14} />
              <span>Hapus</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="tactile-well grid grid-cols-2 lg:grid-cols-5 divide-x divide-y lg:divide-y-0 divide-[var(--border-hairline)]">
          <div className="p-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">Paket Aktif</p>
            <p className="text-[14px] font-semibold text-[var(--accent)] mt-0.5 whitespace-nowrap">
              {persistedCalc.tierName} • {persistedCalc.durationMonths} Bln
            </p>
            <p className="text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">
              {completedSessions}/{persistedCalc.totalSessions} Sesi
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">Grand Total Kewajiban</p>
            <p className="text-[14.5px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {formatIDR(persistedCalc.grandTotalAmount)}
            </p>
            <p className="text-[10.5px] font-mono text-[var(--text-muted)] truncate">
              {persistedCalc.invoiceNo}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">Sudah Dibayar</p>
            <p className="text-[14.5px] font-semibold font-mono text-[var(--status-success)] mt-0.5 tabular-nums whitespace-nowrap">
              {formatIDR(persistedCalc.paidAmountTotal)}
            </p>
            <p className="text-[10.5px] text-[var(--text-muted)] tabular-nums">
              {persistedCalc.cyclePayments.length} transaksi siklus ini
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-[var(--text-muted)]">Sisa Kewajiban</p>
            <p
              className={`text-[14.5px] font-semibold font-mono mt-0.5 tabular-nums whitespace-nowrap ${
                isLunas ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
              }`}
            >
              {formatIDR(persistedCalc.remainingBalance)}
            </p>
            <p className="text-[10.5px] text-[var(--text-muted)]">
              {isLunas ? 'Status: LUNAS' : `Tempo: ${persistedCalc.dueDateLabel || '-'}`}
            </p>
          </div>
          <div className="p-3.5 col-span-2 lg:col-span-1">
            <p className="text-[11px] text-[var(--text-muted)]">Voucher &amp; Bonus</p>
            <p className="text-[14px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums">
              {vouchers.length} Voucher
            </p>
            <p className="text-[10.5px] text-[var(--status-success)] tabular-nums">
              +{persistedCalc.bonusSessions + persistedCalc.voucherBonusSessions} Bonus Sesi
            </p>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="overflow-x-auto no-scrollbar py-0.5">
          <div role="tablist" aria-label="Kontrol Siswa" className="segmented-track w-max">
            {subTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={subTab === t.id}
                onClick={() => setSubTab(t.id)}
                className="segmented-item text-[12.5px] whitespace-nowrap shrink-0"
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SUB-TAB 1: PAKET, KALKULATOR INVESTASI & E-INVOICE TERPUSAT */}
      {subTab === 'billing' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Configuration Form */}
          <section className="xl:col-span-7 tactile-card p-4 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
                  Pengaturan Paket Aktif &amp; Kewajiban Investasi
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                  Perubahan otomatis tersinkron ke E-Invoice Terpusat siswa &amp; wali.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[var(--accent)] whitespace-nowrap">
                {persistedCalc.invoiceNo}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Plan Paket
                </label>
                <CustomSelect
                  value={pkgForm.tierCode}
                  onChange={(val) => {
                    const t = PACKAGE_TIERS[val];
                    setPkgForm((p) => ({
                      ...p,
                      tierCode: val,
                      pricePerMonth: String(t?.pricePerMonth ?? p.pricePerMonth),
                      sessionsPerMonth: String(t?.sessionsPerMonth ?? p.sessionsPerMonth),
                      minutesPerSession: String(t?.minutesPerSession ?? p.minutesPerSession),
                    }));
                  }}
                  options={TIERS.map((t) => ({
                    value: t.code,
                    label: `${t.name} (${formatIDR(t.pricePerMonth)}/bln • ${t.sessionsPerMonth} Sesi)`,
                  }))}
                  ariaLabel="Plan Paket"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Preset Durasi Kurikulum
                </label>
                <CustomSelect
                  value={pkgForm.durationCode}
                  onChange={(val) => {
                    const d = DURATION_PACKAGES[val];
                    setPkgForm((p) => ({
                      ...p,
                      durationCode: val,
                      durationMonths: String(d?.months || p.durationMonths),
                    }));
                  }}
                  options={DURATIONS.map((d) => ({ value: d.code, label: d.shortName }))}
                  ariaLabel="Preset Durasi"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Durasi (Bulan)
                </label>
                <input
                  type="number"
                  min="1"
                  max="36"
                  value={pkgForm.durationMonths}
                  onChange={(e) => setPkgForm((p) => ({ ...p, durationMonths: e.target.value }))}
                  className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Investasi Bulanan (Rp — Bisa Override)
                </label>
                <CurrencyInput
                  value={pkgForm.pricePerMonth}
                  onChange={(val) => setPkgForm((p) => ({ ...p, pricePerMonth: val }))}
                  placeholder="200.000"
                  className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Bonus Sesi Langsung (+ Sesi)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={pkgForm.bonusSessions}
                  onChange={(e) => setPkgForm((p) => ({ ...p, bonusSessions: e.target.value }))}
                  className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Status Paket
                </label>
                <CustomSelect
                  value={pkgForm.status}
                  onChange={(val) => setPkgForm((p) => ({ ...p, status: val }))}
                  options={[
                    { value: 'aktif', label: 'Aktif' },
                    { value: 'selesai', label: 'Selesai' },
                    { value: 'nonaktif', label: 'Nonaktif / Berhenti' },
                  ]}
                  ariaLabel="Status Paket"
                />
              </div>
            </div>

            {/* Diskon, Voucher & Pajak */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3.5">
              <p className="text-[12.5px] font-semibold text-[var(--text-primary)]">
                Potongan / Diskon, Voucher &amp; Pajak
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Jenis Potongan Manual
                  </label>
                  <CustomSelect
                    value={pkgForm.discountType}
                    onChange={(val) =>
                      setPkgForm((p) => ({
                        ...p,
                        discountType: val,
                        discountValue: val === 'none' ? '0' : p.discountValue,
                      }))
                    }
                    options={[
                      { value: 'none', label: 'Tanpa Potongan' },
                      { value: 'percent', label: 'Persentase (%)' },
                      { value: 'amount', label: 'Nominal Langsung (Rp)' },
                    ]}
                    ariaLabel="Jenis Potongan"
                  />
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    {pkgForm.discountType === 'percent'
                      ? 'Nilai Diskon (%)'
                      : pkgForm.discountType === 'amount'
                      ? 'Nilai Potongan (Rp)'
                      : 'Nilai Diskon'}
                  </label>
                  {pkgForm.discountType === 'amount' ? (
                    <CurrencyInput
                      value={pkgForm.discountValue}
                      onChange={(val) => setPkgForm((p) => ({ ...p, discountValue: val }))}
                      placeholder="50.000"
                      className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums"
                    />
                  ) : (
                    <input
                      type="number"
                      min="0"
                      max={pkgForm.discountType === 'percent' ? '100' : undefined}
                      disabled={pkgForm.discountType === 'none'}
                      value={pkgForm.discountValue}
                      onChange={(e) => setPkgForm((p) => ({ ...p, discountValue: e.target.value }))}
                      className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums disabled:opacity-45"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Pajak (%) — Setelah Diskon
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={pkgForm.taxPercent}
                    onChange={(e) => setPkgForm((p) => ({ ...p, taxPercent: e.target.value }))}
                    className="tactile-input h-10 px-3 text-[13.5px] font-mono font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Voucher Siswa Diterapkan pada Paket Aktif
                </label>
                <CustomSelect
                  value={pkgForm.appliedVoucherId}
                  onChange={(val) => setPkgForm((p) => ({ ...p, appliedVoucherId: val }))}
                  options={voucherSelectOptions}
                  ariaLabel="Voucher Diterapkan"
                />
              </div>
            </div>

            {/* Periode & Jatuh Tempo */}
            <div className="pt-4 border-t border-[var(--border-hairline)] grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Tanggal Mulai (Label)
                </label>
                <input
                  type="text"
                  value={pkgForm.startDate}
                  onChange={(e) => setPkgForm((p) => ({ ...p, startDate: e.target.value }))}
                  placeholder="14 Nov 2026"
                  className="tactile-input h-10 px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Berakhir Paket (Push H-3)
                </label>
                <input
                  type="date"
                  value={pkgForm.endDateKey}
                  onChange={(e) => {
                    const key = e.target.value;
                    setPkgForm((p) => ({
                      ...p,
                      endDateKey: key,
                      endDate: key ? parseDateKeyToShortLabel(key) : p.endDate,
                    }));
                  }}
                  className="tactile-input h-10 px-3 text-[13px] font-mono"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Jatuh Tempo Tagihan (Push H-3/H-1/H)
                </label>
                <input
                  type="date"
                  value={pkgForm.dueDateKey}
                  onChange={(e) => setPkgForm((p) => ({ ...p, dueDateKey: e.target.value }))}
                  className="tactile-input h-10 px-3 text-[13px] font-mono"
                />
              </div>
            </div>

            {/* Benefit Khusus */}
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
              <label className="block text-[12px] font-semibold text-[var(--text-primary)]">
                Benefit Khusus pada Paket Aktif
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newBenefitText}
                  onChange={(e) => setNewBenefitText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addBenefitItem();
                    }
                  }}
                  placeholder="Contoh: Gratis Modul Cetak A1 & Konsultasi PR 24/7"
                  className="tactile-input h-10 px-3 text-[13px] flex-1"
                />
                <button
                  type="button"
                  onClick={addBenefitItem}
                  className="tactile-btn-secondary h-10 px-3.5 text-[12.5px] whitespace-nowrap"
                >
                  <Plus size={14} />
                  <span>Tambah</span>
                </button>
              </div>
              {(pkgForm.specialBenefits || []).length > 0 && (
                <div className="space-y-1.5">
                  {pkgForm.specialBenefits.map((b, idx) => (
                    <div
                      key={`sb-${idx}`}
                      className="tactile-well px-3 py-2 flex items-center justify-between gap-2 text-[12.5px]"
                    >
                      <span className="flex items-center gap-2 text-[var(--text-primary)] min-w-0">
                        <Gift size={13} className="text-[var(--status-success)] shrink-0" />
                        <span className="truncate">{b}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeBenefitItem(idx)}
                        aria-label="Hapus benefit"
                        className="text-[var(--status-danger)] hover:opacity-80 cursor-pointer shrink-0"
                      >
                        <XIcon size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Right: Live Calculation Breakdown & Save Actions */}
          <aside className="xl:col-span-5 space-y-4">
            <section className="tactile-panel p-5 space-y-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Simulasi Kalkulasi Live
                </p>
                <h3 className="text-[16px] font-semibold text-[var(--text-primary)] mt-0.5">
                  Rincian Kewajiban Pembayaran
                </h3>
              </div>

              <div className="tactile-well p-4 space-y-2 text-[13px]">
                <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                  <span>
                    {liveCalc.tierName} ({formatIDR(liveCalc.pricePerMonth)} × {liveCalc.durationMonths} Bln)
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                    {formatIDR(liveCalc.subtotalAmount)}
                  </span>
                </div>

                {liveCalc.manualDiscountAmount > 0 && (
                  <div className="flex justify-between gap-2 text-[var(--status-success)]">
                    <span>
                      Diskon Manual{liveCalc.discountType === 'percent' ? ` (${liveCalc.discountValue}%)` : ''}
                    </span>
                    <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                      - {formatIDR(liveCalc.manualDiscountAmount)}
                    </span>
                  </div>
                )}

                {liveCalc.voucherDiscountAmount > 0 && (
                  <div className="flex justify-between gap-2 text-[var(--status-success)]">
                    <span>Voucher ({liveCalc.appliedVoucherCode})</span>
                    <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                      - {formatIDR(liveCalc.voucherDiscountAmount)}
                    </span>
                  </div>
                )}

                {liveCalc.taxPercent > 0 && (
                  <div className="flex justify-between gap-2 text-[var(--text-secondary)]">
                    <span>Pajak ({liveCalc.taxPercent}%)</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                      + {formatIDR(liveCalc.taxAmount)}
                    </span>
                  </div>
                )}

                <div className="pt-2.5 mt-1 border-t border-[var(--border-hairline)] flex justify-between gap-2 text-[14.5px] font-semibold text-[var(--text-primary)]">
                  <span>Grand Total Kewajiban</span>
                  <span className="font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
                    {formatIDR(liveCalc.grandTotalAmount)}
                  </span>
                </div>

                <div className="flex justify-between gap-2 text-[12.5px] text-[var(--status-success)]">
                  <span>Sudah Dibayar (Siklus Aktif)</span>
                  <span className="font-mono font-semibold tabular-nums whitespace-nowrap">
                    {formatIDR(liveCalc.paidAmountTotal)}
                  </span>
                </div>

                <div className="pt-2 border-t border-dashed border-[var(--border-hairline)] flex justify-between gap-2 text-[14px] font-semibold">
                  <span>Sisa Kewajiban</span>
                  <span
                    className={`font-mono tabular-nums whitespace-nowrap ${
                      liveCalc.remainingBalance === 0
                        ? 'text-[var(--status-success)]'
                        : 'text-[var(--status-warning)]'
                    }`}
                  >
                    {formatIDR(liveCalc.remainingBalance)}
                  </span>
                </div>

                <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between gap-2 text-[12px] text-[var(--text-secondary)]">
                  <span>Total Kuota Sesi</span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                    {liveCalc.baseSessions} Utama + {liveCalc.bonusSessions + liveCalc.voucherBonusSessions} Bonus ={' '}
                    {liveCalc.totalSessions} Sesi
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={savingPkg}
                  onClick={() => handleSavePackage(false)}
                  className="tactile-btn-primary w-full h-11 text-[13.5px] whitespace-nowrap"
                >
                  {savingPkg ? <Loader2 size={15} className="animate-spin" /> : <CheckIcon size={15} />}
                  <span>{savingPkg ? 'Menyimpan...' : 'Simpan Kewajiban Paket Aktif'}</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDocPreview({ mode: 'invoice' })}
                    className="tactile-btn-secondary h-10 text-[12.5px] whitespace-nowrap"
                  >
                    <FileText size={14} />
                    <span>Pratinjau E-Invoice</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyPdfId === 'invoice'}
                    onClick={handleDownloadInvoice}
                    className="tactile-btn-secondary h-10 text-[12.5px] whitespace-nowrap"
                  >
                    {busyPdfId === 'invoice' ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Download size={14} />
                    )}
                    <span>Unduh PDF</span>
                  </button>
                </div>

                {/* New Billing Cycle Action */}
                {!confirmNewCycle ? (
                  <button
                    type="button"
                    onClick={() => setConfirmNewCycle(true)}
                    className="tactile-btn-ghost w-full h-9 text-[12px] text-[var(--text-secondary)] whitespace-nowrap"
                  >
                    <RefreshCw size={13} />
                    <span>Mulai Siklus Paket / E-Invoice Baru (Perpanjangan)</span>
                  </button>
                ) : (
                  <div className="tactile-well p-3 space-y-2.5 border border-[var(--status-warning-border)]">
                    <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
                      Memulai siklus baru akan menerbitkan nomor E-Invoice baru untuk konfigurasi di
                      sebelah kiri (terbayar mulai dari Rp 0). Seluruh E-Kuitansi lama tetap tersimpan
                      permanen di Riwayat Pembayaran.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmNewCycle(false)}
                        className="tactile-btn-secondary flex-1 h-9 text-[12px]"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={savingPkg}
                        onClick={() => handleSavePackage(true)}
                        className="tactile-btn-primary flex-1 h-9 text-[12px]"
                      >
                        Terbitkan E-Invoice Baru
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}

      {/* SUB-TAB 2: INPUT PEMBAYARAN & RIWAYAT E-KUITANSI */}
      {subTab === 'payments' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Quick Payment Form */}
          <form
            onSubmit={handleRecordPayment}
            className="xl:col-span-5 tactile-panel p-5 space-y-4"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Catat Pemasukan Baru
              </p>
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)] mt-0.5">
                Input Pembayaran &amp; Terbitkan E-Kuitansi
              </h3>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Otomatis memotong sisa kewajiban E-Invoice {persistedCalc.invoiceNo}.
              </p>
            </div>

            {/* Quick preset amounts */}
            {persistedCalc.remainingBalance > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setPayForm((p) => ({ ...p, amount: String(persistedCalc.remainingBalance) }))
                  }
                  className="tactile-btn-secondary h-8 px-3 text-[11.5px] font-mono tabular-nums whitespace-nowrap"
                >
                  Lunasi Sisa ({formatIDR(persistedCalc.remainingBalance)})
                </button>
                {persistedCalc.pricePerMonth > 0 &&
                  persistedCalc.pricePerMonth < persistedCalc.remainingBalance && (
                    <button
                      type="button"
                      onClick={() =>
                        setPayForm((p) => ({ ...p, amount: String(persistedCalc.pricePerMonth) }))
                      }
                      className="tactile-btn-secondary h-8 px-3 text-[11.5px] font-mono tabular-nums whitespace-nowrap"
                    >
                      1 Bulan ({formatIDR(persistedCalc.pricePerMonth)})
                    </button>
                  )}
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                Nominal Diterima (Rp)
              </label>
              <CurrencyInput
                required
                value={payForm.amount}
                onChange={(val) => setPayForm((p) => ({ ...p, amount: val }))}
                placeholder="200.000"
                className="tactile-input h-11 px-3.5 text-[16px] font-mono font-semibold text-[var(--accent)] tabular-nums"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Metode Pembayaran
                </label>
                <CustomSelect
                  value={payForm.method}
                  onChange={(val) => setPayForm((p) => ({ ...p, method: val }))}
                  options={[
                    ...PAYMENT_CHANNELS.map((c) => ({ value: c.name, label: c.name })),
                    { value: 'Tunai / Cash', label: 'Tunai / Cash' },
                  ]}
                  ariaLabel="Metode Pembayaran"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Tanggal Pembayaran
                </label>
                <input
                  type="date"
                  value={payForm.paidDateKey}
                  onChange={(e) => setPayForm((p) => ({ ...p, paidDateKey: e.target.value }))}
                  className="tactile-input h-10 px-3 text-[13px] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
                Keterangan / Catatan E-Kuitansi
              </label>
              <input
                type="text"
                value={payForm.note}
                onChange={(e) => setPayForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Contoh: Pembayaran termin ke-1 Paket GROW 3 Bulan"
                className="tactile-input h-10 px-3 text-[13px]"
              />
            </div>

            {/* Live deduction preview */}
            <div className="tactile-well p-3.5 space-y-1.5 text-[12.5px]">
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Sisa Kewajiban Saat Ini</span>
                <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatIDR(persistedCalc.remainingBalance)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--status-success)]">
                <span>Pembayaran Masuk Ini</span>
                <span className="font-mono font-semibold tabular-nums">
                  - {formatIDR(inputPayNumeric)}
                </span>
              </div>
              <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between font-semibold text-[13.5px]">
                <span>Sisa Kewajiban Setelah Input</span>
                <span
                  className={`font-mono tabular-nums ${
                    simulatedRemaining === 0
                      ? 'text-[var(--status-success)]'
                      : 'text-[var(--status-warning)]'
                  }`}
                >
                  {formatIDR(simulatedRemaining)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingPay || inputPayNumeric <= 0}
              className="tactile-btn-primary w-full h-11 text-[13px] whitespace-nowrap"
            >
              {savingPay ? <Loader2 size={15} className="animate-spin" /> : <CreditCard size={15} />}
              <span>{savingPay ? 'Mencatat...' : 'Catat Pembayaran & Terbitkan E-Kuitansi'}</span>
            </button>
          </form>

          {/* Payment History & Receipts */}
          <section className="xl:col-span-7 tactile-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
                Riwayat Pembayaran &amp; E-Kuitansi ({payments.length})
              </h3>
              <button
                type="button"
                onClick={() => setDocPreview({ mode: 'invoice' })}
                className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
              >
                Lihat E-Invoice Terpusat
              </button>
            </div>

            {payments.length === 0 ? (
              <div className="tactile-well p-8 text-center text-[13px] text-[var(--text-muted)]">
                Belum ada riwayat pembayaran untuk siswa ini.
              </div>
            ) : (
              <div className="space-y-3">
                {payments.map((pay) => {
                  const kwtNo = pay.receiptNo || pay.invoiceNo;
                  const remAfter =
                    pay.remainingBalanceAfter !== undefined
                      ? Number(pay.remainingBalanceAfter)
                      : Number(pay.remainingBalance || 0);
                  const isBusy = busyPdfId === pay.id;

                  return (
                    <div key={pay.id} className="tactile-well p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-mono text-[12px] font-semibold text-[var(--accent)]">
                            {kwtNo}
                          </p>
                          <p className="text-[13.5px] font-semibold text-[var(--text-primary)] mt-0.5">
                            {pay.packageTier} • {pay.durationMonths} Bulan — {pay.method}
                          </p>
                          <p className="text-[11.5px] text-[var(--text-secondary)]">
                            {pay.paidAtLabel} • Ref: {pay.invoiceNo}
                          </p>
                          {pay.note && (
                            <p className="text-[12px] text-[var(--text-muted)] mt-1">{pay.note}</p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[15px] font-semibold font-mono text-[var(--status-success)] tabular-nums whitespace-nowrap">
                            {formatIDR(pay.amount)}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums mt-0.5">
                            {remAfter === 0 ? 'Sisa Rp 0 (Lunas)' : `Sisa ${formatIDR(remAfter)}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                        <button
                          type="button"
                          onClick={() => setDocPreview({ mode: 'receipt', payment: pay })}
                          className="tactile-btn-secondary h-8 px-3 text-[12px] whitespace-nowrap"
                        >
                          <FileText size={13} />
                          <span>Lihat E-Kuitansi</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDownloadReceipt(pay)}
                          className="tactile-btn-primary h-8 px-3 text-[12px] whitespace-nowrap"
                        >
                          {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                          <span>Unduh PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditPayment({ student, payment: pay })}
                          className="tactile-btn-secondary h-8 px-3 text-[12px] whitespace-nowrap ml-auto"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePayment({ type: 'payment', student, payment: pay })}
                          className="tactile-btn-danger h-8 px-3 text-[12px] whitespace-nowrap"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 3: VOUCHER & BENEFIT SISWA */}
      {subTab === 'vouchers' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-5 space-y-4">
            {/* Assign from Master Catalog */}
            <section className="tactile-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles size={16} className="text-[var(--accent)]" />
                <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                  Sematkan dari Master Katalog Voucher
                </h3>
              </div>
              <CustomSelect
                value={selectedCatalogId}
                onChange={setSelectedCatalogId}
                options={catalogOptions}
                ariaLabel="Pilih Voucher Katalog"
              />
              <button
                type="button"
                disabled={!selectedCatalogId || assigningCatalog}
                onClick={handleAssignFromCatalog}
                className="tactile-btn-primary w-full h-10 text-[12.5px] whitespace-nowrap"
              >
                {assigningCatalog ? <Loader2 size={14} className="animate-spin" /> : <Ticket size={14} />}
                <span>{assigningCatalog ? 'Menyematkan...' : 'Sematkan Voucher ke Siswa'}</span>
              </button>
            </section>

            {/* Create Custom Voucher directly for student */}
            <form onSubmit={handleAddCustomVoucher} className="tactile-card p-5 space-y-3.5">
              <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                Buat Voucher Khusus Langsung untuk Siswa Ini
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Kode Voucher
                  </label>
                  <input
                    type="text"
                    required
                    value={customVoucher.code}
                    onChange={(e) => setCustomVoucher((p) => ({ ...p, code: e.target.value }))}
                    placeholder="KAVIO-DISC10"
                    className="tactile-input h-9 px-3 font-mono text-[12.5px] uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Tipe Voucher
                  </label>
                  <CustomSelect
                    compact
                    value={customVoucher.type}
                    onChange={(val) => setCustomVoucher((p) => ({ ...p, type: val }))}
                    options={[
                      { value: 'discount_percent', label: 'Potongan Persentase (%)' },
                      { value: 'discount_amount', label: 'Potongan Rupiah (Rp)' },
                      { value: 'bonus_sessions', label: 'Gratis Sesi (+N Sesi)' },
                      { value: 'custom_benefit', label: 'Benefit Khusus' },
                    ]}
                    ariaLabel="Tipe Voucher"
                  />
                </div>
              </div>

              {customVoucher.type === 'custom_benefit' ? (
                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    Label Benefit Khusus
                  </label>
                  <input
                    type="text"
                    value={customVoucher.benefitLabel}
                    onChange={(e) =>
                      setCustomVoucher((p) => ({ ...p, benefitLabel: e.target.value }))
                    }
                    placeholder="Contoh: Gratis Buku Modul Cetak"
                    className="tactile-input h-9 px-3 text-[12.5px]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                    {customVoucher.type === 'discount_percent'
                      ? 'Persentase Potongan (%)'
                      : customVoucher.type === 'discount_amount'
                      ? 'Nominal Potongan (Rp)'
                      : 'Jumlah Sesi Gratis'}
                  </label>
                  {customVoucher.type === 'discount_amount' ? (
                    <CurrencyInput
                      value={customVoucher.value}
                      onChange={(val) => setCustomVoucher((p) => ({ ...p, value: val }))}
                      placeholder="50.000"
                      className="tactile-input h-9 px-3 font-mono text-[13px] font-semibold tabular-nums"
                    />
                  ) : (
                    <input
                      type="number"
                      min="1"
                      value={customVoucher.value}
                      onChange={(e) => setCustomVoucher((p) => ({ ...p, value: e.target.value }))}
                      className="tactile-input h-9 px-3 font-mono text-[13px] font-semibold tabular-nums"
                    />
                  )}
                </div>
              )}

              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Judul Voucher
                </label>
                <input
                  type="text"
                  required
                  value={customVoucher.title}
                  onChange={(e) => setCustomVoucher((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Contoh: Diskon Loyalitas 10%"
                  className="tactile-input h-9 px-3 text-[12.5px]"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Deskripsi / Syarat
                </label>
                <input
                  type="text"
                  value={customVoucher.description}
                  onChange={(e) => setCustomVoucher((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Contoh: Berlaku untuk paket minimal 3 bulan"
                  className="tactile-input h-9 px-3 text-[12.5px]"
                />
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[var(--text-secondary)] mb-1">
                  Berlaku Sampai (Opsional)
                </label>
                <input
                  type="date"
                  value={customVoucher.validUntilKey}
                  onChange={(e) =>
                    setCustomVoucher((p) => ({ ...p, validUntilKey: e.target.value }))
                  }
                  className="tactile-input h-9 px-3 font-mono text-[12.5px]"
                />
              </div>

              <button
                type="submit"
                disabled={savingVoucher}
                className="tactile-btn-secondary w-full h-10 text-[12.5px] whitespace-nowrap"
              >
                <Plus size={14} />
                <span>{savingVoucher ? 'Menyimpan...' : 'Tambahkan Voucher ke Siswa'}</span>
              </button>
            </form>
          </div>

          {/* Owned Vouchers List */}
          <section className="xl:col-span-7 tactile-card p-5 space-y-4">
            <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
              Voucher Dimiliki {student.user.name} ({vouchers.length})
            </h3>

            {vouchers.length === 0 ? (
              <div className="tactile-well p-8 text-center text-[13px] text-[var(--text-muted)]">
                Siswa belum memiliki voucher. Sematkan dari katalog atau buat voucher baru di kiri.
              </div>
            ) : (
              <div className="space-y-3">
                {vouchers.map((v) => {
                  const isApplied =
                    v.status === 'applied' &&
                    (!v.appliedCycleId || v.appliedCycleId === persistedCalc.billingCycleId);
                  return (
                    <div
                      key={v.id}
                      className={`tactile-well border-l-[3px] p-4 space-y-2.5 ${
                        isApplied
                          ? '!border-l-[var(--status-success)]'
                          : '!border-l-[var(--accent)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[12px] font-semibold text-[var(--accent)]">
                              {v.code}
                            </span>
                            <span className="text-[11.5px] font-semibold text-[var(--status-success)]">
                              • {voucherTypeBadgeText(v)}
                            </span>
                          </div>
                          <p className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5">
                            {v.title}
                          </p>
                          {v.description && (
                            <p className="text-[12px] text-[var(--text-secondary)]">
                              {v.description}
                            </p>
                          )}
                          {(v.validUntilLabel || v.note) && (
                            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                              {v.validUntilLabel ? `Berlaku s.d. ${v.validUntilLabel}` : v.note}
                            </p>
                          )}
                        </div>
                        <span
                          className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                            isApplied
                              ? 'text-[var(--status-success)]'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {isApplied ? 'Diterapkan di Paket' : 'Belum Dipakai'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-hairline)]">
                        <button
                          type="button"
                          onClick={() => handleToggleApplyVoucher(v)}
                          className={`h-8 px-3 text-[12px] whitespace-nowrap ${
                            isApplied ? 'tactile-btn-secondary' : 'tactile-btn-primary'
                          }`}
                        >
                          <CheckCircle2 size={13} />
                          <span>
                            {isApplied ? 'Lepas dari Paket Aktif' : 'Terapkan ke Paket Aktif'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStudentVoucher(v)}
                          className="tactile-btn-danger h-8 px-3 text-[12px] whitespace-nowrap ml-auto"
                        >
                          <Trash2 size={13} />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUB-TAB 4: JADWAL & RESCHEDULE SISWA */}
      {subTab === 'schedules' && (
        <section className="tactile-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
              Jadwal Sesi &amp; Kehadiran ({completedSessions}/{student.schedules.length} Selesai)
            </h3>
          </div>

          {student.schedules.length === 0 ? (
            <p className="tactile-well p-6 text-center text-[13px] text-[var(--text-muted)]">
              Belum ada jadwal sesi tercatat untuk siswa ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {student.schedules.map((sch) => {
                const isOverdue =
                  sch.status === 'terjadwal' && String(sch.dateKey || '') < getTodayDateKey();
                return (
                  <div
                    key={sch.id}
                    className="tactile-well p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-[12px] font-mono text-[var(--text-muted)] tabular-nums">
                        {sch.dateLabel} • {sch.time}
                      </p>
                      <p className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5">
                        {sch.title}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)]">{sch.topic}</p>
                      {sch.status === 'menunggu_konfirmasi' && sch.rescheduleInfo && (
                        <p className="text-[12px] text-[var(--status-warning)] font-medium mt-1">
                          Minta pindah ke: {sch.rescheduleInfo.newDate} ({sch.rescheduleInfo.newSlot})
                          {sch.rescheduleInfo.reason ? ` — "${sch.rescheduleInfo.reason}"` : ''}
                        </p>
                      )}
                      {isOverdue && (
                        <p className="text-[11px] font-semibold text-[var(--status-warning)] mt-0.5">
                          Lewat tanggal • Belum ditandai selesai
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {sch.status === 'menunggu_konfirmasi' && (
                        <>
                          <button
                            type="button"
                            onClick={() => onResolveReschedule(student, sch, 'approve')}
                            className="tactile-btn-primary h-8 px-3 text-[12px] whitespace-nowrap"
                          >
                            Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() => onResolveReschedule(student, sch, 'reject')}
                            className="tactile-btn-secondary h-8 px-3 text-[12px] whitespace-nowrap"
                          >
                            Tolak
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleSchedule(student, sch)}
                        className={`h-8 px-3 text-[12px] whitespace-nowrap ${
                          sch.status === 'selesai' ? 'tactile-btn-secondary' : 'tactile-btn-primary'
                        }`}
                      >
                        <CheckIcon size={13} />
                        <span>{sch.status === 'selesai' ? 'Batalkan Selesai' : 'Tandai Selesai'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* SUB-TAB 5: MODUL & TUGAS SISWA */}
      {subTab === 'academics' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section className="tactile-card p-5 space-y-4">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Progres Modul ({student.modules.length})
            </h3>
            <div className="space-y-2.5">
              {student.modules.map((mod) => {
                const draft = moduleDrafts[mod.id] || {
                  status: mod.status,
                  progress: mod.progress,
                };
                return (
                  <div key={mod.id} className="tactile-well p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                          {mod.title}
                        </p>
                        <p className="text-[11.5px] text-[var(--text-muted)]">{mod.category}</p>
                      </div>
                      <span className="text-[10.5px] font-semibold uppercase text-[var(--accent)]">
                        {mod.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <div className="w-36">
                        <CustomSelect
                          compact
                          value={draft.status}
                          onChange={(nextStatus) =>
                            setModuleDrafts((prev) => ({
                              ...prev,
                              [mod.id]: {
                                status: nextStatus,
                                progress:
                                  nextStatus === 'selesai'
                                    ? 100
                                    : nextStatus === 'terkunci'
                                    ? 0
                                    : draft.progress || 50,
                              },
                            }))
                          }
                          options={moduleStatusOptions}
                          ariaLabel={`Status ${mod.title}`}
                        />
                      </div>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={draft.progress}
                        onChange={(e) =>
                          setModuleDrafts((prev) => ({
                            ...prev,
                            [mod.id]: { ...draft, progress: e.target.value },
                          }))
                        }
                        className="tactile-input w-16 h-9 px-2 text-[12.5px] font-mono text-center tabular-nums"
                      />
                      <span className="text-[12px] text-[var(--text-muted)]">%</span>
                      <button
                        type="button"
                        onClick={() => onSaveModule(student, mod, draft)}
                        className="tactile-btn-primary ml-auto h-9 px-3.5 text-[12px] whitespace-nowrap"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="tactile-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                Tugas &amp; Penilaian ({student.tasks.length})
              </h3>
              <button
                type="button"
                onClick={() => onCreateTask(student)}
                className="tactile-btn-primary h-9 px-3 text-[12px] whitespace-nowrap"
              >
                <ClipboardPlus size={14} />
                <span>Tambah Tugas</span>
              </button>
            </div>

            {student.tasks.length === 0 ? (
              <p className="tactile-well p-6 text-center text-[13px] text-[var(--text-muted)]">
                Belum ada tugas diberikan kepada siswa ini.
              </p>
            ) : (
              <div className="space-y-3">
                {student.tasks.map((task) => {
                  const draft = gradeDrafts[task.id] || {
                    score: task.score ?? 90,
                    feedback: task.feedback ?? '',
                  };
                  return (
                    <div key={task.id} className="tactile-well p-3.5 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                            {task.title}
                          </p>
                          <p className="text-[11.5px] text-[var(--text-muted)]">
                            {task.module} • {task.due}
                          </p>
                        </div>
                        <span className="text-[10.5px] font-semibold uppercase text-[var(--accent)]">
                          {task.status.replace('_', ' ')}
                        </span>
                      </div>

                      {task.submittedAnswer && (
                        <div className="tactile-card p-3 text-[12.5px] space-y-2">
                          <p className="text-[var(--text-secondary)]">{task.submittedAnswer}</p>
                          {task.attachmentData &&
                            (isImageAttachment(task) ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenLightbox({
                                    title: task.title,
                                    fileName: task.fileName || 'foto-jawaban.jpg',
                                    dataUrl: task.attachmentData,
                                  })
                                }
                                className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                              >
                                Lihat Foto Lampiran ({task.fileName})
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openAttachmentInNewTab(task.attachmentData)}
                                className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                              >
                                Buka PDF Lampiran ({task.fileName})
                              </button>
                            ))}
                        </div>
                      )}

                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={draft.score}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [task.id]: { ...draft, score: e.target.value },
                            }))
                          }
                          className="tactile-input w-16 h-9 px-2 text-[12.5px] font-mono text-center tabular-nums"
                        />
                        <input
                          type="text"
                          value={draft.feedback}
                          onChange={(e) =>
                            setGradeDrafts((prev) => ({
                              ...prev,
                              [task.id]: { ...draft, feedback: e.target.value },
                            }))
                          }
                          placeholder="Feedback singkat..."
                          className="tactile-input flex-1 min-w-[140px] h-9 px-3 text-[12.5px]"
                        />
                        <button
                          type="button"
                          onClick={() => onSaveGrade(student, task, draft)}
                          className="tactile-btn-primary h-9 px-3.5 text-[12px] whitespace-nowrap"
                        >
                          Simpan Nilai
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      <OfficialDocumentModal
        isOpen={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        mode={docPreview?.mode || 'invoice'}
        student={student.user}
        payment={docPreview?.payment || null}
        payments={payments}
        vouchers={vouchers}
        showToast={showToast}
      />
    </div>
  );
}
