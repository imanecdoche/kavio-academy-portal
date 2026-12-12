import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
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
import { sendPushNotificationEvent } from './pushClient';
import {
  parseIndonesianDateToKey,
  formatSessionSequenceTitle,
} from './scheduleUtils';
import {
  computePackageFinancials,
  formatShortDateId,
  parseDateKeyToShortLabel,
  generateInvoiceNo,
  generateReceiptNo,
  toDateKey,
  normalizeSpecialBenefits,
} from './billingEngine';

export const ADMIN_EMAIL = 'admin@kavio.id';

export function isAdminEmail(email = '') {
  return String(email || '').trim().toLowerCase() === ADMIN_EMAIL;
}

export function generateInvoiceNumber(prefix = 'INV/KEEN') {
  return prefix === 'KWT/KEEN' ? generateReceiptNo() : generateInvoiceNo();
}

function getUpdatedAtMs(docData) {
  const ts = docData?.updatedAt;
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  return 0;
}

function normalizeVoucherEntry(v, idx = 0) {
  const type = ['discount_percent', 'discount_amount', 'bonus_sessions', 'custom_benefit'].includes(v?.type)
    ? v.type
    : 'custom_benefit';
  return {
    id: String(v?.id || `voucher-${Date.now()}-${idx}`),
    catalogId: v?.catalogId || null,
    code: String(v?.code || '').trim().toUpperCase(),
    type,
    value: Math.max(0, Number(v?.value) || 0),
    benefitLabel: String(v?.benefitLabel || '').trim(),
    eyebrow: String(v?.eyebrow || 'Voucher Dimiliki').trim(),
    title: String(v?.title || '').trim(),
    description: String(v?.description || '').trim(),
    note: String(v?.note || '').trim(),
    validUntilKey: String(v?.validUntilKey || '').trim(),
    validUntilLabel: String(v?.validUntilLabel || '').trim(),
    status: v?.status === 'applied' ? 'applied' : 'available',
    appliedCycleId: v?.appliedCycleId || null,
    assignedAtMs: Number(v?.assignedAtMs) || Date.now(),
  };
}

