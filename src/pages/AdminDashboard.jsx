import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  RefreshCw,
  UserPlus,
  LogOut,
  ExternalLink,
  ClipboardPlus,
  Mail,
  Pencil,
  Trash2,
  Ticket,
  Settings2,
  Menu,
} from 'lucide-react';
import logoWhite from '../assets/kavio_academy_logo_white.png';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import CustomSelect from '../components/ui/CustomSelect';
import {
  LayoutDashboardIcon,
  UsersIcon,
  CreditCardIcon,
  CalendarIcon,
  BookOpenIcon,
  SearchIcon,
  CheckIcon,
  XIcon,
  LockIcon,
  UserIcon,
  BellIcon,
} from '../components/icons';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  formatIDR,
} from '../data/packageCatalog';
import { useApp } from '../context/AppContext';
import { getTodayDateKey, countCompletedSessions } from '../lib/scheduleUtils';
import { isImageAttachment, openAttachmentInNewTab } from '../lib/mediaUtils';
import {
  fetchAllStudentRecords,
  adminVerifyPayment,
  adminDeletePaymentRecord,
  adminDeleteStudentAccount,
  adminResolveReschedule,
  adminToggleScheduleComplete,
  adminUpdateModuleProgress,
  adminGradeTask,
} from '../lib/adminService';
import {
  ManualPaymentModal,
  EditPaymentModal,
  ManagePackageModal,
  EditStudentModal,
  ManageVouchersModal,
  DeleteConfirmModal,
  CreateStudentModal,
  CreateTaskModal,
} from '../components/admin/AdminModals';

function statusTextStyle(status) {
  if (status === 'lunas' || status === 'selesai' || status === 'dinilai' || status === 'aktif') {
    return 'text-[#0F766E]';
  }
  if (status === 'dp_terbayar' || status === 'menunggu_konfirmasi') {
    return 'text-[#B45309]';
  }
  if (status === 'menunggu_verifikasi' || status === 'dikirim' || status === 'berlangsung') {
    return 'text-[#1D4ED8]';
  }
  if (status === 'nonaktif') {
    return 'text-[#B91C1C]';
  }
  return 'text-[#6B7280]';
}

function billingLabel(status) {
  if (status === 'lunas') return 'Lunas';
  if (status === 'dp_terbayar') return 'DP Terbayar';
  if (status === 'menunggu_verifikasi') return 'Menunggu Verifikasi';
  if (status === 'belum_bayar') return 'Belum Bayar';
  return status || '-';
}

