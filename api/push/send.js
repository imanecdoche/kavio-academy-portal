import {
  ADMIN_UID,
  ADMIN_EMAIL,
  getFirebaseAdmin,
  configureWebPush,
  sendPushToUserIds,
} from '../_lib/pushAdmin.js';

function buildPayload(eventType, data = {}) {
  switch (eventType) {
    case 'task_submitted':
      return {
        title: `Tugas Dikirim • ${data.studentName || 'Siswa'}`,
        body: data.taskTitle || 'Siswa baru saja mengirimkan jawaban tugas.',
        url: '/admin',
        tag: `admin-task-${data.taskId || Date.now()}`,
      };
    case 'reschedule_requested':
      return {
        title: `Pengajuan Reschedule • ${data.studentName || 'Siswa'}`,
        body: `${data.sessionTitle || 'Sesi'} → ${data.newDate || ''} (${data.newSlot || ''})`,
        url: '/admin',
        tag: `admin-reschedule-${data.scheduleId || Date.now()}`,
      };
    case 'payment_submitted':
      return {
        title: `Konfirmasi Pembayaran • ${data.studentName || 'Siswa'}`,
        body: `${data.invoiceNo || 'Invoice baru'} • ${data.amountLabel || ''}`,
        url: '/admin',
        tag: `admin-payment-${data.invoiceNo || Date.now()}`,
      };
    case 'task_graded':
      return {
        title: `Tugas Dinilai (${data.score ?? '-'}/100)`,
        body: data.taskTitle
          ? `${data.taskTitle}${data.feedback ? ` • ${data.feedback}` : ''}`
          : 'Mentor telah memberikan penilaian tugas Anda.',
        url: '/tugas',
        tag: `student-grade-${data.taskId || Date.now()}`,
      };
    case 'task_created':
      return {
        title: 'Tugas Baru Ditambahkan',
        body: `${data.taskTitle || 'Tugas harian baru'}${data.due ? ` • Tenggat: ${data.due}` : ''}`,
        url: '/tugas',
        tag: `student-new-task-${data.taskId || Date.now()}`,
      };
    case 'reschedule_resolved':
      return {
        title:
          data.decision === 'approve'
            ? 'Jadwal Reschedule Diterima'
            : 'Jadwal Reschedule Ditolak',
        body: data.message || `${data.sessionTitle || 'Sesi belajar'} telah diproses Admin.`,
        url: '/jadwal/notifikasi',
        tag: `student-reschedule-${data.scheduleId || Date.now()}`,
      };
    case 'payment_recorded':
      return {
        title: data.isLunas
          ? 'Pembayaran Diterima • Status LUNAS'
          : 'Pembayaran Diterima • E-Kuitansi Terbit',
        body: data.isLunas
          ? `${data.amountLabel || ''} telah dicatat (${data.receiptNo || ''}). Kewajiban Paket ${data.tierName || ''} kini LUNAS.`
          : `${data.amountLabel || ''} telah dicatat (${data.receiptNo || ''}). Sisa kewajiban: ${data.remainingLabel || ''}.`,
        url: '/paket',
        tag: `student-receipt-${data.paymentId || Date.now()}`,
      };
    case 'voucher_assigned':
      return {
        title: `Voucher Baru: ${data.title || data.code || 'Promo KAVIO'}`,
        body: `Kode ${data.code || ''} disematkan ke akun Anda.${data.description ? ` ${data.description}` : ''}`,
        url: '/paket',
        tag: `student-voucher-${data.code || Date.now()}`,
      };
    case 'billing_due_reminder':
      return {
        title: data.title || 'Pengingat Jatuh Tempo Tagihan',
        body:
          data.message ||
          'Segera cek rincian E-Invoice & tanggal jatuh tempo paket Anda di menu Paket.',
        url: '/paket',
        tag: `student-due-${data.invoiceNo || Date.now()}`,
      };
    case 'test_push':
      return {
        title: 'Notifikasi Push KAVIO Aktif',
        body: 'Perangkat ini siap menerima pembaruan portal secara real-time.',
        url: data.url || '/',
        tag: `kavio-test-${Date.now()}`,
      };
    default:
      return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Missing Authorization Bearer token' });
    }

    const { adminAuth, adminDb } = getFirebaseAdmin();
    const wp = configureWebPush();
    const decoded = await adminAuth.verifyIdToken(token);
    const isAdminCaller =
      decoded.uid === ADMIN_UID && String(decoded.email || '').toLowerCase() === ADMIN_EMAIL;

    const { eventType, targetUids, data } = req.body || {};
    const payload = buildPayload(eventType, data);
    if (!payload) {
      return res.status(400).json({ error: 'Invalid eventType' });
    }

    const adminEvents = ['task_submitted', 'reschedule_requested', 'payment_submitted'];
    const studentEvents = [
      'task_graded',
      'task_created',
      'reschedule_resolved',
      'payment_recorded',
      'voucher_assigned',
      'billing_due_reminder',
    ];

    let recipients = [];
    if (eventType === 'test_push') {
      recipients = [decoded.uid];
    } else if (adminEvents.includes(eventType)) {
      recipients = [ADMIN_UID];
    } else if (studentEvents.includes(eventType)) {
      if (!isAdminCaller) {
        return res.status(403).json({ error: 'Only Admin can send student notifications' });
      }
      recipients = Array.isArray(targetUids) ? targetUids.filter(Boolean) : [];
    }

    if (recipients.length === 0) {
      return res.status(200).json({ ok: true, sent: 0, skipped: 'no_recipients' });
    }

    const result = await sendPushToUserIds(adminDb, wp, recipients, payload);
    return res.status(200).json({ ok: true, ...result });
  } catch (err) {
    console.error('Push send error:', err);
    return res.status(500).json({ error: err?.message || 'Push delivery failed' });
  }
}