function buildPersistedPackagePayload(pkgCalc) {
  return {
    billingCycleId: pkgCalc.billingCycleId,
    invoiceNo: pkgCalc.invoiceNo,
    tierCode: pkgCalc.tierCode,
    durationCode: pkgCalc.durationCode,
    durationMonths: pkgCalc.durationMonths,
    sessionsPerMonth: pkgCalc.sessionsPerMonth,
    minutesPerSession: pkgCalc.minutesPerSession,
    pricePerMonth: pkgCalc.pricePerMonth,
    baseSessions: pkgCalc.baseSessions,
    bonusSessions: pkgCalc.bonusSessions,
    voucherBonusSessions: pkgCalc.voucherBonusSessions,
    totalSessions: pkgCalc.totalSessions,
    completedSessions: pkgCalc.completedSessions,
    specialBenefits: pkgCalc.specialBenefits,
    subtotalAmount: pkgCalc.subtotalAmount,
    discountType: pkgCalc.discountType,
    discountValue: pkgCalc.discountValue,
    manualDiscountAmount: pkgCalc.manualDiscountAmount,
    appliedVoucherId: pkgCalc.appliedVoucherId,
    appliedVoucherCode: pkgCalc.appliedVoucherCode,
    appliedVoucherTitle: pkgCalc.appliedVoucherTitle,
    voucherDiscountAmount: pkgCalc.voucherDiscountAmount,
    totalDiscountAmount: pkgCalc.totalDiscountAmount,
    afterDiscountAmount: pkgCalc.afterDiscountAmount,
    taxPercent: pkgCalc.taxPercent,
    taxAmount: pkgCalc.taxAmount,
    grandTotalAmount: pkgCalc.grandTotalAmount,
    paidAmountTotal: pkgCalc.paidAmountTotal,
    remainingBalance: pkgCalc.remainingBalance,
    dueDateKey: pkgCalc.dueDateKey,
    dueDateLabel: pkgCalc.dueDateLabel,
    startDate: pkgCalc.startDate,
    endDate: pkgCalc.endDate,
    endDateKey: pkgCalc.endDateKey,
    status: pkgCalc.status,
    billingStatus: pkgCalc.billingStatus,
    pendingRequest: null,
  };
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

  const groupMap = new Map();
  for (const acc of rawAccounts) {
    const key = acc.user.id || acc.uid;
    if (!groupMap.has(key)) groupMap.set(key, []);
    groupMap.get(key).push(acc);
  }

  const students = [];
  for (const [studentId, accounts] of groupMap.entries()) {
    const sortedByFresh = [...accounts].sort((a, b) => getUpdatedAtMs(b.user) - getUpdatedAtMs(a.user));
    const primary = accounts.find((a) => a.user.role === 'siswa') || sortedByFresh[0];
    const freshestAccount = sortedByFresh[0];

    const pkgAccount =
      sortedByFresh.find((a) => a.user.activePackage?.billingCycleId) ||
      sortedByFresh.find((a) => a.user.activePackage) ||
      primary;

    const voucherAccount =
      sortedByFresh.find((a) => Array.isArray(a.user.vouchers)) || primary;

    // Merge modules
    const modMap = new Map();
    for (const acc of accounts) {
      for (const m of acc.modules) {
        const prev = modMap.get(m.id);
        if (!prev || getUpdatedAtMs(m) > getUpdatedAtMs(prev) || (m.progress || 0) > (prev.progress || 0)) {
          modMap.set(m.id, m);
        }
      }
    }

    // Merge tasks
    const taskRank = { belum_dikirim: 1, dikirim: 2, dinilai: 3 };
    const taskMap = new Map();
    for (const acc of accounts) {
      for (const t of acc.tasks) {
        const prev = taskMap.get(t.id);
        if (
          !prev ||
          getUpdatedAtMs(t) > getUpdatedAtMs(prev) ||
          (getUpdatedAtMs(t) === getUpdatedAtMs(prev) && (taskRank[t.status] || 0) > (taskRank[prev.status] || 0))
        ) {
          taskMap.set(t.id, t);
        }
      }
    }

    // Merge schedules (newest updatedAt wins)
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
        if (sMs > prevMs || (sMs === prevMs && (schRank[s.status] || 0) >= (schRank[prev.status] || 0))) {
          schMap.set(s.id, s);
        }
      }
    }

    // Merge payments (newest updatedAt wins)
    const payMap = new Map();
    for (const acc of accounts) {
      for (const p of acc.payments) {
        const prev = payMap.get(p.id);
        if (!prev || getUpdatedAtMs(p) >= getUpdatedAtMs(prev)) {
          payMap.set(p.id, p);
        }
      }
    }

    const mergedPayments = Array.from(payMap.values()).sort(
      (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
    );
    const mergedVouchers = Array.isArray(voucherAccount.user.vouchers)
      ? voucherAccount.user.vouchers.map(normalizeVoucherEntry)
      : [];

    const normalizedPkg = computePackageFinancials(
      pkgAccount.user.activePackage || {},
      mergedPayments,
      mergedVouchers
    );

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
        name: freshestAccount.user.name || primary.user.name,
        guardianName: freshestAccount.user.guardianName || primary.user.guardianName,
        guardianPhone: freshestAccount.user.guardianPhone || primary.user.guardianPhone,
        phone: freshestAccount.user.phone || primary.user.phone,
        level: freshestAccount.user.level || primary.user.level,
        levelTitle: freshestAccount.user.levelTitle || primary.user.levelTitle,
        teacherName: freshestAccount.user.teacherName || primary.user.teacherName,
        location: freshestAccount.user.location || primary.user.location,
        vouchers: mergedVouchers,
        activePackage: buildPersistedPackagePayload(normalizedPkg),
      },
      modules: Array.from(modMap.values()).sort((a, b) => a.id.localeCompare(b.id)),
      tasks: Array.from(taskMap.values()).sort((a, b) => b.id.localeCompare(a.id)),
      schedules: Array.from(schMap.values()).sort((a, b) =>
        String(a.dateKey || '').localeCompare(String(b.dateKey || ''))
      ),
      payments: mergedPayments,
    });
  }

  return students.sort((a, b) => a.user.name.localeCompare(b.user.name));
}

/**
 * Save active package, investment calculation (subtotal, discount, voucher, tax, grand total),
 * bonus sessions, special benefits, due date, or start a brand new billing cycle.
 */
