import {
  collection,
  doc,
  getDocs,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { app, db } from './firebase';
import {
  PACKAGE_TIERS,
  DURATION_PACKAGES,
  formatIDR,
} from '../data/packageCatalog';
import { toFirebaseAuthEmail, normalizePhone } from './phoneAuth';
import { aleshaUser, aleshaPayments } from '../data/aleshaData';
import { backfillMissingAleshaRoadmap } from './portalService';
import { sendPushNotificationEvent } from './pushClient';
import {
  parseIndonesianDateToKey,
  formatSessionSequenceTitle,
} from './scheduleUtils';

export const ADMIN_EMAIL = 'admin@kavio.id';

export function isAdminEmail(email = '') {
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

function formatShortDateId(date = new Date()) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export function generateInvoiceNumber(prefix = 'INV/KEEN') {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const rand = String(Math.floor(Math.random() * 900) + 100);
  return `${prefix}/${dd}${mm}${yy}/${rand}`;
}

/**
 * Fetch all portal users + subcollections and group linked Siswa & Wali UIDs
 * that belong to the same student ID (e.g. Alesha + Ibu Handayani -> KAV-2026-0107).
 */
export async function fetchAllStudentRecords() {
  const usersSnap = await getDocs(collection(db, 'users'));
  const rawAccounts = [];

  await Promise.all(
    usersSnap.docs.map(async (uDoc) => {
      const data = uDoc.data();
      if (!data || !data.name || isAdminEmail(data.email)) return;

      const [modSnap, taskSnap, schSnap, paySnap] = await Promise.all([
        getDocs(collection(db, 'users', uDoc.id, 'modules')),
        getDocs(collection(db, 'users', uDoc.id, 'tasks')),
        getDocs(collection(db, 'users', uDoc.id, 'schedules')),
        getDocs(collection(db, 'users', uDoc.id, 'payments')),
      ]);

      rawAccounts.push({
        uid: uDoc.id,
        user: data,
        modules: modSnap.docs.map((d) => d.data()),
        tasks: taskSnap.docs.map((d) => d.data()),
        schedules: schSnap.docs.map((d) => d.data()),
        payments: paySnap.docs.map((d) => d.data()),
      });
    })
  );

  // Group accounts sharing the same student id (or fallback to uid)
  const groupMap = new Map();
  for (const acc of rawAccounts) {
    const key = acc.user.id || acc.uid;
    if (!groupMap.has(key)) {
      groupMap.set(key, []);
    }
    groupMap.get(key).push(acc);
  }

  const students = [];
  for (const [studentId, accounts] of groupMap.entries()) {
    if (studentId === 'KAV-2026-0107') {
      for (const acc of accounts) {
        const hasLegacyPkg =
          acc.user.activePackage?.durationCode === 'FOUNDATION' &&
          acc.user.activePackage?.durationMonths === 3 &&
          acc.user.activePackage?.endDate === '06 Feb 2027' &&
          !acc.user.activePackage?.pendingRequest &&
          acc.payments.length <= 1;
        if (hasLegacyPkg) {
          acc.user = {
            ...acc.user,
            levelTitle: aleshaUser.levelTitle,
            activePackage: aleshaUser.activePackage,
          };
          if (acc.payments[0]?.id === 'pay-a1') {
            acc.payments = [aleshaPayments[0]];
          }
          backfillMissingAleshaRoadmap(acc.uid).catch((err) => {
            console.warn('Admin Alesha package sync skipped:', err?.message || err);
          });
        }
      }
    }

    // Prefer 'siswa' doc as base profile, or the one with pendingRequest
    const primary =
      accounts.find((a) => a.user.role === 'siswa') || accounts[0];

    // Pick freshest activePackage (prefer one with pendingRequest or updatedAt)
    const pkgAccount =
      accounts.find((a) => a.user.activePackage?.pendingRequest) ||
      accounts.find((a) => a.user.activePackage) ||
      primary;

    // Merge modules (prefer higher progress / non-locked)
    const modMap = new Map();
    for (const acc of accounts) {
      for (const m of acc.modules) {
        const prev = modMap.get(m.id);
        if (!prev || (m.progress || 0) > (prev.progress || 0)) {
          modMap.set(m.id, m);
        }
      }
    }

    // Merge tasks (prefer dinilai > dikirim > belum_dikirim)
    const taskRank = { belum_dikirim: 1, dikirim: 2, dinilai: 3 };
    const taskMap = new Map();
    for (const acc of accounts) {
      for (const t of acc.tasks) {
        const prev = taskMap.get(t.id);
        if (!prev || (taskRank[t.status] || 0) > (taskRank[prev.status] || 0)) {
          taskMap.set(t.id, t);
        }
      }
    }

    // Merge schedules across linked accounts: newest updatedAt wins so Admin/Student toggles stay synced
    const getUpdatedAtMs = (docData) => {
      const ts = docData?.updatedAt;
      if (!ts) return 0;
      if (typeof ts.toMillis === 'function') return ts.toMillis();
      if (typeof ts.seconds === 'number') return ts.seconds * 1000;
      return 0;
    };
    const schRank = { terjadwal: 1, menunggu_konfirmasi: 3, selesai: 2 };
    const schMap = new Map();
    for (const acc of accounts) {
      for (const s of acc.schedules) {
        const prev = schMap.get(s.id);
        if (!prev) {
          schMap.set(s.id, s);
          continue;
        }
        const sMs = getUpdatedAtMs(s);
        const prevMs = getUpdatedAtMs(prev);
        if (
          sMs > prevMs ||
          (sMs === prevMs && (schRank[s.status] || 0) >= (schRank[prev.status] || 0))
        ) {
          schMap.set(s.id, s);
        }
      }
    }

    // Merge payments (prefer menunggu_verifikasi or lunas over older seed state)
    const payMap = new Map();
    for (const acc of accounts) {
      for (const p of acc.payments) {
        const prev = payMap.get(p.id);
        if (
          !prev ||
          (p.status === 'menunggu_verifikasi' && prev.status !== 'lunas') ||
          (p.status === 'lunas' && prev.status !== 'lunas')
        ) {
          payMap.set(p.id, p);
        }
      }
    }

    students.push({
      studentId,
      primaryUid: primary.uid,
      uids: accounts.map((a) => ({
        uid: a.uid,
        role: a.user.role || 'siswa',
        email: a.user.email || '',
      })),
      user: {
        ...primary.user,
        activePackage: pkgAccount.user.activePackage || null,
      },
      modules: Array.from(modMap.values()).sort((a, b) => a.id.localeCompare(b.id)),
      tasks: Array.from(taskMap.values()).sort((a, b) => b.id.localeCompare(a.id)),
      schedules: Array.from(schMap.values()).sort((a, b) =>
        String(a.dateKey || '').localeCompare(String(b.dateKey || ''))
      ),
      payments: Array.from(payMap.values()).sort(
        (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
      ),
    });
  }

  return students.sort((a, b) => a.user.name.localeCompare(b.user.name));
}

export async function adminVerifyPayment(student, payment, nextStatus = 'lunas') {
  const batch = writeBatch(db);
  const currentPkg = student.user.activePackage || {
    tierCode: payment.packageTier || 'GROW',
    durationCode: payment.durationCode || 'FOUNDATION',
    durationMonths: payment.durationMonths || 3,
    sessionsPerMonth: 4,
    minutesPerSession: 60,
    pricePerMonth: 200000,
    totalSessions: 12,
    completedSessions: 0,
    startDate: formatShortDateId(),
    endDate: '-',
    status: 'aktif',
    billingStatus: 'dp_terbayar',
    pendingRequest: null,
  };

  const tier = PACKAGE_TIERS[payment.packageTier] || PACKAGE_TIERS[currentPkg.tierCode] || PACKAGE_TIERS.GROW;
  const dur = DURATION_PACKAGES[payment.durationCode] || DURATION_PACKAGES[currentPkg.durationCode] || DURATION_PACKAGES.FOUNDATION;
  const addedMonths = Number(payment.durationMonths) || dur.months || 1;
  const addedSessions = tier.sessionsPerMonth * addedMonths;

  let nextPackage = {
    ...currentPkg,
    billingStatus: nextStatus,
    pendingRequest: null,
  };

  if (payment.actionType === 'perpanjang') {
    nextPackage = {
      ...nextPackage,
      durationCode: dur.code,
      durationMonths: (Number(currentPkg.durationMonths) || 0) + addedMonths,
      totalSessions: (Number(currentPkg.totalSessions) || 0) + addedSessions,
      status: 'aktif',
    };
  } else if (payment.actionType === 'ganti_paket') {
    nextPackage = {
      ...nextPackage,
      tierCode: tier.code,
      durationCode: dur.code,
      durationMonths: addedMonths,
      sessionsPerMonth: tier.sessionsPerMonth,
      minutesPerSession: tier.minutesPerSession,
      pricePerMonth: tier.pricePerMonth,
      totalSessions: addedSessions,
      completedSessions: 0,
      status: 'aktif',
    };
  }

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: nextPackage,
      updatedAt: serverTimestamp(),
    });

    batch.set(
      doc(db, 'users', acc.uid, 'payments', payment.id),
      {
        ...payment,
        status: nextStatus,
        remainingBalance: nextStatus === 'lunas' ? 0 : payment.remainingBalance,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    if (payment.actionType === 'pelunasan' && nextStatus === 'lunas') {
      for (const prevPay of student.payments) {
        if (prevPay.id !== payment.id && prevPay.status === 'dp_terbayar') {
          batch.update(doc(db, 'users', acc.uid, 'payments', prevPay.id), {
            status: 'lunas',
            remainingBalance: 0,
            updatedAt: serverTimestamp(),
          });
        }
      }
    }
  }

  await batch.commit();
}

export async function adminRecordManualPayment(
  student,
  { actionType, tierCode, durationCode, paymentScheme, amount, method, note, markLunas = true }
) {
  const batch = writeBatch(db);
  const tier = PACKAGE_TIERS[tierCode] || PACKAGE_TIERS.GROW;
  const dur = DURATION_PACKAGES[durationCode] || DURATION_PACKAGES.FOUNDATION;
  const totalPackageAmount = tier.pricePerMonth * dur.months;
  const numericAmount = Math.max(0, Number(amount) || 0);
  const todayLabel = formatShortDateId();

  const dpPayments = student.payments.filter(
    (p) => p.status === 'dp_terbayar' && Number(p.remainingBalance) > 0
  );
  const currentPkg = student.user.activePackage || {
    tierCode: tier.code,
    durationCode: dur.code,
    durationMonths: dur.months,
    sessionsPerMonth: tier.sessionsPerMonth,
    minutesPerSession: tier.minutesPerSession,
    pricePerMonth: tier.pricePerMonth,
    totalSessions: tier.sessionsPerMonth * dur.months,
    completedSessions: 0,
    startDate: todayLabel,
    endDate: '-',
    status: 'aktif',
    billingStatus: 'dp_terbayar',
    pendingRequest: null,
  };

  let remainingBalance = 0;
  if (actionType === 'pelunasan' && dpPayments.length > 0) {
    const prevRem = Number(dpPayments[0].remainingBalance) || 0;
    remainingBalance = Math.max(0, prevRem - numericAmount);
  } else {
    remainingBalance = markLunas && paymentScheme === 'lunas' ? 0 : Math.max(0, totalPackageAmount - numericAmount);
  }

  const finalStatus = remainingBalance === 0 ? 'lunas' : 'dp_terbayar';
  const paymentDoc = {
    id: `pay-${Date.now()}`,
    invoiceNo: generateInvoiceNumber(),
    actionType,
    packageTier: tier.code,
    durationCode: dur.code,
    durationMonths: dur.months,
    paymentScheme: actionType === 'pelunasan' ? 'pelunasan' : paymentScheme,
    totalPackageAmount:
      actionType === 'pelunasan' && dpPayments.length > 0
        ? dpPayments[0].totalPackageAmount
        : totalPackageAmount,
    amount: numericAmount,
    remainingBalance,
    method: method || 'Transfer Bank BCA',
    status: finalStatus,
    paidAtLabel: todayLabel,
    dueDateLabel: todayLabel,
    note: note || `Dicatat Admin (${tier.name} • ${dur.shortName}) — ${formatIDR(numericAmount)}`,
    createdAtMs: Date.now(),
  };

  let nextPackage = {
    ...currentPkg,
    billingStatus: finalStatus,
    pendingRequest: null,
  };

  if (actionType === 'perpanjang') {
    nextPackage = {
      ...nextPackage,
      durationCode: dur.code,
      durationMonths: (Number(currentPkg.durationMonths) || 0) + dur.months,
      totalSessions: (Number(currentPkg.totalSessions) || 0) + tier.sessionsPerMonth * dur.months,
    };
  } else if (actionType === 'ganti_paket') {
    nextPackage = {
      ...nextPackage,
      tierCode: tier.code,
      durationCode: dur.code,
      durationMonths: dur.months,
      sessionsPerMonth: tier.sessionsPerMonth,
      minutesPerSession: tier.minutesPerSession,
      pricePerMonth: tier.pricePerMonth,
      totalSessions: tier.sessionsPerMonth * dur.months,
      completedSessions: 0,
    };
  }

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: nextPackage,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', acc.uid, 'payments', paymentDoc.id), {
      ...paymentDoc,
      updatedAt: serverTimestamp(),
    });
    if (finalStatus === 'lunas') {
      for (const dp of dpPayments) {
        batch.update(doc(db, 'users', acc.uid, 'payments', dp.id), {
          status: 'lunas',
          remainingBalance: 0,
          updatedAt: serverTimestamp(),
        });
      }
    }
  }

  await batch.commit();
}

