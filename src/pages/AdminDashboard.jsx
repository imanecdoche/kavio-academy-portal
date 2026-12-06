import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  CalendarClock,
  BookOpen,
  RefreshCw,
  Search,
  UserPlus,
  Check,
  X,
  LogOut,
  ExternalLink,
  ClipboardPlus,
  CheckCircle2,
  Lock,
  Mail,
} from 'lucide-react';
import logoWhite from '../assets/kavio_academy_logo_white.png';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import { useApp } from '../context/AppContext';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  formatIDR,
} from '../data/packageCatalog';
import { getTodayDateKey, countCompletedSessions } from '../lib/scheduleUtils';
import { isImageAttachment, openAttachmentInNewTab } from '../lib/mediaUtils';
import {
  fetchAllStudentRecords,
  adminVerifyPayment,
  adminResolveReschedule,
  adminToggleScheduleComplete,
  adminUpdateModuleProgress,
  adminGradeTask,
} from '../lib/adminService';
import {
  ManualPaymentModal,
  CreateStudentModal,
  CreateTaskModal,
} from '../components/admin/AdminModals';

function statusPill(status) {
  if (status === 'lunas' || status === 'selesai' || status === 'dinilai') {
    return 'bg-[#ECFDF5] text-[#047857]';
  }
  if (status === 'dp_terbayar' || status === 'menunggu_konfirmasi') {
    return 'bg-amber-50 text-amber-800';
  }
  if (status === 'menunggu_verifikasi' || status === 'dikirim' || status === 'berlangsung') {
    return 'bg-blue-50 text-[#1D4ED8]';
  }
  return 'bg-slate-100 text-slate-700';
}

function billingLabel(status) {
  if (status === 'lunas') return 'Lunas';
  if (status === 'dp_terbayar') return 'DP Terbayar';
  if (status === 'menunggu_verifikasi') return 'Menunggu Verifikasi';
  if (status === 'belum_bayar') return 'Belum Bayar';
  return status || '-';
}

