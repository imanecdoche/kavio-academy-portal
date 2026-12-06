import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, Calendar, CalendarOff, Clock, MapPin, UserCheck, CalendarClock } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import RescheduleModal from '../components/modals/RescheduleModal';
import { useApp } from '../context/AppContext';
import { getMergedScheduleNotifications } from '../lib/notificationUtils';

const MONTH_SHORT_MAP = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDayCardMeta(dateKey, dateLabel) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return {
    key: dateKey,
    month: MONTH_SHORT_MAP[m - 1] || '',
    date: String(d),
    fullDate: dateLabel,
  };
}

export default function Schedule() {
  const { schedules, notifications, showToast } = useApp();
  const navigate = useNavigate();
  const todayKey = getTodayDateKey();

  const unreadNotifCount = useMemo(
    () =>
      getMergedScheduleNotifications(notifications, schedules).filter((n) => !n.isRead).length,
    [notifications, schedules]
  );

  // Only show date cards for dates that actually have a scheduled session, sorted chronologically
  const sessionDays = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const s of schedules) {
      if (!seen.has(s.dateKey)) {
        seen.add(s.dateKey);
        list.push(getDayCardMeta(s.dateKey, s.dateLabel));
      }
    }
    return list.sort((a, b) => a.key.localeCompare(b.key));
  }, [schedules]);

  const nextSession = useMemo(() => {
    return schedules
      .filter((s) => s.status !== 'selesai' && s.dateKey >= todayKey)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))[0] || null;
  }, [schedules, todayKey]);

  const nextSessionId = nextSession?.id || null;
  const preferredDefaultKey = useMemo(() => {
    const todayMatch = schedules.find((s) => s.dateKey === todayKey);
    if (todayMatch) return todayMatch.dateKey;
    return nextSession?.dateKey || sessionDays[0]?.key || todayKey;
  }, [schedules, nextSession, sessionDays, todayKey]);

  const [selectedDay, setSelectedDay] = useState(preferredDefaultKey);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);

  const dateStripRef = useRef(null);
  const dateCardRefs = useRef({});
  const dragState = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 });

  useEffect(() => {
    if (!sessionDays.some((d) => d.key === selectedDay)) {
      setSelectedDay(preferredDefaultKey);
    }
  }, [sessionDays, selectedDay, preferredDefaultKey]);

  // Smoothly snap active date card to the horizontal center of the strip
  useEffect(() => {
    const strip = dateStripRef.current;
    const card = dateCardRefs.current[selectedDay];
    if (!strip || !card) return;

    const targetLeft = card.offsetLeft - strip.clientWidth / 2 + card.offsetWidth / 2;
    strip.scrollTo({ left: targetLeft, behavior: 'smooth' });
  }, [selectedDay, sessionDays]);

  const handleStripPointerDown = (e) => {
    const strip = dateStripRef.current;
    if (!strip) return;
    dragState.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      scrollLeft: strip.scrollLeft,
    };
  };

  const handleStripPointerMove = (e) => {
    if (!dragState.current.active) return;
    const strip = dateStripRef.current;
    if (!strip) return;
    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 4) {
      dragState.current.moved = true;
    }
    strip.scrollLeft = dragState.current.scrollLeft - dx;
  };

  const handleStripPointerUp = () => {
    dragState.current.active = false;
  };

  const activeSession = useMemo(
    () => schedules.find((s) => s.dateKey === selectedDay) || null,
    [schedules, selectedDay]
  );

  const allSchedulesSorted = useMemo(() => {
    return [...schedules].sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [schedules]);

  const isSelectedActuallyToday = activeSession?.dateKey === todayKey;
  const isActiveCompleted =
    activeSession &&
    (activeSession.status === 'selesai' || activeSession.dateKey < todayKey);
  const isActiveWaiting = activeSession?.status === 'menunggu_konfirmasi';
  const canRescheduleActive =
    Boolean(activeSession) && activeSession.id === nextSessionId && !isActiveWaiting;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <TopHeader
        title="Jadwal Kelas"
        rightAction={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate('/jadwal/notifikasi')}
              aria-label="Notifikasi perubahan jadwal"
              className="relative w-9 h-9 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 transition cursor-pointer"
            >
              <Bell size={19} />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EF4444] ring-2 ring-[#F8FAFC]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => showToast('Menampilkan tanggal yang memiliki sesi belajar.', 'info')}
              aria-label="Info kalender"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 transition cursor-pointer"
            >
              <Calendar size={19} />
            </button>
          </div>
        }
      />

      <div className="px-4 pt-3 pb-6 space-y-4">
        {/* Session-Only Scrollable Date Strip (3D Tactile: Green=Done, Blue=Next, White=Upcoming) */}
        {sessionDays.length > 0 && (
          <div
            ref={dateStripRef}
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerLeave={handleStripPointerUp}
            className="flex items-center gap-2.5 overflow-x-auto snap-x snap-mandatory no-scrollbar py-2 px-[calc(50%-30px)] cursor-grab active:cursor-grabbing select-none touch-pan-x"
          >
            {sessionDays.map((day) => {
              const active = selectedDay === day.key;
              const daySession = schedules.find((s) => s.dateKey === day.key);
              const isDayCompleted =
                daySession && (daySession.status === 'selesai' || daySession.dateKey < todayKey);
              const isDayNext = daySession && daySession.id === nextSessionId;

              let colorStyle =
                'bg-white text-[#0F172A] border border-slate-200 border-b-[4px] border-b-slate-300 shadow-xs';
              if (isDayCompleted) {
                colorStyle =
                  'bg-[#10B981] text-white border border-emerald-500 border-b-[4px] border-b-[#059669] shadow-sm';
              } else if (isDayNext) {
                colorStyle =
                  'bg-[#2563EB] text-white border border-blue-500 border-b-[4px] border-b-[#1D4ED8] shadow-sm';
              }

              return (
                <button
                  key={day.key}
                  ref={(el) => {
                    dateCardRefs.current[day.key] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (!dragState.current.moved) {
                      setSelectedDay(day.key);
                    }
                  }}
                  className={`w-[60px] py-2.5 px-2 rounded-2xl snap-center flex flex-col items-center justify-center transition-all shrink-0 active:border-b active:translate-y-[2px] ${colorStyle} ${
                    active ? 'ring-2 ring-[#0F294A] ring-offset-2 scale-[1.04]' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <span className="text-[11px] font-semibold opacity-90">{day.month}</span>
                  <span className="text-[16px] font-extrabold mt-0.5 leading-tight">
                    {day.date}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Session Hero Card or Empty State */}
        {activeSession ? (
          <section className="rounded-3xl bg-[#0F294A] text-white p-5 border-t border-white/15 border-b-[5px] border-b-[#071629] shadow-[0_12px_24px_-8px_rgba(15,41,74,0.45)] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white/80 uppercase tracking-wider">
                  <CalendarClock size={13} className="text-white/80" />
                  {isSelectedActuallyToday ? 'Hari Ini' : activeSession.dateLabel}
                </span>
                <h2 className="text-[18px] font-bold text-white mt-1 leading-snug">
                  {activeSession.title}
                </h2>
              </div>
              {isActiveWaiting && (
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10.5px] font-semibold whitespace-nowrap">
                  Menunggu Konfirmasi
                </span>
              )}
              {isActiveCompleted && (
                <span className="px-2.5 py-1 rounded-full bg-white/15 text-white text-[10.5px] font-semibold whitespace-nowrap">
                  Selesai
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-[12.5px] text-white/90">
              <p className="flex items-center gap-2 font-semibold text-white">
                <Clock size={14} className="shrink-0 text-white/85" />
                {activeSession.time} • {activeSession.location}
              </p>
              <p className="flex items-center gap-2 text-white/85">
                <UserCheck size={14} className="shrink-0 text-white/85" />
                Materi: {activeSession.topic} • Bersama {activeSession.teacher}
              </p>
              {activeSession.rescheduleInfo && (
                <p className="flex items-center gap-2 text-white/80 text-[12px]">
                  <MapPin size={14} className="shrink-0 text-white/80" />
                  Usulan: {activeSession.rescheduleInfo.newDate} (
                  {activeSession.rescheduleInfo.newSlot})
                </p>
              )}
            </div>

            {canRescheduleActive && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(activeSession)}
                  className="w-full py-3 rounded-xl bg-white hover:bg-slate-50 border-b-[3px] border-slate-300 active:border-b-0 active:translate-y-[2px] text-[#0F294A] text-[13px] font-bold transition-all whitespace-nowrap"
                >
                  Ajukan Reschedule
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-3xl bg-white border border-slate-200/90 p-6 text-center space-y-2 shadow-xs">
            <div className="w-11 h-11 rounded-2xl bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto">
              <CalendarOff size={22} />
            </div>
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Tidak ada sesi hari ini
            </h2>
            <p className="text-[12.5px] text-[#64748B] leading-relaxed">
              Belum ada jadwal kelas tatap muka yang terdaftar untuk tanggal ini.
            </p>
          </section>
        )}

        {/* Daftar Semua Jadwal (Fixed, tidak terpengaruh tanggal strip yang dipilih) */}
        <section className="space-y-2.5">
          <h3 className="text-[15px] font-semibold text-[#0F172A]">Daftar Jadwal</h3>

          <motion.div
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.05 } },
            }}
            className="space-y-2.5"
          >
            {allSchedulesSorted.map((session) => {
              const isWaiting = session.status === 'menunggu_konfirmasi';
              const isCompleted = session.status === 'selesai' || session.dateKey < todayKey;

              return (
                <motion.div
                  key={session.id}
                  variants={{
                    hidden: { opacity: 0, y: 10 },
                    show: { opacity: 1, y: 0 },
                  }}
                  className={`rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-2.5 ${
                    isCompleted ? 'opacity-80' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[#475569]">
                        {session.dateLabel} • {session.shortTime}
                      </p>
                      <h4 className="text-[14px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                        {session.title}
                      </h4>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isWaiting
                          ? 'bg-[#FEF3C7] text-amber-900'
                          : isCompleted
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-[#2563EB]'
                      }`}
                    >
                      {isWaiting ? 'Menunggu Konfirmasi' : isCompleted ? 'Selesai' : 'Terjadwal'}
                    </span>
                  </div>

                  {session.rescheduleInfo && (
                    <p className="text-[11.5px] text-amber-800 bg-amber-50 px-3 py-1.5 rounded-xl">
                      Ajuan pindah: {session.rescheduleInfo.newDate} (
                      {session.rescheduleInfo.newSlot})
                    </p>
                  )}

                  {!isWaiting && !isCompleted && session.id === nextSessionId && (
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(session)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-blue-700 border border-blue-500 border-b-[4px] border-b-[#1D4ED8] active:border-b active:translate-y-[2px] text-white text-[12.5px] font-bold flex items-center justify-center transition-all whitespace-nowrap"
                    >
                      Ajukan Reschedule
                    </button>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </section>
      </div>

      <RescheduleModal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        session={rescheduleTarget}
      />
    </motion.div>
  );
}
