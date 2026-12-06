import { useState, useEffect } from 'react';
import { ClipboardPlus, UserPlus, Ticket, Pencil, Trash2, Plus } from 'lucide-react';
import CustomSelect from '../ui/CustomSelect';
import { CreditCardIcon, CheckIcon, XIcon } from '../icons';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
} from '../../data/packageCatalog';
import {
  adminRecordManualPayment,
  adminUpdatePaymentRecord,
  adminUpdateStudentPackage,
  adminUpdateStudentAccount,
  adminUpdateStudentVouchers,
  adminCreateStudentAccount,
  adminCreateTask,
} from '../../lib/adminService';

const TIERS = Object.values(PACKAGE_TIERS);
const DURATIONS = Object.values(DURATION_PACKAGES);

function DesktopModalShell({ isOpen, onClose, title, subtitle, footer, children }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/50"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[560px] max-h-[90dvh] sm:max-h-[85vh] bg-[#F7F6F2] border-t sm:border border-[#E5E1D8] rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 bg-[#FFFFFF] border-b border-[#E5E1D8] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[16px] font-semibold text-[#111827] truncate">{title}</h3>
            {subtitle && (
              <p className="text-[12px] text-[#6B7280] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] flex items-center justify-center text-[#4B5563] transition cursor-pointer shrink-0"
          >
            <XIcon size={16} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">{children}</div>

        {footer && (
          <div className="px-5 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 bg-[#FFFFFF] border-t border-[#E5E1D8] flex justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ManualPaymentModal({ isOpen, student, onClose, onSaved, showToast }) {
  const pkg = student?.user?.activePackage;
  const dpPending = student?.payments?.find(
    (p) => p.status === 'dp_terbayar' && Number(p.remainingBalance) > 0
  );

  const [actionType, setActionType] = useState(dpPending ? 'pelunasan' : 'perpanjang');
  const [tierCode, setTierCode] = useState(pkg?.tierCode || 'GROW');
  const [durationCode, setDurationCode] = useState(pkg?.durationCode || 'FOUNDATION');
  const [paymentScheme, setPaymentScheme] = useState('lunas');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(PAYMENT_CHANNELS[0].name);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !student) return;
    const hasDp = student.payments?.find(
      (p) => p.status === 'dp_terbayar' && Number(p.remainingBalance) > 0
    );
    const defaultAction = hasDp ? 'pelunasan' : 'perpanjang';
    const tier = student.user.activePackage?.tierCode || 'GROW';
    const dur = hasDp ? hasDp.durationCode : 'RENEWAL_1M';
    setActionType(defaultAction);
    setTierCode(tier);
    setDurationCode(dur);
    setPaymentScheme(hasDp ? 'pelunasan' : 'lunas');
    setAmount(
      hasDp
        ? String(hasDp.remainingBalance)
        : String(
            (PACKAGE_TIERS[tier]?.pricePerMonth || 200000) * (DURATION_PACKAGES[dur]?.months || 1)
          )
    );
    setNote('');
  }, [isOpen, student]);

  const recalcSuggestedAmount = (nextAction, nextTier, nextDur, nextScheme) => {
    if (nextAction === 'pelunasan' && dpPending) {
      setAmount(String(dpPending.remainingBalance));
      return;
    }
    const base =
      (PACKAGE_TIERS[nextTier]?.pricePerMonth || 200000) *
      (DURATION_PACKAGES[nextDur]?.months || 1);
    setAmount(String(nextScheme === 'dp_30' ? Math.round(base * 0.3) : base));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || saving) return;
    setSaving(true);
    try {
      await adminRecordManualPayment(student, {
        actionType,
        tierCode,
        durationCode,
        paymentScheme: actionType === 'pelunasan' ? 'pelunasan' : paymentScheme,
        amount: Number(amount) || 0,
        method,
        note,
        markLunas: paymentScheme === 'lunas' || actionType === 'pelunasan',
      });
      showToast(`Pembayaran untuk ${student.user.name} berhasil dicatat.`, 'success');
      onSaved();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal mencatat pembayaran.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const actionOptions = [
    ...(dpPending
      ? [
          {
            value: 'pelunasan',
            label: `Pelunasan Sisa DP (${formatIDR(dpPending.remainingBalance)})`,
          },
        ]
      : []),
    { value: 'perpanjang', label: 'Perpanjang Paket' },
    { value: 'ganti_paket', label: 'Ganti Paket Intensitas' },
  ];

  const methodOptions = PAYMENT_CHANNELS.map((ch) => ({ value: ch.name, label: ch.name }));
  const tierOptions = TIERS.map((t) => ({
    value: t.code,
    label: `${t.name} (${formatIDR(t.pricePerMonth)}/bln)`,
  }));
  const durationOptions = DURATIONS.map((d) => ({ value: d.code, label: d.shortName }));
  const schemeOptions = [
    { value: 'lunas', label: 'Lunas 100%' },
    { value: 'dp_30', label: 'DP / Termin' },
  ];

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Pembayaran / Perpanjang"
      subtitle={student ? `${student.user.name} (${student.studentId})` : ''}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] transition cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <CreditCardIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan & Perbarui Paket'}</span>
          </button>
        </>
      }
    >
      <form id="manual-payment-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Jenis Aksi
            </label>
            <CustomSelect
              value={actionType}
              onChange={(next) => {
                setActionType(next);
                recalcSuggestedAmount(next, tierCode, durationCode, paymentScheme);
              }}
              options={actionOptions}
              ariaLabel="Jenis Aksi"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">Metode</label>
            <CustomSelect
              value={method}
              onChange={setMethod}
              options={methodOptions}
              ariaLabel="Metode Pembayaran"
            />
          </div>
        </div>

        {actionType !== 'pelunasan' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
                Tier Paket
              </label>
              <CustomSelect
                value={tierCode}
                onChange={(next) => {
                  setTierCode(next);
                  recalcSuggestedAmount(actionType, next, durationCode, paymentScheme);
                }}
                options={tierOptions}
                ariaLabel="Tier Paket"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
                Durasi
              </label>
              <CustomSelect
                value={durationCode}
                onChange={(next) => {
                  setDurationCode(next);
                  recalcSuggestedAmount(actionType, tierCode, next, paymentScheme);
                }}
                options={durationOptions}
                ariaLabel="Durasi Paket"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
                Skema
              </label>
              <CustomSelect
                value={paymentScheme}
                onChange={(next) => {
                  setPaymentScheme(next);
                  recalcSuggestedAmount(actionType, tierCode, durationCode, next);
                }}
                options={schemeOptions}
                ariaLabel="Skema Pembayaran"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
            Nominal Diterima (Rp)
          </label>
          <input
            type="number"
            min="0"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[14px] font-semibold text-[#0F294A] tabular-nums focus:outline-none focus:border-[#0F294A]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
            Catatan Admin
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Pembayaran termin ke-2 via BCA"
            className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
          />
        </div>
      </form>
    </DesktopModalShell>
  );
}

export function EditPaymentModal({ isOpen, target, onClose, onSaved, showToast }) {
  const student = target?.student;
  const payment = target?.payment;

  const [amount, setAmount] = useState('');
  const [remainingBalance, setRemainingBalance] = useState('');
  const [method, setMethod] = useState(PAYMENT_CHANNELS[0].name);
  const [status, setStatus] = useState('lunas');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !payment) return;
    setAmount(String(payment.amount ?? 0));
    setRemainingBalance(String(payment.remainingBalance ?? 0));
    setMethod(payment.method || PAYMENT_CHANNELS[0].name);
    setStatus(payment.status || 'lunas');
    setNote(payment.note || '');
  }, [isOpen, payment]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || !payment || saving) return;
    setSaving(true);
    try {
      await adminUpdatePaymentRecord(student, payment, {
        amount,
        remainingBalance: status === 'lunas' ? 0 : remainingBalance,
        method,
        status,
        note,
      });
      showToast(`Transaksi ${payment.invoiceNo} diperbarui.`, 'success');
      onSaved();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal memperbarui transaksi.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Catatan Pembayaran"
      subtitle={payment ? `${payment.invoiceNo} • ${student?.user?.name}` : ''}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <CheckIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Transaksi'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Status Pembayaran
            </label>
            <CustomSelect
              value={status}
              onChange={(val) => {
                setStatus(val);
                if (val === 'lunas') setRemainingBalance('0');
              }}
              options={[
                { value: 'lunas', label: 'Lunas' },
                { value: 'dp_terbayar', label: 'DP Terbayar' },
                { value: 'menunggu_verifikasi', label: 'Menunggu Verifikasi' },
              ]}
              ariaLabel="Status Pembayaran"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">Metode</label>
            <CustomSelect
              value={method}
              onChange={setMethod}
              options={PAYMENT_CHANNELS.map((c) => ({ value: c.name, label: c.name }))}
              ariaLabel="Metode Pembayaran"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nominal Dibayar (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold tabular-nums focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Sisa Tagihan (Rp)
            </label>
            <input
              type="number"
              min="0"
              disabled={status === 'lunas'}
              value={remainingBalance}
              onChange={(e) => setRemainingBalance(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold tabular-nums disabled:opacity-50 focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">Catatan</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
          />
        </div>
      </form>
    </DesktopModalShell>
  );
}

export function ManagePackageModal({ isOpen, student, onClose, onSaved, showToast }) {
  const [form, setForm] = useState({
    tierCode: 'GROW',
    durationCode: 'RENEWAL_1M',
    durationMonths: '1',
    sessionsPerMonth: '4',
    minutesPerSession: '60',
    pricePerMonth: '200000',
    totalSessions: '4',
    completedSessions: '0',
    startDate: '',
    endDate: '',
    status: 'aktif',
    billingStatus: 'lunas',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !student) return;
    const pkg = student.user.activePackage || {};
    setForm({
      tierCode: pkg.tierCode || 'GROW',
      durationCode: pkg.durationCode || 'RENEWAL_1M',
      durationMonths: String(pkg.durationMonths ?? 1),
      sessionsPerMonth: String(pkg.sessionsPerMonth ?? 4),
      minutesPerSession: String(pkg.minutesPerSession ?? 60),
      pricePerMonth: String(pkg.pricePerMonth ?? 200000),
      totalSessions: String(pkg.totalSessions ?? 4),
      completedSessions: String(pkg.completedSessions ?? 0),
      startDate: pkg.startDate || '',
      endDate: pkg.endDate || '-',
      status: pkg.status || 'aktif',
      billingStatus: pkg.billingStatus || 'lunas',
    });
  }, [isOpen, student]);

  const handleField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const applyQuickExtend = (extraMonths) => {
    setForm((prev) => {
      const nextMonths = Math.max(1, (Number(prev.durationMonths) || 0) + extraMonths);
      const spm = Math.max(1, Number(prev.sessionsPerMonth) || 4);
      const nextSessions = (Number(prev.totalSessions) || 0) + spm * extraMonths;
      return {
        ...prev,
        durationMonths: String(nextMonths),
        totalSessions: String(nextSessions),
        status: 'aktif',
      };
    });
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || saving) return;
    setSaving(true);
    try {
      await adminUpdateStudentPackage(student, {
        ...form,
        clearPending: true,
      });
      showToast(`Status paket ${student.user.name} diperbarui.`, 'success');
      onSaved();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal memperbarui paket.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Kelola Status & Durasi Paket"
      subtitle={student ? `${student.user.name} (${student.studentId})` : ''}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <CheckIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Paket'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] space-y-2">
          <p className="text-[11.5px] font-semibold text-[#4B5563]">
            Perpanjangan Cepat (Tambah Durasi &amp; Kuota Sesi)
          </p>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => applyQuickExtend(m)}
                className="h-9 rounded-lg bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] text-[12px] font-semibold cursor-pointer tabular-nums whitespace-nowrap"
              >
                + {m} Bulan
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Status Paket
            </label>
            <CustomSelect
              value={form.status}
              onChange={(val) => handleField('status', val)}
              options={[
                { value: 'aktif', label: 'Aktif' },
                { value: 'menunggu_konfirmasi', label: 'Menunggu Konfirmasi' },
                { value: 'selesai', label: 'Selesai' },
                { value: 'nonaktif', label: 'Nonaktif / Berhenti' },
              ]}
              ariaLabel="Status Paket"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Status Tagihan
            </label>
            <CustomSelect
              value={form.billingStatus}
              onChange={(val) => handleField('billingStatus', val)}
              options={[
                { value: 'lunas', label: 'Lunas' },
                { value: 'dp_terbayar', label: 'DP Terbayar' },
                { value: 'menunggu_verifikasi', label: 'Menunggu Verifikasi' },
                { value: 'belum_bayar', label: 'Belum Bayar' },
              ]}
              ariaLabel="Status Tagihan"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Tier Paket
            </label>
            <CustomSelect
              value={form.tierCode}
              onChange={(val) => {
                const t = PACKAGE_TIERS[val];
                setForm((prev) => ({
                  ...prev,
                  tierCode: val,
                  sessionsPerMonth: String(t?.sessionsPerMonth || prev.sessionsPerMonth),
                  minutesPerSession: String(t?.minutesPerSession || prev.minutesPerSession),
                  pricePerMonth: String(t?.pricePerMonth ?? prev.pricePerMonth),
                }));
              }}
              options={TIERS.map((t) => ({
                value: t.code,
                label: `${t.name} (${formatIDR(t.pricePerMonth)}/bln)`,
              }))}
              ariaLabel="Tier Paket"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Kategori Durasi
            </label>
            <CustomSelect
              value={form.durationCode}
              onChange={(val) => {
                const d = DURATION_PACKAGES[val];
                setForm((prev) => {
                  const m = d?.months || Number(prev.durationMonths) || 1;
                  const spm = Number(prev.sessionsPerMonth) || 4;
                  return {
                    ...prev,
                    durationCode: val,
                    durationMonths: String(m),
                    totalSessions: String(m * spm),
                  };
                });
              }}
              options={DURATIONS.map((d) => ({ value: d.code, label: d.shortName }))}
              ariaLabel="Kategori Durasi"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Durasi (Bulan)
            </label>
            <input
              type="number"
              min="1"
              max="24"
              value={form.durationMonths}
              onChange={(e) => handleField('durationMonths', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold tabular-nums focus:outline-none focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Total Kuota Sesi
            </label>
            <input
              type="number"
              min="1"
              max="500"
              value={form.totalSessions}
              onChange={(e) => handleField('totalSessions', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold tabular-nums focus:outline-none focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Tanggal Mulai
            </label>
            <input
              type="text"
              value={form.startDate}
              onChange={(e) => handleField('startDate', e.target.value)}
              placeholder="14 Nov 2026"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Tanggal Berakhir
            </label>
            <input
              type="text"
              value={form.endDate}
              onChange={(e) => handleField('endDate', e.target.value)}
              placeholder="14 Des 2026"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>
      </form>
    </DesktopModalShell>
  );
}

export function EditStudentModal({ isOpen, student, onClose, onSaved, showToast }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    guardianName: '',
    guardianPhone: '',
    level: '',
    levelTitle: '',
    teacherName: '',
    location: '',
    adminWhatsApp: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !student) return;
    const u = student.user || {};
    setForm({
      name: u.name || '',
      phone: u.phone || '',
      guardianName: u.guardianName || '',
      guardianPhone: u.guardianPhone || '',
      level: u.level || 'Level A1',
      levelTitle: u.levelTitle || '',
      teacherName: u.teacherName || 'Kak Fatih',
      location: u.location || '',
      adminWhatsApp: u.adminWhatsApp || '6289506100075',
    });
  }, [isOpen, student]);

  const handleChange = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || saving) return;
    if (!form.name.trim()) {
      showToast('Nama siswa tidak boleh kosong.', 'info');
      return;
    }
    setSaving(true);
    try {
      await adminUpdateStudentAccount(student, form);
      showToast(`Profil akun ${form.name} berhasil disimpan.`, 'success');
      onSaved();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal memperbarui akun siswa.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Akun Siswa & Wali"
      subtitle={student ? `${student.user.name} (${student.studentId})` : ''}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <CheckIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan Perubahan Akun'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nama Siswa
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              No. HP Siswa
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nama Wali Murid
            </label>
            <input
              type="text"
              value={form.guardianName}
              onChange={(e) => handleChange('guardianName', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              No. HP Wali Murid
            </label>
            <input
              type="tel"
              value={form.guardianPhone}
              onChange={(e) => handleChange('guardianPhone', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">Level</label>
            <input
              type="text"
              value={form.level}
              onChange={(e) => handleChange('level', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Keterangan Program
            </label>
            <input
              type="text"
              value={form.levelTitle}
              onChange={(e) => handleChange('levelTitle', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nama Mentor
            </label>
            <input
              type="text"
              value={form.teacherName}
              onChange={(e) => handleChange('teacherName', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Lokasi Belajar
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>
      </form>
    </DesktopModalShell>
  );
}

export function ManageVouchersModal({ isOpen, student, onClose, onSaved, showToast }) {
  const [vouchers, setVouchers] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    code: '',
    eyebrow: 'Voucher Dimiliki',
    title: '',
    description: '',
    note: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !student) return;
    setVouchers(Array.isArray(student.user?.vouchers) ? student.user.vouchers : []);
    setEditingId(null);
    setForm({
      code: '',
      eyebrow: 'Voucher Dimiliki',
      title: '',
      description: '',
      note: '',
    });
  }, [isOpen, student]);

  const persistVouchers = async (nextList, message) => {
    if (!student || saving) return;
    setSaving(true);
    try {
      await adminUpdateStudentVouchers(student, nextList);
      setVouchers(nextList);
      showToast(message, 'success');
      onSaved();
    } catch (err) {
      showToast(err?.message || 'Gagal memperbarui voucher siswa.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveForm = async (e) => {
    e?.preventDefault();
    if (!form.title.trim() || !form.code.trim()) {
      showToast('Kode dan judul voucher wajib diisi.', 'info');
      return;
    }

    const entry = {
      id: editingId || `voucher-${Date.now()}`,
      code: form.code.trim().toUpperCase(),
      eyebrow: form.eyebrow.trim() || 'Voucher Dimiliki',
      title: form.title.trim(),
      description: form.description.trim(),
      note: form.note.trim(),
    };

    const nextList = editingId
      ? vouchers.map((v) => (v.id === editingId ? entry : v))
      : [entry, ...vouchers];

    await persistVouchers(
      nextList,
      editingId ? `Voucher ${entry.code} diperbarui.` : `Voucher ${entry.code} ditambahkan.`
    );
    setEditingId(null);
    setForm({
      code: '',
      eyebrow: 'Voucher Dimiliki',
      title: '',
      description: '',
      note: '',
    });
  };

  const handleEditPick = (v) => {
    setEditingId(v.id);
    setForm({
      code: v.code || '',
      eyebrow: v.eyebrow || 'Voucher Dimiliki',
      title: v.title || '',
      description: v.description || '',
      note: v.note || '',
    });
  };

  const handleDeleteVoucher = async (v) => {
    const nextList = vouchers.filter((item) => item.id !== v.id);
    await persistVouchers(nextList, `Voucher ${v.code} dihapus dari akun siswa.`);
    if (editingId === v.id) {
      setEditingId(null);
      setForm({ code: '', eyebrow: 'Voucher Dimiliki', title: '', description: '', note: '' });
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Kelola Promo & Voucher Aktif"
      subtitle={student ? `${student.user.name} (${student.studentId})` : ''}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="h-10 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
        >
          Selesai
        </button>
      }
    >
      <div className="space-y-4">
        {/* Form Tambah / Edit Voucher */}
        <form
          onSubmit={handleSaveForm}
          className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#111827]">
              <Ticket size={15} strokeWidth={1.6} className="text-[#0F766E]" />
              <span>{editingId ? 'Edit Voucher Terpilih' : 'Tambah Promo / Voucher Baru'}</span>
            </span>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setForm({
                    code: '',
                    eyebrow: 'Voucher Dimiliki',
                    title: '',
                    description: '',
                    note: '',
                  });
                }}
                className="text-[11.5px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Batal Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                Kode Voucher
              </label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                placeholder="Contoh: KAVIO-PLUS3"
                className="w-full h-9 px-3 rounded-lg bg-[#F7F6F2] border border-[#E5E1D8] font-mono text-[12.5px] uppercase focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
                Label Header
              </label>
              <input
                type="text"
                value={form.eyebrow}
                onChange={(e) => setForm((p) => ({ ...p, eyebrow: e.target.value }))}
                placeholder="Voucher Dimiliki"
                className="w-full h-9 px-3 rounded-lg bg-[#F7F6F2] border border-[#E5E1D8] text-[12.5px] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
              Judul Promo / Benefit
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Contoh: Gratis 3 Sesi Tambahan"
              className="w-full h-9 px-3 rounded-lg bg-[#F7F6F2] border border-[#E5E1D8] text-[12.5px] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
              Syarat / Deskripsi
            </label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Contoh: Dengan memperpanjang paket +2 bulan"
              className="w-full h-9 px-3 rounded-lg bg-[#F7F6F2] border border-[#E5E1D8] text-[12.5px] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#4B5563] mb-1">
              Catatan Masa Berlaku
            </label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Contoh: Berlaku untuk perpanjangan paket aktif"
              className="w-full h-9 px-3 rounded-lg bg-[#F7F6F2] border border-[#E5E1D8] text-[12.5px] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full h-9 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-50 text-white text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {editingId ? <CheckIcon size={14} /> : <Plus size={14} strokeWidth={1.8} />}
            <span>
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan Voucher' : 'Tambahkan Voucher'}
            </span>
          </button>
        </form>

        {/* Daftar Voucher Aktif Akun */}
        <div className="space-y-2">
          <p className="text-[12px] font-semibold text-[#4B5563]">
            Voucher Aktif ({vouchers.length})
          </p>

          {vouchers.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-center text-[12.5px] text-[#6B7280]">
              Akun ini belum memiliki voucher aktif.
            </div>
          ) : (
            <div className="space-y-2">
              {vouchers.map((v) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] border-l-4 border-l-[#0F766E] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-[10.5px] font-mono font-semibold text-[#0F766E]">
                      {v.code} • {v.eyebrow}
                    </p>
                    <p className="text-[13.5px] font-semibold text-[#111827]">{v.title}</p>
                    {v.description && (
                      <p className="text-[12px] text-[#4B5563]">{v.description}</p>
                    )}
                    {v.note && <p className="text-[11px] text-[#6B7280]">{v.note}</p>}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditPick(v)}
                      aria-label={`Edit voucher ${v.code}`}
                      className="w-8 h-8 rounded-lg bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil size={14} strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDeleteVoucher(v)}
                      aria-label={`Hapus voucher ${v.code}`}
                      className="w-8 h-8 rounded-lg bg-[#EFECE6] hover:bg-[#FEE2E2] text-[#B91C1C] flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 size={14} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DesktopModalShell>
  );
}

export function DeleteConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Hapus Permanen',
  loading = false,
  onClose,
  onConfirm,
}) {
  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="h-10 px-5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Trash2 size={15} strokeWidth={1.6} />
            <span>{loading ? 'Menghapus...' : confirmLabel}</span>
          </button>
        </>
      }
    >
      <p className="text-[13.5px] text-[#4B5563] leading-relaxed">{message}</p>
    </DesktopModalShell>
  );
}

export function CreateStudentModal({ isOpen, onClose, onCreated, showToast }) {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    password: '',
    guardianName: '',
    guardianPhone: '',
    level: 'Level A1',
    location: 'Pandeglang, Banten',
    teacherName: 'Kak Fatih',
    tierCode: 'GROW',
    durationCode: 'FOUNDATION',
    paidAmount: '200000',
    method: 'Transfer Bank BCA',
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (saving) return;
    if (!form.name.trim() || !form.phone.trim() || form.password.length < 6) {
      showToast('Lengkapi nama, nomor HP siswa, dan sandi min. 6 karakter.', 'info');
      return;
    }
    setSaving(true);
    try {
      const created = await adminCreateStudentAccount(form);
      showToast(`Akun ${form.name} berhasil dibuat (${created.studentCode}).`, 'success');
      onCreated();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal membuat akun siswa.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const tierOptions = TIERS.map((t) => ({
    value: t.code,
    label: `${t.name} (${formatIDR(t.pricePerMonth)}/bln)`,
  }));
  const durationOptions = DURATIONS.map((d) => ({ value: d.code, label: d.shortName }));

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah Akun Siswa Baru"
      subtitle="Buat kredensial login portal & paket awal langsung ke Firebase kavioapp"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <UserPlus size={15} strokeWidth={1.6} />
            <span>{saving ? 'Mendaftarkan...' : 'Buat Akun Siswa'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nama Siswa
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Nama lengkap siswa"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              No. HP Login Siswa
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Kata Sandi Awal
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Min. 6 karakter"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Level Awal
            </label>
            <input
              type="text"
              value={form.level}
              onChange={(e) => handleChange('level', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Nama Wali Murid
            </label>
            <input
              type="text"
              value={form.guardianName}
              onChange={(e) => handleChange('guardianName', e.target.value)}
              placeholder="Contoh: Ibu Dewi"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              No. HP Wali
            </label>
            <input
              type="tel"
              value={form.guardianPhone}
              onChange={(e) => handleChange('guardianPhone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Paket Intensitas
            </label>
            <CustomSelect
              value={form.tierCode}
              onChange={(val) => handleChange('tierCode', val)}
              options={tierOptions}
              ariaLabel="Paket Intensitas"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Durasi Kurikulum
            </label>
            <CustomSelect
              value={form.durationCode}
              onChange={(val) => handleChange('durationCode', val)}
              options={durationOptions}
              ariaLabel="Durasi Kurikulum"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Pembayaran Awal (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={form.paidAmount}
              onChange={(e) => handleChange('paidAmount', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold text-[#111827] tabular-nums focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Lokasi / Tutor
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>
      </form>
    </DesktopModalShell>
  );
}

export function CreateTaskModal({ isOpen, student, onClose, onCreated, showToast }) {
  const [title, setTitle] = useState('');
  const [moduleTitle, setModuleTitle] = useState('');
  const [due, setDue] = useState('Pekan ini');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && student) {
      setTitle('');
      setModuleTitle(student.modules?.[0]?.title || 'Sesi Bimbingan');
      setDue('Sabtu ini • 19:30 WIB');
      setInstructions('');
    }
  }, [isOpen, student]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || saving) return;
    if (!title.trim() || !moduleTitle.trim()) {
      showToast('Judul tugas dan modul terkait wajib diisi.', 'info');
      return;
    }
    setSaving(true);
    try {
      await adminCreateTask(student, { title, moduleTitle, due, instructions });
      showToast(`Tugas baru ditambahkan untuk ${student.user.name}.`, 'success');
      onCreated();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal membuat tugas.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah Tugas Baru"
      subtitle={student ? `Untuk ${student.user.name}` : ''}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[13px] font-semibold text-[#4B5563] cursor-pointer whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="h-10 px-5 rounded-xl bg-[#0F294A] hover:bg-[#111827] disabled:opacity-50 text-white text-[13px] font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <ClipboardPlus size={15} strokeWidth={1.6} />
            <span>{saving ? 'Menyimpan...' : 'Kirim Tugas'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
            Judul Tugas
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Latihan 5 Kalimat Demonstratives"
            className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Modul Terkait
            </label>
            <input
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Batas Pengumpulan
            </label>
            <input
              type="text"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
            Instruksi Pengerjaan
          </label>
          <textarea
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Tulis panduan singkat untuk siswa..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A] resize-none"
          />
        </div>
      </form>
    </DesktopModalShell>
  );
}
