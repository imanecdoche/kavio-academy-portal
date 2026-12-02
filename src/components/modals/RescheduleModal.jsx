import { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Clock,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Pencil,
  Trash2,
  CalendarX2,
} from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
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
const ITEM_HEIGHT = 28; // Tight vertical spacing so prev/next numbers sit close to active number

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

/**
 * Simplified drag-and-snap wheel column with real-time morphing scale/opacity
 * and no boxes around arrows or numbers.
 */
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
        className="p-0.5 text-[#475569] hover:text-[#0F294A] disabled:opacity-25 transition"
      >
        <ChevronUp size={18} />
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
        {/* Top spacer so first item can center */}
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
              className={`w-full h-[28px] snap-center flex items-center justify-center leading-none transition-colors duration-150 ${
                isFocused
                  ? 'text-[23px] font-extrabold text-[#0F294A]'
                  : 'text-[20px] font-semibold text-[#64748B]'
              }`}
            >
              {formatItem(item)}
            </button>
          );
        })}
        {/* Bottom spacer so last item can center */}
        <div className="h-[28px]" />
      </div>

      <button
        type="button"
        onClick={() => step(1)}
        disabled={selectedIndex >= items.length - 1}
        aria-label={`Tambah ${ariaLabel}`}
        className="p-0.5 text-[#475569] hover:text-[#0F294A] disabled:opacity-25 transition"
      >
        <ChevronDown size={18} />
      </button>
    </div>
  );
}

export default function RescheduleModal({ isOpen, onClose, session }) {
  const { schedules, rescheduleSession, cancelReschedule } = useApp();

  const [activeTab, setActiveTab] = useState('form'); // 'form' | 'pending'
  const [editingSessionId, setEditingSessionId] = useState(null);

  // Earliest allowed time: now + 5 hours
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

  // Compute valid hours (07..21) for the selectedDate considering 5-hour rule
  const availableHours = useMemo(() => {
    const allHours = Array.from({ length: 15 }, (_, i) => i + 7); // 07..21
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

  // Compute valid minutes for the selectedDate & hour considering 5-hour rule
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

  // Build 42-cell grid including previous & next month overflow dates
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    // Leading days from previous month
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      cells.push({
        date: new Date(viewYear, viewMonth, -i),
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let d = 1; d <= totalDays; d++) {
      cells.push({
        date: new Date(viewYear, viewMonth, d),
        isCurrentMonth: true,
      });
    }

    // Trailing days from next month to always fill 42 cells (6 rows)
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
        className="w-full bg-[#0F294A] hover:bg-[#0F172A] active:scale-[0.99] text-white font-semibold text-[14px] py-3.5 rounded-xl transition whitespace-nowrap shadow-sm"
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
      title="Atur Jadwal / Reschedule"
      subtitle={`${targetSession.title} • ${targetSession.shortTime}`}
      footer={stickyFooter}
    >
      <div className="space-y-4 pb-2">
        {/* Menu Tab: Ajukan Baru vs Pending */}
        <div className="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-2 gap-1">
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
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-2 px-3 rounded-xl text-[12.5px] font-semibold transition whitespace-nowrap ${
                  active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="rescheduleTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-[#0F294A] rounded-xl"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'form' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Custom Calendar Date Picker (Fixed Height + Overflow Dates Visible) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#0F172A]">
                  <Calendar size={15} className="text-[#0F294A]" />
                  Tanggal Pengganti
                </span>
                <span className="text-[12px] font-semibold text-[#2563EB]">{formattedDate}</span>
              </div>

              {/* Month Navigator */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  disabled={!canGoPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-[#0F172A] disabled:opacity-30 hover:bg-slate-50 transition"
                >
                  <ChevronLeft size={16} />
                </button>
                <span className="text-[13.5px] font-bold text-[#0F172A]">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-[#0F172A] hover:bg-slate-50 transition"
                >
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Day Headers */}
              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#64748B]">
                {DAY_HEADERS.map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>

              {/* Fixed 6-Row Calendar Grid */}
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
                      className={`h-9 rounded-xl text-[12.5px] font-semibold transition ${
                        isSelected
                          ? 'bg-[#0F294A] text-white shadow-xs'
                          : isDisabled
                          ? 'text-slate-300 cursor-not-allowed'
                          : !isCurrentMonth
                          ? 'text-slate-400 hover:bg-slate-100'
                          : 'text-[#0F172A] hover:bg-slate-100'
                      }`}
                    >
                      {dateObj.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simplified Drag-Snapping Wheel Time Picker */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[13px] font-bold text-[#0F172A]">
                  <Clock size={15} className="text-[#0F294A]" />
                  Waktu Pengganti
                </span>
                <span className="text-[11.5px] font-medium text-[#64748B]">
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

                <span className="text-[22px] font-extrabold text-[#0F294A] pb-0.5">:</span>

                <SnapWheel
                  items={availableMinutes}
                  value={minute}
                  onChange={setMinute}
                  ariaLabel="menit"
                />

                <span className="text-[13px] font-bold text-[#475569] pl-1">WIB</span>
              </div>
            </div>

            {/* Alasan Reschedule */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2 shadow-xs">
              <label
                htmlFor="reschedule-reason"
                className="flex items-center gap-1.5 text-[13px] font-bold text-[#0F172A]"
              >
                <FileText size={15} className="text-[#0F294A]" />
                Alasan Reschedule
              </label>
              <textarea
                id="reschedule-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Ada kegiatan sekolah atau acara keluarga..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F294A]/20 focus:border-[#0F294A] resize-none"
              />
            </div>
          </form>
        ) : (
          /* Pending Reschedule List */
          <div className="space-y-3">
            {pendingSchedules.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
                <CalendarX2 size={32} className="mx-auto text-[#94A3B8]" />
                <p className="text-[14px] font-bold text-[#0F172A]">Tidak ada ajuan pending</p>
                <p className="text-[12.5px] text-[#64748B]">
                  Semua jadwal perubahan Anda sudah dikonfirmasi atau belum ada pengajuan baru.
                </p>
              </div>
            ) : (
              pendingSchedules.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#64748B]">
                        Jadwal Asal: {item.dateLabel} • {item.shortTime}
                      </p>
                      <h4 className="text-[14px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                        {item.title}
                      </h4>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#FEF3C7] text-amber-900 text-[10.5px] font-bold whitespace-nowrap shrink-0">
                      Pending
                    </span>
                  </div>

                  {item.rescheduleInfo && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-[12px]">
                      <p className="font-bold text-[#0F294A]">
                        Usulan Baru: {item.rescheduleInfo.newDate} • {item.rescheduleInfo.newSlot}
                      </p>
                      <p className="text-[#475569]">Alasan: {item.rescheduleInfo.reason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleEditPending(item)}
                      className="py-2.5 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F294A] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Pencil size={14} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelReschedule(item.id)}
                      className="py-2.5 px-3 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-[#EF4444] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      <Trash2 size={14} />
                      Batalkan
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