export async function adminSavePackageBilling(student, form, { startNewCycle = false } = {}) {
  const batch = writeBatch(db);
  const currentPkg = student.user.activePackage || {};
  const existingVouchers = Array.isArray(student.user.vouchers)
    ? student.user.vouchers.map(normalizeVoucherEntry)
    : [];

  const nextCycleId = startNewCycle
    ? `cycle-${Date.now()}`
    : currentPkg.billingCycleId || 'cycle-default';

  const nextInvoiceNo = startNewCycle
    ? generateInvoiceNo()
    : form.invoiceNo?.trim() || currentPkg.invoiceNo || generateInvoiceNo();

  const chosenVoucherId = form.appliedVoucherId || null;

  // Sync vouchers status for this active billing cycle
  const syncedVouchers = existingVouchers.map((v) => {
    if (chosenVoucherId && v.id === chosenVoucherId) {
      return { ...v, status: 'applied', appliedCycleId: nextCycleId };
    }
    if (v.appliedCycleId === nextCycleId && v.id !== chosenVoucherId) {
      return { ...v, status: 'available', appliedCycleId: null };
    }
    return v;
  });

  const dueDateKey = String(form.dueDateKey || '').trim();
  const dueDateLabel =
    dueDateKey
      ? parseDateKeyToShortLabel(dueDateKey)
      : String(form.dueDateLabel || '').trim() || '-';

  const endDateKey = String(form.endDateKey || '').trim();
  const endDateLabel =
    endDateKey
      ? parseDateKeyToShortLabel(endDateKey)
      : String(form.endDate || currentPkg.endDate || '-').trim();

  const calc = computePackageFinancials(
    {
      ...currentPkg,
      ...form,
      billingCycleId: nextCycleId,
      invoiceNo: nextInvoiceNo,
      appliedVoucherId: chosenVoucherId,
      specialBenefits: normalizeSpecialBenefits(form.specialBenefits),
      dueDateKey,
      dueDateLabel,
      endDateKey,
      endDate: endDateLabel,
      completedSessions: startNewCycle ? 0 : Number(form.completedSessions ?? currentPkg.completedSessions) || 0,
    },
    student.payments || [],
    syncedVouchers
  );

  const persistedPkg = buildPersistedPackagePayload(calc);

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: persistedPkg,
      vouchers: syncedVouchers,
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return persistedPkg;
}

/**
 * Record an incoming payment against the student's active package billing cycle,
 * automatically deduct remaining balance, generate an official E-Kuitansi number,
 * write in-app notification, and push notify student/guardian devices.
 */
