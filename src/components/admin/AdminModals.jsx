import { useState, useEffect, useMemo } from 'react';
import { ClipboardPlus, UserPlus, Trash2 } from 'lucide-react';
import CustomSelect from '../ui/CustomSelect';
import { CreditCardIcon, CheckIcon, XIcon } from '../icons';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
} from '../../data/packageCatalog';
import { computePackageFinancials, toDateKey } from '../../lib/billingEngine';
import {
  adminRecordPaymentEntry,
  adminUpdatePaymentRecord,
  adminUpdateStudentAccount,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/55"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tactile-panel w-full sm:w-[560px] max-h-[90dvh] sm:max-h-[85vh] !rounded-t-2xl !rounded-b-none sm:!rounded-2xl overflow-hidden flex flex-col"
      >
        <div className="px-5 sm:px-6 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)] truncate">{title}</h3>
            {subtitle && (
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="tactile-btn-secondary w-9 h-9 shrink-0"
          >
            <XIcon size={16} />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">{children}</div>

        {footer && (
          <div className="px-5 sm:px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-4 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ManualPaymentModal({ isOpen, student, onClose, onSaved, showToast }) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState(PAYMENT_CHANNELS[0].name);
  const [paidDateKey, setPaidDateKey] = useState(toDateKey());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const calc = useMemo(
    () =>
      student
        ? computePackageFinancials(
            student.user.activePackage || {},
            student.payments || [],
            student.user.vouchers || []
          )
        : null,
    [student]
  );

  useEffect(() => {
    if (!isOpen || !student || !calc) return;
    setAmount(calc.remainingBalance > 0 ? String(calc.remainingBalance) : '');
    setMethod(PAYMENT_CHANNELS[0].name);
    setPaidDateKey(toDateKey());
    setNote('');
  }, [isOpen, student]);

  const numericAmount = Math.max(0, Math.round(Number(amount) || 0));
  const nextRemaining = Math.max(0, (calc?.remainingBalance || 0) - numericAmount);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || saving || numericAmount <= 0) {
      showToast('Masukkan nominal pembayaran lebih dari Rp 0.', 'info');
      return;
    }
    setSaving(true);
    try {
      const res = await adminRecordPaymentEntry(student, {
        amount: numericAmount,
        method,
        paidDateKey,
        note,
      });
      showToast(
        `Pembayaran ${formatIDR(numericAmount)} dicatat. E-Kuitansi ${res.payment.receiptNo} diterbitkan.`,
        'success'
      );
      onSaved();
      onClose();
    } catch (err) {
      showToast(err?.message || 'Gagal mencatat pembayaran.', 'info');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Pembayaran & Terbitkan E-Kuitansi"
      subtitle={
        student && calc
          ? `${student.user.name} • E-Invoice ${calc.invoiceNo}`
          : ''
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving || numericAmount <= 0}
            className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
          >
            <CreditCardIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Catat & Terbitkan E-Kuitansi'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {calc && (
          <div className="tactile-well p-3.5 space-y-1.5 text-[12.5px]">
            <div className="flex justify-between text-[var(--text-secondary)]">
              <span>Grand Total Kewajiban ({calc.tierName} {calc.durationMonths} Bln)</span>
              <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
                {formatIDR(calc.grandTotalAmount)}
              </span>
            </div>
            <div className="flex justify-between text-[var(--status-success)]">
              <span>Sudah Dibayar</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatIDR(calc.paidAmountTotal)}
              </span>
            </div>
            <div className="flex justify-between font-semibold pt-1.5 border-t border-[var(--border-hairline)]">
              <span>Sisa Kewajiban Saat Ini</span>
              <span className="font-mono text-[var(--status-warning)] tabular-nums">
                {formatIDR(calc.remainingBalance)}
              </span>
            </div>
          </div>
        )}

        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Nominal Diterima (Rp)
          </label>
          <input
            type="number"
            min="1"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Contoh: 200000"
            className="tactile-input h-11 px-3.5 text-[15px] font-mono font-semibold text-[var(--accent)] tabular-nums"
          />
          {calc && (
            <p className="text-[11.5px] text-[var(--text-secondary)] mt-1.5 font-mono tabular-nums">
              Sisa setelah input ini:{' '}
              <strong
                className={
                  nextRemaining === 0
                    ? 'text-[var(--status-success)]'
                    : 'text-[var(--status-warning)]'
                }
              >
                {formatIDR(nextRemaining)} {nextRemaining === 0 ? '(LUNAS)' : ''}
              </strong>
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Metode Pembayaran
            </label>
            <CustomSelect
              value={method}
              onChange={setMethod}
              options={[
                ...PAYMENT_CHANNELS.map((c) => ({ value: c.name, label: c.name })),
                { value: 'Tunai / Cash', label: 'Tunai / Cash' },
              ]}
              ariaLabel="Metode Pembayaran"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Tanggal Bayar
            </label>
            <input
              type="date"
              value={paidDateKey}
              onChange={(e) => setPaidDateKey(e.target.value)}
              className="tactile-input h-10 px-3 text-[13px] font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Catatan E-Kuitansi
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Pembayaran termin ke-1 via BCA"
            className="tactile-input h-10 px-3.5 text-[13px]"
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
  const [method, setMethod] = useState(PAYMENT_CHANNELS[0].name);
  const [paidAtKey, setPaidAtKey] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !payment) return;
    setAmount(String(payment.amount ?? 0));
    setMethod(payment.method || PAYMENT_CHANNELS[0].name);
    setPaidAtKey(payment.paidAtKey || '');
    setNote(payment.note || '');
  }, [isOpen, payment]);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!student || !payment || saving) return;
    setSaving(true);
    try {
      await adminUpdatePaymentRecord(student, payment, {
        amount,
        method,
        paidAtKey,
        note,
      });
      showToast(
        `Transaksi ${payment.receiptNo || payment.invoiceNo} diperbarui & sisa tagihan direkalkulasi.`,
        'success'
      );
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
      subtitle={
        payment ? `${payment.receiptNo || payment.invoiceNo} • ${student?.user?.name}` : ''
      }
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
          >
            <CheckIcon size={15} />
            <span>{saving ? 'Menyimpan...' : 'Simpan & Rekalkulasi'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nominal Dibayar (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="tactile-input h-10 px-3.5 text-[13.5px] font-mono font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Metode
            </label>
            <CustomSelect
              value={method}
              onChange={setMethod}
              options={[
                ...PAYMENT_CHANNELS.map((c) => ({ value: c.name, label: c.name })),
                { value: 'Tunai / Cash', label: 'Tunai / Cash' },
              ]}
              ariaLabel="Metode Pembayaran"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Tanggal Pembayaran
            </label>
            <input
              type="date"
              value={paidAtKey}
              onChange={(e) => setPaidAtKey(e.target.value)}
              className="tactile-input h-10 px-3.5 text-[13px] font-mono"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Catatan
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="tactile-input h-10 px-3.5 text-[13px]"
          />
        </div>
        <p className="text-[11.5px] text-[var(--text-muted)]">
          Sisa kewajiban E-Invoice siswa otomatis dihitung ulang setelah perubahan disimpan.
        </p>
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
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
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
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nama Siswa
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              No. HP Siswa
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nama Wali Murid
            </label>
            <input
              type="text"
              value={form.guardianName}
              onChange={(e) => handleChange('guardianName', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              No. HP Wali Murid
            </label>
            <input
              type="tel"
              value={form.guardianPhone}
              onChange={(e) => handleChange('guardianPhone', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Level
            </label>
            <input
              type="text"
              value={form.level}
              onChange={(e) => handleChange('level', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Keterangan Program
            </label>
            <input
              type="text"
              value={form.levelTitle}
              onChange={(e) => handleChange('levelTitle', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nama Mentor
            </label>
            <input
              type="text"
              value={form.teacherName}
              onChange={(e) => handleChange('teacherName', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Lokasi Belajar
            </label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
        </div>
      </form>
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
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className="tactile-btn-danger h-10 px-5 text-[13px] whitespace-nowrap"
          >
            <Trash2 size={15} strokeWidth={1.6} />
            <span>{loading ? 'Menghapus...' : confirmLabel}</span>
          </button>
        </>
      }
    >
      <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">{message}</p>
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
    durationMonths: '3',
    discountType: 'none',
    discountValue: '0',
    taxPercent: '0',
    dueDateKey: '',
    paidAmount: '0',
    method: 'Transfer Bank BCA',
  });
  const [saving, setSaving] = useState(false);

  const handleChange = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const previewCalc = useMemo(
    () =>
      computePackageFinancials(
        {
          tierCode: form.tierCode,
          durationCode: form.durationCode,
          durationMonths: Number(form.durationMonths) || 1,
          discountType: form.discountType,
          discountValue: Number(form.discountValue) || 0,
          taxPercent: Number(form.taxPercent) || 0,
        },
        Number(form.paidAmount) > 0 ? [{ amount: Number(form.paidAmount) }] : [],
        []
      ),
    [form]
  );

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
      subtitle="Buat akun login, paket awal & E-Invoice terpusat langsung ke Firebase"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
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
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nama Siswa
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Nama lengkap siswa"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              No. HP Login Siswa
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Kata Sandi Awal
            </label>
            <input
              type="text"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Min. 6 karakter"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Level Awal
            </label>
            <input
              type="text"
              value={form.level}
              onChange={(e) => handleChange('level', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Nama Wali Murid
            </label>
            <input
              type="text"
              value={form.guardianName}
              onChange={(e) => handleChange('guardianName', e.target.value)}
              placeholder="Contoh: Ibu Dewi"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              No. HP Wali
            </label>
            <input
              type="tel"
              value={form.guardianPhone}
              onChange={(e) => handleChange('guardianPhone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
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
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Durasi Kurikulum
            </label>
            <CustomSelect
              value={form.durationCode}
              onChange={(val) => {
                const d = DURATION_PACKAGES[val];
                setForm((p) => ({
                  ...p,
                  durationCode: val,
                  durationMonths: String(d?.months || 1),
                }));
              }}
              options={durationOptions}
              ariaLabel="Durasi Kurikulum"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Diskon (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={form.discountType === 'percent' ? form.discountValue : '0'}
              onChange={(e) => {
                const val = Number(e.target.value) || 0;
                setForm((p) => ({
                  ...p,
                  discountType: val > 0 ? 'percent' : 'none',
                  discountValue: String(val),
                }));
              }}
              className="tactile-input h-10 px-3 text-[13px] font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Pajak (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={form.taxPercent}
              onChange={(e) => handleChange('taxPercent', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px] font-mono tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Pembayaran Awal (Rp)
            </label>
            <input
              type="number"
              min="0"
              value={form.paidAmount}
              onChange={(e) => handleChange('paidAmount', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px] font-mono font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Jatuh Tempo Tagihan
            </label>
            <input
              type="date"
              value={form.dueDateKey}
              onChange={(e) => handleChange('dueDateKey', e.target.value)}
              className="tactile-input h-10 px-3 text-[13px] font-mono"
            />
          </div>
        </div>

        <div className="tactile-well p-3.5 text-[12px] space-y-1">
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>Subtotal Investasi</span>
            <span className="font-mono font-semibold text-[var(--text-primary)] tabular-nums">
              {formatIDR(previewCalc.subtotalAmount)}
            </span>
          </div>
          <div className="flex justify-between font-semibold text-[var(--text-primary)]">
            <span>Grand Total Kewajiban</span>
            <span className="font-mono text-[var(--accent)] tabular-nums">
              {formatIDR(previewCalc.grandTotalAmount)}
            </span>
          </div>
          <div className="flex justify-between text-[var(--status-warning)] font-semibold">
            <span>Sisa Tagihan Awal</span>
            <span className="font-mono tabular-nums">{formatIDR(previewCalc.remainingBalance)}</span>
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
            className="tactile-btn-secondary h-10 px-4 text-[13px] whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
          >
            <ClipboardPlus size={15} strokeWidth={1.6} />
            <span>{saving ? 'Menyimpan...' : 'Kirim Tugas'}</span>
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Judul Tugas
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Latihan 5 Kalimat Demonstratives"
            className="tactile-input h-10 px-3.5 text-[13px]"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Modul Terkait
            </label>
            <input
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className="tactile-input h-10 px-3.5 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Batas Pengumpulan
            </label>
            <input
              type="text"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="tactile-input h-10 px-3.5 text-[13px]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Instruksi Pengerjaan
          </label>
          <textarea
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Tulis panduan singkat untuk siswa..."
            className="tactile-input px-3.5 py-2.5 text-[13px] resize-none"
          />
        </div>
      </form>
    </DesktopModalShell>
  );
}
