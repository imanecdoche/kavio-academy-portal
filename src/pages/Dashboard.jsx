import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, MapPin, ArrowUpRight, Video, FileText, Award, Ticket, Receipt } from 'lucide-react';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import logoWhite from '../assets/kavio_academy_logo_white.png';
import { useApp } from '../context/AppContext';
import { PACKAGE_TIERS, DURATION_PACKAGES, formatIDR } from '../data/packageCatalog';
import { computePackageFinancials } from '../lib/billingEngine';
import {
  getTodayDateKey,
  countCompletedSessions,
  getNextUpcomingSession,
} from '../lib/scheduleUtils';
import ProgressBar from '../components/ui/ProgressBar';
import RescheduleModal from '../components/modals/RescheduleModal';
import RaportModal from '../components/modals/RaportModal';
import {
  BookOpenIcon,
  ClipboardCheckIcon,
  CalendarIcon,
  BellIcon,
  XIcon,
} from '../components/icons';

const quickMenus = [
  { label: 'Modul Interaktif', to: '/modul?filter=interaktif', icon: BookOpenIcon },
  { label: 'Latihan Soal', to: '/modul?filter=latihan', icon: ClipboardCheckIcon },
  { label: 'Kirim Tugas', to: '/tugas', icon: ArrowUpRight },
  { label: 'Video Belajar', to: '/modul?filter=video', icon: Video },
  { label: 'Dokumen PDF', to: '/modul?filter=pdf', icon: FileText },
  { label: 'Raport Progres', action: 'raport', icon: Award },
];

