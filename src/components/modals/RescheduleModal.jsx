import { useState, useEffect, useMemo, useRef } from 'react';
import { Clock, FileText, ChevronUp, ChevronDown, Pencil, Trash2 } from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '../icons';
import { useApp } from '../../context/AppContext';

const DAY_HEADERS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const DAY_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const MONTH_SHORT = [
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

const MINUTE_OPTIONS = ['00', '15', '30', '45'];
const ITEM_HEIGHT = 28;

function formatIndonesianDate(dateObj) {
  const dayName = DAY_FULL[dateObj.getDay()];
  const dayNum = dateObj.getDate();
  const monthShort = MONTH_SHORT[dateObj.getMonth()];
  const year = dateObj.getFullYear();
  return `${dayName}, ${dayNum} ${monthShort} ${year}`;
}

function isSameDay(a, b) {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function SnapWheel({ items, value, onChange, formatItem = (v) => String(v), ariaLabel }) {
  const containerRef = useRef(null);
  const dragState = useRef({ active: false, moved: false, startY: 0, startScrollTop: 0 });
  const scrollTimer = useRef(null);

  const selectedIndex = Math.max(0, items.indexOf(value));
  const [scrollPos, setScrollPos] = useState(selectedIndex);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const targetTop = selectedIndex * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 1.5) {
      el.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
    setScrollPos(selectedIndex);
  }, [selectedIndex]);

  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const floatIdx = el.scrollTop / ITEM_HEIGHT;
    setScrollPos(floatIdx);

    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      if (!el) return;
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const clampedIdx = Math.max(0, Math.min(items.length - 1, idx));
      if (items[clampedIdx] !== value) {
        onChange(items[clampedIdx]);
      }
    }, 90);
  };

  const handlePointerDown = (e) => {
    const el = containerRef.current;
    if (!el) return;
    dragState.current = {
      active: true,
      moved: false,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
    };
    el.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!dragState.current.active) return;
    const el = containerRef.current;
    if (!el) return;
    const deltaY = e.clientY - dragState.current.startY;
    if (Math.abs(deltaY) > 3) {
      dragState.current.moved = true;
    }
    el.scrollTop = dragState.current.startScrollTop - deltaY;
    setScrollPos(el.scrollTop / ITEM_HEIGHT);
  };

  const handlePointerUp = (e) => {
    if (!dragState.current.active) return;
    const wasMoved = dragState.current.moved;
    dragState.current.active = false;
    const el = containerRef.current;
    if (!el) return;
    el.releasePointerCapture?.(e.pointerId);

    if (wasMoved) {
      const idx = Math.round(el.scrollTop / ITEM_HEIGHT);
      const clampedIdx = Math.max(0, Math.min(items.length - 1, idx));
      el.scrollTo({ top: clampedIdx * ITEM_HEIGHT, behavior: 'smooth' });
      if (items[clampedIdx] !== value) {
        onChange(items[clampedIdx]);
      }
    }
  };

  const step = (delta) => {
    const nextIdx = Math.max(0, Math.min(items.length - 1, selectedIndex + delta));
    onChange(items[nextIdx]);
  };

  return (
    <div className="flex flex-col items-center select-none">
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={selectedIndex <= 0}
        aria-label={`Kurangi ${ariaLabel}`}
        className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent)] disabled:opacity-25 transition cursor-pointer"
      >
        <ChevronUp size={18} strokeWidth={1.6} />
      </button>

      <div
        ref={containerRef}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="w-14 h-[84px] overflow-y-auto snap-y snap-mandatory no-scrollbar cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="h-[28px]" />
        {items.map((item, i) => {
          const distance = Math.abs(i - scrollPos);
          const scale = Math.max(0.7, 1 - distance * 0.28);
          const opacity = Math.max(0.28, 1 - distance * 0.58);
          const isFocused = distance < 0.45;

          return (
            <button
              key={item}
              type="button"
              onClick={() => {
                if (!dragState.current.moved) onChange(item);
              }}
              style={{
                transform: `scale(${scale})`,
                opacity,
              }}
              className={`w-full h-[28px] snap-center flex items-center justify-center font-mono leading-none transition-colors duration-150 tabular-nums ${
                isFocused
                  ? 'text-[22px] font-semibold text-[var(--accent)]'
                  : 'text-[18px] font-medium text-[var(--text-muted)]'
              }`}
            >
              {formatItem(item)}
            </button>
          );
        })}
        <div className="h-[28px]" />
      </div>

      <button
        type="button"
        onClick={() => step(1)}
        disabled={selectedIndex >= items.length - 1}
        aria-label={`Tambah ${ariaLabel}`}
        className="p-0.5 text-[var(--text-secondary)] hover:text-[var(--accent)] disabled:opacity-25 transition cursor-pointer"
      >
        <ChevronDown size={18} strokeWidth={1.6} />
      </button>
    </div>
  );
}

