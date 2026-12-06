import { useState, useMemo, useEffect } from 'react';
import { Send, CheckCircle2, XCircle } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import { useApp } from '../context/AppContext';
import { getMergedScheduleNotifications } from '../lib/notificationUtils';
import { BellIcon, CheckIcon } from '../components/icons';

const FILTERS = [
  { id: 'semua', label: 'Semua' },
  { id: 'reschedule_sent', label: 'Terkirim' },
  { id: 'reschedule_approved', label: 'Diterima' },
  { id: 'reschedule_rejected', label: 'Ditolak' },
];

function getTypeMeta(type) {
  if (type === 'reschedule_approved') {
    return {
      label: 'Request Diterima',
      icon: CheckCircle2,
      colorCls: 'text-[#0F766E]',
    };
  }
  if (type === 'reschedule_rejected') {
    return {
      label: 'Request Ditolak',
      icon: XCircle,
      colorCls: 'text-[#B91C1C]',
    };
  }
  return {
    label: 'Request Terkirim',
    icon: Send,
    colorCls: 'text-[#1D4ED8]',
  };
}

export default function ScheduleNotifications() {
  const { notifications, schedules, markNotificationsRead } = useApp();
  const [filter, setFilter] = useState('semua');

  const mergedList = useMemo(
    () => getMergedScheduleNotifications(notifications, schedules),
    [notifications, schedules]
  );

  const unreadPersistedIds = useMemo(
    () =>
      notifications
        .filter((n) => n.category === 'jadwal' && !n.isRead)
        .map((n) => n.id),
    [notifications]
  );

  useEffect(() => {
    if (unreadPersistedIds.length === 0) return;
    const timer = setTimeout(() => {
      markNotificationsRead(unreadPersistedIds);
    }, 1200);
    return () => clearTimeout(timer);
  }, [unreadPersistedIds, markNotificationsRead]);

  const filteredItems = useMemo(() => {
    if (filter === 'semua') return mergedList;
    return mergedList.filter((item) => item.type === filter);
  }, [mergedList, filter]);

  return (
    <div>
      <TopHeader
        title="Notifikasi Jadwal"
        backTo="/jadwal"
        rightAction={
          unreadPersistedIds.length > 0 ? (
            <button
              type="button"
              onClick={() => markNotificationsRead(unreadPersistedIds)}
              className="h-9 px-3 rounded-xl text-[12px] font-bold text-[#1D4ED8] hover:bg-[#EFECE6] flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <CheckIcon size={16} />
              <span>Tandai Dibaca</span>
            </button>
          ) : null
        }
      />

      <div className="px-4 pt-4 pb-8 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            const count =
              f.id === 'semua'
                ? mergedList.length
                : mergedList.filter((item) => item.type === f.id).length;

            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-[#EFECE6] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {filteredItems.length === 0 ? (
          <section className="rounded-2xl bg-white border border-[#E5E1D8] p-8 text-center space-y-2">
            <div className="flex justify-center text-[#6B7280]">
              <BellIcon size={24} />
            </div>
            <h2 className="text-[15px] font-bold text-[#111827]">
              Belum ada notifikasi jadwal
            </h2>
            <p className="text-[12.5px] text-[#4B5563] leading-5">
              Status pengajuan reschedule yang terkirim, diterima, maupun ditolak akan muncul di sini.
            </p>
          </section>
        ) : (
          <div className="space-y-3">
            {filteredItems.map((item) => {
              const meta = getTypeMeta(item.type);
              const Icon = meta.icon;

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl bg-white border p-4 space-y-3 ${
                    !item.isRead
                      ? 'border-[#0F294A] border-l-4'
                      : 'border-[#E5E1D8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold whitespace-nowrap ${meta.colorCls}`}
                      >
                        <Icon size={14} />
                        <span>{meta.label}</span>
                      </span>
                      <h3 className="text-[14px] font-bold text-[#111827] mt-1 leading-5">
                        {item.sessionTitle || item.title}
                      </h3>
                    </div>
                    <span className="text-[11px] font-medium text-[#4B5563] whitespace-nowrap shrink-0">
                      {item.dateLabel}
                    </span>
                  </div>

                  <p className="text-[13px] text-[#374151] leading-5">{item.message}</p>

                  {(item.originalSchedule || item.requestedSchedule || item.reason) && (
                    <div className="rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] px-3 py-2.5 text-[12px] text-[#4B5563] space-y-1">
                      {item.originalSchedule && (
                        <p>
                          Jadwal awal: <span className="font-semibold text-[#111827]">{item.originalSchedule}</span>
                        </p>
                      )}
                      {item.requestedSchedule && (
                        <p>
                          Usulan baru: <span className="font-semibold text-[#0F294A]">{item.requestedSchedule}</span>
                        </p>
                      )}
                      {item.reason && (
                        <p>
                          Alasan: <span className="text-[#111827]">{item.reason}</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
