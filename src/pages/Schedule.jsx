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
          <div className="flex items-center gap-1 -mr-1.5">
            <button
              type="button"
              onClick={() => navigate('/jadwal/notifikasi')}
              aria-label={
                unreadNotifCount > 0
                  ? `Notifikasi perubahan jadwal (${unreadNotifCount} baru)`
                  : 'Notifikasi perubahan jadwal'
              }
              className="tactile-btn-ghost w-9 h-9 rounded-full"
            >
              <BellIcon
                size={20}
                active={unreadNotifCount > 0}
                className={unreadNotifCount > 0 ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'}
              />
            </button>
            <button
              type="button"
              onClick={() => showToast('Menampilkan tanggal yang memiliki sesi belajar.', 'info')}
              aria-label="Info kalender"
              className="tactile-btn-ghost w-9 h-9 rounded-full text-[var(--text-primary)]"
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

              let colorStyle =
                'bg-[var(--bg-thumb)] text-[var(--text-primary)] border border-[var(--border-elevated)] shadow-[var(--shadow-elevated)]';
              if (isDayCompleted) {
                colorStyle =
                  'bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)] shadow-[var(--shadow-elevated)]';
              } else if (isDayNext) {
                colorStyle =
                  'bg-[var(--accent)] text-[var(--accent-fg)] border border-transparent shadow-[var(--shadow-elevated)]';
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
                  className={`w-14 h-16 rounded-2xl snap-center flex flex-col items-center justify-center transition-all shrink-0 cursor-pointer ${colorStyle} ${
                    active ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-app)]' : 'opacity-80 hover:opacity-100'
                  }`}
                >
                  <span className="text-[11px] font-medium opacity-90">{day.month}</span>
                  <span className="text-[16px] font-semibold font-mono leading-5 tabular-nums">{day.date}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Session Detail Card */}
        {activeSession ? (
          <section className="tactile-panel p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="block text-[11px] font-semibold text-[var(--accent)] uppercase tracking-wider">
                  {isSelectedActuallyToday ? 'Hari Ini' : activeSession.dateLabel}
                </span>
                <h2 className="text-[18px] font-semibold text-[var(--text-primary)] mt-1 leading-6">
                  {activeSession.title}
                </h2>
              </div>
              {(isActiveWaiting || isActiveCompleted) && (
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap ${
                    isActiveCompleted ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                  }`}
                >
                  {isActiveWaiting ? 'Menunggu Konfirmasi' : 'Selesai'}
                </span>
              )}
            </div>

            <div className="tactile-well p-3 space-y-1.5 text-[13px] leading-5">
              <p className="flex items-center gap-2 font-medium text-[var(--text-primary)]">
                <Clock size={14} className="shrink-0 text-[var(--text-secondary)]" />
                <span>{activeSession.time} • {activeSession.location}</span>
              </p>
              <p className="flex items-center gap-2 text-[var(--text-secondary)]">
                <UserCheck size={14} className="shrink-0 text-[var(--text-muted)]" />
                <span>Materi: {activeSession.topic} • Bersama {activeSession.teacher}</span>
              </p>
              {activeSession.rescheduleInfo && (
                <p className="flex items-center gap-2 text-[var(--status-warning)] text-[12px]">
                  <MapPin size={14} className="shrink-0" />
                  <span>
                    Usulan: {activeSession.rescheduleInfo.newDate} ({activeSession.rescheduleInfo.newSlot})
                  </span>
                </p>
              )}
            </div>

            {canRescheduleActive && (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(activeSession)}
                  className="tactile-btn-primary w-full h-10 text-[13px] whitespace-nowrap"
                >
                  Ajukan Reschedule
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="tactile-card p-6 text-center space-y-2">
            <div className="flex justify-center text-[var(--text-muted)]">
              <CalendarOff size={24} />
            </div>
            <h2 className="text-[15px] font-semibold text-[var(--text-primary)]">
              Tidak ada sesi hari ini
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)] leading-5">
              Belum ada jadwal kelas tatap muka yang terdaftar untuk tanggal ini.
            </p>
          </section>
        )}

        {/* Fixed Complete Schedule List */}
        <section className="space-y-3">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] px-1">
            Daftar Jadwal
          </h3>

          <div className="space-y-2">
            {allSchedulesSorted.map((session) => {
              const isWaiting = isSessionWaiting(session);
              const isCompleted = isSessionCompleted(session);

              return (
                <div
                  key={session.id}
                  className={`tactile-card p-4 space-y-3 ${
                    isCompleted ? 'opacity-70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-[var(--text-secondary)] whitespace-nowrap">
                        {session.dateLabel} • {session.shortTime}
                      </p>
                      <h4 className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5 leading-5">
                        {session.title}
                      </h4>
                    </div>

                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        isWaiting
                          ? 'text-[var(--status-warning)]'
                          : isCompleted
                          ? 'text-[var(--status-success)]'
                          : 'text-[var(--accent)]'
                      }`}
                    >
                      {isWaiting ? 'Menunggu Konfirmasi' : isCompleted ? 'Selesai' : 'Terjadwal'}
                    </span>
                  </div>

                  {session.rescheduleInfo && (
                    <p className="tactile-well text-[12px] text-[var(--status-warning)] px-3 py-2">
                      Ajuan pindah: {session.rescheduleInfo.newDate} ({session.rescheduleInfo.newSlot})
                    </p>
                  )}

                  {!isWaiting && !isCompleted && session.id === nextSessionId && (
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(session)}
                      className="tactile-btn-primary w-full h-10 px-4 text-[13px] whitespace-nowrap"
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
