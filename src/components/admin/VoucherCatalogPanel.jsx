import { useState } from 'react';
import { Ticket, Plus, Pencil, Trash2, Send, Users, Loader2 } from 'lucide-react';
import CustomSelect from '../ui/CustomSelect';
import CurrencyInput from '../ui/CurrencyInput';
import { CheckIcon, XIcon } from '../icons';
import { formatIDR } from '../../data/packageCatalog';
import {
  adminSaveCatalogVoucher,
  adminDeleteCatalogVoucher,
  adminAssignVoucherToStudents,
} from '../../lib/adminService';

function voucherSummary(v) {
  if (v.type === 'discount_percent') return `Potongan ${v.value}%`;
  if (v.type === 'discount_amount') return `Potongan ${formatIDR(v.value)}`;
  if (v.type === 'bonus_sessions') return `Gratis +${v.value} Sesi`;
  return v.benefitLabel || 'Benefit Khusus';
}

const EMPTY_FORM = {
  id: null,
  code: '',
  type: 'discount_percent',
  value: '10',
  benefitLabel: '',
  title: '',
  description: '',
  validUntilKey: '',
  note: '',
};

export default function VoucherCatalogPanel({
  catalog = [],
  students = [],
  onReload,
  showToast,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [assignModalVoucher, setAssignModalVoucher] = useState(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [assigning, setAssigning] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!form.code.trim() || !form.title.trim() || saving) {
      showToast('Kode dan judul voucher wajib diisi.', 'info');
      return;
    }
    setSaving(true);
    try {
      await adminSaveCatalogVoucher({
        ...form,
        value: Number(form.value) || 0,
      });
      showToast(
        form.id
          ? `Master voucher ${form.code.toUpperCase()} diperbarui.`
          : `Master voucher ${form.code.toUpperCase()} dibuat.`,
        'success'
      );
      setForm(EMPTY_FORM);
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan master voucher.', 'info');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v) => {
    try {
      await adminDeleteCatalogVoucher(v.id);
      showToast(`Master voucher ${v.code} dihapus dari katalog.`, 'success');
      if (form.id === v.id) setForm(EMPTY_FORM);
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus voucher.', 'info');
    }
  };

  const openAssignModal = (v) => {
    setAssignModalVoucher(v);
    setSelectedStudentIds([]);
  };

  const toggleStudentSelection = (studentId) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleConfirmAssign = async () => {
    if (!assignModalVoucher || selectedStudentIds.length === 0 || assigning) return;
    setAssigning(true);
    try {
      const targets = students.filter((s) => selectedStudentIds.includes(s.studentId));
      await adminAssignVoucherToStudents(assignModalVoucher, targets);
      showToast(
        `Voucher ${assignModalVoucher.code} berhasil disematkan ke ${targets.length} siswa.`,
        'success'
      );
      setAssignModalVoucher(null);
      setSelectedStudentIds([]);
      await onReload();
    } catch (err) {
      showToast(err?.message || 'Gagal menyematkan voucher.', 'info');
    } finally {
      setAssigning(false);
    }
  };

  const getHolders = (voucher) => {
    const holders = [];
    for (const s of students) {
      const list = Array.isArray(s.user.vouchers) ? s.user.vouchers : [];
      const match = list.find((sv) => sv.catalogId === voucher.id || sv.code === voucher.code);
      if (match) {
        holders.push({
          studentId: s.studentId,
          name: s.user.name,
          status: match.status,
        });
      }
    }
    return holders;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left: Create / Edit Master Voucher */}
      <form onSubmit={handleSubmit} className="xl:col-span-5 tactile-panel p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Ticket size={17} className="text-[var(--accent)]" />
            <h2 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
              {form.id ? 'Edit Master Voucher' : 'Buat Master Voucher Baru'}
            </h2>
          </div>
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY_FORM)}
              className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
            >
              Batal Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Kode Voucher
            </label>
            <input
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="Contoh: KAVIO-DISC10"
              className="tactile-input h-10 px-3 font-mono text-[13px] uppercase"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Jenis Benefit Voucher
            </label>
            <CustomSelect
              value={form.type}
              onChange={(val) => setForm((p) => ({ ...p, type: val }))}
              options={[
                { value: 'discount_percent', label: 'Potongan Persentase (%)' },
                { value: 'discount_amount', label: 'Potongan Rupiah (Rp)' },
                { value: 'bonus_sessions', label: 'Voucher Sesi Gratis (+N)' },
                { value: 'custom_benefit', label: 'Benefit Khusus' },
              ]}
              ariaLabel="Jenis Benefit Voucher"
            />
          </div>
        </div>

        {form.type === 'custom_benefit' ? (
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Label Benefit Khusus
            </label>
            <input
              type="text"
              value={form.benefitLabel}
              onChange={(e) => setForm((p) => ({ ...p, benefitLabel: e.target.value }))}
              placeholder="Contoh: Gratis Buku Modul & Merchandise"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
        ) : (
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              {form.type === 'discount_percent'
                ? 'Besaran Potongan (%)'
                : form.type === 'discount_amount'
                ? 'Besaran Potongan (Rp)'
                : 'Jumlah Sesi Gratis (+ Sesi)'}
            </label>
            {form.type === 'discount_amount' ? (
              <CurrencyInput
                value={form.value}
                onChange={(val) => setForm((p) => ({ ...p, value: val }))}
                placeholder="50.000"
                className="tactile-input h-10 px-3 font-mono text-[14px] font-semibold tabular-nums"
              />
            ) : (
              <input
                type="number"
                min="1"
                max={form.type === 'discount_percent' ? '100' : undefined}
                value={form.value}
                onChange={(e) => setForm((p) => ({ ...p, value: e.target.value }))}
                className="tactile-input h-10 px-3 font-mono text-[14px] font-semibold tabular-nums"
              />
            )}
          </div>
        )}

        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Judul Voucher
          </label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Contoh: Potongan 10% Paket 3 Bulan"
            className="tactile-input h-10 px-3 text-[13px]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
            Deskripsi / Ketentuan
          </label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Contoh: Berlaku untuk pendaftaran atau perpanjangan paket aktif"
            className="tactile-input h-10 px-3 text-[13px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Berlaku Sampai
            </label>
            <input
              type="date"
              value={form.validUntilKey}
              onChange={(e) => setForm((p) => ({ ...p, validUntilKey: e.target.value }))}
              className="tactile-input h-10 px-3 font-mono text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Catatan Tambahan
            </label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Opsional"
              className="tactile-input h-10 px-3 text-[13px]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="tactile-btn-primary w-full h-11 text-[13px] whitespace-nowrap"
        >
          {saving ? (
            <Loader2 size={15} className="animate-spin" />
          ) : form.id ? (
            <CheckIcon size={15} />
          ) : (
            <Plus size={15} />
          )}
          <span>{saving ? 'Menyimpan...' : form.id ? 'Simpan Perubahan' : 'Simpan ke Katalog'}</span>
        </button>
      </form>

      {/* Right: Catalog List & Distribution Overview */}
      <section className="xl:col-span-7 space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
            Master Katalog Voucher ({catalog.length})
          </h2>
          <span className="text-[12px] text-[var(--text-muted)]">
            Buat sekali, sematkan ke siswa mana saja
          </span>
        </div>

        {catalog.length === 0 ? (
          <div className="tactile-card p-8 text-center text-[13px] text-[var(--text-muted)]">
            Belum ada voucher di Master Katalog. Buat voucher pertama di formulir sebelah kiri.
          </div>
        ) : (
          <div className="space-y-3">
            {catalog.map((v) => {
              const holders = getHolders(v);
              return (
                <div
                  key={v.id}
                  className="tactile-card border-l-[3px] !border-l-[var(--accent)] p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[12.5px] font-semibold text-[var(--accent)]">
                          {v.code}
                        </span>
                        <span className="text-[12px] font-semibold text-[var(--status-success)]">
                          • {voucherSummary(v)}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-semibold text-[var(--text-primary)] mt-0.5">
                        {v.title}
                      </h3>
                      {v.description && (
                        <p className="text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                          {v.description}
                        </p>
                      )}
                      {v.validUntilLabel && (
                        <p className="text-[11px] text-[var(--text-muted)] mt-1">
                          Berlaku s.d. {v.validUntilLabel}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Holders strip */}
                  <div className="tactile-well p-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      <Users size={13} />
                      <span>Dimiliki oleh {holders.length} siswa</span>
                    </div>
                    {holders.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">
                        {holders.map((h) => (
                          <span key={h.studentId} className="text-[var(--text-primary)]">
                            {h.name}{' '}
                            <span
                              className={
                                h.status === 'applied'
                                  ? 'text-[var(--status-success)] font-semibold'
                                  : 'text-[var(--text-muted)]'
                              }
                            >
                              ({h.status === 'applied' ? 'Terpakai' : 'Belum Dipakai'})
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openAssignModal(v)}
                      className="tactile-btn-primary h-9 px-3.5 text-[12px] whitespace-nowrap"
                    >
                      <Send size={13} />
                      <span>Sematkan ke Siswa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          id: v.id,
                          code: v.code || '',
                          type: v.type || 'discount_percent',
                          value: String(v.value ?? 0),
                          benefitLabel: v.benefitLabel || '',
                          title: v.title || '',
                          description: v.description || '',
                          validUntilKey: v.validUntilKey || '',
                          note: v.note || '',
                        })
                      }
                      className="tactile-btn-secondary h-9 px-3 text-[12px] whitespace-nowrap"
                    >
                      <Pencil size={13} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(v)}
                      className="tactile-btn-danger h-9 px-3 text-[12px] whitespace-nowrap ml-auto"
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

      {/* Assign to Students Modal */}
      {assignModalVoucher && (
        <div
          onClick={() => setAssignModalVoucher(null)}
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="tactile-panel w-full sm:w-[500px] max-h-[85vh] !rounded-t-2xl !rounded-b-none sm:!rounded-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)] truncate">
                  Sematkan Voucher: {assignModalVoucher.code}
                </h3>
                <p className="text-[12px] text-[var(--text-secondary)] truncate">
                  {assignModalVoucher.title} • {voucherSummary(assignModalVoucher)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalVoucher(null)}
                className="tactile-btn-secondary w-9 h-9 shrink-0"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  Pilih Siswa Penerima ({selectedStudentIds.length} dipilih)
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedStudentIds(
                      selectedStudentIds.length === students.length
                        ? []
                        : students.map((s) => s.studentId)
                    )
                  }
                  className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  {selectedStudentIds.length === students.length ? 'Batalkan Semua' : 'Pilih Semua'}
                </button>
              </div>

              <div className="space-y-2">
                {students.map((s) => {
                  const checked = selectedStudentIds.includes(s.studentId);
                  return (
                    <button
                      key={s.studentId}
                      type="button"
                      onClick={() => toggleStudentSelection(s.studentId)}
                      className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                        checked
                          ? 'bg-[var(--bg-thumb)] border-[var(--accent)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:bg-[var(--ghost-hover)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                          {s.user.name}
                        </p>
                        <p className="text-[11.5px] font-mono text-[var(--text-muted)]">
                          {s.studentId} • Paket {s.user.activePackage?.tierCode || 'GROW'}
                        </p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)]'
                            : 'border-[var(--border-elevated)]'
                        }`}
                      >
                        {checked && <CheckIcon size={13} />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-4 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalVoucher(null)}
                className="tactile-btn-secondary h-10 px-4 text-[13px]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={selectedStudentIds.length === 0 || assigning}
                onClick={handleConfirmAssign}
                className="tactile-btn-primary h-10 px-5 text-[13px] whitespace-nowrap"
              >
                {assigning ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>
                  {assigning
                    ? 'Menyematkan...'
                    : `Sematkan ke ${selectedStudentIds.length} Siswa`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
