import { formatSessionSequenceTitle } from './scheduleUtils';

export function getMergedScheduleNotifications(notifications = [], schedules = []) {
  const scheduleById = new Map(schedules.map((s) => [s.id, s]));
  const base = notifications
    .filter((n) => n.category === 'jadwal')
    .map((n) => {
      const matched = scheduleById.get(n.scheduleId);
      const seqTitle = matched
        ? formatSessionSequenceTitle(matched, schedules)
        : formatSessionSequenceTitle({ id: n.scheduleId, title: n.sessionTitle }, schedules);
      return {
        ...n,
        sessionTitle: seqTitle,
      };
    });

  const existingSentScheduleIds = new Set(
    base.filter((n) => n.type === 'reschedule_sent').map((n) => n.scheduleId)
  );

  const derived = schedules
    .filter((s) => s.status === 'menunggu_konfirmasi' && !existingSentScheduleIds.has(s.id))
    .map((s) => {
      const seqTitle = formatSessionSequenceTitle(s, schedules);
      return {
        id: `derived-${s.id}-sent`,
        category: 'jadwal',
        type: 'reschedule_sent',
        scheduleId: s.id,
        sessionTitle: seqTitle,
        originalSchedule: `${s.dateLabel || ''} • ${s.shortTime || s.time || ''}`.trim(),
        requestedSchedule: s.rescheduleInfo
          ? `${s.rescheduleInfo.newDate} (${s.rescheduleInfo.newSlot})`
          : '',
        reason: s.rescheduleInfo?.reason || null,
        title: 'Request Perubahan Jadwal Terkirim',
        message: `Pengajuan reschedule untuk ${seqTitle} sedang menunggu konfirmasi Admin.`,
        dateLabel: 'Menunggu konfirmasi',
        isRead: false,
        createdAtMs: 0,
      };
    });

  return [...base, ...derived].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}