function AdminLoginScreen() {
  const { isAuthenticated, isAdmin, user, login, logout, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    if (!email.trim() || !password) {
      showToast('Masukkan email Admin dan kata sandi.', 'info');
      return;
    }
    setSubmitting(true);
    await login('admin', { identifier: email.trim(), password });
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex items-center justify-center p-8">
      <div className="w-full max-w-md bg-white rounded-3xl p-8 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.12)] space-y-6">
        <div className="flex flex-col items-center text-center">
          <img src={logoNavy} alt="KAVIO Academy" className="h-11 w-auto object-contain mb-3" />
          <h1 className="text-[20px] font-extrabold text-[#0F172A]">KAVIO Desktop Admin</h1>
          <p className="text-[13px] text-[#64748B] mt-1">
            Panel operasional siswa, paket belajar, pembayaran & jadwal
          </p>
        </div>

        {isAuthenticated && !isAdmin && (
          <div className="rounded-2xl bg-amber-50 p-4 text-[12.5px] text-amber-900 space-y-2.5">
            <p className="font-semibold">
              Anda sedang masuk sebagai akun Portal ({user.name}). Keluar terlebih dahulu untuk masuk sebagai Admin.
            </p>
            <button
              type="button"
              onClick={logout}
              className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[12.5px] transition cursor-pointer"
            >
              Keluar dari Akun Saat Ini
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-[12px] font-bold text-[#0F172A] mb-1.5">
              Email Admin
            </label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kavio.id"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13.5px] focus:outline-none focus:bg-white focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[12px] font-bold text-[#0F172A] mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi admin"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[13.5px] focus:outline-none focus:bg-white focus:border-[#0F294A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#0F294A] hover:bg-[#0F172A] text-white text-[13.5px] font-bold transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Memverifikasi...' : 'Masuk ke Admin Console'}
          </button>
        </form>

        <div className="text-center pt-2 border-t border-slate-100">
          <Link to="/" className="text-[12.5px] font-semibold text-[#2563EB] hover:underline">
            Kembali ke Portal Siswa & Wali
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const { isAuthenticated, isAdmin, firebaseUser, logout, showToast } = useApp();

  const [tab, setTab] = useState('overview'); // 'overview' | 'students' | 'payments' | 'schedules' | 'academics'
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('semua');
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  // Modals
  const [paymentModalStudent, setPaymentModalStudent] = useState(null);
  const [createStudentOpen, setCreateStudentOpen] = useState(false);
  const [taskModalStudent, setTaskModalStudent] = useState(null);
  const [lightboxMedia, setLightboxMedia] = useState(null);

  // Inline editing drafts
  const [gradeDrafts, setGradeDrafts] = useState({});
  const [moduleDrafts, setModuleDrafts] = useState({});

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const list = await fetchAllStudentRecords();
      setStudents(list);
      setSelectedStudentId((prev) => prev || list[0]?.studentId || null);
    } catch (err) {
      console.error('Admin load error:', err);
      showToast('Gagal memuat data Firestore: ' + (err?.message || 'Error'), 'info');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, showToast]);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      loadData();
    }
  }, [isAuthenticated, isAdmin, loadData]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.user.name.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        (s.user.guardianName || '').toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const allPayments = useMemo(() => {
    const rows = [];
    for (const s of students) {
      for (const p of s.payments) {
        rows.push({ student: s, payment: p });
      }
    }
    return rows.sort((a, b) => (b.payment.createdAtMs || 0) - (a.payment.createdAtMs || 0));
  }, [students]);

  const pendingPayments = useMemo(
    () => allPayments.filter((r) => r.payment.status === 'menunggu_verifikasi'),
    [allPayments]
  );

  const pendingReschedules = useMemo(() => {
    const rows = [];
    for (const s of students) {
      for (const sch of s.schedules) {
        if (sch.status === 'menunggu_konfirmasi') {
          rows.push({ student: s, schedule: sch });
        }
      }
    }
    return rows;
  }, [students]);

  const ungradedTasks = useMemo(() => {
    const rows = [];
    for (const s of students) {
      for (const t of s.tasks) {
        if (t.status === 'dikirim') {
          rows.push({ student: s, task: t });
        }
      }
    }
    return rows;
  }, [students]);

  const activeStudent = useMemo(
    () => students.find((s) => s.studentId === selectedStudentId) || students[0] || null,
    [students, selectedStudentId]
  );

  if (!isAuthenticated || !isAdmin) {
    return <AdminLoginScreen />;
  }

  const handleVerifyPayment = async (student, payment, status) => {
    try {
      await adminVerifyPayment(student, payment, status);
      showToast(`Pembayaran ${payment.invoiceNo} diverifikasi (${billingLabel(status)}).`, 'success');
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal memverifikasi pembayaran.', 'info');
    }
  };

  const handleResolveReschedule = async (student, schedule, decision) => {
    try {
      await adminResolveReschedule(student, schedule, decision);
      showToast(
        decision === 'approve'
          ? `Reschedule ${schedule.title} disetujui.`
          : `Pengajuan reschedule ${schedule.title} ditolak.`,
        'success'
      );
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal memproses reschedule.', 'info');
    }
  };

  const handleToggleSchedule = async (student, schedule) => {
    try {
      await adminToggleScheduleComplete(student, schedule);
      showToast(`Status sesi ${schedule.title} diperbarui.`, 'success');
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal mengubah status jadwal.', 'info');
    }
  };

  const handleSaveModule = async (student, mod) => {
    const draft = moduleDrafts[mod.id] || {
      status: mod.status,
      progress: mod.progress,
    };
    try {
      await adminUpdateModuleProgress(student, mod, draft);
      showToast(`${mod.title} disimpan.`, 'success');
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan modul.', 'info');
    }
  };

  const handleSaveGrade = async (student, task) => {
    const draft = gradeDrafts[task.id] || {
      score: task.score ?? 90,
      feedback: task.feedback ?? '',
    };
    try {
      await adminGradeTask(student, task, draft);
      showToast(`Nilai untuk "${task.title}" disimpan.`, 'success');
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal menyimpan nilai.', 'info');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'students', label: 'Siswa & Paket', icon: Users },
    {
      id: 'payments',
      label: 'Pembayaran',
      icon: CreditCard,
      badge: pendingPayments.length,
    },
    {
      id: 'schedules',
      label: 'Jadwal & Reschedule',
      icon: CalendarClock,
      badge: pendingReschedules.length,
    },
    {
      id: 'academics',
      label: 'Modul & Tugas',
      icon: BookOpen,
      badge: ungradedTasks.length,
    },
  ];

  const displayedPayments = allPayments.filter(({ payment, student }) => {
    const matchesSearch =
      !searchQuery.trim() ||
      payment.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.user.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = paymentFilter === 'semua' || payment.status === paymentFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen w-full flex bg-[#F8FAFC] text-[#0F172A]">
      {/* Fixed Desktop Sidebar */}
      <aside className="w-64 bg-[#0F294A] text-white flex flex-col shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-white/10">
          <img src={logoWhite} alt="KAVIO Academy" className="h-9 w-auto object-contain" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300 mt-3">
            Desktop Admin Console
          </p>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-white text-[#0F294A] shadow-sm'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                      active ? 'bg-[#2563EB] text-white' : 'bg-[#2563EB] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-[11px] text-slate-400">Masuk sebagai</p>
            <p className="text-[12.5px] font-bold truncate">{firebaseUser?.email}</p>
          </div>
          <Link
            to="/"
            className="w-full px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-[12.5px] font-semibold flex items-center justify-between transition"
          >
            <span>Portal Siswa</span>
            <ExternalLink size={14} />
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full px-3 py-2 rounded-xl text-red-200 hover:bg-red-500/20 text-[12.5px] font-semibold flex items-center gap-2 transition cursor-pointer"
          >
            <LogOut size={14} />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Desktop Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Desktop Header */}
        <header className="h-16 bg-white px-8 flex items-center justify-between gap-4 sticky top-0 z-20 shadow-[0_1px_0_rgba(15,23,42,0.06)]">
          <div>
            <h1 className="text-[18px] font-extrabold text-[#0F172A]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative w-72">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama siswa atau No. Invoice..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-slate-100 text-[13px] text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <button
              type="button"
              onClick={loadData}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F294A] text-[12.5px] font-bold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateStudentOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12.5px] font-bold flex items-center gap-1.5 shadow-[0_3px_0_0_#1E40AF] active:translate-y-[1px] transition-all whitespace-nowrap cursor-pointer"
            >
              <UserPlus size={15} />
              <span>Tambah Siswa</span>
            </button>
          </div>
        </header>

        <main className="p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Grid */}
              <div className="grid grid-cols-4 gap-5">
                <div className="rounded-3xl bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)]">
                  <p className="text-[12px] font-semibold text-[#64748B]">Siswa Aktif</p>
                  <p className="text-[28px] font-extrabold text-[#0F294A] mt-1">{students.length}</p>
                  <p className="text-[11.5px] text-[#475569] mt-1">Tersinkron ke Firebase kavioapp</p>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)]">
                  <p className="text-[12px] font-semibold text-[#64748B]">Verifikasi Bayar</p>
                  <p className="text-[28px] font-extrabold text-[#2563EB] mt-1">
                    {pendingPayments.length}
                  </p>
                  <p className="text-[11.5px] text-[#475569] mt-1">Konfirmasi transfer masuk</p>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)]">
                  <p className="text-[12px] font-semibold text-[#64748B]">Antrean Reschedule</p>
                  <p className="text-[28px] font-extrabold text-amber-600 mt-1">
                    {pendingReschedules.length}
                  </p>
                  <p className="text-[11.5px] text-[#475569] mt-1">Perlu persetujuan jadwal</p>
                </div>
                <div className="rounded-3xl bg-white p-5 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)]">
                  <p className="text-[12px] font-semibold text-[#64748B]">Tugas Dikirim</p>
                  <p className="text-[28px] font-extrabold text-[#10B981] mt-1">
                    {ungradedTasks.length}
                  </p>
                  <p className="text-[11.5px] text-[#475569] mt-1">Menunggu penilaian mentor</p>
                </div>
              </div>

              {/* Queues Split */}
              <div className="grid grid-cols-2 gap-6">
                <section className="rounded-3xl bg-white p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[#0F172A]">
                      Antrean Verifikasi Pembayaran
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="text-[12px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  {pendingPayments.length === 0 ? (
                    <p className="text-[13px] text-[#64748B] py-6 text-center bg-slate-50 rounded-2xl">
                      Tidak ada pembayaran yang menunggu verifikasi.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingPayments.map(({ student, payment }) => (
                        <div
                          key={payment.id}
                          className="p-4 rounded-2xl bg-slate-50 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-bold text-[#0F172A]">
                              {student.user.name} • {formatIDR(payment.amount)}
                            </p>
                            <p className="text-[12px] text-[#64748B]">
                              {payment.invoiceNo} • Paket {payment.packageTier} ({payment.method})
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleVerifyPayment(
                                  student,
                                  payment,
                                  payment.remainingBalance > 0 ? 'dp_terbayar' : 'lunas'
                                )
                              }
                              className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer"
                            >
                              <Check size={14} />
                              <span>Verifikasi</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-3xl bg-white p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[16px] font-bold text-[#0F172A]">
                      Permintaan Reschedule Sesi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('schedules')}
                      className="text-[12px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Kelola Jadwal
                    </button>
                  </div>

                  {pendingReschedules.length === 0 ? (
                    <p className="text-[13px] text-[#64748B] py-6 text-center bg-slate-50 rounded-2xl">
                      Tidak ada pengajuan reschedule saat ini.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pendingReschedules.map(({ student, schedule }) => (
                        <div
                          key={`${student.studentId}-${schedule.id}`}
                          className="p-4 rounded-2xl bg-slate-50 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-bold text-[#0F172A]">
                              {student.user.name} — {schedule.title}
                            </p>
                            <p className="text-[12px] text-[#475569]">
                              Minta pindah ke{' '}
                              <strong>
                                {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                              </strong>
                            </p>
                            {schedule.rescheduleInfo?.reason && (
                              <p className="text-[11.5px] text-[#64748B] mt-0.5">
                                Alasan: {schedule.rescheduleInfo.reason}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                              className="px-3 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold cursor-pointer"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                              className="px-3 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-[#0F172A] text-[12px] font-bold cursor-pointer"
                            >
                              Tolak
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {/* TAB 2: STUDENTS & PACKAGES */}
          {tab === 'students' && (
            <div className="rounded-3xl bg-white shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-[11.5px] font-bold uppercase tracking-wider text-[#64748B] border-b border-slate-100">
                    <th className="py-3.5 px-6">Siswa & ID</th>
                    <th className="py-3.5 px-4">Wali Murid</th>
                    <th className="py-3.5 px-4">Paket Aktif</th>
                    <th className="py-3.5 px-4">Progres Sesi</th>
                    <th className="py-3.5 px-4">Status Tagihan</th>
                    <th className="py-3.5 px-6 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  {filteredStudents.map((s) => {
                    const pkg = s.user.activePackage;
                    const tier = PACKAGE_TIERS[pkg?.tierCode] || PACKAGE_TIERS.GROW;
                    const dur = DURATION_PACKAGES[pkg?.durationCode] || DURATION_PACKAGES.FOUNDATION;
                    const dpLeft = s.payments
                      .filter((p) => p.status === 'dp_terbayar')
                      .reduce((sum, p) => sum + (Number(p.remainingBalance) || 0), 0);

                    return (
                      <tr key={s.studentId} className="hover:bg-slate-50/80 transition">
                        <td className="py-4 px-6">
                          <p className="font-bold text-[#0F172A]">{s.user.name}</p>
                          <p className="text-[11.5px] text-[#64748B]">
                            {s.studentId} • {s.user.phone}
                          </p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-semibold text-[#0F172A]">{s.user.guardianName}</p>
                          <p className="text-[11.5px] text-[#64748B]">{s.user.guardianPhone}</p>
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-bold text-[#0F294A]">
                            Paket {tier.name} • {dur.shortName}
                          </p>
                          <p className="text-[11.5px] text-[#64748B]">
                            {formatIDR(pkg?.pricePerMonth || tier.pricePerMonth)}/bln ({pkg?.sessionsPerMonth || tier.sessionsPerMonth} sesi/bln)
                          </p>
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#0F172A]">
                          {pkg
                            ? `${
                                s.schedules.length > 0
                                  ? countCompletedSessions(s.schedules)
                                  : pkg.completedSessions
                              } / ${pkg.totalSessions} Sesi`
                            : '-'}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusPill(
                              pkg?.billingStatus
                            )}`}
                          >
                            {billingLabel(pkg?.billingStatus)}
                          </span>
                          {dpLeft > 0 && (
                            <p className="text-[11px] font-semibold text-amber-700 mt-1">
                              Sisa: {formatIDR(dpLeft)}
                            </p>
                          )}
                        </td>
                        <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setPaymentModalStudent(s)}
                            className="px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-bold cursor-pointer"
                          >
                            Bayar / Ubah Paket
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudentId(s.studentId);
                              setTab('academics');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0F172A] text-[12px] font-bold cursor-pointer"
                          >
                            Akademik
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: PAYMENTS LEDGER */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {[
                    { id: 'semua', label: 'Semua Transaksi' },
                    { id: 'menunggu_verifikasi', label: `Menunggu Verifikasi (${pendingPayments.length})` },
                    { id: 'dp_terbayar', label: 'DP / Parsial' },
                    { id: 'lunas', label: 'Lunas' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPaymentFilter(f.id)}
                      className={`px-3.5 py-2 rounded-xl text-[12.5px] font-bold transition cursor-pointer ${
                        paymentFilter === f.id
                          ? 'bg-[#0F294A] text-white'
                          : 'bg-white text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-white shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[11.5px] font-bold uppercase tracking-wider text-[#64748B] border-b border-slate-100">
                      <th className="py-3.5 px-6">Invoice & Tanggal</th>
                      <th className="py-3.5 px-4">Siswa</th>
                      <th className="py-3.5 px-4">Paket & Aksi</th>
                      <th className="py-3.5 px-4">Nominal</th>
                      <th className="py-3.5 px-4">Sisa Tagihan</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-6 text-right">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {displayedPayments.map(({ student, payment }) => (
                      <tr key={`${student.studentId}-${payment.id}`} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6">
                          <p className="font-mono font-bold text-[#0F172A] text-[12.5px]">
                            {payment.invoiceNo}
                          </p>
                          <p className="text-[11.5px] text-[#64748B]">
                            {payment.paidAtLabel} • {payment.method}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#0F172A]">
                          {student.user.name}
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-bold text-[#0F294A]">
                            {payment.packageTier} • {payment.durationMonths} Bulan
                          </p>
                          <p className="text-[11.5px] text-[#64748B] capitalize">
                            {String(payment.actionType || '').replace('_', ' ')}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-extrabold text-[#0F172A]">
                          {formatIDR(payment.amount)}
                        </td>
                        <td className="py-4 px-4 font-semibold text-amber-700">
                          {payment.remainingBalance > 0 ? formatIDR(payment.remainingBalance) : '-'}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${statusPill(
                              payment.status
                            )}`}
                          >
                            {billingLabel(payment.status)}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                          {payment.status === 'menunggu_verifikasi' && (
                            <button
                              type="button"
                              onClick={() =>
                                handleVerifyPayment(
                                  student,
                                  payment,
                                  payment.remainingBalance > 0 ? 'dp_terbayar' : 'lunas'
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold cursor-pointer"
                            >
                              Verifikasi
                            </button>
                          )}
                          {payment.status === 'dp_terbayar' && payment.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => setPaymentModalStudent(student)}
                              className="px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-bold cursor-pointer"
                            >
                              Catat Pelunasan
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SCHEDULES & RESCHEDULES */}
          {tab === 'schedules' && (
            <div className="space-y-6">
              {pendingReschedules.length > 0 && (
                <section className="rounded-3xl bg-amber-50 p-6 space-y-3">
                  <h2 className="text-[15px] font-extrabold text-amber-950">
                    Antrean Reschedule ({pendingReschedules.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    {pendingReschedules.map(({ student, schedule }) => (
                      <div
                        key={`q-${student.studentId}-${schedule.id}`}
                        className="rounded-2xl bg-white p-4 shadow-xs flex items-center justify-between gap-4"
                      >
                        <div>
                          <p className="text-[13.5px] font-bold text-[#0F172A]">
                            {student.user.name} • {schedule.title}
                          </p>
                          <p className="text-[12px] text-[#475569] mt-0.5">
                            Semula: {schedule.dateLabel} ({schedule.shortTime}) →{' '}
                            <strong>
                              {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                            </strong>
                          </p>
                          {schedule.rescheduleInfo?.reason && (
                            <p className="text-[11.5px] text-[#64748B] mt-0.5">
                              Alasan: {schedule.rescheduleInfo.reason}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                            className="w-9 h-9 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center cursor-pointer"
                            title="Setujui"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                            className="w-9 h-9 rounded-xl bg-slate-200 hover:bg-slate-300 text-[#0F172A] flex items-center justify-center cursor-pointer"
                            title="Tolak"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-bold text-[#475569]">Pilih Siswa:</span>
                  <select
                    value={activeStudent?.studentId || ''}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-[13px] font-bold text-[#0F172A]"
                  >
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.user.name} ({s.studentId})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {activeStudent && (
                <div className="rounded-3xl bg-white shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[11.5px] font-bold uppercase tracking-wider text-[#64748B] border-b border-slate-100">
                        <th className="py-3.5 px-6">Tanggal & Jam</th>
                        <th className="py-3.5 px-4">Materi Sesi</th>
                        <th className="py-3.5 px-4">Mentor & Lokasi</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-6 text-right">Kontrol Kehadiran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {activeStudent.schedules.map((sch) => {
                        const isOverdueUnmarked =
                          sch.status === 'terjadwal' &&
                          String(sch.dateKey || '') < getTodayDateKey();
                        return (
                          <tr key={sch.id} className="hover:bg-slate-50/70">
                            <td className="py-3.5 px-6">
                              <p className="font-bold text-[#0F172A]">{sch.dateLabel}</p>
                              <p className="text-[11.5px] text-[#64748B]">{sch.time}</p>
                              {isOverdueUnmarked && (
                                <p className="text-[11px] font-semibold text-amber-700 mt-0.5">
                                  Lewat tanggal • Belum ditandai selesai
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-bold text-[#0F294A]">{sch.title}</p>
                              <p className="text-[11.5px] text-[#64748B]">{sch.topic}</p>
                            </td>
                            <td className="py-3.5 px-4 text-[#475569]">
                              {sch.teacher} • {sch.location}
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${statusPill(
                                  sch.status
                                )}`}
                              >
                                {sch.status === 'selesai'
                                  ? 'Selesai'
                                  : sch.status === 'menunggu_konfirmasi'
                                  ? 'Menunggu Konfirmasi'
                                  : 'Terjadwal'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right">
                              <button
                                type="button"
                                onClick={() => handleToggleSchedule(activeStudent, sch)}
                                className={`px-3.5 py-1.5 rounded-xl text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                                  sch.status === 'selesai'
                                    ? 'bg-slate-100 hover:bg-slate-200 text-[#475569]'
                                    : 'bg-[#10B981] hover:bg-[#059669] text-white'
                                }`}
                              >
                                <CheckCircle2 size={14} />
                                <span>
                                  {sch.status === 'selesai' ? 'Batalkan Selesai' : 'Tandai Selesai'}
                                </span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: ACADEMICS (MODULES & TASKS) */}
          {tab === 'academics' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-[13px] font-bold text-[#475569]">Siswa Aktif:</span>
                  <select
                    value={activeStudent?.studentId || ''}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-[13px] font-bold text-[#0F172A]"
                  >
                    {students.map((s) => (
                      <option key={s.studentId} value={s.studentId}>
                        {s.user.name} ({s.studentId})
                      </option>
                    ))}
                  </select>
                </div>

                {activeStudent && (
                  <button
                    type="button"
                    onClick={() => setTaskModalStudent(activeStudent)}
                    className="px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#0F172A] text-white text-[12.5px] font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <ClipboardPlus size={15} />
                    <span>Tambah Tugas untuk {activeStudent.user.name}</span>
                  </button>
                )}
              </div>

              {activeStudent && (
                <div className="grid grid-cols-2 gap-6 items-start">
                  {/* Modules Progress Column */}
                  <section className="rounded-3xl bg-white p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] space-y-4">
                    <h2 className="text-[16px] font-bold text-[#0F172A]">
                      Progres Modul & Roadmap ({activeStudent.modules.length})
                    </h2>
                    <div className="space-y-3 max-h-[640px] overflow-y-auto pr-1">
                      {activeStudent.modules.map((mod) => {
                        const draft = moduleDrafts[mod.id] || {
                          status: mod.status,
                          progress: mod.progress,
                        };
                        return (
                          <div key={mod.id} className="p-4 rounded-2xl bg-slate-50 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-[13.5px] font-bold text-[#0F172A]">{mod.title}</p>
                                <p className="text-[11.5px] text-[#64748B]">{mod.category}</p>
                              </div>
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${statusPill(
                                  mod.status
                                )}`}
                              >
                                {mod.status}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={draft.status}
                                onChange={(e) => {
                                  const nextStatus = e.target.value;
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
                                  }));
                                }}
                                className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[12px] font-semibold"
                              >
                                <option value="selesai">Selesai</option>
                                <option value="berlangsung">Berlangsung</option>
                                <option value="terkunci">Terkunci</option>
                              </select>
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
                                className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[12px] font-bold text-center"
                              />
                              <span className="text-[12px] text-[#64748B]">%</span>
                              <button
                                type="button"
                                onClick={() => handleSaveModule(activeStudent, mod)}
                                className="ml-auto px-3 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12px] font-bold cursor-pointer"
                              >
                                Simpan
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Tasks & Grading Column */}
                  <section className="rounded-3xl bg-white p-6 shadow-[0_6px_24px_-8px_rgba(15,23,42,0.08)] space-y-4">
                    <h2 className="text-[16px] font-bold text-[#0F172A]">
                      Daftar Tugas & Penilaian ({activeStudent.tasks.length})
                    </h2>

                    {activeStudent.tasks.length === 0 ? (
                      <p className="text-[13px] text-[#64748B] py-8 text-center bg-slate-50 rounded-2xl">
                        Belum ada tugas yang diberikan untuk {activeStudent.user.name}. Klik &ldquo;Tambah Tugas&rdquo; di atas untuk memberi tugas.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {activeStudent.tasks.map((task) => {
                          const draft = gradeDrafts[task.id] || {
                            score: task.score ?? 90,
                            feedback: task.feedback ?? '',
                          };
                          return (
                            <div key={task.id} className="p-4 rounded-2xl bg-slate-50 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-[13.5px] font-bold text-[#0F172A]">
                                    {task.title}
                                  </p>
                                  <p className="text-[11.5px] text-[#64748B]">
                                    {task.module} • {task.due}
                                  </p>
                                </div>
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold capitalize ${statusPill(
                                    task.status
                                  )}`}
                                >
                                  {task.status.replace('_', ' ')}
                                </span>
                              </div>

                              {task.submittedAnswer && (
                                <div className="p-3 rounded-xl bg-white text-[12.5px] text-[#334155] space-y-2.5">
                                  <div>
                                    <p className="text-[11px] font-bold text-[#64748B] uppercase">
                                      Jawaban Siswa:
                                    </p>
                                    <p className="mt-1">{task.submittedAnswer}</p>
                                  </div>

                                  {task.attachmentData ? (
                                    isImageAttachment(task) ? (
                                      <div className="space-y-1.5">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setLightboxMedia({
                                              title: task.title,
                                              fileName: task.fileName || 'foto-jawaban.jpg',
                                              dataUrl: task.attachmentData,
                                            })
                                          }
                                          className="block w-full rounded-xl overflow-hidden bg-slate-100 hover:opacity-95 transition cursor-zoom-in"
                                        >
                                          <img
                                            src={task.attachmentData}
                                            alt={task.fileName || 'Foto jawaban siswa'}
                                            className="w-full max-h-60 object-contain mx-auto"
                                          />
                                        </button>
                                        <div className="flex items-center justify-between text-[11.5px] text-[#64748B]">
                                          <span className="truncate">{task.fileName}</span>
                                          <div className="flex items-center gap-3 shrink-0">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                setLightboxMedia({
                                                  title: task.title,
                                                  fileName: task.fileName || 'foto-jawaban.jpg',
                                                  dataUrl: task.attachmentData,
                                                })
                                              }
                                              className="font-bold text-[#2563EB] hover:underline cursor-pointer"
                                            >
                                              Perbesar Foto
                                            </button>
                                            <a
                                              href={task.attachmentData}
                                              download={task.fileName || 'jawaban-siswa.jpg'}
                                              className="font-bold text-[#0F294A] hover:underline"
                                            >
                                              Unduh
                                            </a>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2">
                                        <span className="text-[12px] font-semibold text-[#0F172A] truncate">
                                          {task.fileName || 'Lampiran Dokumen PDF'}
                                        </span>
                                        <div className="flex items-center gap-3 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => openAttachmentInNewTab(task.attachmentData)}
                                            className="text-[12px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                                          >
                                            Buka PDF
                                          </button>
                                          <a
                                            href={task.attachmentData}
                                            download={task.fileName || 'lampiran.pdf'}
                                            className="text-[12px] font-bold text-[#0F294A] hover:underline"
                                          >
                                            Unduh
                                          </a>
                                        </div>
                                      </div>
                                    )
                                  ) : (
                                    task.fileName && (
                                      <p className="text-[11px] text-amber-700 bg-amber-50 px-2.5 py-1.5 rounded-lg">
                                        Media foto tidak tersimpan pada kiriman lama ({task.fileName}). Unggah ulang tugas baru untuk melihat foto di sini.
                                      </p>
                                    )
                                  )}
                                </div>
                              )}

                              <div className="flex items-center gap-2">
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
                                  placeholder="Nilai"
                                  className="w-20 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[12.5px] font-bold text-center"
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
                                  placeholder="Feedback singkat untuk siswa..."
                                  className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[12.5px]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveGrade(activeStudent, task)}
                                  className="px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold cursor-pointer whitespace-nowrap"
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
            </div>
          )}
        </main>
      </div>

      <ManualPaymentModal
        isOpen={Boolean(paymentModalStudent)}
        student={paymentModalStudent}
        onClose={() => setPaymentModalStudent(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <CreateStudentModal
        isOpen={createStudentOpen}
        onClose={() => setCreateStudentOpen(false)}
        onCreated={loadData}
        showToast={showToast}
      />

      <CreateTaskModal
        isOpen={Boolean(taskModalStudent)}
        student={taskModalStudent}
        onClose={() => setTaskModalStudent(null)}
        onCreated={loadData}
        showToast={showToast}
      />

      {lightboxMedia && (
        <div
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <h3 className="text-[16px] font-bold text-[#0F172A] truncate">
                  {lightboxMedia.title}
                </h3>
                <p className="text-[12px] text-[#64748B] truncate">{lightboxMedia.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxMedia.dataUrl}
                  download={lightboxMedia.fileName}
                  className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[12.5px] font-bold"
                >
                  Unduh Foto
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxMedia(null)}
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-[#0F172A] cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-900 flex-1 overflow-auto flex items-center justify-center">
              <img
                src={lightboxMedia.dataUrl}
                alt={lightboxMedia.fileName}
                className="max-w-full max-h-[75vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
