import { useState, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, Send, CheckCircle2, XCircle, CheckCheck } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import { useApp } from '../context/AppContext';
import { getMergedScheduleNotifications } from '../lib/notificationUtils';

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
      iconWrap: 'bg-[#ECFDF5] text-[#059669]',
      badgeCls: 'bg-[#ECFDF5] text-[#047857]',
    };
  }
  if (type === 'reschedule_rejected') {
    return {
      label: 'Request Ditolak',
      icon: XCircle,
      iconWrap: 'bg-red-50 text-[#DC2626]',
      badgeCls: 'bg-red-50 text-[#B91C1C]',
    };
  }
  return {
    label: 'Request Terkirim',
    icon: Send,
    iconWrap: 'bg-[#EFF6FF] text-[#2563EB]',
    badgeCls: 'bg-blue-50 text-[#1D4ED8]',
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

  // Mark persisted unread items as read shortly after entering notifications page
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
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <TopHeader
        title="Notifikasi Jadwal"
        backTo="/jadwal"
        rightAction={
          unreadPersistedIds.length > 0 ? (
            <button
              type="button"
              onClick={() => markNotificationsRead(unreadPersistedIds)}
              className="px-2.5 py-1.5 rounded-xl text-[11.5px] font-bold text-[#2563EB] hover:bg-blue-50 flex items-center gap-1 whitespace-nowrap transition cursor-pointer"
            >
              <CheckCheck size={14} />
              <span>Tandai Dibaca</span>
            </button>
          ) : null
        }
      />

      <div className="px-4 pt-3 pb-8 space-y-4">
        {/* Filter Bar */}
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
                className={`px-3.5 py-2 rounded-xl text-[12px] font-bold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white shadow-xs'
                    : 'bg-white text-[#475569] shadow-xs hover:text-[#0F172A]'
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        {/* Notifications List */}
        {filteredItems.length === 0 ? (
          <section className="rounded-3xl bg-white p-8 text-center shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#64748B] flex items-center justify-center mx-auto">
              <Bell size={22} />
            </div>
            <h2 className="text-[15px] font-bold text-[#0F172A]">
              Belum ada notifikasi jadwal
            </h2>
            <p className="text-[12.5px] text-[#64748B] leading-relaxed">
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
                  className="rounded-2xl bg-white p-4 shadow-[0_6px_20px_-6px_rgba(15,23,42,0.08)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${meta.iconWrap}`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold whitespace-nowrap ${meta.badgeCls}`}
                          >
                            {meta.label}
                          </span>
                          {!item.isRead && (
                            <span
                              className="w-2 h-2 rounded-full bg-[#2563EB]"
                              aria-label="Belum dibaca"
                            />
                          )}
                        </div>
                        <h3 className="text-[14px] font-bold text-[#0F172A] mt-1 leading-snug">
                          {item.sessionTitle || item.title}
                        </h3>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#64748B] whitespace-nowrap shrink-0">
                      {item.dateLabel}
                    </span>
                  </div>

                  <p className="text-[12.5px] text-[#334155] leading-relaxed">{item.message}</p>

                  {(item.originalSchedule || item.requestedSchedule || item.reason) && (
                    <div className="rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] text-[#475569] space-y-1">
                      {item.originalSchedule && (
                        <p>
                          Jadwal awal: <span className="font-semibold text-[#0F172A]">{item.originalSchedule}</span>
                        </p>
                      )}
                      {item.requestedSchedule && (
                        <p>
                          Usulan baru: <span className="font-semibold text-[#0F294A]">{item.requestedSchedule}</span>
                        </p>
                      )}
                      {item.reason && (
                        <p>
                          Alasan: <span className="text-[#0F172A]">{item.reason}</span>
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
    </motion.div>
  );
}
