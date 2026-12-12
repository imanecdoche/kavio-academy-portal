import {
  ADMIN_UID,
  getFirebaseAdmin,
  configureWebPush,
  sendPushToUserIds,
} from '../_lib/pushAdmin.js';

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const WINDOW_BUFFER_MS = 20 * 60 * 1000; // +20m buffer for cron jitter
const DAY_MS = 24 * 60 * 60 * 1000;

function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function getTodayWibDateKey(nowMs = Date.now()) {
  const wibDate = new Date(nowMs + 7 * 60 * 60 * 1000);
  const y = wibDate.getUTCFullYear();
  const m = String(wibDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(wibDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatWibDateLabel(nowMs = Date.now()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const wib = new Date(nowMs + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, '0');
  const min = String(wib.getUTCMinutes()).padStart(2, '0');
  return `${wib.getUTCDate()} ${months[wib.getUTCMonth()]} ${wib.getUTCFullYear()} • ${hh}:${min}`;
}

function diffDaysBetweenKeys(todayKey, targetKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(todayKey) || !/^\d{4}-\d{2}-\d{2}$/.test(targetKey)) {
    return null;
  }
  const t1 = Date.parse(`${todayKey}T00:00:00Z`);
  const t2 = Date.parse(`${targetKey}T00:00:00Z`);
  if (Number.isNaN(t1) || Number.isNaN(t2)) return null;
  return Math.round((t2 - t1) / DAY_MS);
}

function parseSessionStartMsWib(dateKey, timeStr = '') {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})/);
  const hh = match ? String(match[1]).padStart(2, '0') : '19';
  const mm = match ? String(match[2]).padStart(2, '0') : '30';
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
    const todayKey = getTodayWibDateKey(nowMs);
    const notifDateLabel = formatWibDateLabel(nowMs);

    let scannedSessions = 0;
    let remindedSessions = 0;
    let remindedDueBills = 0;
    let remindedExpiries = 0;

    for (const userDoc of usersSnap.docs) {
      if (userDoc.id === ADMIN_UID) continue;
      const userData = userDoc.data() || {};

      // 1. Session reminders (5h before session)
      const schSnap = await userDoc.ref
        .collection('schedules')
        .where('status', '==', 'terjadwal')
        .get();

      for (const schDoc of schSnap.docs) {
        scannedSessions++;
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
          remindedSessions++;
        }
      }

      // 2. Billing Due-Date Reminders (H-3, H-1, Hari-H when remainingBalance > 0)
      const pkg = userData.activePackage;
      if (pkg) {
        const remaining = Math.max(0, Number(pkg.remainingBalance) || 0);
        const cycleId = pkg.billingCycleId || 'cycle-default';

        if (remaining > 0 && pkg.dueDateKey) {
          const daysLeft = diffDaysBetweenKeys(todayKey, pkg.dueDateKey);
          if (daysLeft === 3 || daysLeft === 1 || daysLeft === 0) {
            const flagKey = `${cycleId}_${pkg.dueDateKey}_d${daysLeft}`;
            const existingFlags = pkg.remindedDueFlags || {};
            if (!existingFlags[flagKey]) {
              const timingLabel =
                daysLeft === 0
                  ? 'Hari Ini Jatuh Tempo'
                  : daysLeft === 1
                  ? 'Besok Jatuh Tempo (H-1)'
                  : '3 Hari Menuju Jatuh Tempo (H-3)';
              const title = `${timingLabel} • ${formatIDR(remaining)}`;
              const body = `Sisa kewajiban Paket ${pkg.tierCode || 'KAVIO'} (${
                pkg.durationMonths || 1
              } Bln) sebesar ${formatIDR(remaining)} jatuh tempo pada ${
                pkg.dueDateLabel || pkg.dueDateKey
              }. Cek E-Invoice di menu Paket.`;

              await sendPushToUserIds(adminDb, wp, [userDoc.id], {
                title,
                body,
                url: '/paket',
                tag: `due-${userDoc.id}-${flagKey}`,
              });

              const notifId = `notif-due-${nowMs}-${Math.floor(Math.random() * 1000)}`;
              await userDoc.ref.collection('notifications').doc(notifId).set({
                id: notifId,
                category: 'pembayaran',
                type: 'billing_due_reminder',
                invoiceNo: pkg.invoiceNo || '',
                title,
                message: body,
                dateLabel: notifDateLabel,
                isRead: false,
                createdAtMs: nowMs,
              });

              await userDoc.ref.update({
                'activePackage.remindedDueFlags': {
                  ...existingFlags,
                  [flagKey]: true,
                },
              });
              remindedDueBills++;
            }
          }
        }

        // 3. Package Expiry Reminder (H-3 before endDateKey)
        if (pkg.endDateKey && pkg.status === 'aktif') {
          const daysToEnd = diffDaysBetweenKeys(todayKey, pkg.endDateKey);
          if (daysToEnd === 3) {
            const endFlagKey = `${cycleId}_${pkg.endDateKey}_end3`;
            const existingEndFlags = pkg.remindedEndFlags || {};
            if (!existingEndFlags[endFlagKey]) {
              const title = `Paket ${pkg.tierCode || 'Belajar'} Berakhir 3 Hari Lagi`;
              const body = `Masa aktif Paket ${pkg.tierCode || ''} (${
                pkg.durationMonths || 1
              } Bln) berakhir pada ${pkg.endDate || pkg.endDateKey}. Hubungi Admin KAVIO jika ingin melanjutkan periode berikutnya.`;

              await sendPushToUserIds(adminDb, wp, [userDoc.id], {
                title,
                body,
                url: '/paket',
                tag: `expiry-${userDoc.id}-${endFlagKey}`,
              });

              const notifId = `notif-exp-${nowMs}-${Math.floor(Math.random() * 1000)}`;
              await userDoc.ref.collection('notifications').doc(notifId).set({
                id: notifId,
                category: 'paket',
                type: 'package_expiry_reminder',
                invoiceNo: pkg.invoiceNo || '',
                title,
                message: body,
                dateLabel: notifDateLabel,
                isRead: false,
                createdAtMs: nowMs,
              });

              await userDoc.ref.update({
                'activePackage.remindedEndFlags': {
                  ...existingEndFlags,
                  [endFlagKey]: true,
                },
              });
              remindedExpiries++;
            }
          }
        }
      }
    }

    return res.status(200).json({
      ok: true,
      todayKey,
      scannedSessions,
      remindedSessions,
      remindedDueBills,
      remindedExpiries,
    });
  } catch (err) {
    console.error('Session & billing reminder cron error:', err);
    return res.status(500).json({ error: err?.message || 'Cron execution failed' });
  }
}
