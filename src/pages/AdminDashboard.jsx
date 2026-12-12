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
  SlidersHorizontal,
  Menu,
  FileText,
  Download,
  BellRing,
  Loader2,
} from 'lucide-react';
import logoWhite from '../assets/kavio_academy_logo_white.png';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import CustomSelect from '../components/ui/CustomSelect';
import ThemeSelector from '../components/ui/ThemeSelector';
import OfficialDocumentModal from '../components/documents/OfficialDocumentModal';
import StudentControlWorkspace from '../components/admin/StudentControlWorkspace';
import VoucherCatalogPanel from '../components/admin/VoucherCatalogPanel';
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
import { PACKAGE_TIERS, DURATION_PACKAGES, formatIDR } from '../data/packageCatalog';
import { useApp } from '../context/AppContext';
import { getTodayDateKey, countCompletedSessions } from '../lib/scheduleUtils';
import { isImageAttachment, openAttachmentInNewTab } from '../lib/mediaUtils';
import { computePackageFinancials } from '../lib/billingEngine';
import {
  prepareOfficialReceiptHtml,
  downloadOfficialPdfFromHtml,
} from '../lib/pdfClient';
import {
  fetchAllStudentRecords,
  fetchVoucherCatalog,
  adminDeletePaymentRecord,
  adminDeleteStudentAccount,
  adminResolveReschedule,
  adminToggleScheduleComplete,
  adminUpdateModuleProgress,
  adminGradeTask,
  adminSendDueReminderNow,
} from '../lib/adminService';
import {
  ManualPaymentModal,
  EditPaymentModal,
  EditStudentModal,
  DeleteConfirmModal,
  CreateStudentModal,
  CreateTaskModal,
} from '../components/admin/AdminModals';

function statusTextStyle(status) {
  if (status === 'lunas' || status === 'selesai' || status === 'dinilai' || status === 'aktif') {
    return 'text-[var(--status-success)]';
  }
  if (status === 'dp_terbayar' || status === 'menunggu_konfirmasi') {
    return 'text-[var(--status-warning)]';
  }
  if (status === 'dikirim' || status === 'berlangsung') {
    return 'text-[var(--accent)]';
  }
  if (status === 'nonaktif' || status === 'belum_bayar') {
    return 'text-[var(--status-danger)]';
  }
  return 'text-[var(--text-muted)]';
}

function billingLabel(status) {
  if (status === 'lunas') return 'Lunas';
  if (status === 'dp_terbayar') return 'Cicilan';
  if (status === 'belum_bayar') return 'Belum Bayar';
  return status || '-';
}

