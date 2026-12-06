import {
  ADMIN_UID,
  getFirebaseAdmin,
  configureWebPush,
  sendPushToUserIds,
} from '../_lib/pushAdmin.js';

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const WINDOW_BUFFER_MS = 20 * 60 * 1000; // +20m buffer for cron jitter

function parseSessionStartMsWib(dateKey, timeStr = '') {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})/);
  const hh = match ? String(match[1]).padStart(2, '0') : '19';
  const mm = match ? String(match[2]).padStart(2, '0') : '30';
  // Parse explicitly as WIB (+07:00)
  const iso = `${dateKey}T${hh}:${mm}:00+07:00`;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? null : ts;
}

export default async function handler(req, res) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization || '';
  const querySecret = req.query?.secret;
  const isVercelCron = req.headers['x-vercel-cron'] === '1';

  const authorized =
    isVercelCron ||
    (cronSecret &&
      (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret));

  if (!authorized) {
    return res.status(401).json({ error: 'Unauthorized cron trigger' });
  }

  try {
    const { adminDb } = getFirebaseAdmin();
    const wp = configureWebPush();

    const usersSnap = await adminDb.collection('users').get();
    const nowMs = Date.now();
    let scanned = 0;
    let reminded = 0;

    for (const userDoc of usersSnap.docs) {
      if (userDoc.id === ADMIN_UID) continue;
      const schSnap = await userDoc.ref
        .collection('schedules')
        .where('status', '==', 'terjadwal')
        .get();

      for (const schDoc of schSnap.docs) {
        scanned++;
        const sch = schDoc.data();
        if (sch.reminded5h) continue;

        const startMs = parseSessionStartMsWib(sch.dateKey, sch.shortTime || sch.time);
        if (!startMs) continue;

        const diffMs = startMs - nowMs;
        if (diffMs > 0 && diffMs <= FIVE_HOURS_MS + WINDOW_BUFFER_MS) {
          const payload = {
            title: 'Pengingat Sesi Belajar (5 Jam Lagi)',
            body: `${sch.title || 'Sesi bimbingan'} hari ini pukul ${
              sch.shortTime || sch.time || 'sesuai jadwal'
            } bersama ${sch.teacher || 'Mentor KAVIO'}.`,
            url: '/jadwal',
            tag: `reminder-5h-${userDoc.id}-${schDoc.id}`,
          };

          await sendPushToUserIds(adminDb, wp, [userDoc.id], payload);
          await schDoc.ref.update({ reminded5h: true });
          reminded++;
        }
      }
    }

    return res.status(200).json({ ok: true, scanned, reminded });
  } catch (err) {
    console.error('Session reminder cron error:', err);
    return res.status(500).json({ error: err?.message || 'Cron execution failed' });
  }
}
