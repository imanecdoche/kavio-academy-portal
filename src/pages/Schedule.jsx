import { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarOff, Clock, MapPin, UserCheck } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import RescheduleModal from '../components/modals/RescheduleModal';
import { useApp } from '../context/AppContext';
import { getMergedScheduleNotifications } from '../lib/notificationUtils';
import {
  getTodayDateKey,
  isSessionCompleted,
  isSessionWaiting,
  getNextUpcomingSession,
} from '../lib/scheduleUtils';
import { BellIcon, CalendarIcon } from '../components/icons';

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

function getDayCardMeta(dateKey, dateLabel) {
  const [, m, d] = dateKey.split('-').map(Number);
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

  const nextSession = useMemo(
    () => getNextUpcomingSession(schedules),
    [schedules]
  );

  const nextSessionId = nextSession?.id || null;
  const preferredDefaultKey = useMemo(() => {
    const todayMatch = schedules.find((s) => s.dateKey === todayKey && !isSessionCompleted(s));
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
  const isActiveCompleted = isSessionCompleted(activeSession);
  const isActiveWaiting = isSessionWaiting(activeSession);
  const canRescheduleActive =
    Boolean(activeSession) &&
    activeSession.id === nextSessionId &&
    !isActiveCompleted &&
    !isActiveWaiting;

  return (
    <div>
      <TopHeader
        title="Jadwal Kelas"
        rightAction={
          <div className="flex items-center gap-1 -mr-2">
            <button
              type="button"
              onClick={() => navigate('/jadwal/notifikasi')}
              aria-label={
                unreadNotifCount > 0
                  ? `Notifikasi perubahan jadwal (${unreadNotifCount} baru)`
                  : 'Notifikasi perubahan jadwal'
              }
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] transition-colors cursor-pointer"
            >
              <BellIcon
                size={20}
                active={unreadNotifCount > 0}
                className={unreadNotifCount > 0 ? 'text-[#1D4ED8]' : 'text-[#111827]'}
              />
            </button>
            <button
              type="button"
              onClick={() => showToast('Menampilkan tanggal yang memiliki sesi belajar.', 'info')}
              aria-label="Info kalender"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] transition-colors cursor-pointer"
            >
              <CalendarIcon size={20} />
            </button>
          </div>
        }
      />

      <div className="px-4 pt-3 pb-6 space-y-4">
        {/* Session-Only Scrollable Date Strip */}
        {sessionDays.length > 0 && (
          <div
            ref={dateStripRef}
            onPointerDown={handleStripPointerDown}
            onPointerMove={handleStripPointerMove}
            onPointerUp={handleStripPointerUp}
            onPointerLeave={handleStripPointerUp}
            className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory no-scrollbar py-2 px-[calc(50%-28px)] cursor-grab active:cursor-grabbing select-none touch-pan-x"
          >
            {sessionDays.map((day) => {
              const active = selectedDay === day.key;
              const daySession = schedules.find((s) => s.dateKey === day.key);
              const isDayCompleted = isSessionCompleted(daySession);
              const isDayNext = daySession && daySession.id === nextSessionId;

              let colorStyle = 'bg-white text-[#111827] border border-[#E5E1D8]';
              if (isDayCompleted) {
                colorStyle = 'bg-[#0F766E] text-white border border-[#0F766E]';
              } else if (isDayNext) {
                colorStyle = 'bg-[#0F294A] text-white border border-[#0F294A]';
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
                  className={`w-14 h-16 rounded-xl snap-center flex flex-col items-center justify-center transition-all shrink-0 cursor-pointer ${colorStyle} ${
                    active ? 'ring-2 ring-[#111827] ring-offset-2 ring-offset-[#F7F6F2]' : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <span className="text-[11px] font-semibold opacity-90">{day.month}</span>
                  <span className="text-[16px] font-bold leading-5 tabular-nums">{day.date}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Session Detail Card */}
        {activeSession ? (
          <section className="rounded-2xl bg-[#0F294A] text-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-white/75 uppercase tracking-wider">
                  {isSelectedActuallyToday ? 'Hari Ini' : activeSession.dateLabel}
                </span>
                <h2 className="text-[18px] font-bold text-white mt-1 leading-6">
                  {activeSession.title}
                </h2>
              </div>
              {(isActiveWaiting || isActiveCompleted) && (
                <span className="text-[11px] font-semibold text-white/90 whitespace-nowrap">
                  {isActiveWaiting ? 'Menunggu Konfirmasi' : 'Selesai'}
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-[13px] text-white/90 leading-5">
              <p className="flex items-center gap-2 font-medium text-white">
                <Clock size={14} className="shrink-0 text-white/80" />
                <span>{activeSession.time} • {activeSession.location}</span>
              </p>
              <p className="flex items-center gap-2 text-white/80">
                <UserCheck size={14} className="shrink-0 text-white/80" />
                <span>Materi: {activeSession.topic} • Bersama {activeSession.teacher}</span>
              </p>
              {activeSession.rescheduleInfo && (
                <p className="flex items-center gap-2 text-white/85 text-[12px]">
                  <MapPin size={14} className="shrink-0 text-white/80" />
                  <span>
                    Usulan: {activeSession.rescheduleInfo.newDate} ({activeSession.rescheduleInfo.newSlot})
                  </span>
                </p>
              )}
            </div>

            {canRescheduleActive && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(activeSession)}
                  className="w-full h-11 rounded-xl bg-white hover:bg-[#EFECE6] active:scale-[0.98] text-[#0F294A] text-[13px] font-bold transition-all duration-150 whitespace-nowrap cursor-pointer"
                >
                  Ajukan Reschedule
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-2xl bg-white border border-[#E5E1D8] p-6 text-center space-y-2">
            <div className="flex justify-center text-[#6B7280]">
              <CalendarOff size={24} />
            </div>
            <h2 className="text-[15px] font-bold text-[#111827]">
              Tidak ada sesi hari ini
            </h2>
            <p className="text-[12.5px] text-[#4B5563] leading-5">
              Belum ada jadwal kelas tatap muka yang terdaftar untuk tanggal ini.
            </p>
          </section>
        )}

        {/* Fixed Complete Schedule List */}
        <section className="space-y-3">
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#4B5563] px-1">
            Daftar Jadwal
          </h3>

          <div className="space-y-2">
            {allSchedulesSorted.map((session) => {
              const isWaiting = isSessionWaiting(session);
              const isCompleted = isSessionCompleted(session);

              return (
                <div
                  key={session.id}
                  className={`rounded-2xl bg-white border border-[#E5E1D8] p-4 space-y-3 ${
                    isCompleted ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-[#4B5563] whitespace-nowrap">
                        {session.dateLabel} • {session.shortTime}
                      </p>
                      <h4 className="text-[14px] font-bold text-[#111827] mt-0.5 leading-5">
                        {session.title}
                      </h4>
                    </div>

                    <span
                      className={`text-[11px] font-bold whitespace-nowrap shrink-0 ${
                        isWaiting
                          ? 'text-[#B45309]'
                          : isCompleted
                          ? 'text-[#0F766E]'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      {isWaiting ? 'Menunggu Konfirmasi' : isCompleted ? 'Selesai' : 'Terjadwal'}
                    </span>
                  </div>

                  {session.rescheduleInfo && (
                    <p className="text-[12px] text-[#92400E] bg-[#FEF3C7] px-3 py-2 rounded-xl">
                      Ajuan pindah: {session.rescheduleInfo.newDate} ({session.rescheduleInfo.newSlot})
                    </p>
                  )}

                  {!isWaiting && !isCompleted && session.id === nextSessionId && (
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(session)}
                      className="w-full h-10 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] active:scale-[0.98] text-white text-[13px] font-semibold flex items-center justify-center transition-all duration-150 whitespace-nowrap cursor-pointer"
                    >
                      Ajukan Reschedule
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <RescheduleModal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        session={rescheduleTarget}
      />
    </div>
  );
}