export default function RescheduleModal({ isOpen, onClose, session }) {
  const { schedules, rescheduleSession, cancelReschedule } = useApp();

  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'pending'
  const [editingSessionId, setEditingSessionId] = useState(null);

  const minDateTime = useMemo(() => {
    const d = new Date();
    d.setHours(d.getHours() + 5);
    return d;
  }, [isOpen]);

  const minSelectableDay = useMemo(() => {
    const d = new Date(minDateTime);
    d.setHours(0, 0, 0, 0);
    if (minDateTime.getHours() >= 21 && minDateTime.getMinutes() > 0) {
      d.setDate(d.getDate() + 1);
    }
    return d;
  }, [minDateTime]);

  const [viewYear, setViewYear] = useState(minSelectableDay.getFullYear());
  const [viewMonth, setViewMonth] = useState(minSelectableDay.getMonth());
  const [selectedDate, setSelectedDate] = useState(minSelectableDay);

  const [hour, setHour] = useState(15);
  const [minute, setMinute] = useState('30');
  const [reason, setReason] = useState('');

  const pendingSchedules = useMemo(
    () => schedules.filter((s) => s.status === 'menunggu_konfirmasi'),
    [schedules]
  );

  const availableHours = useMemo(() => {
    const allHours = Array.from({ length: 15 }, (_, i) => i + 7);
    if (!isSameDay(selectedDate, minDateTime)) {
      return allHours;
    }
    const minH = minDateTime.getHours();
    const minM = minDateTime.getMinutes();
    return allHours.filter((h) => {
      if (h > minH) return true;
      if (h === minH) return minM <= 45;
      return false;
    });
  }, [selectedDate, minDateTime]);

  const availableMinutes = useMemo(() => {
    if (!isSameDay(selectedDate, minDateTime)) {
      return MINUTE_OPTIONS;
    }
    if (hour > minDateTime.getHours()) {
      return MINUTE_OPTIONS;
    }
    const minM = minDateTime.getMinutes();
    const valid = MINUTE_OPTIONS.filter((m) => Number(m) >= minM);
    return valid.length > 0 ? valid : MINUTE_OPTIONS;
  }, [selectedDate, hour, minDateTime]);

  useEffect(() => {
    if (availableHours.length > 0 && !availableHours.includes(hour)) {
      setHour(availableHours[0]);
    }
  }, [availableHours, hour]);

  useEffect(() => {
    if (availableMinutes.length > 0 && !availableMinutes.includes(minute)) {
      setMinute(availableMinutes[0]);
    }
  }, [availableMinutes, minute]);

  useEffect(() => {
    if (isOpen && session) {
      setActiveTab('form');
      setEditingSessionId(session.id);
      setViewYear(minSelectableDay.getFullYear());
      setViewMonth(minSelectableDay.getMonth());
      setSelectedDate(minSelectableDay);
      setHour(15);
      setMinute('30');
      setReason(session.rescheduleInfo?.reason || '');
    }
  }, [isOpen, session, minSelectableDay]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      cells.push({
        date: new Date(viewYear, viewMonth, -i),
        isCurrentMonth: false,
      });
    }

    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        date: new Date(viewYear, viewMonth, d),
        isCurrentMonth: true,
      });
    }

    let nextDay = 1;
    while (cells.length < 42) {
      cells.push({
        date: new Date(viewYear, viewMonth + 1, nextDay),
        isCurrentMonth: false,
      });
      nextDay++;
    }

    return cells;
  }, [viewYear, viewMonth]);

  if (!session) return null;

  const targetSession = schedules.find((s) => s.id === editingSessionId) || session;
  const formattedTime = `${String(hour).padStart(2, '0')}:${minute} WIB`;
  const formattedDate = formatIndonesianDate(selectedDate);

  const canGoPrevMonth =
    viewYear > minSelectableDay.getFullYear() ||
    (viewYear === minSelectableDay.getFullYear() && viewMonth > minSelectableDay.getMonth());

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleSelectCalendarDate = (dateObj, isCurrentMonth) => {
    if (dateObj < minSelectableDay) return;
    setSelectedDate(dateObj);
    if (!isCurrentMonth) {
      setViewYear(dateObj.getFullYear());
      setViewMonth(dateObj.getMonth());
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    rescheduleSession(targetSession.id, {
      newDate: formattedDate,
      newSlot: formattedTime,
      reason: reason.trim() || 'Penyesuaian jadwal pribadi',
    });
    setReason('');
    onClose();
  };

  const handleEditPending = (pendingItem) => {
    setEditingSessionId(pendingItem.id);
    if (pendingItem.rescheduleInfo?.newSlot) {
      const match = pendingItem.rescheduleInfo.newSlot.match(/(\d{2}):(\d{2})/);
      if (match) {
        setHour(Number(match[1]));
        setMinute(MINUTE_OPTIONS.includes(match[2]) ? match[2] : '00');
      }
    }
    setReason(pendingItem.rescheduleInfo?.reason || '');
    setActiveTab('form');
  };

  const stickyFooter =
    activeTab === 'form' ? (
      <button
        type="button"
        onClick={handleSubmit}
        className="tactile-btn-primary w-full h-11 text-[14px] whitespace-nowrap"
      >
        {targetSession.status === 'menunggu_konfirmasi'
          ? 'Simpan Perubahan Jadwal'
          : 'Ajukan Perubahan Jadwal'}
      </button>
    ) : null;

  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Ajukan Reschedule"
      subtitle={`${targetSession.title} • ${targetSession.shortTime}`}
      footer={stickyFooter}
    >
      <div className="space-y-4">
        <div role="tablist" aria-label="Tab reschedule" className="segmented-track w-full grid grid-cols-2">
          {[
            {
              id: 'form',
              label:
                targetSession.status === 'menunggu_konfirmasi' ? 'Edit Ajuan' : 'Ajukan Baru',
            },
            {
              id: 'pending',
              label: `Pending (${pendingSchedules.length})`,
            },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="segmented-item text-[12.5px] whitespace-nowrap"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'form' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Custom Calendar Date Picker */}
            <div className="tactile-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
                  <CalendarIcon size={15} className="text-[var(--accent)]" />
                  <span>Tanggal Pengganti</span>
                </span>
                <span className="text-[12px] font-semibold text-[var(--accent)] tabular-nums whitespace-nowrap">
                  {formattedDate}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  disabled={!canGoPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="tactile-btn-secondary w-8 h-8 !rounded-lg disabled:opacity-30"
                >
                  <ChevronLeftIcon size={16} />
                </button>
                <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="tactile-btn-secondary w-8 h-8 !rounded-lg"
                >
                  <ChevronRightIcon size={16} />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[var(--text-muted)]">
                {DAY_HEADERS.map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 grid-rows-6 gap-1 text-center h-[236px]">
                {calendarDays.map(({ date: dateObj, isCurrentMonth }) => {
                  const isDisabled = dateObj < minSelectableDay;
                  const isSelected = isSameDay(dateObj, selectedDate);

                  return (
                    <button
                      key={dateObj.toISOString()}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleSelectCalendarDate(dateObj, isCurrentMonth)}
                      className={`h-9 rounded-lg text-[12.5px] font-semibold font-mono tabular-nums transition ${
                        isSelected
                          ? 'bg-[var(--accent)] text-[var(--accent-fg)] shadow-[var(--shadow-elevated)]'
                          : isDisabled
                          ? 'text-[var(--text-muted)] opacity-35 cursor-not-allowed'
                          : !isCurrentMonth
                          ? 'text-[var(--text-muted)] hover:bg-[var(--ghost-hover)] cursor-pointer'
                          : 'text-[var(--text-primary)] hover:bg-[var(--ghost-hover)] cursor-pointer'
                      }`}
                    >
                      {dateObj.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wheel Time Picker */}
            <div className="tactile-card p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]">
                  <Clock size={15} strokeWidth={1.6} className="text-[var(--accent)]" />
                  <span>Waktu Pengganti</span>
                </span>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Min. 5 jam dari sekarang
                </span>
              </div>

              <div className="flex items-center justify-center gap-2 py-1">
                <SnapWheel
                  items={availableHours}
                  value={hour}
                  onChange={setHour}
                  formatItem={(v) => String(v).padStart(2, '0')}
                  ariaLabel="jam"
                />

                <span className="text-[20px] font-semibold text-[var(--accent)] pb-0.5">:</span>

                <SnapWheel
                  items={availableMinutes}
                  value={minute}
                  onChange={setMinute}
                  ariaLabel="menit"
                />

                <span className="text-[13px] font-semibold text-[var(--text-secondary)] pl-1">WIB</span>
              </div>
            </div>

            {/* Reason */}
            <div className="tactile-card p-4 space-y-2">
              <label
                htmlFor="reschedule-reason"
                className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--text-primary)]"
              >
                <FileText size={15} strokeWidth={1.6} className="text-[var(--accent)]" />
                <span>Alasan Reschedule</span>
              </label>
              <textarea
                id="reschedule-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Ada kegiatan sekolah atau acara keluarga..."
                className="tactile-input px-3.5 py-2.5 text-[13px] resize-none"
              />
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {pendingSchedules.length === 0 ? (
              <div className="tactile-card p-8 text-center space-y-2">
                <CalendarIcon size={28} className="mx-auto text-[var(--text-muted)]" />
                <p className="text-[14px] font-semibold text-[var(--text-primary)]">Tidak ada ajuan pending</p>
                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  Semua jadwal perubahan Anda sudah dikonfirmasi atau belum ada pengajuan baru.
                </p>
              </div>
            ) : (
              pendingSchedules.map((item) => (
                <div
                  key={item.id}
                  className="tactile-card border-l-[3px] !border-l-[var(--status-warning)] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                        Jadwal Asal: {item.dateLabel} • {item.shortTime}
                      </p>
                      <h4 className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5 leading-snug">
                        {item.title}
                      </h4>
                    </div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--status-warning)] whitespace-nowrap shrink-0">
                      Pending
                    </span>
                  </div>

                  {item.rescheduleInfo && (
                    <div className="tactile-well p-3 space-y-1 text-[12px]">
                      <p className="font-semibold text-[var(--accent)] tabular-nums">
                        Usulan Baru: {item.rescheduleInfo.newDate} • {item.rescheduleInfo.newSlot}
                      </p>
                      <p className="text-[var(--text-secondary)]">Alasan: {item.rescheduleInfo.reason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleEditPending(item)}
                      className="tactile-btn-secondary h-10 px-3 text-[12.5px] whitespace-nowrap"
                    >
                      <Pencil size={14} strokeWidth={1.6} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelReschedule(item.id)}
                      className="tactile-btn-danger h-10 px-3 text-[12.5px] whitespace-nowrap"
                    >
                      <Trash2 size={14} strokeWidth={1.6} />
                      <span>Batalkan</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </SlideOverPanel>
  );
}
