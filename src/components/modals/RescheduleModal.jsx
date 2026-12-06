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
        className="p-0.5 text-[#4B5563] hover:text-[#0F294A] disabled:opacity-25 transition cursor-pointer"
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
              className={`w-full h-[28px] snap-center flex items-center justify-center leading-none transition-colors duration-150 tabular-nums ${
                isFocused
                  ? 'text-[22px] font-semibold text-[#0F294A]'
                  : 'text-[18px] font-medium text-[#6B7280]'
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
        className="p-0.5 text-[#4B5563] hover:text-[#0F294A] disabled:opacity-25 transition cursor-pointer"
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
        className="w-full h-11 bg-[#0F294A] hover:bg-[#111827] text-white font-semibold text-[14px] rounded-xl transition whitespace-nowrap cursor-pointer"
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
        <div className="bg-[#EFECE6] p-1 rounded-xl grid grid-cols-2 gap-1">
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
                className={`py-2 px-3 rounded-lg text-[12.5px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'form' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Custom Calendar Date Picker */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E1D8] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111827]">
                  <CalendarIcon size={15} className="text-[#0F294A]" />
                  <span>Tanggal Pengganti</span>
                </span>
                <span className="text-[12px] font-semibold text-[#1D4ED8] tabular-nums whitespace-nowrap">
                  {formattedDate}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  disabled={!canGoPrevMonth}
                  aria-label="Bulan sebelumnya"
                  className="w-8 h-8 rounded-lg border border-[#E5E1D8] flex items-center justify-center text-[#111827] disabled:opacity-30 hover:bg-[#EFECE6] transition cursor-pointer"
                >
                  <ChevronLeftIcon size={16} />
                </button>
                <span className="text-[13.5px] font-semibold text-[#111827]">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="Bulan berikutnya"
                  className="w-8 h-8 rounded-lg border border-[#E5E1D8] flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] transition cursor-pointer"
                >
                  <ChevronRightIcon size={16} />
                </button>
              </div>

              <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-[#6B7280]">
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
                      className={`h-9 rounded-lg text-[12.5px] font-semibold tabular-nums transition ${
                        isSelected
                          ? 'bg-[#0F294A] text-white'
                          : isDisabled
                          ? 'text-[#D6D1C7] cursor-not-allowed'
                          : !isCurrentMonth
                          ? 'text-[#9CA3AF] hover:bg-[#EFECE6] cursor-pointer'
                          : 'text-[#111827] hover:bg-[#EFECE6] cursor-pointer'
                      }`}
                    >
                      {dateObj.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wheel Time Picker */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E1D8] p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111827]">
                  <Clock size={15} strokeWidth={1.6} className="text-[#0F294A]" />
                  <span>Waktu Pengganti</span>
                </span>
                <span className="text-[11px] font-medium text-[#6B7280]">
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

                <span className="text-[20px] font-semibold text-[#0F294A] pb-0.5">:</span>

                <SnapWheel
                  items={availableMinutes}
                  value={minute}
                  onChange={setMinute}
                  ariaLabel="menit"
                />

                <span className="text-[13px] font-semibold text-[#4B5563] pl-1">WIB</span>
              </div>
            </div>

            {/* Reason */}
            <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E1D8] p-4 space-y-2">
              <label
                htmlFor="reschedule-reason"
                className="flex items-center gap-1.5 text-[13px] font-semibold text-[#111827]"
              >
                <FileText size={15} strokeWidth={1.6} className="text-[#0F294A]" />
                <span>Alasan Reschedule</span>
              </label>
              <textarea
                id="reschedule-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Contoh: Ada kegiatan sekolah atau acara keluarga..."
                className="w-full rounded-xl border border-[#E5E1D8] bg-[#F7F6F2] px-3.5 py-2.5 text-[13px] text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-[#FFFFFF] focus:border-[#0F294A] resize-none"
              />
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {pendingSchedules.length === 0 ? (
              <div className="bg-[#FFFFFF] rounded-2xl border border-[#E5E1D8] p-8 text-center space-y-2">
                <CalendarIcon size={28} className="mx-auto text-[#9CA3AF]" />
                <p className="text-[14px] font-semibold text-[#111827]">Tidak ada ajuan pending</p>
                <p className="text-[12.5px] text-[#6B7280]">
                  Semua jadwal perubahan Anda sudah dikonfirmasi atau belum ada pengajuan baru.
                </p>
              </div>
            ) : (
              pendingSchedules.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#FFFFFF] rounded-2xl border border-[#E5E1D8] border-l-4 border-l-[#B45309] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#6B7280] tabular-nums">
                        Jadwal Asal: {item.dateLabel} • {item.shortTime}
                      </p>
                      <h4 className="text-[14px] font-semibold text-[#111827] mt-0.5 leading-snug">
                        {item.title}
                      </h4>
                    </div>
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309] whitespace-nowrap shrink-0">
                      Pending
                    </span>
                  </div>

                  {item.rescheduleInfo && (
                    <div className="p-3 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] space-y-1 text-[12px]">
                      <p className="font-semibold text-[#0F294A] tabular-nums">
                        Usulan Baru: {item.rescheduleInfo.newDate} • {item.rescheduleInfo.newSlot}
                      </p>
                      <p className="text-[#4B5563]">Alasan: {item.rescheduleInfo.reason}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleEditPending(item)}
                      className="h-10 px-3 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#EFECE6] text-[#0F294A] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                    >
                      <Pencil size={14} strokeWidth={1.6} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cancelReschedule(item.id)}
                      className="h-10 px-3 rounded-xl border border-[#E5E1D8] bg-[#FFFFFF] hover:bg-[#FEE2E2]/40 text-[#B91C1C] text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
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
