import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarClock,
  ShieldCheck,
  Layers,
  Lock,
} from 'lucide-react';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import { useApp } from '../context/AppContext';
import { PACKAGE_TIERS, DURATION_PACKAGES, formatIDR } from '../data/packageCatalog';
import {
  getTodayDateKey,
  countCompletedSessions,
  getNextUpcomingSession,
} from '../lib/scheduleUtils';
import ProgressBar from '../components/ui/ProgressBar';
import GuardianStatusPill from '../components/ui/GuardianStatusPill';
import AnimatedFlameIcon from '../components/ui/AnimatedFlameIcon';
import {
  IconModulInteraktif,
  IconLatihanSoal,
  IconKirimTugas,
  IconVideoBelajar,
  IconDokumenPDF,
  IconRaportProgres,
} from '../components/ui/QuickMenuIcons';
import RescheduleModal from '../components/modals/RescheduleModal';
import RaportModal from '../components/modals/RaportModal';

const quickMenus = [
  {
    label: 'Modul Interaktif',
    to: '/modul?filter=interaktif',
    icon: IconModulInteraktif,
  },
  {
    label: 'Latihan Soal',
    to: '/modul?filter=latihan',
    icon: IconLatihanSoal,
  },
  {
    label: 'Kirim Tugas',
    to: '/tugas',
    icon: IconKirimTugas,
  },
  {
    label: 'Video Belajar',
    to: '/modul?filter=video',
    icon: IconVideoBelajar,
  },
  {
    label: 'Dokumen PDF',
    to: '/modul?filter=pdf',
    icon: IconDokumenPDF,
  },
  {
    label: 'Raport & Progres',
    action: 'raport',
    icon: IconRaportProgres,
  },
];

