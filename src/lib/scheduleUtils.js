const MONTH_SHORT_NUM = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  mei: '05',
  jun: '06',
  jul: '07',
  agu: '08',
  sep: '09',
  okt: '10',
  nov: '11',
  des: '12',
};

export function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSessionCompleted(session) {
  return session?.status === 'selesai';
}

export function isSessionWaiting(session) {
  return session?.status === 'menunggu_konfirmasi';
}

export function countCompletedSessions(schedules = []) {
  return schedules.filter(isSessionCompleted).length;
}

export function getNextUpcomingSession(schedules = [], todayKey = getTodayDateKey()) {
  return (
    [...schedules]
      .filter((s) => !isSessionCompleted(s) && String(s.dateKey || '') >= todayKey)
      .sort((a, b) => String(a.dateKey || '').localeCompare(String(b.dateKey || '')))[0] ||
    [...schedules]
      .filter((s) => !isSessionCompleted(s))
      .sort((a, b) => String(a.dateKey || '').localeCompare(String(b.dateKey || '')))[0] ||
    null
  );
}

export function parseIndonesianDateToKey(dateLabel = '', fallbackKey = '') {
  const match = String(dateLabel).match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (!match) return fallbackKey;
  const day = String(Number(match[1])).padStart(2, '0');
  const mon = MONTH_SHORT_NUM[match[2].slice(0, 3).toLowerCase()];
  const year = match[3];
  if (!mon) return fallbackKey;
  return `${year}-${mon}-${day}`;
}

export function formatSessionSequenceTitle(schedule, allSchedules = []) {
  if (!schedule) return 'Sesi Belajar';
  const sorted = [...allSchedules].sort((a, b) =>
    String(a.dateKey || '').localeCompare(String(b.dateKey || ''))
  );
  const idx = sorted.findIndex((s) => s.id === schedule.id);
  const rawTitle = String(schedule.title || '').trim();
  const cleanTitle = rawTitle.replace(/^(?:Sesi|Modul)\s*\d+\s*:\s*/i, '').trim();

  if (idx >= 0) {
    const seqLabel = `Sesi ${String(idx + 1).padStart(2, '0')}`;
    return cleanTitle ? `${seqLabel}: ${cleanTitle}` : seqLabel;
  }

  const sesiMatch = rawTitle.match(/^Sesi\s*\d+.*$/i);
  if (sesiMatch) return rawTitle;
  return cleanTitle || rawTitle || 'Sesi Belajar';
}