export async function adminRecordPaymentEntry(
  student,
  { amount, method, paidDateKey, note }
) {
  const batch = writeBatch(db);
  const numericAmount = Math.max(0, Math.round(Number(amount) || 0));
  if (numericAmount <= 0) {
    throw new Error('Nominal pembayaran harus lebih dari Rp 0.');
  }

  const vouchers = Array.isArray(student.user.vouchers)
    ? student.user.vouchers.map(normalizeVoucherEntry)
    : [];
  const currentPayments = Array.isArray(student.payments) ? student.payments : [];
  const beforeCalc = computePackageFinancials(student.user.activePackage || {}, currentPayments, vouchers);

  const now = new Date();
  const effectiveDateKey = paidDateKey && /^\d{4}-\d{2}-\d{2}$/.test(paidDateKey) ? paidDateKey : toDateKey(now);
  const paidAtLabel = parseDateKeyToShortLabel(effectiveDateKey) || formatShortDateId(now);
  const receiptNo = generateReceiptNo(now);

  const cumulativePaidAfter = beforeCalc.paidAmountTotal + numericAmount;
  const remainingBalanceAfter = Math.max(0, beforeCalc.grandTotalAmount - cumulativePaidAfter);
  const paymentStatus = remainingBalanceAfter === 0 ? 'lunas' : 'dp_terbayar';

  const paymentDoc = {
    id: `pay-${Date.now()}`,
    billingCycleId: beforeCalc.billingCycleId,
    invoiceNo: beforeCalc.invoiceNo,
    receiptNo,
    actionType: remainingBalanceAfter === 0 && beforeCalc.paidAmountTotal > 0 ? 'pelunasan' : 'pembayaran',
    packageTier: beforeCalc.tierCode,
    durationCode: beforeCalc.durationCode,
    durationMonths: beforeCalc.durationMonths,
    paymentScheme: remainingBalanceAfter === 0 ? 'lunas' : 'cicilan',
    totalPackageAmount: beforeCalc.grandTotalAmount,
    cycleGrandTotal: beforeCalc.grandTotalAmount,
    amount: numericAmount,
    cumulativePaidAfter,
    remainingBalance: remainingBalanceAfter,
    remainingBalanceAfter,
    method: method || 'Transfer Bank BCA',
    status: paymentStatus,
    paidAtKey: effectiveDateKey,
    paidAtLabel,
    dueDateLabel: beforeCalc.dueDateLabel || '-',
    note:
      String(note || '').trim() ||
      `Pembayaran Paket ${beforeCalc.tierName} (${beforeCalc.durationMonths} Bulan)`,
    createdAtMs: Date.now(),
  };

  const nextPayments = [paymentDoc, ...currentPayments];
  const afterCalc = computePackageFinancials(beforeCalc, nextPayments, vouchers);
  const persistedPkg = buildPersistedPackagePayload(afterCalc);

  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const notifDoc = {
    id: `notif-${Date.now()}`,
    category: 'pembayaran',
    type: 'payment_recorded',
    paymentId: paymentDoc.id,
    receiptNo,
    invoiceNo: beforeCalc.invoiceNo,
    title:
      remainingBalanceAfter === 0
        ? `Pembayaran ${formatIDR(numericAmount)} Diterima (LUNAS)`
        : `Pembayaran ${formatIDR(numericAmount)} Diterima`,
    message:
      remainingBalanceAfter === 0
        ? `E-Kuitansi ${receiptNo} telah diterbitkan. Kewajiban Paket ${beforeCalc.tierName} kini LUNAS.`
        : `E-Kuitansi ${receiptNo} telah diterbitkan. Sisa kewajiban Paket ${beforeCalc.tierName}: ${formatIDR(remainingBalanceAfter)}.`,
    dateLabel: `${formatShortDateId(now)} • ${hh}:${min}`,
    isRead: false,
    createdAtMs: Date.now(),
  };

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: persistedPkg,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', acc.uid, 'payments', paymentDoc.id), {
      ...paymentDoc,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', acc.uid, 'notifications', notifDoc.id), {
      ...notifDoc,
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();

  sendPushNotificationEvent({
    eventType: 'payment_recorded',
    targetUids: student.uids.map((a) => a.uid),
    data: {
      paymentId: paymentDoc.id,
      receiptNo,
      amountLabel: formatIDR(numericAmount),
      remainingLabel: formatIDR(remainingBalanceAfter),
      isLunas: remainingBalanceAfter === 0,
      tierName: beforeCalc.tierName,
    },
  });

  return { payment: paymentDoc, activePackage: persistedPkg };
}