export default function Dashboard() {
  const { user, role, schedules, lockScroll, unlockScroll } = useApp();
  const navigate = useNavigate();

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [raportOpen, setRaportOpen] = useState(false);
  const [maintenanceDialogOpen, setMaintenanceDialogOpen] = useState(false);

  useEffect(() => {
    if (!maintenanceDialogOpen) return;
    lockScroll();
    return () => unlockScroll();
  }, [maintenanceDialogOpen, lockScroll, unlockScroll]);

  const activePkg = user.activePackage || {
    tierCode: 'GROW',
    durationCode: 'FOUNDATION',
    durationMonths: 3,
    sessionsPerMonth: 4,
    minutesPerSession: 60,
    pricePerMonth: 200000,
    totalSessions: 12,
    completedSessions: 3,
    startDate: '14 Nov 2026',
    endDate: '06 Feb 2027',
    billingStatus: 'lunas',
  };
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="px-4 pt-4 pb-6 space-y-4"
    >
      {/* Top App Bar */}
      <header className="flex items-center justify-between gap-3">
        <img
          src={logoNavy}
          alt="KAVIO Academy"
          className="h-7 w-auto object-contain shrink-0"
        />

        <button
          type="button"
          onClick={() => navigate('/profil')}
          className="flex items-center gap-2.5 text-right min-w-0"
        >
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-[#0F172A] truncate">
              {isWali ? user.guardianName : user.name}
            </p>
            <p className="text-[11px] font-medium text-[#475569] truncate">
              {isWali ? `Wali • ${user.name}` : `Siswa • ${user.level}`}
            </p>
          </div>
          <div className="w-9 h-9 rounded-full bg-[#0F294A] text-white font-bold text-[13px] flex items-center justify-center shrink-0 ring-2 ring-slate-200">
            {(isWali ? user.guardianName : user.name)
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()}
          </div>
        </button>
      </header>

      {/* Mode Pantauan Wali Murid Banner */}
      {isWali && (
        <div className="p-4 rounded-2xl bg-white shadow-[0_8px_24px_-6px_rgba(15,23,42,0.1)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[12.5px] font-bold text-[#0F172A]">
              Mode Pantauan Wali Murid — Ananda {user.name}
            </p>
            <p className="text-[11.5px] text-[#475569] mt-0.5 leading-snug">
              Pantau kehadiran, nilai tugas, dan catatan pengajar secara real-time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRaportOpen(true)}
            className="shrink-0 px-3.5 py-2 rounded-xl bg-[#0F294A] hover:bg-[#0F172A] text-white text-[11.5px] font-semibold transition whitespace-nowrap"
          >
            Catatan Guru
          </button>
        </div>
      )}

      {/* Status & Streak Strip */}
      <div className="flex items-center justify-between gap-2 min-h-[28px]">
        <GuardianStatusPill
          text={isWali ? `Siswa: ${user.name}` : `Wali: ${user.guardianName}`}
        />

        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-amber-900 text-[11px] font-bold whitespace-nowrap shrink-0">
          <AnimatedFlameIcon className="w-4 h-4 shrink-0" />
          <span>{user.streakDays} Hari Belajar</span>
        </div>
      </div>

      {/* Hero Card — Sesi Hari Ini (3D Tactile Style, 2 Colors: Deep Navy & White) */}
      <section className="rounded-3xl bg-[#0F294A] text-white p-5 border-t border-white/15 border-b-[5px] border-b-[#071629] shadow-[0_12px_24px_-8px_rgba(15,41,74,0.45)] relative overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/80 uppercase tracking-wider">
              <CalendarClock size={13} className="text-white/80" />
              {isSessionToday ? 'Sesi Hari Ini' : `Jadwal Terdekat • ${todaySession.dateLabel}`}
            </span>
            <h2 className="text-[18px] font-bold text-white mt-1 leading-snug">
              {todaySession.title}
            </h2>
          </div>
          {todaySession.status === 'menunggu_konfirmasi' && (
            <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10.5px] font-semibold whitespace-nowrap">
              Menunggu Konfirmasi
            </span>
          )}
        </div>

        <p className="text-[13px] text-white/85 mt-2 leading-relaxed">
          {todaySession.shortTime}
        </p>

        {todaySession.rescheduleInfo && (
          <p className="text-[11.5px] text-white/80 mt-1.5">
            Usulan baru: {todaySession.rescheduleInfo.newDate} ({todaySession.rescheduleInfo.newSlot})
          </p>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setRescheduleOpen(true)}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 border-b-[3px] border-slate-300 active:border-b-0 active:translate-y-[2px] text-[#0F294A] text-[12.5px] font-bold transition-all whitespace-nowrap shadow-sm"
          >
            Ajukan Reschedule
          </button>
        </div>
      </section>

      {/* Kartu Progres Bimbingan */}
      <section
        onClick={() => navigate('/jadwal')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && navigate('/jadwal')}
        className="rounded-3xl bg-white p-4 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] space-y-2.5 cursor-pointer active:scale-[0.99] transition"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-bold text-[#0F172A]">Progres Bimbingan</h3>
            <p className="text-[12px] text-[#475569] mt-0.5">
              {completedSessions} dari {totalSessions} Sesi Selesai
            </p>
          </div>
          <span className="text-[20px] font-extrabold text-[#0F294A] tabular-nums">
            {guidanceProgressPct}%
          </span>
        </div>

        <ProgressBar value={guidanceProgressPct} barClassName="bg-[#10B981]" />
      </section>

      {/* Menu Fitur Cepat (Hanya untuk Akun Siswa; Akun Wali khusus memantau) */}
      {!isWali && (
        <section className="space-y-2.5">
          <h3 className="text-[15px] font-semibold text-[#0F172A]">Menu Fitur Cepat</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {quickMenus.map((item) => {
              const Icon = item.icon;
              return (
                <motion.button
                  key={item.label}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    if (item.action === 'raport') {
                      setRaportOpen(true);
                    } else {
                      navigate(item.to);
                    }
                  }}
                  className="bg-white border border-slate-200/90 rounded-2xl py-3.5 px-2.5 flex flex-col items-center justify-center text-center gap-2 shadow-xs hover:border-slate-300 transition"
                >
                  <Icon className="w-10 h-10" />
                  <span className="text-[11.5px] font-semibold text-[#0F172A] leading-tight">
                    {item.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </section>
      )}

      {/* Paket Belajar Aktif (Terkunci / Dalam Perbaikan) */}
      <section className="relative rounded-3xl bg-white p-4 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] overflow-hidden">
        <div className="space-y-3 pointer-events-none select-none opacity-65" aria-hidden="true">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-[#EFF6FF] text-[#0F294A] flex items-center justify-center shrink-0">
                <Layers size={19} />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                  Paket Belajar Aktif
                </p>
                <h3 className="text-[15px] font-extrabold text-[#0F172A] truncate">
                  Paket {activeTier.name} • {activeDuration.shortName}
                </h3>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                activePkg.billingStatus === 'lunas'
                  ? 'bg-[#ECFDF5] text-[#047857]'
                  : activePkg.billingStatus === 'dp_terbayar'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-blue-50 text-[#1D4ED8]'
              }`}
            >
              {activePkg.billingStatus === 'lunas'
                ? 'Lunas'
                : activePkg.billingStatus === 'dp_terbayar'
                ? 'DP Terbayar'
                : 'Menunggu Verifikasi'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[12px] text-[#475569] bg-slate-50 rounded-xl px-3 py-2">
            <span>
              {activePkg.sessionsPerMonth} Sesi/Bln ({activePkg.minutesPerSession} mnt) • {activePkg.startDate} – {activePkg.endDate}
            </span>
            <span className="font-bold text-[#0F294A] whitespace-nowrap ml-2">
              {formatIDR(activePkg.pricePerMonth)}/bln
            </span>
          </div>

          {isWali ? (
            <div className="grid grid-cols-2 gap-2">
              <div className="py-2.5 px-3 rounded-xl bg-[#2563EB] text-white text-[12.5px] font-bold text-center whitespace-nowrap">
                Perpanjang / Ganti
              </div>
              <div className="py-2.5 px-3 rounded-xl bg-slate-100 text-[#0F172A] text-[12.5px] font-bold text-center whitespace-nowrap">
                Riwayat Bayar
              </div>
            </div>
          ) : (
            <div className="w-full py-2.5 px-3 rounded-xl bg-slate-100 text-[#0F294A] text-[12.5px] font-bold text-center whitespace-nowrap">
              Lihat Detail Paket & Riwayat Pembayaran
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMaintenanceDialogOpen(true)}
          aria-label="Fitur sedang dalam perbaikan"
          className="absolute inset-0 z-10 bg-slate-900/45 backdrop-blur-[1.5px] flex items-center justify-center cursor-pointer transition hover:bg-slate-900/50 active:bg-slate-900/55"
        >
          <span className="w-12 h-12 rounded-2xl bg-slate-950/75 text-white shadow-lg flex items-center justify-center">
            <Lock size={22} strokeWidth={2.2} />
          </span>
        </button>
      </section>

      {/* Banner Pantauan Wali Murid */}
      <section className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-[#10B981]" />
            <h3 className="text-[14px] font-bold text-[#0F172A]">
              Pantauan Wali Murid
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setRaportOpen(true)}
            className="text-[11.5px] font-semibold text-[#2563EB] hover:underline whitespace-nowrap"
          >
            Detail
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] text-[#475569]">Kehadiran</p>
            <p className="text-[15px] font-bold text-[#10B981] mt-0.5">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
            <p className="text-[11px] text-[#475569]">Tugas Terkirim</p>
            <p className="text-[15px] font-bold text-[#0F294A] mt-0.5">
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

      {createPortal(
        <AnimatePresence>
          {maintenanceDialogOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMaintenanceDialogOpen(false)}
                className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]"
              />
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="maintenance-dialog-title"
                initial={{ opacity: 0, scale: 0.94, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 8 }}
                transition={{ duration: 0.18 }}
                className="relative z-10 w-full max-w-[340px] rounded-3xl bg-white p-6 shadow-2xl text-center space-y-4"
              >
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0F294A] mx-auto flex items-center justify-center">
                  <Lock size={22} />
                </div>
                <div className="space-y-1.5">
                  <h3 id="maintenance-dialog-title" className="text-[16px] font-bold text-[#0F172A]">
                    Fitur Dalam Perbaikan
                  </h3>
                  <p className="text-[13px] text-[#475569] leading-relaxed">
                    Fitur ini sedang dalam perbaikan. Silakan coba lagi nanti.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMaintenanceDialogOpen(false)}
                  className="w-full py-3 rounded-xl bg-[#0F294A] hover:bg-[#0F172A] text-white text-[13.5px] font-bold transition cursor-pointer"
                >
                  Oke
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </motion.div>
  );
}