export async function adminResolveReschedule(student, schedule, decision = 'approve') {
  const batch = writeBatch(db);
  const info = schedule.rescheduleInfo;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = `${formatShortDateId(now)} • ${hh}:${min}`;

  const updates =
    decision === 'approve' && info
      ? {
          dateKey: parseIndonesianDateToKey(info.newDate, schedule.dateKey),
          dateLabel: info.newDate,
          shortTime: info.newSlot,
          time: info.newSlot,
          status: 'terjadwal',
          rescheduleInfo: null,
          updatedAt: serverTimestamp(),
        }
      : {
          status: 'terjadwal',
          rescheduleInfo: null,
          updatedAt: serverTimestamp(),
        };

  const seqTitle = formatSessionSequenceTitle(schedule, student.schedules || []);
  const notifDoc = {
    id: `notif-${Date.now()}`,
    category: 'jadwal',
    type: decision === 'approve' ? 'reschedule_approved' : 'reschedule_rejected',
    scheduleId: schedule.id,
    sessionTitle: seqTitle,
    originalSchedule: `${schedule.dateLabel || ''} • ${schedule.shortTime || schedule.time || ''}`.trim(),
    requestedSchedule: info ? `${info.newDate} (${info.newSlot})` : '',
    reason: info?.reason || null,
    title:
      decision === 'approve'
        ? 'Request Perubahan Jadwal Diterima'
        : 'Request Perubahan Jadwal Ditolak',
    message:
      decision === 'approve' && info
        ? `Admin menyetujui perubahan jadwal ${seqTitle} ke ${info.newDate} (${info.newSlot}).`
        : `Pengajuan reschedule untuk ${seqTitle} ditolak Admin. Jadwal tetap pada ${schedule.dateLabel} (${schedule.shortTime || schedule.time}).`,
    dateLabel,
    isRead: false,
    createdAtMs: Date.now(),
  };

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'schedules', schedule.id),
      { ...schedule, ...updates },
      { merge: true }
    );
    batch.set(doc(db, 'users', acc.uid, 'notifications', notifDoc.id), {
      ...notifDoc,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  sendPushNotificationEvent({
    eventType: 'reschedule_resolved',
    targetUids: student.uids.map((a) => a.uid),
    data: {
      decision,
      scheduleId: schedule.id,
      sessionTitle: seqTitle,
      message: notifDoc.message,
    },
  });
}

export async function adminToggleScheduleComplete(student, schedule) {
  const batch = writeBatch(db);
  const nextStatus = schedule.status === 'selesai' ? 'terjadwal' : 'selesai';

  const completedCount = student.schedules.filter((s) =>
    s.id === schedule.id ? nextStatus === 'selesai' : s.status === 'selesai'
  ).length;

  const nextPkg = student.user.activePackage
    ? {
        ...student.user.activePackage,
        completedSessions: completedCount,
      }
    : null;

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'schedules', schedule.id),
      { ...schedule, status: nextStatus, updatedAt: serverTimestamp() },
      { merge: true }
    );
    if (nextPkg) {
      batch.update(doc(db, 'users', acc.uid), {
        activePackage: nextPkg,
        updatedAt: serverTimestamp(),
      });
    }
  }
  await batch.commit();
}