export default function Dashboard() {
  const {
    user,
    role,
    resolvedTheme,
    schedules,
    payments,
    pushSupported,
    pushEnabled,
    pushPermission,
    pushBusy,
    enablePushNotifications,
  } = useApp();
  const navigate = useNavigate();

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [raportOpen, setRaportOpen] = useState(false);
  const [pushBannerDismissed, setPushBannerDismissed] = useState(false);

  const studentVouchers = Array.isArray(user.vouchers) ? user.vouchers : [];
  const availableVouchers = studentVouchers.filter((v) => v.status !== 'applied');
  const activePromo = availableVouchers[0] || null;

  const activePkg = computePackageFinancials(user.activePackage || {}, payments, studentVouchers);
  const activeTier = PACKAGE_TIERS[activePkg.tierCode] || PACKAGE_TIERS.GROW;
  const activeDuration = DURATION_PACKAGES[activePkg.durationCode] || DURATION_PACKAGES.FOUNDATION;

  const todayKey = getTodayDateKey();
  const todaySession =
    schedules.find((s) => s.dateKey === todayKey && s.status !== 'selesai') ||
    getNextUpcomingSession(schedules) ||
    schedules[0];
  const isSessionToday = todaySession?.dateKey === todayKey;

  const totalSessions = schedules.length;
  const completedSessions = countCompletedSessions(schedules);
  const guidanceProgressPct =
    totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

  const isWali = role === 'wali';
  const isLunas = activePkg.remainingBalance === 0;
  const billingStatusLabel = isLunas
    ? 'Lunas'
    : activePkg.paidAmountTotal > 0
    ? 'Cicilan'
    : 'Belum Bayar';
  const billingStatusCls = isLunas
    ? 'text-[var(--status-success)]'
    : activePkg.paidAmountTotal > 0
    ? 'text-[var(--status-warning)]'
    : 'text-[var(--status-danger)]';

  const displayName = isWali ? user.guardianName : user.name;
  const initials = displayName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="px-4 pt-4 pb-6 space-y-4">
      {/* Top Identity Header */}
      <header className="flex items-center justify-between gap-3 py-1">
        <img
          src={resolvedTheme === 'dark' ? logoWhite : logoNavy}
          alt="KAVIO Academy"
          className="h-7 w-auto object-contain shrink-0"
        />

        <button
          type="button"
          onClick={() => navigate('/profil')}
          className="flex items-center gap-2.5 text-right min-w-0 cursor-pointer group"
        >
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--text-primary)] truncate leading-4">
              {displayName}
            </p>
            <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate leading-4">
              {isWali ? `Wali ${user.name}` : user.level}
            </p>
          </div>
          <div className="w-10 h-10 rounded-full bg-[var(--bg-thumb)] border border-[var(--border-elevated)] shadow-[var(--shadow-elevated)] text-[var(--text-primary)] font-semibold text-[13px] flex items-center justify-center shrink-0">
            {initials}
          </div>
        </button>
      </header>

      {/* Hairline Context Bar */}
      <div className="flex items-center justify-between gap-3 py-2 border-y border-[var(--border-hairline)] text-[12px] text-[var(--text-secondary)]">
        <span className="truncate font-medium">
          {isWali ? `Siswa: ${user.name}` : `Wali: ${user.guardianName}`}
        </span>
        <span className="font-semibold text-[var(--text-primary)] whitespace-nowrap tabular-nums">
          {user.streakDays} Hari Aktif
        </span>
      </div>

      {/* Push Notification Opt-In Banner */}
      {pushSupported && !pushEnabled && pushPermission !== 'denied' && !pushBannerDismissed && (
        <div className="tactile-card p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <BellIcon size={18} className="text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--text-primary)] leading-5">
                Aktifkan Pengingat &amp; Notifikasi
              </p>
              <p className="text-[11.5px] text-[var(--text-secondary)] leading-4 mt-0.5">
                Terima info nilai tugas, E-Kuitansi, jatuh tempo tagihan, dan pengingat sesi.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={pushBusy}
              onClick={enablePushNotifications}
              className="tactile-btn-primary h-8 px-3 text-[12px] whitespace-nowrap"
            >
              {pushBusy ? 'Memproses...' : 'Aktifkan'}
            </button>
            <button
              type="button"
              onClick={() => setPushBannerDismissed(true)}
              aria-label="Tutup ajakan notifikasi"
              className="tactile-btn-ghost w-8 h-8 rounded-full"
            >
              <XIcon size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Primary Session Focus Card */}
      {todaySession && (
        <section className="tactile-panel p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                <CalendarIcon size={15} className="text-[var(--accent)] shrink-0" />
                <span>{isSessionToday ? 'Sesi Hari Ini' : `Sesi Berikutnya • ${todaySession.dateLabel}`}</span>
              </span>
              <h2 className="text-[18px] font-semibold text-[var(--text-primary)] leading-6">
                {todaySession.title}
              </h2>
            </div>

            {todaySession.status === 'menunggu_konfirmasi' && (
              <span className="text-[11px] font-semibold text-[var(--status-warning)] whitespace-nowrap shrink-0">
                Menunggu Konfirmasi
              </span>
            )}
          </div>

          <div className="tactile-well p-3 space-y-1.5 text-[13px] leading-5">
            <p className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
              <Clock size={15} className="shrink-0 text-[var(--text-secondary)]" />
              <span className="whitespace-nowrap tabular-nums">{todaySession.time}</span>
              <span className="text-[var(--text-muted)]">•</span>
              <span className="truncate">{todaySession.teacher}</span>
            </p>
            <p className="flex items-center gap-2 text-[var(--text-secondary)]">
              <MapPin size={15} className="shrink-0 text-[var(--text-muted)]" />
              <span className="truncate">{todaySession.location}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-0.5">
            {!isWali ? (
              <button
                type="button"
                onClick={() => navigate('/modul')}
                className="tactile-btn-primary h-10 px-3 text-[13px] whitespace-nowrap"
              >
                Buka Materi
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setRaportOpen(true)}
                className="tactile-btn-primary h-10 px-3 text-[13px] whitespace-nowrap"
              >
                Raport Siswa
              </button>
            )}
            <button
              type="button"
              onClick={() => setRescheduleOpen(true)}
              className="tactile-btn-secondary h-10 px-3 text-[13px] whitespace-nowrap"
            >
              Ajukan Reschedule
            </button>
          </div>
        </section>
      )}

      {/* Progres Bimbingan */}
      <section
        onClick={() => navigate('/jadwal')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && navigate('/jadwal')}
        className="tactile-card hover:bg-[var(--bg-surface-elevated)] p-4 space-y-3 cursor-pointer transition-colors"
      >
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Progres Bimbingan</h3>
            <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
              {completedSessions} dari {totalSessions} sesi selesai
            </p>
          </div>
          <span className="text-[20px] font-semibold font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
            {guidanceProgressPct}%
          </span>
        </div>

        <ProgressBar value={guidanceProgressPct} />
      </section>

      {/* Menu Fitur Cepat (Siswa) */}
      {!isWali && (
        <section className="space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] px-1">
            Akses Cepat
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {quickMenus.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    if (item.action === 'raport') {
                      setRaportOpen(true);
                    } else {
                      navigate(item.to);
                    }
                  }}
                  className="tactile-card hover:bg-[var(--bg-surface-elevated)] active:translate-y-[0.5px] p-3 flex flex-col items-start justify-between gap-3 text-left transition-all duration-150 cursor-pointer"
                >
                  <Icon size={20} className="text-[var(--accent)]" />
                  <span className="text-[12px] font-medium text-[var(--text-primary)] leading-4">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Kartu Voucher Aktif — HANYA tampil jika Admin benar-benar menyematkan voucher yang belum dipakai */}
      {activePromo && (
        <section className="tactile-card border-l-[3px] !border-l-[var(--accent)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Ticket size={15} strokeWidth={1.6} className="shrink-0" />
              <span>{activePromo.eyebrow || 'Voucher Dimiliki'}</span>
            </span>
            {activePromo.code && (
              <span className="font-mono text-[11px] font-semibold text-[var(--text-secondary)] whitespace-nowrap">
                {activePromo.code}
              </span>
            )}
          </div>

          <div className="space-y-0.5">
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)] leading-5">
              {activePromo.title}
            </h3>
            {activePromo.description && (
              <p className="text-[13px] text-[var(--text-secondary)] leading-5">
                {activePromo.description}
              </p>
            )}
          </div>

          <div className="pt-2.5 border-t border-dashed border-[var(--border-hairline)] flex items-center justify-between gap-3">
            <span className="text-[11px] font-medium text-[var(--text-muted)] leading-4 truncate">
              {activePromo.validUntilLabel
                ? `Berlaku s.d. ${activePromo.validUntilLabel}`
                : activePromo.note ||
                  (availableVouchers.length > 1
                    ? `+${availableVouchers.length - 1} voucher lainnya tersedia`
                    : 'Dikelola langsung oleh Admin KAVIO')}
            </span>
            <button
              type="button"
              onClick={() => navigate('/paket')}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lihat Voucher</span>
              <ArrowUpRight size={14} strokeWidth={1.7} />
            </button>
          </div>
        </section>
      )}

      {/* Paket Belajar Aktif, Rincian Investasi & E-Invoice (Terbuka Penuh) */}
      <section className="tactile-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Paket Belajar &amp; Investasi
            </p>
            <h3 className="text-[15px] font-semibold text-[var(--text-primary)] truncate mt-0.5">
              Paket {activeTier.name} • {activePkg.durationMonths} Bulan
            </h3>
          </div>
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 ${billingStatusCls}`}
          >
            {billingStatusLabel}
          </span>
        </div>

        <div className="tactile-well p-3 grid grid-cols-2 gap-2.5 text-[12px]">
          <div>
            <p className="text-[10.5px] text-[var(--text-muted)]">Grand Total Kewajiban</p>
            <p className="font-mono font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {formatIDR(activePkg.grandTotalAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10.5px] text-[var(--text-muted)]">Sisa Kewajiban</p>
            <p
              className={`font-mono font-semibold mt-0.5 tabular-nums whitespace-nowrap ${
                isLunas ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
              }`}
            >
              {formatIDR(activePkg.remainingBalance)}
            </p>
          </div>
          <div className="col-span-2 pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span className="truncate">
              {activePkg.totalSessions} Sesi ({activeDuration.name}) • {activePkg.startDate} –{' '}
              {activePkg.endDate}
            </span>
            {!isLunas && activePkg.dueDateLabel && activePkg.dueDateLabel !== '-' && (
              <span className="text-[var(--status-warning)] font-semibold whitespace-nowrap shrink-0 tabular-nums">
                Tempo: {activePkg.dueDateLabel}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/paket')}
          className="tactile-btn-secondary w-full h-10 text-[12.5px] whitespace-nowrap"
        >
          <Receipt size={15} />
          <span>Detail Paket, E-Invoice &amp; E-Kuitansi PDF</span>
        </button>
      </section>

      {/* Ringkasan Pantauan Wali Murid */}
      <section className="tactile-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">Pantauan Wali Murid</h3>
          <button
            type="button"
            onClick={() => setRaportOpen(true)}
            className="text-[12px] font-medium text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
          >
            Lihat Detail
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="tactile-well p-3">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Kehadiran</p>
            <p className="text-[16px] font-semibold font-mono text-[var(--status-success)] mt-0.5 tabular-nums">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="tactile-well p-3">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Tugas Terkirim</p>
            <p className="text-[16px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums">
              {user.stats.tasksCompleted}/{user.stats.tasksTotal}
            </p>
          </div>
        </div>
      </section>

      <RescheduleModal
        isOpen={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        session={todaySession}
      />
      <RaportModal isOpen={raportOpen} onClose={() => setRaportOpen(false)} />
    </div>
  );
}
