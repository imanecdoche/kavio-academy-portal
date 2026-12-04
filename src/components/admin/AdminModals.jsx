import { useState, useEffect } from 'react';
import { X, CreditCard, UserPlus, ClipboardPlus } from 'lucide-react';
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

function DesktopModalShell({ isOpen, onClose, title, subtitle, children }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/45 backdrop-blur-[2px]">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[17px] font-bold text-[#0F172A]">{title}</h3>
            {subtitle && <p className="text-[12.5px] text-[#64748B] mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#64748B] hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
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
        : String((PACKAGE_TIERS[tier]?.pricePerMonth || 200000) * (DURATION_PACKAGES[dur]?.months || 1))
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
    e.preventDefault();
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

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Catat Pembayaran / Ubah Paket"
      subtitle={student ? `${student.user.name} (${student.studentId})` : ''}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Jenis Aksi</label>
            <select
              value={actionType}
              onChange={(e) => {
                const next = e.target.value;
                setActionType(next);
                recalcSuggestedAmount(next, tierCode, durationCode, paymentScheme);
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
            >
              {dpPending && (
                <option value="pelunasan">
                  Pelunasan Sisa DP ({formatIDR(dpPending.remainingBalance)})
                </option>
              )}
              <option value="perpanjang">Perpanjang Paket</option>
              <option value="ganti_paket">Ganti Paket Intensitas</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Metode</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
            >
              {PAYMENT_CHANNELS.map((ch) => (
                <option key={ch.id} value={ch.name}>
                  {ch.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {actionType !== 'pelunasan' && (
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Tier Paket</label>
              <select
                value={tierCode}
                onChange={(e) => {
                  const next = e.target.value;
                  setTierCode(next);
                  recalcSuggestedAmount(actionType, next, durationCode, paymentScheme);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
              >
                {TIERS.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.name} ({formatIDR(t.pricePerMonth)}/bln)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Durasi</label>
              <select
                value={durationCode}
                onChange={(e) => {
                  const next = e.target.value;
                  setDurationCode(next);
                  recalcSuggestedAmount(actionType, tierCode, next, paymentScheme);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
              >
                {DURATIONS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Skema</label>
              <select
                value={paymentScheme}
                onChange={(e) => {
                  const next = e.target.value;
                  setPaymentScheme(next);
                  recalcSuggestedAmount(actionType, tierCode, durationCode, next);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
              >
                <option value="lunas">Lunas 100%</option>
                <option value="dp_30">DP / Termin</option>
              </select>
            </div>
          </div>
        )}

        <div>
          <label className="block text-[12px] font-bold text-[#0F172A] mb-1">
            Nominal Diterima (Rp)
          </label>
          <input
            type="number"
            min="0"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[14px] font-bold text-[#0F294A]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Catatan Admin</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Contoh: Pembayaran termin ke-2 via BCA"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[13px] font-bold text-[#475569] transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold flex items-center gap-2 shadow-[0_4px_0_0_#1E40AF] active:translate-y-[2px] active:shadow-[0_2px_0_0_#1E40AF] transition-all cursor-pointer"
          >
            <CreditCard size={16} />
            <span>{saving ? 'Menyimpan...' : 'Simpan & Perbarui Paket'}</span>
          </button>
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
    e.preventDefault();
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

  return (
    <DesktopModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Tambah Akun Siswa Baru"
      subtitle="Buat kredensial login portal & paket awal langsung ke Firebase kavioapp"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Nama Siswa</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Nama lengkap siswa"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">No. HP Login Siswa</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Kata Sandi Awal</label>
            <input
              type="text"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              placeholder="Min. 6 karakter"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Level Awal</label>
            <input
              type="text"
              value={form.level}
              onChange={(e) => handleChange('level', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Nama Wali Murid</label>
            <input
              type="text"
              value={form.guardianName}
              onChange={(e) => handleChange('guardianName', e.target.value)}
              placeholder="Contoh: Ibu Dewi"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">No. HP Wali</label>
            <input
              type="tel"
              value={form.guardianPhone}
              onChange={(e) => handleChange('guardianPhone', e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Paket Intensitas</label>
            <select
              value={form.tierCode}
              onChange={(e) => handleChange('tierCode', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
            >
              {TIERS.map((t) => (
                <option key={t.code} value={t.code}>
                  {t.name} ({formatIDR(t.pricePerMonth)}/bln)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Durasi Kurikulum</label>
            <select
              value={form.durationCode}
              onChange={(e) => handleChange('durationCode', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-semibold"
            >
              {DURATIONS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.shortName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Pembayaran Awal (Rp)</label>
            <input
              type="number"
              min="0"
              value={form.paidAmount}
              onChange={(e) => handleChange('paidAmount', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px] font-bold"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Lokasi / Tutor</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[13px] font-bold text-[#475569] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#0F172A] text-white text-[13px] font-bold flex items-center gap-2 cursor-pointer"
          >
            <UserPlus size={16} />
            <span>{saving ? 'Mendaftarkan...' : 'Buat Akun Siswa'}</span>
          </button>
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
    e.preventDefault();
    if (!student || saving) return;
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
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Judul Tugas</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Contoh: Latihan 5 Kalimat Demonstratives"
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Modul Terkait</label>
            <input
              type="text"
              required
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Batas Pengumpulan</label>
            <input
              type="text"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
            />
          </div>
        </div>
        <div>
          <label className="block text-[12px] font-bold text-[#0F172A] mb-1">Instruksi Pengerjaan</label>
          <textarea
            rows={3}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Tulis panduan singkat untuk siswa..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13px]"
          />
        </div>
        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-100 text-[13px] font-bold text-[#475569] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13px] font-bold flex items-center gap-2 cursor-pointer"
          >
            <ClipboardPlus size={16} />
            <span>{saving ? 'Menyimpan...' : 'Kirim Tugas'}</span>
          </button>
        </div>
      </form>
    </DesktopModalShell>
  );
}