function AdminLoginScreen() {
  const { isAuthenticated, isAdmin, user, login, logout, showToast, resolvedTheme } = useApp();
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
    <div className="min-h-screen w-full bg-[var(--bg-app)] flex items-center justify-center p-4 sm:p-8">
      <div className="tactile-panel w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-3">
          <img
            src={resolvedTheme === 'dark' ? logoWhite : logoNavy}
            alt="KAVIO Academy"
            className="h-9 w-auto object-contain"
          />
          <ThemeSelector />
        </div>

        <div>
          <h1 className="text-[20px] font-semibold text-[var(--text-primary)]">KAVIO Admin Console</h1>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
            Panel operasional siswa, paket belajar, E-Invoice, E-Kuitansi &amp; voucher
          </p>
        </div>

        {isAuthenticated && !isAdmin && (
          <div className="tactile-well p-4 text-[12.5px] text-[var(--text-primary)] space-y-2.5">
            <p className="font-medium leading-relaxed">
              Anda sedang masuk sebagai akun Portal ({user.name}). Keluar terlebih dahulu untuk
              masuk sebagai Admin.
            </p>
            <button
              type="button"
              onClick={logout}
              className="tactile-btn-secondary w-full h-9 text-[12.5px] text-[var(--status-warning)] whitespace-nowrap"
            >
              Keluar dari Akun Saat Ini
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Email Admin
            </label>
            <div className="relative">
              <Mail
                size={15}
                strokeWidth={1.6}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@kavio.id"
                className="tactile-input h-11 pl-10 pr-3.5 text-[13.5px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5">
              Kata Sandi
            </label>
            <div className="relative">
              <LockIcon
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                id="admin-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi admin"
                className="tactile-input h-11 pl-10 pr-3.5 text-[13.5px]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="tactile-btn-primary w-full h-11 text-[13.5px] whitespace-nowrap"
          >
            {submitting ? 'Memverifikasi...' : 'Masuk ke Admin Console'}
          </button>
        </form>

        <div className="text-center pt-3 border-t border-[var(--border-hairline)]">
          <Link to="/" className="text-[12.5px] font-semibold text-[var(--accent)] hover:underline">
            Kembali ke Portal Siswa &amp; Wali
          </Link>
        </div>
      </div>
    </div>
  );
}

function TicketNavIcon({ size = 18, className = '' }) {
  return <Ticket size={size} strokeWidth={1.7} className={className} />;
}

export default function AdminDashboard() {
  const {
    resolvedTheme,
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
  const [voucherCatalog, setVoucherCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('semua');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [controlStudentId, setControlStudentId] = useState(null); // Dedicated Student Control Page
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);

  // Modals & Preview
  const [paymentModalStudent, setPaymentModalStudent] = useState(null);
  const [editPaymentTarget, setEditPaymentTarget] = useState(null);
  const [editStudentTarget, setEditStudentTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [createStudentOpen, setCreateStudentOpen] = useState(false);
  const [taskModalStudent, setTaskModalStudent] = useState(null);
  const [lightboxMedia, setLightboxMedia] = useState(null);
  const [studentMenu, setStudentMenu] = useState(null);
  const [paymentMenu, setPaymentMenu] = useState(null);
  const [docPreview, setDocPreview] = useState(null);
  const [busyReceiptId, setBusyReceiptId] = useState(null);

  const [gradeDrafts, setGradeDrafts] = useState({});
  const [moduleDrafts, setModuleDrafts] = useState({});

  useEffect(() => {
    if (!studentMenu && !paymentMenu) return;
    const closeMenu = () => {
      setStudentMenu(null);
      setPaymentMenu(null);
    };
    const onPointerDown = (e) => {
      if (
        e.target instanceof Element &&
        (e.target.closest('[data-student-action-menu]') ||
          e.target.closest('[data-payment-action-menu]'))
      ) {
        return;
      }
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
  }, [studentMenu, paymentMenu]);

  const openStudentMenuAt = (student, rawX, rawY) => {
    const MENU_W = 240;
    const MENU_H = 264;
    const x = Math.max(12, Math.min(rawX, window.innerWidth - MENU_W - 12));
    const y = Math.max(12, Math.min(rawY, window.innerHeight - MENU_H - 12));
    setPaymentMenu(null);
    setStudentMenu({ student, x, y });
  };

  const handleStudentMenuButton = (e, student) => {
    e.stopPropagation();
    if (studentMenu?.student?.studentId === student.studentId) {
      setStudentMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    openStudentMenuAt(student, rect.right - 240, rect.bottom + 6);
  };

  const handleStudentContextMenu = (e, student) => {
    e.preventDefault();
    openStudentMenuAt(student, e.clientX, e.clientY);
  };

  const openPaymentMenuAt = (student, payment, rawX, rawY) => {
    const MENU_W = 224;
    const MENU_H = 228;
    const x = Math.max(12, Math.min(rawX, window.innerWidth - MENU_W - 12));
    const y = Math.max(12, Math.min(rawY, window.innerHeight - MENU_H - 12));
    setStudentMenu(null);
    setPaymentMenu({ student, payment, x, y });
  };

  const handlePaymentMenuButton = (e, student, payment) => {
    e.stopPropagation();
    if (paymentMenu?.payment?.id === payment.id) {
      setPaymentMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    openPaymentMenuAt(student, payment, rect.right - 224, rect.bottom + 6);
  };

  const handlePaymentContextMenu = (e, student, payment) => {
    e.preventDefault();
    openPaymentMenuAt(student, payment, e.clientX, e.clientY);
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
      const [list, catalog] = await Promise.all([
        fetchAllStudentRecords(),
        fetchVoucherCatalog().catch(() => []),
      ]);
      setStudents(list);
      setVoucherCatalog(catalog);
      setSelectedStudentId((prev) =>
        list.some((s) => s.studentId === prev) ? prev : list[0]?.studentId || null
      );
      setControlStudentId((prev) =>
        prev && list.some((s) => s.studentId === prev) ? prev : null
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
        (s.user.guardianName || '').toLowerCase().includes(q) ||
        (s.user.activePackage?.invoiceNo || '').toLowerCase().includes(q)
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

  const unpaidStudents = useMemo(() => {
    return students
      .map((s) => ({
        student: s,
        calc: computePackageFinancials(s.user.activePackage || {}, s.payments, s.user.vouchers),
      }))
      .filter((item) => item.calc.remainingBalance > 0)
      .sort((a, b) => String(a.calc.dueDateKey || '9999').localeCompare(String(b.calc.dueDateKey || '9999')));
  }, [students]);

  const totalOutstandingReceivables = useMemo(
    () => unpaidStudents.reduce((sum, item) => sum + item.calc.remainingBalance, 0),
    [unpaidStudents]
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

  const controlStudent = useMemo(
    () => (controlStudentId ? students.find((s) => s.studentId === controlStudentId) || null : null),
    [students, controlStudentId]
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

  const openControlForStudent = (student) => {
    setControlStudentId(student.studentId);
    setTab('students');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'student') {
        await adminDeleteStudentAccount(deleteTarget.student);
        if (controlStudentId === deleteTarget.student.studentId) {
          setControlStudentId(null);
        }
        showToast(`Akun ${deleteTarget.student.user.name} dihapus dari Firestore.`, 'success');
      } else if (deleteTarget.type === 'payment') {
        await adminDeletePaymentRecord(deleteTarget.student, deleteTarget.payment);
        showToast(
          `Transaksi ${deleteTarget.payment.receiptNo || deleteTarget.payment.invoiceNo} dihapus & sisa direkalkulasi.`,
          'success'
        );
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

  const handleSaveModule = async (student, mod, draftOverride) => {
    const draft = draftOverride ||
      moduleDrafts[mod.id] || {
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

  const handleSaveGrade = async (student, task, draftOverride) => {
    const draft = draftOverride ||
      gradeDrafts[task.id] || {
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

  const handleDownloadReceiptRow = async (student, payment) => {
    if (busyReceiptId) return;
    setBusyReceiptId(payment.id);
    try {
      const html = await prepareOfficialReceiptHtml({
        student: student.user,
        payment,
        payments: student.payments,
        vouchers: student.user.vouchers || [],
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
      setBusyReceiptId(null);
    }
  };

  const handleQuickReminder = async (student) => {
    try {
      const res = await adminSendDueReminderNow(student);
      showToast(
        res?.ok && res.sent > 0
          ? `Pengingat tagihan terkirim ke ${student.user.name}.`
          : `Pengingat tagihan dicatat ke notifikasi portal ${student.user.name}.`,
        'success'
      );
    } catch (err) {
      showToast(err?.message || 'Gagal mengirim pengingat.', 'info');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Ringkasan', shortLabel: 'Beranda', Icon: LayoutDashboardIcon },
    { id: 'students', label: 'Siswa & Paket', shortLabel: 'Siswa', Icon: UsersIcon },
    {
      id: 'payments',
      label: 'Pembayaran & Kuitansi',
      shortLabel: 'Bayar',
      Icon: CreditCardIcon,
      count: unpaidStudents.length,
    },
    {
      id: 'vouchers',
      label: 'Katalog Voucher',
      shortLabel: 'Voucher',
      Icon: TicketNavIcon,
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
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (payment.invoiceNo || '').toLowerCase().includes(q) ||
      (payment.receiptNo || '').toLowerCase().includes(q) ||
      student.user.name.toLowerCase().includes(q);
    const matchesStatus = paymentFilter === 'semua' || payment.status === paymentFilter;
    return matchesSearch && matchesStatus;
  });

  const moduleStatusOptions = [
    { value: 'selesai', label: 'Selesai' },
    { value: 'berlangsung', label: 'Berlangsung' },
    { value: 'terkunci', label: 'Terkunci' },
  ];

  const headerTitle = controlStudent
    ? `Kontrol Siswa • ${controlStudent.user.name}`
    : navItems.find((n) => n.id === tab)?.label;

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] text-[var(--text-primary)] flex-col shrink-0 sticky top-0 h-screen">
        <div className="px-6 py-6 border-b border-[var(--border-hairline)]">
          <img
            src={resolvedTheme === 'dark' ? logoWhite : logoNavy}
            alt="KAVIO Academy"
            className="h-8 w-auto object-contain"
          />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mt-3">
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
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'students') setControlStudentId(null);
                }}
                className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-[13.5px] transition cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--bg-thumb)] text-[var(--text-primary)] font-medium border border-[var(--border-elevated)] shadow-[var(--shadow-elevated)]'
                    : 'tactile-btn-ghost font-normal'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    size={17}
                    active={active}
                    className={active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count > 0 && (
                  <span
                    className={`text-[12px] font-mono font-semibold tabular-nums ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-hairline)] space-y-2.5">
          <div className="px-2 pb-1">
            <p className="text-[11px] text-[var(--text-muted)]">Masuk sebagai</p>
            <p className="text-[12.5px] font-semibold text-[var(--text-primary)] truncate">
              {firebaseUser?.email}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-1 py-0.5">
            <span className="text-[11.5px] font-medium text-[var(--text-secondary)]">Tema</span>
            <ThemeSelector />
          </div>
          <Link
            to="/"
            className="tactile-btn-secondary w-full h-9 px-3 !rounded-xl justify-between text-[12.5px] whitespace-nowrap"
          >
            <span>Portal Siswa</span>
            <ExternalLink size={14} strokeWidth={1.6} />
          </Link>
          <button
            type="button"
            onClick={logout}
            className="tactile-btn-ghost w-full h-9 px-3 rounded-xl justify-start text-[12.5px] font-medium hover:!bg-[var(--status-danger-bg)] hover:!text-[var(--status-danger)] whitespace-nowrap"
          >
            <LogOut size={14} strokeWidth={1.6} />
            <span>Keluar Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Responsive Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Header */}
        <header className="hidden lg:flex h-16 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-8 items-center justify-between gap-4 sticky top-0 z-20">
          <h1 className="text-[18px] font-semibold text-[var(--text-primary)] truncate">
            {headerTitle}
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative w-64">
              <SearchIcon
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari siswa, Invoice, Kuitansi..."
                className="tactile-input h-10 pl-9 pr-3.5 text-[13px]"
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
                  className={`h-10 px-3.5 text-[12.5px] whitespace-nowrap ${
                    pushEnabled
                      ? 'tactile-btn-secondary !border-[var(--status-success-border)] text-[var(--status-success)]'
                      : 'tactile-btn-secondary'
                  }`}
                >
                  <BellIcon size={15} active={pushEnabled} />
                  <span>{pushEnabled ? 'Notif Aktif' : 'Aktifkan Notif'}</span>
                </button>
                {pushEnabled && (
                  <button
                    type="button"
                    onClick={sendTestPushNotification}
                    className="tactile-btn-secondary h-10 px-3 text-[var(--accent)] text-[12px] whitespace-nowrap"
                  >
                    Tes
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={loadData}
              className="tactile-btn-secondary h-10 px-3.5 text-[12.5px] whitespace-nowrap"
            >
              <RefreshCw size={14} strokeWidth={1.6} className={loading ? 'animate-spin' : ''} />
              <span>Muat Ulang</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateStudentOpen(true)}
              className="tactile-btn-primary h-10 px-4 text-[12.5px] whitespace-nowrap"
            >
              <UserPlus size={15} strokeWidth={1.6} />
              <span>Tambah Siswa</span>
            </button>
          </div>
        </header>

        {/* Mobile Header */}
        <header className="lg:hidden bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={resolvedTheme === 'dark' ? logoWhite : logoNavy}
              alt="KAVIO"
              className="h-6 w-auto object-contain shrink-0"
            />
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] border-l border-[var(--border-hairline)] pl-2 truncate">
              Admin
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadData}
              aria-label="Muat ulang data"
              className="tactile-btn-secondary w-9 h-9"
            >
              <RefreshCw size={15} strokeWidth={1.7} className={loading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => setCreateStudentOpen(true)}
              className="tactile-btn-primary h-9 px-3 text-[12px] whitespace-nowrap"
            >
              <UserPlus size={14} strokeWidth={1.7} />
              <span>Siswa</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileAccountOpen(true)}
              aria-label="Akun Admin"
              className="tactile-btn-secondary w-9 h-9"
            >
              <UserIcon size={16} />
            </button>
          </div>
        </header>

        {/* Mobile Search & Title Strip */}
        {!controlStudent && (
          <div className="lg:hidden px-4 pt-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <h1 className="text-[17px] font-semibold text-[var(--text-primary)]">
                {headerTitle}
              </h1>
              <span className="text-[11.5px] font-mono font-medium text-[var(--text-muted)] tabular-nums">
                {students.length} Siswa
              </span>
            </div>
            <div className="relative">
              <SearchIcon
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari siswa, Invoice, atau Kuitansi..."
                className="tactile-input h-10 pl-9 pr-3.5 text-[13px]"
              />
            </div>
          </div>
        )}

        <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1400px] w-full mx-auto space-y-5 lg:space-y-6">
          {/* TAB 1: OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-5 lg:space-y-6">
              <div className="tactile-card grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[var(--border-hairline)]">
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[var(--text-secondary)]">
                    Siswa Aktif
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold font-mono text-[var(--text-primary)] mt-1 tabular-nums whitespace-nowrap">
                    {students.length}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Tersinkron ke Firebase</p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[var(--text-secondary)]">
                    Sisa Tagihan Aktif
                  </p>
                  <p className="text-[20px] sm:text-[24px] font-semibold font-mono text-[var(--status-warning)] mt-1 tabular-nums whitespace-nowrap">
                    {formatIDR(totalOutstandingReceivables)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    {unpaidStudents.length} siswa belum lunas
                  </p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[var(--text-secondary)]">
                    Antrean Reschedule
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold font-mono text-[var(--accent)] mt-1 tabular-nums whitespace-nowrap">
                    {pendingReschedules.length}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Perlu persetujuan</p>
                </div>
                <div className="p-4 sm:p-6">
                  <p className="text-[11.5px] sm:text-[12px] font-medium text-[var(--text-secondary)]">
                    Tugas Dikirim
                  </p>
                  <p className="text-[24px] sm:text-[28px] font-semibold font-mono text-[var(--status-success)] mt-1 tabular-nums whitespace-nowrap">
                    {ungradedTasks.length}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">Menunggu nilai</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
                {/* Unpaid Invoices / Due Soon */}
                <section className="tactile-card p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                      Tagihan Belum Lunas ({unpaidStudents.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('students')}
                      className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Kelola Siswa
                    </button>
                  </div>

                  {unpaidStudents.length === 0 ? (
                    <p className="tactile-well text-[13px] text-[var(--text-muted)] py-6 text-center">
                      Seluruh kewajiban paket aktif siswa saat ini berstatus LUNAS.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {unpaidStudents.map(({ student, calc }) => (
                        <div
                          key={student.studentId}
                          className="tactile-well p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">
                              {student.user.name} •{' '}
                              <span className="font-mono text-[var(--status-warning)] tabular-nums">
                                Sisa {formatIDR(calc.remainingBalance)}
                              </span>
                            </p>
                            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                              {calc.tierName} {calc.durationMonths} Bln • Tempo: {calc.dueDateLabel || '-'}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleQuickReminder(student)}
                              className="tactile-btn-secondary h-8 px-2.5 text-[11.5px] text-[var(--status-warning)] whitespace-nowrap"
                            >
                              <BellRing size={13} />
                              <span>Ingatkan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openControlForStudent(student)}
                              className="tactile-btn-primary h-8 px-3 text-[11.5px] whitespace-nowrap"
                            >
                              Kontrol
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Reschedule Queue */}
                <section className="tactile-card p-4 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                      Permintaan Reschedule Sesi
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('schedules')}
                      className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Kelola Jadwal
                    </button>
                  </div>

                  {pendingReschedules.length === 0 ? (
                    <p className="tactile-well text-[13px] text-[var(--text-muted)] py-6 text-center">
                      Tidak ada pengajuan reschedule saat ini.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {pendingReschedules.map(({ student, schedule }) => (
                        <div
                          key={`${student.studentId}-${schedule.id}`}
                          className="tactile-well p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                              {student.user.name} — {schedule.title}
                            </p>
                            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                              Minta pindah ke{' '}
                              <strong className="text-[var(--text-primary)]">
                                {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                              </strong>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                              className="tactile-btn-primary flex-1 sm:flex-initial h-9 px-3 text-[12px] whitespace-nowrap"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                              className="tactile-btn-secondary flex-1 sm:flex-initial h-9 px-3 text-[12px] whitespace-nowrap"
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

          {/* TAB 2: STUDENTS LIST OR FULL STUDENT CONTROL WORKSPACE */}
          {tab === 'students' &&
            (controlStudent ? (
              <StudentControlWorkspace
                student={controlStudent}
                voucherCatalog={voucherCatalog}
                onBack={() => setControlStudentId(null)}
                onReload={loadData}
                onEditStudent={(s) => setEditStudentTarget(s)}
                onDeleteStudent={(s) => setDeleteTarget({ type: 'student', student: s })}
                onEditPayment={(target) => setEditPaymentTarget(target)}
                onDeletePayment={(target) => setDeleteTarget(target)}
                onCreateTask={(s) => setTaskModalStudent(s)}
                onToggleSchedule={handleToggleSchedule}
                onResolveReschedule={handleResolveReschedule}
                onSaveModule={handleSaveModule}
                onSaveGrade={handleSaveGrade}
                onOpenLightbox={(media) => setLightboxMedia(media)}
                showToast={showToast}
              />
            ) : (
              <>
                {/* Mobile Student Cards */}
                <div className="md:hidden space-y-3">
                  {filteredStudents.map((s) => {
                    const calc = computePackageFinancials(
                      s.user.activePackage || {},
                      s.payments,
                      s.user.vouchers
                    );
                    const voucherCount = Array.isArray(s.user.vouchers) ? s.user.vouchers.length : 0;
                    const completedCount =
                      s.schedules.length > 0
                        ? countCompletedSessions(s.schedules)
                        : calc.completedSessions;

                    return (
                      <div
                        key={s.studentId}
                        onClick={() => openControlForStudent(s)}
                        onContextMenu={(e) => handleStudentContextMenu(e, s)}
                        className="tactile-card p-4 space-y-3 cursor-pointer hover:bg-[var(--bg-surface-elevated)] transition"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[15px] font-semibold text-[var(--text-primary)] truncate">
                              {s.user.name}
                            </p>
                            <p className="text-[11.5px] font-mono text-[var(--text-muted)] tabular-nums">
                              {s.studentId} • {s.user.phone}
                            </p>
                          </div>
                          <div className="flex items-start gap-2 shrink-0">
                            <span
                              className={`text-[10.5px] font-semibold uppercase tracking-wider whitespace-nowrap mt-1 ${statusTextStyle(
                                calc.billingStatus
                              )}`}
                            >
                              {billingLabel(calc.billingStatus)}
                            </span>
                            <button
                              type="button"
                              data-student-action-menu
                              onClick={(e) => handleStudentMenuButton(e, s)}
                              aria-label={`Menu aksi ${s.user.name}`}
                              className="tactile-btn-secondary w-9 h-9 !rounded-xl"
                            >
                              <Menu size={16} strokeWidth={1.7} />
                            </button>
                          </div>
                        </div>

                        <div className="tactile-well p-3 grid grid-cols-2 gap-2.5 text-[12px]">
                          <div>
                            <p className="text-[10.5px] text-[var(--text-muted)]">Paket &amp; Sesi</p>
                            <p className="font-semibold text-[var(--accent)] mt-0.5">
                              {calc.tierName} • {calc.durationMonths} Bln
                            </p>
                            <p className="text-[11px] font-mono text-[var(--text-secondary)]">
                              {completedCount}/{calc.totalSessions} Sesi
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10.5px] text-[var(--text-muted)]">Kewajiban / Sisa</p>
                            <p className="font-mono font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums">
                              {formatIDR(calc.grandTotalAmount)}
                            </p>
                            <p
                              className={`text-[11px] font-mono font-semibold tabular-nums ${
                                calc.remainingBalance === 0
                                  ? 'text-[var(--status-success)]'
                                  : 'text-[var(--status-warning)]'
                              }`}
                            >
                              Sisa: {formatIDR(calc.remainingBalance)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11.5px] text-[var(--text-secondary)] pt-0.5">
                          <span>{voucherCount} Voucher</span>
                          <span className="font-semibold text-[var(--accent)]">
                            Buka Halaman Kontrol →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block tactile-card w-full overflow-x-auto no-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[var(--bg-track)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                        <th className="py-3.5 px-5 whitespace-nowrap">Siswa &amp; Wali</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Paket Aktif</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Grand Total</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Terbayar / Sisa</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Sesi &amp; Voucher</th>
                        <th className="py-3.5 px-5 text-right whitespace-nowrap">Kontrol</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                      {filteredStudents.map((s) => {
                        const calc = computePackageFinancials(
                          s.user.activePackage || {},
                          s.payments,
                          s.user.vouchers
                        );
                        const voucherCount = Array.isArray(s.user.vouchers)
                          ? s.user.vouchers.length
                          : 0;
                        const completedCount =
                          s.schedules.length > 0
                            ? countCompletedSessions(s.schedules)
                            : calc.completedSessions;

                        return (
                          <tr
                            key={s.studentId}
                            onClick={() => openControlForStudent(s)}
                            onContextMenu={(e) => handleStudentContextMenu(e, s)}
                            className="hover:bg-[var(--ghost-hover)] transition cursor-pointer"
                          >
                            <td className="py-4 px-5">
                              <p className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                                {s.user.name}
                              </p>
                              <p className="text-[11.5px] font-mono text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                                {s.studentId} • Wali: {s.user.guardianName || '-'}
                              </p>
                            </td>
                            <td className="py-4 px-4">
                              <p className="font-semibold text-[var(--accent)] whitespace-nowrap">
                                Paket {calc.tierName} • {calc.durationMonths} Bln
                              </p>
                              <p className="text-[11.5px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                                {formatIDR(calc.pricePerMonth)}/bln • Tempo: {calc.dueDateLabel || '-'}
                              </p>
                            </td>
                            <td className="py-4 px-4">
                              <p className="font-mono font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                                {formatIDR(calc.grandTotalAmount)}
                              </p>
                              <p className="text-[11px] font-mono text-[var(--text-muted)] whitespace-nowrap">
                                {calc.invoiceNo}
                              </p>
                            </td>
                            <td className="py-4 px-4">
                              <p className="font-mono text-[12px] text-[var(--status-success)] font-semibold tabular-nums whitespace-nowrap">
                                Masuk: {formatIDR(calc.paidAmountTotal)}
                              </p>
                              <p
                                className={`font-mono text-[12px] font-semibold tabular-nums whitespace-nowrap ${
                                  calc.remainingBalance === 0
                                    ? 'text-[var(--status-success)]'
                                    : 'text-[var(--status-warning)]'
                                }`}
                              >
                                {calc.remainingBalance === 0
                                  ? 'LUNAS (Rp 0)'
                                  : `Sisa: ${formatIDR(calc.remainingBalance)}`}
                              </p>
                            </td>
                            <td className="py-4 px-4">
                              <p className="font-semibold font-mono text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                                {completedCount} / {calc.totalSessions} Sesi
                              </p>
                              <p className="text-[11.5px] text-[var(--status-success)] font-medium tabular-nums whitespace-nowrap">
                                {voucherCount} Voucher
                              </p>
                            </td>
                            <td
                              className="py-4 px-5 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openControlForStudent(s)}
                                  className="tactile-btn-primary h-9 px-3 text-[12px] whitespace-nowrap"
                                >
                                  <SlidersHorizontal size={13} />
                                  <span>Kontrol</span>
                                </button>
                                <button
                                  type="button"
                                  data-student-action-menu
                                  onClick={(e) => handleStudentMenuButton(e, s)}
                                  aria-label={`Menu aksi ${s.user.name}`}
                                  className="tactile-btn-secondary inline-flex w-9 h-9 !rounded-xl"
                                >
                                  <Menu size={16} strokeWidth={1.7} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            ))}

          {/* TAB 3: PAYMENTS & E-KUITANSI LEDGER */}
          {tab === 'payments' && (
            <div className="space-y-4">
              <div className="overflow-x-auto no-scrollbar py-0.5">
                <div role="tablist" aria-label="Filter transaksi" className="segmented-track w-max sm:w-auto">
                  {[
                    { id: 'semua', label: 'Semua E-Kuitansi' },
                    { id: 'dp_terbayar', label: 'Cicilan / Parsial' },
                    { id: 'lunas', label: 'Lunas' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={paymentFilter === f.id}
                      onClick={() => setPaymentFilter(f.id)}
                      className="segmented-item text-[12px] whitespace-nowrap shrink-0"
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mobile Payment Cards */}
              <div className="md:hidden space-y-3">
                {displayedPayments.map(({ student, payment }) => {
                  const kwtNo = payment.receiptNo || payment.invoiceNo;
                  const remAfter =
                    payment.remainingBalanceAfter !== undefined
                      ? Number(payment.remainingBalanceAfter)
                      : Number(payment.remainingBalance || 0);
                  return (
                    <div
                      key={`m-${student.studentId}-${payment.id}`}
                      onContextMenu={(e) => handlePaymentContextMenu(e, student, payment)}
                      className="tactile-card p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                            {kwtNo}
                          </p>
                          <p className="text-[14.5px] font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                            {student.user.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[14px] font-semibold text-[var(--status-success)] tabular-nums">
                            {formatIDR(payment.amount)}
                          </span>
                          <button
                            type="button"
                            data-payment-action-menu
                            onClick={(e) => handlePaymentMenuButton(e, student, payment)}
                            aria-label={`Menu aksi ${kwtNo}`}
                            className="tactile-btn-secondary w-9 h-9 !rounded-xl"
                          >
                            <Menu size={16} strokeWidth={1.7} />
                          </button>
                        </div>
                      </div>

                      <div className="tactile-well p-3 text-[12px] space-y-0.5">
                        <p className="font-semibold text-[var(--text-primary)]">
                          {payment.packageTier} • {payment.durationMonths} Bulan ({payment.method})
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {payment.paidAtLabel} • Sisa: {formatIDR(remAfter)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block tactile-card w-full overflow-x-auto no-scrollbar">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg-track)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                      <th className="py-3.5 px-6 whitespace-nowrap">No. E-Kuitansi &amp; Tanggal</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Siswa</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Ref. E-Invoice</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Nominal Masuk</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Sisa Setelahnya</th>
                      <th className="py-3.5 px-6 text-right whitespace-nowrap">Dokumen &amp; Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                    {displayedPayments.map(({ student, payment }) => {
                      const kwtNo = payment.receiptNo || payment.invoiceNo;
                      const remAfter =
                        payment.remainingBalanceAfter !== undefined
                          ? Number(payment.remainingBalanceAfter)
                          : Number(payment.remainingBalance || 0);
                      return (
                        <tr
                          key={`${student.studentId}-${payment.id}`}
                          onContextMenu={(e) => handlePaymentContextMenu(e, student, payment)}
                          className="hover:bg-[var(--ghost-hover)] transition"
                        >
                          <td className="py-4 px-6">
                            <p className="font-mono font-semibold text-[var(--accent)] text-[12.5px] whitespace-nowrap">
                              {kwtNo}
                            </p>
                            <p className="text-[11.5px] text-[var(--text-muted)] whitespace-nowrap">
                              {payment.paidAtLabel} • {payment.method}
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => openControlForStudent(student)}
                              className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
                            >
                              {student.user.name}
                            </button>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-mono text-[12px] text-[var(--text-secondary)] whitespace-nowrap">
                              {payment.invoiceNo}
                            </p>
                            <p className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">
                              {payment.packageTier} • {payment.durationMonths} Bulan
                            </p>
                          </td>
                          <td className="py-4 px-4 font-semibold font-mono text-[var(--status-success)] tabular-nums whitespace-nowrap">
                            {formatIDR(payment.amount)}
                          </td>
                          <td className="py-4 px-4 font-semibold font-mono text-[var(--status-warning)] tabular-nums whitespace-nowrap">
                            {remAfter === 0 ? 'LUNAS' : formatIDR(remAfter)}
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap">
                            <button
                              type="button"
                              data-payment-action-menu
                              onClick={(e) => handlePaymentMenuButton(e, student, payment)}
                              aria-label={`Menu aksi ${kwtNo}`}
                              className="tactile-btn-secondary inline-flex w-9 h-9 !rounded-xl"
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
            </div>
          )}

          {/* TAB 4: MASTER VOUCHER CATALOG */}
          {tab === 'vouchers' && (
            <VoucherCatalogPanel
              catalog={voucherCatalog}
              students={students}
              onReload={loadData}
              showToast={showToast}
            />
          )}

          {/* TAB 5: SCHEDULES & RESCHEDULES */}
          {tab === 'schedules' && (
            <div className="space-y-5 lg:space-y-6">
              {pendingReschedules.length > 0 && (
                <section className="tactile-card border-l-[3px] !border-l-[var(--status-warning)] p-4 sm:p-6 space-y-3">
                  <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
                    Antrean Reschedule ({pendingReschedules.length})
                  </h2>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    {pendingReschedules.map(({ student, schedule }) => (
                      <div
                        key={`q-${student.studentId}-${schedule.id}`}
                        className="tactile-well p-4 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                            {student.user.name} • {schedule.title}
                          </p>
                          <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                            Semula: {schedule.dateLabel} ({schedule.shortTime}) →{' '}
                            <strong className="text-[var(--text-primary)]">
                              {schedule.rescheduleInfo?.newDate} ({schedule.rescheduleInfo?.newSlot})
                            </strong>
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'approve')}
                            className="tactile-btn-primary w-9 h-9 !rounded-xl"
                            aria-label="Setujui"
                          >
                            <CheckIcon size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResolveReschedule(student, schedule, 'reject')}
                            className="tactile-btn-secondary w-9 h-9 !rounded-xl"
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
                <span className="text-[13px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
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
                <div className="tactile-card w-full overflow-x-auto no-scrollbar">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[var(--bg-track)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] border-b border-[var(--border-hairline)]">
                        <th className="py-3.5 px-6 whitespace-nowrap">Tanggal &amp; Jam</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Materi Sesi</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                        <th className="py-3.5 px-6 text-right whitespace-nowrap">Kontrol Kehadiran</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)] text-[13px]">
                      {activeStudent.schedules.map((sch) => {
                        const isOverdueUnmarked =
                          sch.status === 'terjadwal' &&
                          String(sch.dateKey || '') < getTodayDateKey();
                        return (
                          <tr key={sch.id} className="hover:bg-[var(--ghost-hover)] transition">
                            <td className="py-3.5 px-6">
                              <p className="font-semibold text-[var(--text-primary)] whitespace-nowrap tabular-nums">
                                {sch.dateLabel}
                              </p>
                              <p className="text-[11.5px] font-mono text-[var(--text-muted)] whitespace-nowrap tabular-nums">
                                {sch.time}
                              </p>
                              {isOverdueUnmarked && (
                                <p className="text-[11px] font-semibold text-[var(--status-warning)] mt-0.5 whitespace-nowrap">
                                  Lewat tanggal • Belum selesai
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="font-semibold text-[var(--text-primary)]">{sch.title}</p>
                              <p className="text-[11.5px] text-[var(--text-secondary)]">{sch.topic}</p>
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
                                  ? 'Pending'
                                  : 'Terjadwal'}
                              </span>
                            </td>
                            <td className="py-3.5 px-6 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleToggleSchedule(activeStudent, sch)}
                                className={`h-8 px-3.5 text-[12px] whitespace-nowrap ${
                                  sch.status === 'selesai'
                                    ? 'tactile-btn-secondary'
                                    : 'tactile-btn-primary'
                                }`}
                              >
                                <CheckIcon size={14} />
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

          {/* TAB 6: ACADEMICS (MODULES & TASKS) */}
          {tab === 'academics' && (
            <div className="space-y-5 lg:space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <span className="text-[13px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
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
                    className="tactile-btn-primary h-10 px-4 text-[12.5px] whitespace-nowrap"
                  >
                    <ClipboardPlus size={15} />
                    <span>Tambah Tugas</span>
                  </button>
                )}
              </div>

              {activeStudent && (
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  <section className="tactile-card p-4 sm:p-6 space-y-4">
                    <h2 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
                      Progres Modul &amp; Roadmap ({activeStudent.modules.length})
                    </h2>
                    <div className="space-y-3">
                      {activeStudent.modules.map((mod) => {
                        const draft = moduleDrafts[mod.id] || {
                          status: mod.status,
                          progress: mod.progress,
                        };
                        return (
                          <div key={mod.id} className="tactile-well p-3.5 sm:p-4 space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                                  {mod.title}
                                </p>
                                <p className="text-[11.5px] text-[var(--text-muted)]">{mod.category}</p>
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
                                onClick={() => handleSaveModule(activeStudent, mod)}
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

                  <section className="tactile-card p-4 sm:p-6 space-y-4">
                    <h2 className="text-[15.5px] font-semibold text-[var(--text-primary)]">
                      Daftar Tugas &amp; Penilaian ({activeStudent.tasks.length})
                    </h2>

                    {activeStudent.tasks.length === 0 ? (
                      <p className="tactile-well text-[13px] text-[var(--text-muted)] py-8 text-center">
                        Belum ada tugas yang diberikan untuk {activeStudent.user.name}.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {activeStudent.tasks.map((task) => {
                          const draft = gradeDrafts[task.id] || {
                            score: task.score ?? 90,
                            feedback: task.feedback ?? '',
                          };
                          return (
                            <div key={task.id} className="tactile-well p-3.5 sm:p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                                    {task.title}
                                  </p>
                                  <p className="text-[11.5px] text-[var(--text-muted)]">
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
                                <div className="tactile-card p-3 text-[12.5px] space-y-2">
                                  <p className="text-[var(--text-secondary)]">{task.submittedAnswer}</p>
                                  {task.attachmentData &&
                                    (isImageAttachment(task) ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLightboxMedia({
                                            title: task.title,
                                            fileName: task.fileName || 'foto-jawaban.jpg',
                                            dataUrl: task.attachmentData,
                                          })
                                        }
                                        className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                                      >
                                        Perbesar Foto ({task.fileName})
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => openAttachmentInNewTab(task.attachmentData)}
                                        className="text-[12px] font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                                      >
                                        Buka PDF ({task.fileName})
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
                                  onClick={() => handleSaveGrade(activeStudent, task)}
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
            </div>
          )}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navigasi Admin Mobile"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-16 pb-[env(safe-area-inset-bottom)] bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] px-1 flex items-center justify-around"
        >
          {navItems.map((item) => {
            const { Icon } = item;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id !== 'students') setControlStudentId(null);
                }}
                className="relative flex flex-col items-center justify-center flex-1 py-2 select-none transition-colors duration-150 cursor-pointer"
              >
                {active && <span className="absolute top-0 w-7 h-0.5 rounded-full bg-[var(--accent)]" />}
                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    size={19}
                    active={active}
                    className={active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}
                  />
                  {item.count > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[15px] h-3.5 px-1 rounded-full bg-[var(--status-danger)] text-white text-[9px] font-bold leading-none flex items-center justify-center ring-2 ring-[var(--bg-surface)] tabular-nums">
                      {item.count > 9 ? '9+' : item.count}
                    </span>
                  )}
                </span>
                <span
                  className={`mt-1 text-[10px] whitespace-nowrap ${
                    active ? 'font-semibold text-[var(--accent)]' : 'font-medium text-[var(--text-secondary)]'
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
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center bg-black/55"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="tactile-panel w-full !rounded-t-2xl !rounded-b-none border-b-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Sesi Admin Aktif
                </p>
                <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate mt-0.5">
                  {firebaseUser?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileAccountOpen(false)}
                className="tactile-btn-secondary w-9 h-9"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <div className="tactile-card h-11 px-4 flex items-center justify-between gap-3">
                <span className="text-[13px] font-semibold text-[var(--text-primary)]">
                  Tema Tampilan
                </span>
                <ThemeSelector />
              </div>

              {pushSupported && (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() =>
                      pushEnabled ? disablePushNotifications() : enablePushNotifications()
                    }
                    className="tactile-card w-full h-11 px-4 text-[13px] font-semibold text-[var(--text-primary)] flex items-center justify-between cursor-pointer hover:bg-[var(--ghost-hover)]"
                  >
                    <span className="flex items-center gap-2">
                      <BellIcon
                        size={16}
                        active={pushEnabled}
                        className={pushEnabled ? 'text-[var(--status-success)]' : 'text-[var(--accent)]'}
                      />
                      <span>Notifikasi Push Admin</span>
                    </span>
                    <span
                      className={`text-[11.5px] font-semibold ${
                        pushEnabled ? 'text-[var(--status-success)]' : 'text-[var(--text-muted)]'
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
                      className="tactile-btn-secondary w-full h-10 px-4 text-[var(--accent)] text-[12.5px]"
                    >
                      Kirim Tes Notifikasi ke Perangkat Ini
                    </button>
                  )}
                </>
              )}
              <Link
                to="/"
                onClick={() => setMobileAccountOpen(false)}
                className="tactile-card w-full h-11 px-4 text-[13px] font-semibold text-[var(--text-primary)] flex items-center justify-between hover:bg-[var(--ghost-hover)]"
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
                className="tactile-btn-danger w-full h-11 px-4 text-[13px]"
              >
                <LogOut size={15} strokeWidth={1.6} />
                <span>Keluar Admin</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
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
            : `Hapus catatan pembayaran ${
                deleteTarget?.payment?.receiptNo || deleteTarget?.payment?.invoiceNo
              } milik ${deleteTarget?.student?.user?.name}? Sisa tagihan siswa otomatis dihitung ulang.`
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

      <OfficialDocumentModal
        isOpen={Boolean(docPreview)}
        onClose={() => setDocPreview(null)}
        mode={docPreview?.mode || 'invoice'}
        student={docPreview?.student?.user || null}
        payment={docPreview?.payment || null}
        payments={docPreview?.student?.payments || []}
        vouchers={docPreview?.student?.user?.vouchers || []}
        showToast={showToast}
      />

      {/* Context / Hamburger Menu for Student Rows */}
      {studentMenu && (
        <div
          data-student-action-menu
          role="menu"
          style={{ left: `${studentMenu.x}px`, top: `${studentMenu.y}px` }}
          className="tactile-panel fixed z-50 w-[240px] py-1.5"
        >
          <div className="px-3 py-1.5 border-b border-[var(--border-hairline)]">
            <p className="text-[11px] font-semibold text-[var(--text-muted)] truncate">
              {studentMenu.student.user.name}
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              openControlForStudent(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-semibold text-[var(--accent)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <SlidersHorizontal size={14} strokeWidth={1.7} className="shrink-0" />
            <span>Buka Halaman Kontrol Penuh</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDocPreview({ mode: 'invoice', student: studentMenu.student });
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <FileText size={14} strokeWidth={1.7} className="text-[var(--accent)] shrink-0" />
            <span>Lihat E-Invoice Terpusat</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setPaymentModalStudent(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <CreditCardIcon size={14} className="text-[var(--status-success)] shrink-0" />
            <span>Input Pembayaran Cepat</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setEditStudentTarget(studentMenu.student);
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <Pencil size={14} strokeWidth={1.7} className="text-[var(--text-secondary)] shrink-0" />
            <span>Edit Biodata Akun</span>
          </button>

          <div className="my-1 border-t border-[var(--border-hairline)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDeleteTarget({ type: 'student', student: studentMenu.student });
              setStudentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] flex items-center gap-2.5 cursor-pointer"
          >
            <Trash2 size={14} strokeWidth={1.7} className="shrink-0" />
            <span>Hapus Akun Siswa</span>
          </button>
        </div>
      )}

      {/* Context / Hamburger Menu for Payment Rows */}
      {paymentMenu && (
        <div
          data-payment-action-menu
          role="menu"
          style={{ left: `${paymentMenu.x}px`, top: `${paymentMenu.y}px` }}
          className="tactile-panel fixed z-50 w-[224px] py-1.5"
        >
          <div className="px-3 py-1.5 border-b border-[var(--border-hairline)]">
            <p className="font-mono text-[11px] font-semibold text-[var(--accent)] truncate">
              {paymentMenu.payment.receiptNo || paymentMenu.payment.invoiceNo}
            </p>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              {paymentMenu.student.user.name}
            </p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDocPreview({
                mode: 'receipt',
                student: paymentMenu.student,
                payment: paymentMenu.payment,
              });
              setPaymentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <FileText size={14} strokeWidth={1.7} className="text-[var(--accent)] shrink-0" />
            <span>Lihat E-Kuitansi</span>
          </button>

          <button
            type="button"
            role="menuitem"
            disabled={busyReceiptId === paymentMenu.payment.id}
            onClick={() => {
              const { student: s, payment: p } = paymentMenu;
              setPaymentMenu(null);
              handleDownloadReceiptRow(s, p);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer disabled:opacity-50"
          >
            {busyReceiptId === paymentMenu.payment.id ? (
              <Loader2 size={14} className="animate-spin text-[var(--accent)] shrink-0" />
            ) : (
              <Download size={14} strokeWidth={1.7} className="text-[var(--status-success)] shrink-0" />
            )}
            <span>Unduh PDF E-Kuitansi</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setEditPaymentTarget({
                student: paymentMenu.student,
                payment: paymentMenu.payment,
              });
              setPaymentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] flex items-center gap-2.5 cursor-pointer"
          >
            <Pencil size={14} strokeWidth={1.7} className="text-[var(--text-secondary)] shrink-0" />
            <span>Edit Pembayaran</span>
          </button>

          <div className="my-1 border-t border-[var(--border-hairline)]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setDeleteTarget({
                type: 'payment',
                student: paymentMenu.student,
                payment: paymentMenu.payment,
              });
              setPaymentMenu(null);
            }}
            className="w-full px-3 py-2 text-left text-[12.5px] font-semibold text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] flex items-center gap-2.5 cursor-pointer"
          >
            <Trash2 size={14} strokeWidth={1.7} className="shrink-0" />
            <span>Hapus Pembayaran</span>
          </button>
        </div>
      )}

      {/* Lightbox Media */}
      {lightboxMedia && (
        <div
          onClick={() => setLightboxMedia(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="tactile-panel max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-4 sm:px-6 py-4 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[15px] sm:text-[16px] font-semibold text-[var(--text-primary)] truncate">
                  {lightboxMedia.title}
                </h3>
                <p className="text-[12px] text-[var(--text-muted)] truncate">{lightboxMedia.fileName}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxMedia.dataUrl}
                  download={lightboxMedia.fileName}
                  className="tactile-btn-primary h-9 px-3 sm:px-3.5 text-[12px] sm:text-[12.5px] whitespace-nowrap"
                >
                  Unduh
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxMedia(null)}
                  className="tactile-btn-secondary w-9 h-9"
                  aria-label="Tutup pratinjau"
                >
                  <XIcon size={16} />
                </button>
              </div>
            </div>
            <div className="p-3 sm:p-4 bg-[#09090b] flex-1 overflow-auto flex items-center justify-center">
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