export async function adminUpdatePaymentRecord(student, payment, updates) {
  const batch = writeBatch(db);
  const nextAmount = Math.max(0, Math.round(Number(updates.amount ?? payment.amount) || 0));
  const paidAtKey = updates.paidAtKey || payment.paidAtKey || '';
  const paidAtLabel =
    paidAtKey && /^\d{4}-\d{2}-\d{2}$/.test(paidAtKey)
      ? parseDateKeyToShortLabel(paidAtKey)
      : updates.paidAtLabel || payment.paidAtLabel || formatShortDateId();

  const updatedPayment = {
    ...payment,
    receiptNo: payment.receiptNo || generateReceiptNo(),
    amount: nextAmount,
    method: String(updates.method || payment.method || 'Transfer Bank BCA').trim(),
    paidAtKey,
    paidAtLabel,
    note: String(updates.note ?? payment.note ?? '').trim(),
  };

  const nextPayments = (student.payments || []).map((p) =>
    p.id === payment.id ? updatedPayment : p
  );
  const vouchers = Array.isArray(student.user.vouchers) ? student.user.vouchers : [];
  const afterCalc = computePackageFinancials(student.user.activePackage || {}, nextPayments, vouchers);
  const persistedPkg = buildPersistedPackagePayload(afterCalc);

  const isInActiveCycle =
    !updatedPayment.billingCycleId || updatedPayment.billingCycleId === afterCalc.billingCycleId;
  if (isInActiveCycle) {
    updatedPayment.cycleGrandTotal = afterCalc.grandTotalAmount;
    updatedPayment.remainingBalance = afterCalc.remainingBalance;
    updatedPayment.remainingBalanceAfter = afterCalc.remainingBalance;
    updatedPayment.cumulativePaidAfter = afterCalc.paidAmountTotal;
    updatedPayment.status = afterCalc.remainingBalance === 0 ? 'lunas' : 'dp_terbayar';
  }

  for (const acc of student.uids) {
    batch.set(
      doc(db, 'users', acc.uid, 'payments', payment.id),
      {
        ...updatedPayment,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: persistedPkg,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminDeletePaymentRecord(student, payment) {
  const batch = writeBatch(db);
  const remainingPayments = (student.payments || []).filter((p) => p.id !== payment.id);
  const vouchers = Array.isArray(student.user.vouchers) ? student.user.vouchers : [];
  const afterCalc = computePackageFinancials(
    student.user.activePackage || {},
    remainingPayments,
    vouchers
  );
  const persistedPkg = buildPersistedPackagePayload(afterCalc);

  for (const acc of student.uids) {
    batch.delete(doc(db, 'users', acc.uid, 'payments', payment.id));
    batch.update(doc(db, 'users', acc.uid), {
      activePackage: persistedPkg,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function adminSendDueReminderNow(student) {
  const vouchers = Array.isArray(student.user.vouchers) ? student.user.vouchers : [];
  const calc = computePackageFinancials(
    student.user.activePackage || {},
    student.payments || [],
    vouchers
  );
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const isUnpaid = calc.remainingBalance > 0;

  const title = isUnpaid
    ? `Pengingat Tagihan • ${formatIDR(calc.remainingBalance)}`
    : `Pengingat Masa Aktif Paket ${calc.tierName}`;

  const message = isUnpaid
    ? `Sisa kewajiban Paket ${calc.tierName} (${calc.durationMonths} Bulan) sebesar ${formatIDR(
        calc.remainingBalance
      )}${calc.dueDateLabel && calc.dueDateLabel !== '-' ? ` jatuh tempo pada ${calc.dueDateLabel}` : ''}. Lihat E-Invoice di menu Paket.`
    : `Paket ${calc.tierName} (${calc.durationMonths} Bulan) berakhir pada ${calc.endDate}. Hubungi Admin untuk informasi perpanjangan.`;

  const notifDoc = {
    id: `notif-${Date.now()}`,
    category: 'pembayaran',
    type: 'billing_due_reminder',
    invoiceNo: calc.invoiceNo,
    title,
    message,
    dateLabel: `${formatShortDateId(now)} • ${hh}:${min}`,
    isRead: false,
    createdAtMs: Date.now(),
  };

  const batch = writeBatch(db);
  for (const acc of student.uids) {
    batch.set(doc(db, 'users', acc.uid, 'notifications', notifDoc.id), {
      ...notifDoc,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  return sendPushNotificationEvent({
    eventType: 'billing_due_reminder',
    targetUids: student.uids.map((a) => a.uid),
    data: {
      invoiceNo: calc.invoiceNo,
      title,
      message,
    },
  });
}

// ============================================================
// MASTER VOUCHER CATALOG & STUDENT VOUCHERS
// ============================================================

export async function fetchVoucherCatalog() {
  const snap = await getDocs(collection(db, 'voucher_catalog'));
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export async function adminSaveCatalogVoucher(voucherData) {
  const id = voucherData.id || `vcat-${Date.now()}`;
  const validUntilKey = String(voucherData.validUntilKey || '').trim();
  const validUntilLabel = validUntilKey
    ? parseDateKeyToShortLabel(validUntilKey)
    : String(voucherData.validUntilLabel || '').trim();

  const payload = {
    id,
    code: String(voucherData.code || '').trim().toUpperCase(),
    type: ['discount_percent', 'discount_amount', 'bonus_sessions', 'custom_benefit'].includes(
      voucherData.type
    )
      ? voucherData.type
      : 'discount_percent',
    value: Math.max(0, Number(voucherData.value) || 0),
    benefitLabel: String(voucherData.benefitLabel || '').trim(),
    title: String(voucherData.title || '').trim(),
    description: String(voucherData.description || '').trim(),
    note: String(voucherData.note || '').trim(),
    validUntilKey,
    validUntilLabel,
    isActive: voucherData.isActive !== false,
    createdAtMs: voucherData.createdAtMs || Date.now(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'voucher_catalog', id), payload, { merge: true });
  return payload;
}

export async function adminDeleteCatalogVoucher(voucherId) {
  await deleteDoc(doc(db, 'voucher_catalog', voucherId));
}

export async function adminAssignVoucherToStudents(voucherTemplate, targetStudents = []) {
  if (!Array.isArray(targetStudents) || targetStudents.length === 0) return;

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = `${formatShortDateId(now)} • ${hh}:${min}`;
  const pushTargetUids = [];

  for (const student of targetStudents) {
    const existing = Array.isArray(student.user.vouchers)
      ? student.user.vouchers.map(normalizeVoucherEntry)
      : [];

    const newVoucher = normalizeVoucherEntry({
      id: `voucher-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      catalogId: voucherTemplate.id || null,
      code: voucherTemplate.code,
      type: voucherTemplate.type,
      value: voucherTemplate.value,
      benefitLabel: voucherTemplate.benefitLabel || '',
      eyebrow: 'Voucher Dimiliki',
      title: voucherTemplate.title,
      description: voucherTemplate.description || '',
      note:
        voucherTemplate.note ||
        (voucherTemplate.validUntilLabel ? `Berlaku s.d. ${voucherTemplate.validUntilLabel}` : ''),
      validUntilKey: voucherTemplate.validUntilKey || '',
      validUntilLabel: voucherTemplate.validUntilLabel || '',
      status: 'available',
      appliedCycleId: null,
      assignedAtMs: Date.now(),
    });

    const nextVouchers = [newVoucher, ...existing];
    const notifDoc = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      category: 'voucher',
      type: 'voucher_assigned',
      voucherCode: newVoucher.code,
      title: `Voucher Baru: ${newVoucher.title}`,
      message: `Admin menyematkan voucher ${newVoucher.code} (${newVoucher.title}) ke akun Anda. Lihat detailnya di menu Paket & Voucher.`,
      dateLabel,
      isRead: false,
      createdAtMs: Date.now(),
    };

    const batch = writeBatch(db);
    for (const acc of student.uids) {
      batch.update(doc(db, 'users', acc.uid), {
        vouchers: nextVouchers,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'users', acc.uid, 'notifications', notifDoc.id), {
        ...notifDoc,
        updatedAt: serverTimestamp(),
      });
      pushTargetUids.push(acc.uid);
    }
    await batch.commit();
  }

  if (pushTargetUids.length > 0) {
    sendPushNotificationEvent({
      eventType: 'voucher_assigned',
      targetUids: pushTargetUids,
      data: {
        code: voucherTemplate.code,
        title: voucherTemplate.title,
        description: voucherTemplate.description || '',
      },
    });
  }
}

export async function adminToggleApplyVoucherToPackage(student, voucherId) {
  const existing = Array.isArray(student.user.vouchers)
    ? student.user.vouchers.map(normalizeVoucherEntry)
    : [];
  const currentPkg = student.user.activePackage || {};
  const cycleId = currentPkg.billingCycleId || 'cycle-default';
  const target = existing.find((v) => v.id === voucherId);
  if (!target) return;

  const isCurrentlyApplied =
    target.status === 'applied' && target.appliedCycleId === cycleId;

  const nextAppliedId = isCurrentlyApplied ? null : target.id;
  const nextVouchers = existing.map((v) => {
    if (v.id === target.id) {
      return isCurrentlyApplied
        ? { ...v, status: 'available', appliedCycleId: null }
        : { ...v, status: 'applied', appliedCycleId: cycleId };
    }
    if (!isCurrentlyApplied && v.appliedCycleId === cycleId) {
      return { ...v, status: 'available', appliedCycleId: null };
    }
    return v;
  });

  const calc = computePackageFinancials(
    {
      ...currentPkg,
      billingCycleId: cycleId,
      appliedVoucherId: nextAppliedId,
    },
    student.payments || [],
    nextVouchers
  );
  const persistedPkg = buildPersistedPackagePayload(calc);

  const batch = writeBatch(db);
  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      vouchers: nextVouchers,
      activePackage: persistedPkg,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return { applied: !isCurrentlyApplied, activePackage: persistedPkg };
}

export async function adminUpdateStudentVouchers(student, vouchers, { notifyNewVoucher = null } = {}) {
  const batch = writeBatch(db);
  const cleanVouchers = (Array.isArray(vouchers) ? vouchers : []).map(normalizeVoucherEntry);

  const currentPkg = student.user.activePackage || {};
  const stillHasApplied = cleanVouchers.some(
    (v) => v.id === currentPkg.appliedVoucherId && v.status === 'applied'
  );
  const calc = computePackageFinancials(
    {
      ...currentPkg,
      appliedVoucherId: stillHasApplied ? currentPkg.appliedVoucherId : null,
    },
    student.payments || [],
    cleanVouchers
  );
  const persistedPkg = buildPersistedPackagePayload(calc);

  for (const acc of student.uids) {
    batch.update(doc(db, 'users', acc.uid), {
      vouchers: cleanVouchers,
      activePackage: persistedPkg,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();

  if (notifyNewVoucher) {
    sendPushNotificationEvent({
      eventType: 'voucher_assigned',
      targetUids: student.uids.map((a) => a.uid),
      data: {
        code: notifyNewVoucher.code,
        title: notifyNewVoucher.title,
        description: notifyNewVoucher.description || '',
      },
    });
  }
}

// ============================================================
// SCHEDULES, MODULES, TASKS & STUDENT ACCOUNT CRUD
// ============================================================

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
  durationMonths,
  discountType = 'none',
  discountValue = 0,
  taxPercent = 0,
  dueDateKey = '',
  paidAmount = 0,
  method = 'Transfer Bank BCA',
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
  const effectiveMonths = Math.max(1, Number(durationMonths) || dur.months || 1);
  const now = new Date();
  const todayLabel = formatShortDateId(now);
  const todayKey = toDateKey(now);
  const billingCycleId = `cycle-${Date.now()}`;
  const invoiceNo = generateInvoiceNo(now);
  const numericPaid = Math.max(0, Math.round(Number(paidAmount) || 0));
  const studentCode = `KAV-${now.getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;

  const initialPayDoc =
    numericPaid > 0
      ? {
          id: `pay-${Date.now()}`,
          billingCycleId,
          invoiceNo,
          receiptNo: generateReceiptNo(now),
          actionType: 'pendaftaran',
          packageTier: tier.code,
          durationCode: dur.code,
          durationMonths: effectiveMonths,
          method: method || 'Transfer Bank BCA',
          paidAtKey: todayKey,
          paidAtLabel: todayLabel,
          dueDateLabel: dueDateKey ? parseDateKeyToShortLabel(dueDateKey) : '-',
          note: `Pembayaran Pendaftaran (${tier.name} • ${effectiveMonths} Bulan)`,
          amount: numericPaid,
          createdAtMs: Date.now(),
        }
      : null;

  const calc = computePackageFinancials(
    {
      billingCycleId,
      invoiceNo,
      tierCode: tier.code,
      durationCode: dur.code,
      durationMonths: effectiveMonths,
      sessionsPerMonth: tier.sessionsPerMonth,
      minutesPerSession: tier.minutesPerSession,
      pricePerMonth: tier.pricePerMonth,
      discountType,
      discountValue,
      taxPercent,
      dueDateKey,
      dueDateLabel: dueDateKey ? parseDateKeyToShortLabel(dueDateKey) : '-',
      startDate: todayLabel,
      endDate: '-',
      status: 'aktif',
    },
    initialPayDoc ? [initialPayDoc] : [],
    []
  );

  const persistedPkg = buildPersistedPackagePayload(calc);

  const batch = writeBatch(db);
  batch.set(doc(db, 'users', newUid), {
    id: studentCode,
    name,
    role: 'siswa',
    level: level || 'Level A1',
    levelTitle: levelTitle || `${dur.focus} (${effectiveMonths} Bulan)`,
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
    vouchers: [],
    activePackage: persistedPkg,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (initialPayDoc) {
    batch.set(doc(db, 'users', newUid, 'payments', initialPayDoc.id), {
      ...initialPayDoc,
      paymentScheme: calc.remainingBalance === 0 ? 'lunas' : 'cicilan',
      totalPackageAmount: calc.grandTotalAmount,
      cycleGrandTotal: calc.grandTotalAmount,
      cumulativePaidAfter: numericPaid,
      remainingBalance: calc.remainingBalance,
      remainingBalanceAfter: calc.remainingBalance,
      status: calc.remainingBalance === 0 ? 'lunas' : 'dp_terbayar',
      updatedAt: serverTimestamp(),
    });
  }

  await batch.commit();
  return { uid: newUid, studentCode, authEmail };
}

export async function adminUpdateStudentAccount(student, profileUpdates) {
  const batch = writeBatch(db);
  const cleanUpdates = {
    name: String(profileUpdates.name ?? student.user.name).trim(),
    phone:
      normalizePhone(profileUpdates.phone ?? student.user.phone ?? '') ||
      String(profileUpdates.phone ?? '').trim(),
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