export async function adminUpdateModuleProgress(student, mod, { status, progress }) {
  const batch = writeBatch(db);
  const cleanProgress = Math.max(0, Math.min(100, Number(progress) || 0));
  const completedModulesCount = student.modules.filter((m) =>
    m.id === mod.id ? status === 'selesai' : m.status === 'selesai'
  ).length;

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'modules', mod.id),
      { ...mod, status, progress: cleanProgress, updatedAt: serverTimestamp() },
      { merge: true }
    );
    batch.update(doc(db, 'users', acc.uid), {
      stats: {
        ...(student.user.stats || {}),
        completedModules: completedModulesCount,
      },
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminGradeTask(student, task, { score, feedback }) {
  const batch = writeBatch(db);
  const numScore = Math.max(0, Math.min(100, Number(score) || 0));

  const gradedTasks = student.tasks.map((t) =>
    t.id === task.id ? { ...t, status: 'dinilai', score: numScore } : t
  );
  const scoredOnly = gradedTasks.filter((t) => typeof t.score === 'number' && t.status === 'dinilai');
  const avgScore =
    scoredOnly.length > 0
      ? Math.round(scoredOnly.reduce((sum, t) => sum + t.score, 0) / scoredOnly.length)
      : 0;

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'tasks', task.id),
      {
        ...task,
        status: 'dinilai',
        score: numScore,
        feedback: feedback || '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    batch.update(doc(db, 'users', acc.uid), {
      stats: {
        ...(student.user.stats || {}),
        averageScore: avgScore,
      },
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  sendPushNotificationEvent({
    eventType: 'task_graded',
    targetUids: student.uids.map((a) => a.uid),
    data: {
      taskId: task.id,
      taskTitle: task.title,
      score: numScore,
      feedback: feedback || '',
    },
  });
}

export async function adminCreateTask(student, { title, moduleTitle, due, instructions }) {
  const batch = writeBatch(db);
  const newTask = {
    id: `task-${Date.now()}`,
    title,
    module: moduleTitle,
    due: due || 'Pekan ini',
    status: 'belum_dikirim',
    score: null,
    feedback: null,
    instructions: instructions || '',
    submittedAnswer: null,
    fileName: null,
  };

  for (const acc of student.uids) {
    batch.set(doc(db, 'users', acc.uid, 'tasks', newTask.id), {
      ...newTask,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', acc.uid), {
      stats: {
        ...(student.user.stats || {}),
        tasksTotal: (Number(student.user.stats?.tasksTotal) || 0) + 1,
      },
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  sendPushNotificationEvent({
    eventType: 'task_created',
    targetUids: student.uids.map((a) => a.uid),
    data: {
      taskId: newTask.id,
      taskTitle: newTask.title,
      due: newTask.due,
    },
  });
}

export async function adminCreateStudentAccount({
  name,
  phone,
  password,
  guardianName,
  guardianPhone,
  level,
  levelTitle,
  location,
  teacherName,
  tierCode,
  durationCode,
  paidAmount,
  method,
}) {
  const apiKey = app.options.apiKey;
  const normalizedPhone = normalizePhone(phone);
  const authEmail = toFirebaseAuthEmail(normalizedPhone);

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: authEmail,
        password,
        returnSecureToken: false,
      }),
    }
  );
  const data = await res.json();
  if (!res.ok) {
    const errMsg = data?.error?.message || 'Gagal membuat akun Firebase Auth.';
    throw new Error(errMsg);
  }

  const newUid = data.localId;
  const tier = PACKAGE_TIERS[tierCode] || PACKAGE_TIERS.GROW;
  const dur = DURATION_PACKAGES[durationCode] || DURATION_PACKAGES.FOUNDATION;
  const totalPackageAmount = tier.pricePerMonth * dur.months;
  const numericPaid = Math.max(0, Number(paidAmount) || 0);
  const remainingBalance = Math.max(0, totalPackageAmount - numericPaid);
  const billingStatus = remainingBalance === 0 ? 'lunas' : numericPaid > 0 ? 'dp_terbayar' : 'belum_bayar';
  const todayLabel = formatShortDateId();
  const studentCode = `KAV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', newUid), {
    id: studentCode,
    name,
    role: 'siswa',
    level: level || 'Level A1',
    levelTitle: levelTitle || `${dur.focus} (${dur.months} Bulan)`,
    guardianName: guardianName || 'Wali Murid',
    teacherName: teacherName || 'Kak Fatih',
    location: location || 'Pandeglang, Banten',
    streakDays: 1,
    stats: {
      attendance: 100,
      completedModules: 0,
      totalHours: 0,
      tasksCompleted: 0,
      tasksTotal: 0,
      averageScore: 0,
    },
    adminWhatsApp: '6289506100075',
    email: authEmail,
    phone: normalizedPhone,
    guardianPhone: normalizePhone(guardianPhone) || normalizedPhone,
    joinDate: todayLabel,
    activePackage: {
      tierCode: tier.code,
      durationCode: dur.code,
      durationMonths: dur.months,
      sessionsPerMonth: tier.sessionsPerMonth,
      minutesPerSession: tier.minutesPerSession,
      pricePerMonth: tier.pricePerMonth,
      totalSessions: tier.sessionsPerMonth * dur.months,
      completedSessions: 0,
      startDate: todayLabel,
      endDate: '-',
      status: 'aktif',
      billingStatus,
      pendingRequest: null,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (numericPaid > 0) {
    const payId = `pay-${Date.now()}`;
    batch.set(doc(db, 'users', newUid, 'payments', payId), {
      id: payId,
      invoiceNo: generateInvoiceNumber(),
      actionType: 'pendaftaran',
      packageTier: tier.code,
      durationCode: dur.code,
      durationMonths: dur.months,
      paymentScheme: remainingBalance === 0 ? 'lunas' : 'dp_30',
      totalPackageAmount,
      amount: numericPaid,
      remainingBalance,
      method: method || 'Transfer Bank BCA',
      status: remainingBalance === 0 ? 'lunas' : 'dp_terbayar',
      paidAtLabel: todayLabel,
      dueDateLabel: todayLabel,
      note: `Pendaftaran Siswa Baru (${tier.name} • ${dur.shortName})`,
      createdAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return { uid: newUid, studentCode, authEmail };
}

export async function adminUpdateStudentPackage(student, updates) {
  const batch = writeBatch(db);
  const current = student.user.activePackage || {};
  const tier = PACKAGE_TIERS[updates.tierCode || current.tierCode] || PACKAGE_TIERS.GROW;
  const dur =
    DURATION_PACKAGES[updates.durationCode || current.durationCode] || DURATION_PACKAGES.FOUNDATION;

  const durationMonths = Math.max(1, Math.min(24, Number(updates.durationMonths) || dur.months || 1));
  const sessionsPerMonth = Math.max(
    1,
    Math.min(30, Number(updates.sessionsPerMonth) || tier.sessionsPerMonth || 4)
  );
  const minutesPerSession = Math.max(
    30,
    Math.min(180, Number(updates.minutesPerSession) || tier.minutesPerSession || 60)
  );
  const pricePerMonth = Math.max(0, Number(updates.pricePerMonth ?? tier.pricePerMonth) || 0);
  const totalSessions = Math.max(
    1,
    Math.min(500, Number(updates.totalSessions) || sessionsPerMonth * durationMonths)
  );
  const completedSessions = Math.max(
    0,
    Math.min(500, Number(updates.completedSessions ?? current.completedSessions) || 0)
  );

  const nextPackage = {
    tierCode: tier.code,
    durationCode: dur.code,
    durationMonths,
    sessionsPerMonth,
    minutesPerSession,
    pricePerMonth,
    totalSessions,
    completedSessions,
    startDate: String(updates.startDate || current.startDate || formatShortDateId()).trim(),
    endDate: String(updates.endDate || current.endDate || '-').trim(),
    status: updates.status || current.status || 'aktif',
    billingStatus: updates.billingStatus || current.billingStatus || 'lunas',
    pendingRequest: updates.clearPending ? null : current.pendingRequest ?? null,
  };

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: nextPackage,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminUpdateStudentAccount(student, profileUpdates) {
  const batch = writeBatch(db);
  const cleanUpdates = {
    name: String(profileUpdates.name ?? student.user.name).trim(),
    phone: normalizePhone(profileUpdates.phone ?? student.user.phone ?? '') || String(profileUpdates.phone ?? '').trim(),
    guardianName: String(profileUpdates.guardianName ?? student.user.guardianName ?? '').trim(),
    guardianPhone:
      normalizePhone(profileUpdates.guardianPhone ?? student.user.guardianPhone ?? '') ||
      String(profileUpdates.guardianPhone ?? '').trim(),
    level: String(profileUpdates.level ?? student.user.level ?? 'Level A1').trim(),
    levelTitle: String(profileUpdates.levelTitle ?? student.user.levelTitle ?? '').trim(),
    teacherName: String(profileUpdates.teacherName ?? student.user.teacherName ?? 'Kak Fatih').trim(),
    location: String(profileUpdates.location ?? student.user.location ?? '').trim(),
    adminWhatsApp: String(
      profileUpdates.adminWhatsApp ?? student.user.adminWhatsApp ?? '6289506100075'
    ).trim(),
    updatedAt: serverTimestamp(),
  };

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), cleanUpdates);
  }
  await batch.commit();
}

export async function adminUpdateStudentVouchers(student, vouchers) {
  const batch = writeBatch(db);
  const cleanVouchers = (Array.isArray(vouchers) ? vouchers : []).map((v, idx) => ({
    id: String(v.id || `voucher-${Date.now()}-${idx}`),
    code: String(v.code || '').trim().toUpperCase(),
    eyebrow: String(v.eyebrow || 'Voucher Dimiliki').trim(),
    title: String(v.title || '').trim(),
    description: String(v.description || '').trim(),
    note: String(v.note || '').trim(),
  }));

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      vouchers: cleanVouchers,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminUpdatePaymentRecord(student, payment, updates) {
  const batch = writeBatch(db);
  const nextAmount = Math.max(0, Number(updates.amount ?? payment.amount) || 0);
  const nextRemaining = Math.max(0, Number(updates.remainingBalance ?? payment.remainingBalance) || 0);
  const nextStatus = updates.status || payment.status || 'lunas';

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'payments', payment.id),
      {
        ...payment,
        amount: nextAmount,
        remainingBalance: nextStatus === 'lunas' ? 0 : nextRemaining,
        method: String(updates.method || payment.method || 'Transfer Bank BCA').trim(),
        status: nextStatus,
        note: String(updates.note ?? payment.note ?? '').trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  await batch.commit();
}

export async function adminDeletePaymentRecord(student, payment) {
  const batch = writeBatch(db);
  for (const acc of student.uids) {
    batch.delete(doc(db, 'users', acc.uid, 'payments', payment.id));
  }
  await batch.commit();
}

export async function adminDeleteStudentAccount(student) {
  const subcollections = ['modules', 'tasks', 'schedules', 'payments', 'notifications'];
  const refsToDelete = [];

  for (const acc of student.uids) {
    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'users', acc.uid, sub));
      for (const d of snap.docs) {
        refsToDelete.push(d.ref);
      }
    }
    refsToDelete.push(doc(db, 'users', acc.uid));
  }

  const CHUNK_SIZE = 400;
  for (let i = 0; i < refsToDelete.length; i += CHUNK_SIZE) {
    const chunk = refsToDelete.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}