function packageStatusLabel(status) {
  if (status === 'aktif') return 'Aktif';
  if (status === 'selesai') return 'Selesai';
  if (status === 'menunggu_konfirmasi') return 'Menunggu';
  if (status === 'nonaktif') return 'Nonaktif';
  return status || 'Aktif';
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
    <div className="min-h-screen w-full bg-[#F7F6F2] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center">
          <img src={logoNavy} alt="KAVIO Academy" className="h-10 w-auto object-contain mb-3" />
          <h1 className="text-[20px] font-semibold text-[#111827]">KAVIO Admin Console</h1>
          <p className="text-[13px] text-[#6B7280] mt-1">
            Panel operasional siswa, paket belajar, pembayaran &amp; jadwal
          </p>
        </div>

        {isAuthenticated && !isAdmin && (
          <div className="rounded-xl bg-[#EFECE6] border border-[#E5E1D8] p-4 text-[12.5px] text-[#111827] space-y-2.5">
            <p className="font-medium leading-relaxed">
              Anda sedang masuk sebagai akun Portal ({user.name}). Keluar terlebih dahulu untuk
              masuk sebagai Admin.
            </p>
            <button
              type="button"
              onClick={logout}
              className="w-full h-9 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white font-semibold text-[12.5px] transition cursor-pointer whitespace-nowrap"
            >
              Keluar dari Akun Saat Ini
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Email Admin
            </label>
            <div className="relative">
              <Mail
                size={15}
                strokeWidth={1.6}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kavio.id"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#EFECE6] border border-[#E5E1D8] text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[12px] font-semibold text-[#4B5563] mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <LockIcon
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi admin"
                className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#EFECE6] border border-[#E5E1D8] text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[13.5px] font-semibold transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {submitting ? 'Memverifikasi...' : 'Masuk ke Admin Console'}
          </button>
        </form>

        <div className="text-center pt-3 border-t border-[#E5E1D8]">
          <Link to="/" className="text-[12.5px] font-semibold text-[#1D4ED8] hover:underline">
            Kembali ke Portal Siswa &amp; Wali
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const {
    isAuthenticated,
    isAdmin,
    firebaseUser,
    logout,
    showToast,
    pushSupported,
    pushEnabled,
    pushBusy,
    enablePushNotifications,
    disablePushNotifications,
    sendTestPushNotification,
  } = useApp();

  const [tab, setTab] = useState('overview');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('semua');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);

  // Modals
  const [packageModalStudent, setPackageModalStudent] = useState(null);
  const [paymentModalStudent, setPaymentModalStudent] = useState(null);
  const [editPaymentTarget, setEditPaymentTarget] = useState(null);
  const [editStudentTarget, setEditStudentTarget] = useState(null);
  const [voucherModalStudent, setVoucherModalStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'student' | 'payment', student, payment }
  const [deleting, setDeleting] = useState(false);
  const [createStudentOpen, setCreateStudentOpen] = useState(false);
  const [taskModalStudent, setTaskModalStudent] = useState(null);
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [studentMenu, setStudentMenu] = useState(null); // { student, x, y }

  const [gradeDrafts, setGradeDrafts] = useState({});
  const [moduleDrafts, setModuleDrafts] = useState({});

  useEffect(() => {
    if (!studentMenu) return;
    const closeMenu = () => setStudentMenu(null);
    const onPointerDown = (e) => {
      if (e.target instanceof Element && e.target.closest('[data-student-action-menu]')) return;
      closeMenu();
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeMenu();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', closeMenu, true);
    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', closeMenu, true);
      window.removeEventListener('resize', closeMenu);
    };
  }, [studentMenu]);

  const openStudentMenuAt = (student, rawX, rawY) => {
    const MENU_W = 232;
    const MENU_H = 292;
    const x = Math.max(12, Math.min(rawX, window.innerWidth - MENU_W - 12));
    const y = Math.max(12, Math.min(rawY, window.innerHeight - MENU_H - 12));
    setStudentMenu({ student, x, y });
  };

  const handleStudentMenuButton = (e, student) => {
    e.stopPropagation();
    if (studentMenu?.student?.studentId === student.studentId) {
      setStudentMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    openStudentMenuAt(student, rect.right - 232, rect.bottom + 6);
  };

  const handleStudentContextMenu = (e, student) => {
    e.preventDefault();
    openStudentMenuAt(student, e.clientX, e.clientY);
  };

  useEffect(() => {
    if (!lightboxMedia) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxMedia(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxMedia]);

  const loadData = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const list = await fetchAllStudentRecords();
      setStudents(list);
      setSelectedStudentId((prev) =>
        list.some((s) => s.studentId === prev) ? prev : list[0]?.studentId || null
      );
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

  const studentSelectOptions = useMemo(
    () =>
      students.map((s) => ({
        value: s.studentId,
        label: `${s.user.name} (${s.studentId})`,
      })),
    [students]
  );

  if (!isAuthenticated || !isAdmin) {
    return <AdminLoginScreen />;
  }

  const handleVerifyPayment = async (student, payment, status) => {
    try {
      await adminVerifyPayment(student, payment, status);
      showToast(
        `Pembayaran ${payment.invoiceNo} diverifikasi (${billingLabel(status)}).`,
        'success'
      );
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal memverifikasi pembayaran.', 'info');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'student') {
        await adminDeleteStudentAccount(deleteTarget.student);
        showToast(`Akun ${deleteTarget.student.user.name} dihapus dari Firestore.`, 'success');
      } else if (deleteTarget.type === 'payment') {
        await adminDeletePaymentRecord(deleteTarget.student, deleteTarget.payment);
        showToast(`Transaksi ${deleteTarget.payment.invoiceNo} dihapus.`, 'success');
      }
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      showToast(err?.message || 'Gagal menghapus data.', 'info');
    } finally {
      setDeleting(false);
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
    { id: 'overview', label: 'Ringkasan', shortLabel: 'Beranda', Icon: LayoutDashboardIcon },
    { id: 'students', label: 'Siswa & Paket', shortLabel: 'Siswa', Icon: UsersIcon },
    {
      id: 'payments',
      label: 'Pembayaran',
      shortLabel: 'Bayar',
      Icon: CreditCardIcon,
      count: pendingPayments.length,
    },
    {
      id: 'schedules',
      label: 'Jadwal & Reschedule',
      shortLabel: 'Jadwal',
      Icon: CalendarIcon,
      count: pendingReschedules.length,
    },
    {
      id: 'academics',
      label: 'Modul & Tugas',
      shortLabel: 'Akademik',
      Icon: BookOpenIcon,
      count: ungradedTasks.length,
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

  const moduleStatusOptions = [
    { value: 'selesai', label: 'Selesai' },
    { value: 'berlangsung', label: 'Berlangsung' },
    { value: 'terkunci', label: 'Terkunci' },
  ];

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#F7F6F2] text-[#111827]">
      {/* Fixed 240px Desktop Sidebar (lg and up) */}
      <aside className="hidden lg:flex w-60 bg-[#0F294A] text-white flex-col shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-white/10">
          <img src={logoWhite} alt="KAVIO Academy" className="h-8 w-auto object-contain" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/60 mt-3">
            Admin Console
          </p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const { Icon } = item;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#FFFFFF] text-[#0F294A]'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={17} active={active} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span
                    className={`text-[12px] font-semibold tabular-nums ${
                      active ? 'text-[#1D4ED8]' : 'text-white/90'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="px-2 pb-1">
            <p className="text-[11px] text-white/60">Masuk sebagai</p>
            <p className="text-[12.5px] font-semibold truncate">{firebaseUser?.email}</p>
          </div>
          <Link
            to="/"
            className="w-full h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-[12.5px] font-semibold flex items-center justify-between transition whitespace-nowrap"
          >
            <span>Portal Siswa</span>
            <ExternalLink size={14} strokeWidth={1.6} />
          </Link>
          <button
            type="button"
            onClick={logout}
            className="w-full h-9 px-3 rounded-xl text-white/80 hover:bg-white/10 hover:text-white text-[12.5px] font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <LogOut size={14} strokeWidth={1.6} />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Responsive Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-[#FFFFFF] border-b border-[#E5E1D8] px-8 items-center justify-between gap-4 sticky top-0 z-20">
          <h1 className="text-[18px] font-semibold text-[#111827] whitespace-nowrap">
            {navItems.find((n) => n.id === tab)?.label}
          </h1>

          <div className="flex items-center gap-3">
            <div className="relative w-72">
              <SearchIcon
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama siswa atau No. Invoice..."
                className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#EFECE6] text-[13px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:bg-[#FFFFFF] focus:border focus:border-[#0F294A]"
              />
            </div>

            {pushSupported && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() =>
                    pushEnabled ? disablePushNotifications() : enablePushNotifications()
                  }
                  className={`h-10 px-3.5 rounded-xl text-[12.5px] font-semibold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                    pushEnabled
                      ? 'bg-[#0F766E] text-white hover:bg-[#0D655E]'
                      : 'bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A]'
                  }`}
                >
                  <BellIcon size={15} active={pushEnabled} />
                  <span>{pushEnabled ? 'Notif Aktif' : 'Aktifkan Notif'}</span>
                </button>
                {pushEnabled && (
                  <button
                    type="button"
                    onClick={sendTestPushNotification}
                    className="h-10 px-3 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#1D4ED8] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Tes
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={loadData}
              className="h-10 px-3.5 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] text-[12.5px] font-semibold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <RefreshCw size={14} strokeWidth={1.6} className={loading ? 'animate-spin' : ''} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateStudentOpen(true)}
              className="h-10 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[12.5px] font-semibold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            >
              <UserPlus size={15} strokeWidth={1.6} />
              <span>Tambah Siswa</span>
            </button>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="lg:hidden bg-[#FFFFFF] border-b border-[#E5E1D8] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <img src={logoNavy} alt="KAVIO" className="h-6 w-auto object-contain shrink-0" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563] border-l border-[#E5E1D8] pl-2 truncate">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pushSupported && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={() =>
                    pushEnabled ? disablePushNotifications() : enablePushNotifications()
                  }
                  className={`h-10 px-3.5 rounded-xl text-[12.5px] font-semibold flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer ${
                    pushEnabled
                      ? 'bg-[#0F766E] text-white hover:bg-[#0D655E]'
                      : 'bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A]'
                  }`}
                >
                  <BellIcon size={15} active={pushEnabled} />
                  <span>{pushEnabled ? 'Notif Aktif' : 'Aktifkan Notif'}</span>
                </button>
                {pushEnabled && (
                  <button
                    type="button"
                    onClick={sendTestPushNotification}
                    className="h-10 px-3 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#1D4ED8] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    Tes
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={loadData}
              aria-label="Muat ulang data"
              className="w-9 h-9 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#0F294A] flex items-center justify-center cursor-pointer"
            >
              <RefreshCw size={15} strokeWidth={1.7} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => setCreateStudentOpen(true)}
              className="h-9 px-3 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <UserPlus size={14} strokeWidth={1.7} />
              <span>Siswa</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileAccountOpen(true)}
              aria-label="Akun Admin"
              className="w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] text-[#0F294A] flex items-center justify-center cursor-pointer"
            >
              <UserIcon size={16} />
            </button>
          </div>
        </header>

        {/* Mobile Search & Title Strip */}
        <div className="lg:hidden px-4 pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h1 className="text-[17px] font-bold text-[#111827]">
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <span className="text-[11.5px] font-medium text-[#6B7280] tabular-nums">
              {students.length} Siswa
            </span>
          </div>
          <div className="relative">
            <SearchIcon
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama siswa atau No. Invoice..."
              className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </div>

        <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1400px] w-full mx-auto space-y-5 lg:space-y-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5 lg:space-y-6">
              <div className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E5E1D8]">
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#6B7280]">
                    Siswa Aktif
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold text-[#0F294A] mt-1 tabular-nums whitespace-nowrap">
                    {students.length}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Tersinkron ke Firebase</p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#6B7280]">
                    Verifikasi Bayar
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold text-[#1D4ED8] mt-1 tabular-nums whitespace-nowrap">
                    {pendingPayments.length}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Transfer masuk</p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#6B7280]">
                    Antrean Reschedule
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold text-[#B45309] mt-1 tabular-nums whitespace-nowrap">
                    {pendingReschedules.length}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Perlu persetujuan</p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[#6B7280]">
                    Tugas Dikirim
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold text-[#0F766E] mt-1 tabular-nums whitespace-nowrap">
                    {ungradedTasks.length}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-1">Menunggu nilai</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[#111827]">
                      Antrean Verifikasi Pembayaran
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="text-[12px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Lihat Semua
                    </button>
                  </div>

                  {pendingPayments.length === 0 ? (
                    <p className="text-[13px] text-[#6B7280] py-6 text-center bg-[#F7F6F2] rounded-xl border border-[#E5E1D8]">
                      Tidak ada pembayaran yang menunggu verifikasi.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingPayments.map(({ student, payment }) => (
                        <div
                          key={payment.id}
                          className="p-3.5 sm:p-4 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#111827] tabular-nums">
                              {student.user.name} • {formatIDR(payment.amount)}
                            </p>
                            <p className="text-[12px] text-[#6B7280] mt-0.5">
                              {payment.invoiceNo} • Paket {payment.packageTier} ({payment.method})
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleVerifyPayment(
                                student,
                                payment,
                                payment.remainingBalance > 0 ? 'dp_terbayar' : 'lunas'
                              )
                            }
                            className="h-9 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <CheckIcon size={14} />
                            <span>Verifikasi</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[#111827]">
                      Permintaan Reschedule Sesi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('schedules')}
                      className="text-[12px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Kelola Jadwal
                    </button>
                  </div>

                  {pendingReschedules.length === 0 ? (
                    <p className="text-[13px] text-[#6B7280] py-6 text-center bg-[#F7F6F2] rounded-xl border border-[#E5E1D8]">
                      Tidak ada pengajuan reschedule saat ini.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingReschedules.map(({ student, schedule }) => (
                        <div
                          key={`${student.studentId}-${schedule.id}`}
                          className="p-3.5 sm:p-4 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#111827]">
                              {student.user.name} — {schedule.title}
                            </p>
                            <p className="text-[12px] text-[#4B5563] mt-0.5 tabular-nums">
                              Minta pindah ke{' '}
                              <strong className="text-[#111827]">
                                {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                              </strong>
                            </p>
                            {schedule.rescheduleInfo?.reason && (
                              <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                                Alasan: {schedule.rescheduleInfo.reason}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                              className="flex-1 sm:flex-initial h-9 px-3 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                              className="flex-1 sm:flex-initial h-9 px-3 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#111827] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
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

          {/* TAB 2: STUDENTS, PACKAGES & VOUCHERS */}
          {tab === 'students' && (
            <>
              {/* Mobile Student Cards */}
              <div className="md:hidden space-y-3">
                {filteredStudents.map((s) => {
                  const pkg = s.user.activePackage;
                  const tier = PACKAGE_TIERS[pkg?.tierCode] || PACKAGE_TIERS.GROW;
                  const dur =
                    DURATION_PACKAGES[pkg?.durationCode] || DURATION_PACKAGES.FOUNDATION;
                  const voucherCount = Array.isArray(s.user.vouchers) ? s.user.vouchers.length : 0;
                  const completedCount = pkg
                    ? s.schedules.length > 0
                      ? countCompletedSessions(s.schedules)
                      : pkg.completedSessions
                    : 0;

                  return (
                    <div
                      key={s.studentId}
                      onContextMenu={(e) => handleStudentContextMenu(e, s)}
                      className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[15px] font-bold text-[#111827] truncate">
                            {s.user.name}
                          </p>
                          <p className="text-[11.5px] text-[#6B7280] tabular-nums">
                            {s.studentId} • {s.user.phone}
                          </p>
                        </div>
                        <div className="flex items-start gap-2.5 shrink-0">
                          <div className="text-right">
                            <span
                              className={`block text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap ${statusTextStyle(
                                pkg?.status || 'aktif'
                              )}`}
                            >
                              {packageStatusLabel(pkg?.status)}
                            </span>
                            <span
                              className={`block text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap mt-0.5 ${statusTextStyle(
                                pkg?.billingStatus
                              )}`}
                            >
                              {billingLabel(pkg?.billingStatus)}
                            </span>
                          </div>
                          <button
                            type="button"
                            data-student-action-menu
                            onClick={(e) => handleStudentMenuButton(e, s)}
                            aria-label={`Menu aksi ${s.user.name}`}
                            className="w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#0F294A] flex items-center justify-center cursor-pointer"
                          >
                            <Menu size={16} strokeWidth={1.7} />
                          </button>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] p-3 grid grid-cols-2 gap-2.5 text-[12px]">
                        <div>
                          <p className="text-[10.5px] text-[#6B7280]">Paket &amp; Durasi</p>
                          <p className="font-semibold text-[#0F294A] mt-0.5">
                            {tier.name} • {pkg?.durationMonths || dur.months} Bln
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] text-[#6B7280]">Progres Sesi</p>
                          <p className="font-semibold text-[#111827] mt-0.5 tabular-nums">
                            {pkg ? `${completedCount} / ${pkg.totalSessions} Sesi` : '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] text-[#6B7280]">Wali Murid</p>
                          <p className="font-medium text-[#111827] mt-0.5 truncate">
                            {s.user.guardianName || '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10.5px] text-[#6B7280]">Promo / Voucher</p>
                          <p className="font-semibold text-[#0F766E] mt-0.5 tabular-nums">
                            {voucherCount} Aktif
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] w-full overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F7F6F2] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] border-b border-[#E5E1D8]">
                      <th className="py-3.5 px-5 whitespace-nowrap">Siswa &amp; ID</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Wali Murid</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Paket &amp; Durasi</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Sesi &amp; Voucher</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E1D8] text-[13px]">
                    {filteredStudents.map((s) => {
                      const pkg = s.user.activePackage;
                      const tier = PACKAGE_TIERS[pkg?.tierCode] || PACKAGE_TIERS.GROW;
                      const dur =
                        DURATION_PACKAGES[pkg?.durationCode] || DURATION_PACKAGES.FOUNDATION;
                      const dpLeft = s.payments
                        .filter((p) => p.status === 'dp_terbayar')
                        .reduce((sum, p) => sum + (Number(p.remainingBalance) || 0), 0);
                      const voucherCount = Array.isArray(s.user.vouchers)
                        ? s.user.vouchers.length
                        : 0;

                      return (
                        <tr
                          key={s.studentId}
                          onContextMenu={(e) => handleStudentContextMenu(e, s)}
                          className="hover:bg-[#F7F6F2]/70 transition"
                        >
                          <td className="py-4 px-5">
                            <p className="font-semibold text-[#111827] whitespace-nowrap">
                              {s.user.name}
                            </p>
                            <p className="text-[11.5px] text-[#6B7280] tabular-nums whitespace-nowrap">
                              {s.studentId} • {s.user.phone}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-medium text-[#111827] whitespace-nowrap">
                              {s.user.guardianName}
                            </p>
                            <p className="text-[11.5px] text-[#6B7280] tabular-nums whitespace-nowrap">
                              {s.user.guardianPhone}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-semibold text-[#0F294A] whitespace-nowrap">
                              Paket {tier.name} • {pkg?.durationMonths || dur.months} Bln
                            </p>
                            <p className="text-[11.5px] text-[#6B7280] tabular-nums whitespace-nowrap">
                              {formatIDR(pkg?.pricePerMonth || tier.pricePerMonth)}/bln •{' '}
                              {pkg?.startDate || '-'} – {pkg?.endDate || '-'}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                              {pkg
                                ? `${
                                    s.schedules.length > 0
                                      ? countCompletedSessions(s.schedules)
                                      : pkg.completedSessions
                                  } / ${pkg.totalSessions} Sesi`
                                : '-'}
                            </p>
                            <p className="text-[11.5px] text-[#0F766E] font-medium tabular-nums whitespace-nowrap">
                              {voucherCount} Voucher Aktif
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`block text-[11px] font-bold uppercase tracking-wider whitespace-nowrap ${statusTextStyle(
                                pkg?.status || 'aktif'
                              )}`}
                            >
                              {packageStatusLabel(pkg?.status)}
                            </span>
                            <span
                              className={`block text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap mt-0.5 ${statusTextStyle(
                                pkg?.billingStatus
                              )}`}
                            >
                              {billingLabel(pkg?.billingStatus)}
                            </span>
                            {dpLeft > 0 && (
                              <p className="text-[11px] font-semibold text-[#B45309] mt-0.5 tabular-nums whitespace-nowrap">
                                Sisa: {formatIDR(dpLeft)}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5 text-right">
                            <button
                              type="button"
                              data-student-action-menu
                              onClick={(e) => handleStudentMenuButton(e, s)}
                              aria-label={`Menu aksi ${s.user.name}`}
                              className="inline-flex w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#0F294A] items-center justify-center cursor-pointer transition-colors"
                            >
                              <Menu size={16} strokeWidth={1.7} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 3: PAYMENTS LEDGER */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1 bg-[#EFECE6] p-1 rounded-xl overflow-x-auto no-scrollbar max-w-full sm:inline-flex">
                {[
                  { id: 'semua', label: 'Semua Transaksi' },
                  {
                    id: 'menunggu_verifikasi',
                    label: `Verifikasi (${pendingPayments.length})`,
                  },
                  { id: 'dp_terbayar', label: 'DP / Parsial' },
                  { id: 'lunas', label: 'Lunas' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPaymentFilter(f.id)}
                    className={`px-3.5 py-2 rounded-lg text-[12px] font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                      paymentFilter === f.id
                        ? 'bg-[#0F294A] text-white'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Mobile Payment Cards */}
              <div className="md:hidden space-y-3">
                {displayedPayments.map(({ student, payment }) => (
                  <div
                    key={`m-${student.studentId}-${payment.id}`}
                    className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] font-semibold text-[#6B7280]">
                          {payment.invoiceNo}
                        </p>
                        <p className="text-[14.5px] font-bold text-[#111827] mt-0.5 truncate">
                          {student.user.name}
                        </p>
                      </div>
                      <span
                        className={`text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${statusTextStyle(
                          payment.status
                        )}`}
                      >
                        {billingLabel(payment.status)}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-semibold text-[#0F294A]">
                          {payment.packageTier} • {payment.durationMonths} Bulan
                        </p>
                        <p className="text-[11px] text-[#6B7280]">
                          {payment.paidAtLabel} • {payment.method}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[14px] font-bold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatIDR(payment.amount)}
                        </p>
                        {payment.remainingBalance > 0 && (
                          <p className="text-[11px] font-semibold text-[#B45309] tabular-nums whitespace-nowrap">
                            Sisa: {formatIDR(payment.remainingBalance)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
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
                          className="h-8 px-3 rounded-lg bg-[#0F766E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Verifikasi
                        </button>
                      )}
                      {payment.status === 'dp_terbayar' && payment.remainingBalance > 0 && (
                        <button
                          type="button"
                          onClick={() => setPaymentModalStudent(student)}
                          className="h-8 px-3 rounded-lg bg-[#0F294A] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          Pelunasan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditPaymentTarget({ student, payment })}
                        className="h-8 px-3 rounded-lg bg-[#EFECE6] text-[#111827] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({ type: 'payment', student, payment })
                        }
                        className="h-8 px-3 rounded-lg border border-[#E5E1D8] bg-[#FFFFFF] text-[#B91C1C] text-[12px] font-semibold cursor-pointer whitespace-nowrap ml-auto"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] w-full overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F7F6F2] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] border-b border-[#E5E1D8]">
                      <th className="py-3.5 px-6 whitespace-nowrap">Invoice &amp; Tanggal</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Siswa</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Paket &amp; Aksi</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Nominal</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Sisa Tagihan</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-6 text-right whitespace-nowrap">Aksi Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E1D8] text-[13px]">
                    {displayedPayments.map(({ student, payment }) => (
                      <tr key={`${student.studentId}-${payment.id}`} className="hover:bg-[#F7F6F2]/70">
                        <td className="py-4 px-6">
                          <p className="font-mono font-semibold text-[#111827] text-[12.5px] whitespace-nowrap">
                            {payment.invoiceNo}
                          </p>
                          <p className="text-[11.5px] text-[#6B7280] whitespace-nowrap">
                            {payment.paidAtLabel} • {payment.method}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#111827] whitespace-nowrap">
                          {student.user.name}
                        </td>
                        <td className="py-4 px-4">
                          <p className="font-semibold text-[#0F294A] whitespace-nowrap">
                            {payment.packageTier} • {payment.durationMonths} Bulan
                          </p>
                          <p className="text-[11.5px] text-[#6B7280] capitalize whitespace-nowrap">
                            {String(payment.actionType || '').replace('_', ' ')}
                          </p>
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#111827] tabular-nums whitespace-nowrap">
                          {formatIDR(payment.amount)}
                        </td>
                        <td className="py-4 px-4 font-semibold text-[#B45309] tabular-nums whitespace-nowrap">
                          {payment.remainingBalance > 0 ? formatIDR(payment.remainingBalance) : '-'}
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${statusTextStyle(
                              payment.status
                            )}`}
                          >
                            {billingLabel(payment.status)}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right space-x-1.5 whitespace-nowrap">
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
                              className="h-8 px-2.5 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Verifikasi
                            </button>
                          )}
                          {payment.status === 'dp_terbayar' && payment.remainingBalance > 0 && (
                            <button
                              type="button"
                              onClick={() => setPaymentModalStudent(student)}
                              className="h-8 px-2.5 rounded-lg bg-[#0F294A] hover:bg-[#111827] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Pelunasan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditPaymentTarget({ student, payment })}
                            className="h-8 px-2.5 rounded-lg bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#111827] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteTarget({ type: 'payment', student, payment })
                            }
                            className="h-8 px-2.5 rounded-lg border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#FEE2E2]/50 text-[#B91C1C] text-[12px] font-semibold cursor-pointer whitespace-nowrap"
                          >
                            Hapus
                          </button>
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
            <div className="space-y-5 lg:space-y-6">
              {pendingReschedules.length > 0 && (
                <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] border-l-4 border-l-[#B45309] p-4 sm:p-6 space-y-3">
                  <h2 className="text-[15px] font-semibold text-[#111827]">
                    Antrean Reschedule ({pendingReschedules.length})
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    {pendingReschedules.map(({ student, schedule }) => (
                      <div
                        key={`q-${student.studentId}-${schedule.id}`}
                        className="rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[#111827]">
                            {student.user.name} • {schedule.title}
                          </p>
                          <p className="text-[12px] text-[#4B5563] mt-0.5 tabular-nums">
                            Semula: {schedule.dateLabel} ({schedule.shortTime}) →{' '}
                            <strong className="text-[#111827]">
                              {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                            </strong>
                          </p>
                          {schedule.rescheduleInfo?.reason && (
                            <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                              Alasan: {schedule.rescheduleInfo.reason}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                            className="w-9 h-9 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white flex items-center justify-center cursor-pointer"
                            aria-label="Setujui"
                          >
                            <CheckIcon size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                            className="w-9 h-9 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#111827] flex items-center justify-center cursor-pointer"
                            aria-label="Tolak"
                          >
                            <XIcon size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <span className="text-[13px] font-semibold text-[#4B5563] whitespace-nowrap">
                  Pilih Siswa:
                </span>
                <div className="w-full sm:w-72">
                  <CustomSelect
                    value={activeStudent?.studentId || ''}
                    onChange={setSelectedStudentId}
                    options={studentSelectOptions}
                    ariaLabel="Pilih Siswa"
                  />
                </div>
              </div>

              {activeStudent && (
                <>
                  {/* Mobile Schedule Cards */}
                  <div className="md:hidden space-y-2.5">
                    {activeStudent.schedules.map((sch) => {
                      const isOverdueUnmarked =
                        sch.status === 'terjadwal' &&
                        String(sch.dateKey || '') < getTodayDateKey();
                      return (
                        <div
                          key={`m-${sch.id}`}
                          className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[12px] font-semibold text-[#6B7280] tabular-nums">
                                {sch.dateLabel} • {sch.time}
                              </p>
                              <p className="text-[14px] font-bold text-[#0F294A] mt-0.5">
                                {sch.title}
                              </p>
                              <p className="text-[12px] text-[#4B5563]">{sch.topic}</p>
                            </div>
                            <span
                              className={`text-[10.5px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${statusTextStyle(
                                sch.status
                              )}`}
                            >
                              {sch.status === 'selesai'
                                ? 'Selesai'
                                : sch.status === 'menunggu_konfirmasi'
                                ? 'Pending'
                                : 'Terjadwal'}
                            </span>
                          </div>

                          {isOverdueUnmarked && (
                            <p className="text-[11px] font-semibold text-[#B45309]">
                              Lewat tanggal • Belum ditandai selesai
                            </p>
                          )}

                          <button
                            type="button"
                            onClick={() => handleToggleSchedule(activeStudent, sch)}
                            className={`w-full h-9 px-3.5 rounded-xl text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
                              sch.status === 'selesai'
                                ? 'bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#4B5563]'
                                : 'bg-[#0F766E] hover:bg-[#0D655E] text-white'
                            }`}
                          >
                            <CheckIcon size={14} />
                            <span>
                              {sch.status === 'selesai' ? 'Batalkan Selesai' : 'Tandai Selesai'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] w-full overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[#F7F6F2] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] border-b border-[#E5E1D8]">
                          <th className="py-3.5 px-6 whitespace-nowrap">Tanggal &amp; Jam</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Materi Sesi</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Mentor &amp; Lokasi</th>
                          <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                          <th className="py-3.5 px-6 text-right whitespace-nowrap">
                            Kontrol Kehadiran
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5E1D8] text-[13px]">
                        {activeStudent.schedules.map((sch) => {
                          const isOverdueUnmarked =
                            sch.status === 'terjadwal' &&
                            String(sch.dateKey || '') < getTodayDateKey();
                          return (
                            <tr key={sch.id} className="hover:bg-[#F7F6F2]/70">
                              <td className="py-3.5 px-6">
                                <p className="font-semibold text-[#111827] whitespace-nowrap tabular-nums">
                                  {sch.dateLabel}
                                </p>
                                <p className="text-[11.5px] text-[#6B7280] whitespace-nowrap tabular-nums">
                                  {sch.time}
                                </p>
                                {isOverdueUnmarked && (
                                  <p className="text-[11px] font-semibold text-[#B45309] mt-0.5 whitespace-nowrap">
                                    Lewat tanggal • Belum ditandai selesai
                                  </p>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="font-semibold text-[#0F294A]">{sch.title}</p>
                                <p className="text-[11.5px] text-[#6B7280]">{sch.topic}</p>
                              </td>
                              <td className="py-3.5 px-4 text-[#4B5563] whitespace-nowrap">
                                {sch.teacher} • {sch.location}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${statusTextStyle(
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
                              <td className="py-3.5 px-6 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => handleToggleSchedule(activeStudent, sch)}
                                  className={`h-8 px-3.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition ${
                                    sch.status === 'selesai'
                                      ? 'bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#4B5563]'
                                      : 'bg-[#0F766E] hover:bg-[#0D655E] text-white'
                                  }`}
                                >
                                  <CheckIcon size={14} />
                                  <span>
                                    {sch.status === 'selesai'
                                      ? 'Batalkan Selesai'
                                      : 'Tandai Selesai'}
                                  </span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 5: ACADEMICS (MODULES & TASKS) */}
          {tab === 'academics' && (
            <div className="space-y-5 lg:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <span className="text-[13px] font-semibold text-[#4B5563] whitespace-nowrap">
                    Siswa Aktif:
                  </span>
                  <div className="w-full sm:w-72">
                    <CustomSelect
                      value={activeStudent?.studentId || ''}
                      onChange={setSelectedStudentId}
                      options={studentSelectOptions}
                      ariaLabel="Siswa Aktif"
                    />
                  </div>
                </div>

                {activeStudent && (
                  <button
                    type="button"
                    onClick={() => setTaskModalStudent(activeStudent)}
                    className="h-10 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <ClipboardPlus size={15} strokeWidth={1.6} />
                    <span>Tambah Tugas untuk {activeStudent.user.name}</span>
                  </button>
                )}
              </div>

              {activeStudent && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-start">
                  {/* Modules Progress Column */}
                  <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 sm:p-6 space-y-4">
                    <h2 className="text-[15.5px] font-semibold text-[#111827]">
                      Progres Modul &amp; Roadmap ({activeStudent.modules.length})
                    </h2>
                    <div className="space-y-3">
                      {activeStudent.modules.map((mod) => {
                        const draft = moduleDrafts[mod.id] || {
                          status: mod.status,
                          progress: mod.progress,
                        };
                        return (
                          <div
                            key={mod.id}
                            className="p-3.5 sm:p-4 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-semibold text-[#111827]">
                                  {mod.title}
                                </p>
                                <p className="text-[11.5px] text-[#6B7280]">{mod.category}</p>
                              </div>
                              <span
                                className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 ${statusTextStyle(
                                  mod.status
                                )}`}
                              >
                                {mod.status}
                              </span>
                            </div>

                            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                              <div className="w-36">
                                <CustomSelect
                                  compact
                                  value={draft.status}
                                  onChange={(nextStatus) => {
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
                                className="w-16 h-9 px-2 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[12.5px] font-semibold text-center tabular-nums focus:outline-none focus:border-[#0F294A]"
                              />
                              <span className="text-[12px] text-[#6B7280]">%</span>
                              <button
                                type="button"
                                onClick={() => handleSaveModule(activeStudent, mod)}
                                className="ml-auto h-9 px-3.5 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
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
                  <section className="rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] p-4 sm:p-6 space-y-4">
                    <h2 className="text-[15.5px] font-semibold text-[#111827]">
                      Daftar Tugas &amp; Penilaian ({activeStudent.tasks.length})
                    </h2>

                    {activeStudent.tasks.length === 0 ? (
                      <p className="text-[13px] text-[#6B7280] py-8 text-center bg-[#F7F6F2] rounded-xl border border-[#E5E1D8]">
                        Belum ada tugas yang diberikan untuk {activeStudent.user.name}. Klik
                        &ldquo;Tambah Tugas&rdquo; di atas untuk memberi tugas.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {activeStudent.tasks.map((task) => {
                          const draft = gradeDrafts[task.id] || {
                            score: task.score ?? 90,
                            feedback: task.feedback ?? '',
                          };
                          return (
                            <div
                              key={task.id}
                              className="p-3.5 sm:p-4 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] space-y-3"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[13.5px] font-semibold text-[#111827]">
                                    {task.title}
                                  </p>
                                  <p className="text-[11.5px] text-[#6B7280]">
                                    {task.module} • {task.due}
                                  </p>
                                </div>
                                <span
                                  className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 ${statusTextStyle(
                                    task.status
                                  )}`}
                                >
                                  {task.status.replace('_', ' ')}
                                </span>
                              </div>

                              {task.submittedAnswer && (
                                <div className="p-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[12.5px] text-[#111827] space-y-2.5">
                                  <div>
                                    <p className="text-[10.5px] font-semibold text-[#6B7280] uppercase tracking-wider">
                                      Jawaban Siswa:
                                    </p>
                                    <p className="mt-1 text-[#4B5563]">{task.submittedAnswer}</p>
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
                                          className="block w-full rounded-xl overflow-hidden bg-[#F7F6F2] border border-[#E5E1D8] hover:opacity-95 transition cursor-zoom-in"
                                        >
                                          <img
                                            src={task.attachmentData}
                                            alt={task.fileName || 'Foto jawaban siswa'}
                                            className="w-full max-h-60 object-contain mx-auto"
                                          />
                                        </button>
                                        <div className="flex items-center justify-between text-[11.5px] text-[#6B7280]">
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
                                              className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                                            >
                                              Perbesar Foto
                                            </button>
                                            <a
                                              href={task.attachmentData}
                                              download={task.fileName || 'jawaban-siswa.jpg'}
                                              className="font-semibold text-[#0F294A] hover:underline whitespace-nowrap"
                                            >
                                              Unduh
                                            </a>
                                          </div>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] px-3 py-2">
                                        <span className="text-[12px] font-semibold text-[#111827] truncate">
                                          {task.fileName || 'Lampiran Dokumen PDF'}
                                        </span>
                                        <div className="flex items-center gap-3 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openAttachmentInNewTab(task.attachmentData)
                                            }
                                            className="text-[12px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                                          >
                                            Buka PDF
                                          </button>
                                          <a
                                            href={task.attachmentData}
                                            download={task.fileName || 'lampiran.pdf'}
                                            className="text-[12px] font-semibold text-[#0F294A] hover:underline whitespace-nowrap"
                                          >
                                            Unduh
                                          </a>
                                        </div>
                                      </div>
                                    )
                                  ) : (
                                    task.fileName && (
                                      <p className="text-[11px] text-[#B45309] bg-[#FEF3C7]/40 border border-[#E5E1D8] px-2.5 py-1.5 rounded-lg">
                                        Media foto tidak tersimpan pada kiriman lama ({task.fileName}).
                                        Unggah ulang tugas baru untuk melihat foto di sini.
                                      </p>
                                    )
                                  )}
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
                                  placeholder="Nilai"
                                  className="w-16 h-9 px-2 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[12.5px] font-semibold text-center tabular-nums focus:outline-none focus:border-[#0F294A]"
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
                                  className="flex-1 min-w-[140px] h-9 px-3 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[12.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#0F294A]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveGrade(activeStudent, task)}
                                  className="h-9 px-3.5 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-[12px] font-semibold cursor-pointer whitespace-nowrap"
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

        {/* Mobile Bottom Navigation (hidden on lg+) */}
        <nav
          aria-label="Navigasi Admin Mobile"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-16 pb-[env(safe-area-inset-bottom)] bg-[#FFFFFF] border-t border-[#E5E1D8] px-1 flex items-center justify-around"
        >
          {navItems.map((item) => {
            const { Icon } = item;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className="relative flex flex-col items-center justify-center flex-1 py-2 select-none transition-colors duration-150 cursor-pointer"
              >
                {active && <span className="absolute top-0 w-7 h-0.5 bg-[#0F294A]" />}
                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    size={20}
                    active={active}
                    className={active ? 'text-[#0F294A]' : 'text-[#6B7280]'}
                  />
                  {item.count > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[9.5px] font-bold leading-none flex items-center justify-center ring-2 ring-white tabular-nums">
                      {item.count > 9 ? '9+' : item.count}
                    </span>
                  )}
                </span>
                <span
                  className={`mt-1 text-[10.5px] font-semibold whitespace-nowrap ${
                    active ? 'text-[#0F294A]' : 'text-[#6B7280]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Account Action Sheet */}
      {mobileAccountOpen && (
        <div
          onClick={() => setMobileAccountOpen(false)}
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/50"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full bg-[#F7F6F2] border-t border-[#E5E1D8] rounded-t-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Sesi Admin Aktif
                </p>
                <p className="text-[14px] font-semibold text-[#111827] truncate mt-0.5">
                  {firebaseUser?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileAccountOpen(false)}
                className="w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] flex items-center justify-center text-[#4B5563]"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="space-y-2">
              {pushSupported && (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() =>
                      pushEnabled ? disablePushNotifications() : enablePushNotifications()
                    }
                    className="w-full h-11 px-4 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold text-[#111827] flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <BellIcon
                        size={16}
                        active={pushEnabled}
                        className={pushEnabled ? 'text-[#0F766E]' : 'text-[#0F294A]'}
                      />
                      <span>Notifikasi Push Admin</span>
                    </span>
                    <span
                      className={`text-[11.5px] font-semibold ${
                        pushEnabled ? 'text-[#0F766E]' : 'text-[#6B7280]'
                      }`}
                    >
                      {pushEnabled ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </button>
                  {pushEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileAccountOpen(false);
                        sendTestPushNotification();
                      }}
                      className="w-full h-10 px-4 rounded-xl bg-[#EFECE6] text-[#1D4ED8] text-[12.5px] font-semibold cursor-pointer"
                    >
                      Kirim Tes Notifikasi ke Perangkat Ini
                    </button>
                  )}
                </>
              )}
              <Link
                to="/"
                onClick={() => setMobileAccountOpen(false)}
                className="w-full h-11 px-4 rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] text-[13px] font-semibold text-[#111827] flex items-center justify-between"
              >
                <span>Buka Portal Siswa</span>
                <ExternalLink size={15} strokeWidth={1.6} />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileAccountOpen(false);
                  logout();
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#B91C1C] text-white text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut size={15} strokeWidth={1.6} />
                <span>Keluar Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CRUD Modals */}
      <ManagePackageModal
        isOpen={Boolean(packageModalStudent)}
        student={packageModalStudent}
        onClose={() => setPackageModalStudent(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <ManualPaymentModal
        isOpen={Boolean(paymentModalStudent)}
        student={paymentModalStudent}
        onClose={() => setPaymentModalStudent(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <EditPaymentModal
        isOpen={Boolean(editPaymentTarget)}
        target={editPaymentTarget}
        onClose={() => setEditPaymentTarget(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <EditStudentModal
        isOpen={Boolean(editStudentTarget)}
        student={editStudentTarget}
        onClose={() => setEditStudentTarget(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <ManageVouchersModal
        isOpen={Boolean(voucherModalStudent)}
        student={voucherModalStudent}
        onClose={() => setVoucherModalStudent(null)}
        onSaved={loadData}
        showToast={showToast}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'student'
            ? 'Hapus Akun Siswa'
            : 'Hapus Catatan Pembayaran'
        }
        message={
          deleteTarget?.type === 'student'
            ? `Hapus akun "${deleteTarget.student?.user?.name}" (${deleteTarget.student?.studentId}) beserta seluruh profil, modul, tugas, jadwal, notifikasi, dan riwayat pembayaran di Firestore? Tindakan ini tidak dapat dibatalkan.`
            : `Hapus catatan pembayaran ${deleteTarget?.payment?.invoiceNo} milik ${deleteTarget?.student?.user?.name}? Tindakan ini tidak dapat dibatalkan.`
        }
        loading={deleting}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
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

      {studentMenu && (
        <div
          data-student-action-menu
          role="menu"
          style={{ left: `${studentMenu.x}px`, top: `${studentMenu.y}px` }}
          className="fixed z-50 w-[232px] rounded-xl bg-[#FFFFFF] border border-[#E5E1D8] shadow-lg py-1.5"
        >
          <div className="px-3 py-1.5 border-b border-[#E5E1D8]">
            <p className="text-[11px] font-semibold text-[#6B7280] truncate">
              {studentMenu.student.user.name}
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setPackageModalStudent(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#111827] hover:bg-[#F7F6F2] flex items-center gap-2.5 cursor-pointer"
          >
            <Settings2 size={14} strokeWidth={1.7} className="text-[#0F294A] shrink-0" />
            <span>Kelola Paket &amp; Durasi</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setPaymentModalStudent(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#111827] hover:bg-[#F7F6F2] flex items-center gap-2.5 cursor-pointer"
          >
            <CreditCardIcon size={14} className="text-[#0F294A] shrink-0" />
            <span>Catat Pembayaran</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setVoucherModalStudent(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#111827] hover:bg-[#F7F6F2] flex items-center gap-2.5 cursor-pointer"
          >
            <Ticket size={14} strokeWidth={1.7} className="text-[#0F766E] shrink-0" />
            <span>
              Promo &amp; Voucher (
              {Array.isArray(studentMenu.student.user?.vouchers)
                ? studentMenu.student.user.vouchers.length
                : 0}
              )
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setEditStudentTarget(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#111827] hover:bg-[#F7F6F2] flex items-center gap-2.5 cursor-pointer"
          >
            <Pencil size={14} strokeWidth={1.7} className="text-[#4B5563] shrink-0" />
            <span>Edit Biodata Akun</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setSelectedStudentId(studentMenu.student.studentId);
              setTab('academics');
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[#111827] hover:bg-[#F7F6F2] flex items-center gap-2.5 cursor-pointer"
          >
            <BookOpenIcon size={14} className="text-[#4B5563] shrink-0" />
            <span>Modul &amp; Tugas</span>
          </button>

          <div className="my-1 border-t border-[#E5E1D8]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDeleteTarget({ type: 'student', student: studentMenu.student });
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2]/40 flex items-center gap-2.5 cursor-pointer"
          >
            <Trash2 size={14} strokeWidth={1.7} className="shrink-0" />
            <span>Hapus Akun Siswa</span>
          </button>
        </div>
      )}

      {lightboxMedia && (
        <div
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 border-b border-[#E5E1D8] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] sm:text-[16px] font-semibold text-[#111827] truncate">
                  {lightboxMedia.title}
                </h3>
                <p className="text-[12px] text-[#6B7280] truncate">{lightboxMedia.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxMedia.dataUrl}
                  download={lightboxMedia.fileName}
                  className="h-9 px-3 sm:px-3.5 rounded-xl bg-[#0F294A] hover:bg-[#111827] text-white text-[12px] sm:text-[12.5px] font-semibold flex items-center whitespace-nowrap"
                >
                  Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxMedia(null)}
                  className="w-9 h-9 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] flex items-center justify-center text-[#111827] cursor-pointer"
                  aria-label="Tutup pratinjau"
                >
                  <XIcon size={16} />
                </button>
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-[#111827] flex-1 overflow-auto flex items-center justify-center">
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
