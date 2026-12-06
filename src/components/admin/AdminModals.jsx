import { useState, useEffect } from 'react';
import { ClipboardPlus, UserPlus } from 'lucide-react';
import CustomSelect from '../ui/CustomSelect';
import { CreditCardIcon, XIcon } from '../icons';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  PAYMENT_CHANNELS,
  formatIDR,
} from '../../data/packageCatalog';
import {
  adminRecordManualPayment,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full md:w-[560px] max-h-[85vh] bg-[#F7F6F2] border border-[#E5E1D8] rounded-2xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 bg-[#FFFFFF] border-b border-[#E5E1D8] flex items-center justify-between gap-4 shrink-0">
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

        <div className="p-6 overflow-y-auto flex-1 space-y-4">{children}</div>

        {footer && (
          <div className="px-6 py-4 bg-[#FFFFFF] border-t border-[#E5E1D8] flex justify-end gap-2.5 shrink-0">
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
      title="Catat Pembayaran / Ubah Paket"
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
        <div className="grid grid-cols-2 gap-3">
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
          <div className="grid grid-cols-3 gap-3">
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
        <div className="grid grid-cols-2 gap-3">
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
        <div className="grid grid-cols-2 gap-3">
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
