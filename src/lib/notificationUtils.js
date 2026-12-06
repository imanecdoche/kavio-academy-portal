export function getMergedScheduleNotifications(notifications = [], schedules = []) {
  const base = notifications.filter((n) => n.category === 'jadwal');
  const existingSentScheduleIds = new Set(
    base.filter((n) => n.type === 'reschedule_sent').map((n) => n.scheduleId)
  );

  const derived = schedules
    .filter((s) => s.status === 'menunggu_konfirmasi' && !existingSentScheduleIds.has(s.id))
    .map((s) => ({
      id: `derived-${s.id}-sent`,
      category: 'jadwal',
      type: 'reschedule_sent',
      scheduleId: s.id,
      sessionTitle: s.title,
      originalSchedule: `${s.dateLabel || ''} • ${s.shortTime || s.time || ''}`.trim(),
      requestedSchedule: s.rescheduleInfo
        ? `${s.rescheduleInfo.newDate} (${s.rescheduleInfo.newSlot})`
        : '',
      reason: s.rescheduleInfo?.reason || null,
      title: 'Request Perubahan Jadwal Terkirim',
      message: `Pengajuan reschedule untuk ${s.title} sedang menunggu konfirmasi Admin.`,
      dateLabel: 'Menunggu konfirmasi',
      isRead: false,
      createdAtMs: 0,
    }));

  return [...base, ...derived].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}
