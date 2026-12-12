import { PACKAGE_TIERS, DURATION_PACKAGES } from '../data/packageCatalog.js';

const MONTHS_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatShortDateId(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getDate()} ${MONTHS_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatFullDateId(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '-';
  return `${d.getDate()} ${MONTHS_FULL_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function toDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseDateKeyToShortLabel(dateKey = '') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTHS_SHORT_ID[m - 1] || 'Jan'} ${y}`;
}

export function parseShortIdDateToKey(label = '') {
  if (!label || label === '-') return '';
  const parts = String(label).trim().split(/\s+/);
  if (parts.length < 3) return '';
  const day = Number(parts[0]);
  const monRaw = parts[1].toLowerCase().slice(0, 3);
  const year = Number(parts[2]);
  const monMap = {
    jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5,
    jun: 6, jul: 7, agu: 8, aug: 8, sep: 9, okt: 10, oct: 10,
    nov: 11, des: 12, dec: 12,
  };
  const mon = monMap[monRaw];
  if (!day || !mon || !year) return '';
  return `${year}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function generateDocumentNo(prefix = 'INV/KEEN', date = new Date()) {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yy = String(date.getFullYear()).slice(-2);
  const rand = String(Math.floor(Math.random() * 900) + 100);
  return `${prefix}/${dd}${mm}${yy}/${rand}`;
}

export function generateInvoiceNo(date = new Date()) {
  return generateDocumentNo('INV/KEEN', date);
}

export function generateReceiptNo(date = new Date()) {
  return generateDocumentNo('KWT/KEEN', date);
}

const SATUAN = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

function terbilangSegment(n) {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${terbilangSegment(n - 10)} Belas`;
  if (n < 100) {
    const puluhan = Math.floor(n / 10);
    const sisa = n % 10;
    return `${terbilangSegment(puluhan)} Puluh${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 200) {
    const sisa = n - 100;
    return `Seratus${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 1000) {
    const ratusan = Math.floor(n / 100);
    const sisa = n % 100;
    return `${terbilangSegment(ratusan)} Ratus${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 2000) {
    const sisa = n - 1000;
    return `Seribu${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 1000000) {
    const ribuan = Math.floor(n / 1000);
    const sisa = n % 1000;
    return `${terbilangSegment(ribuan)} Ribu${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 1000000000) {
    const jutaan = Math.floor(n / 1000000);
    const sisa = n % 1000000;
    return `${terbilangSegment(jutaan)} Juta${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  if (n < 1000000000000) {
    const miliaran = Math.floor(n / 1000000000);
    const sisa = n % 1000000000;
    return `${terbilangSegment(miliaran)} Miliar${sisa ? ` ${terbilangSegment(sisa)}` : ''}`;
  }
  return String(n);
}

export function terbilangRupiah(amount) {
  const num = Math.round(Math.max(0, Number(amount) || 0));
  if (num === 0) return 'Nol Rupiah';
  return `${terbilangSegment(num).replace(/\s+/g, ' ').trim()} Rupiah`;
}

export function normalizeSpecialBenefits(input) {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => String(item || '').trim())
    .filter(Boolean);
}

export function getCyclePayments(payments = [], billingCycleId = 'cycle-default', invoiceNo = '') {
  return (Array.isArray(payments) ? payments : [])
    .filter((p) => {
      if (!p || p.status === 'ditolak') return false;
      if (p.billingCycleId) return p.billingCycleId === billingCycleId;
      if (invoiceNo && p.invoiceNo && p.invoiceNo === invoiceNo) return true;
      return billingCycleId === 'cycle-default';
    })
    .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0));
}

export function computePackageFinancials(pkgInput = {}, payments = [], vouchers = []) {
  const tierCode = PACKAGE_TIERS[pkgInput?.tierCode] ? pkgInput.tierCode : 'GROW';
  const tier = PACKAGE_TIERS[tierCode];
  const durationCode = DURATION_PACKAGES[pkgInput?.durationCode] ? pkgInput.durationCode : 'FOUNDATION';
  const dur = DURATION_PACKAGES[durationCode];

  const durationMonths = Math.max(1, Math.min(36, Number(pkgInput?.durationMonths) || dur.months || 1));
  const sessionsPerMonth = Math.max(1, Math.min(30, Number(pkgInput?.sessionsPerMonth) || tier.sessionsPerMonth || 4));
  const minutesPerSession = Math.max(30, Math.min(240, Number(pkgInput?.minutesPerSession) || tier.minutesPerSession || 60));
  const pricePerMonth = Math.max(
    0,
    pkgInput?.pricePerMonth !== undefined && pkgInput?.pricePerMonth !== null && pkgInput?.pricePerMonth !== ''
      ? Number(pkgInput.pricePerMonth) || 0
      : tier.pricePerMonth
  );

  const billingCycleId = pkgInput?.billingCycleId || 'cycle-default';
  const invoiceNo = pkgInput?.invoiceNo || generateInvoiceNo();

  const baseSessions = sessionsPerMonth * durationMonths;
  const bonusSessions = Math.max(0, Number(pkgInput?.bonusSessions) || 0);

  const safeVouchers = Array.isArray(vouchers) ? vouchers : [];
  const appliedVoucher =
    safeVouchers.find((v) => v.id === pkgInput?.appliedVoucherId) ||
    safeVouchers.find((v) => v.status === 'applied' && v.appliedCycleId === billingCycleId) ||
    null;

  const subtotalAmount = pricePerMonth * durationMonths;

  const discountType =
    pkgInput?.discountType === 'percent' || pkgInput?.discountType === 'amount'
      ? pkgInput.discountType
      : 'none';
  const discountValue = Math.max(0, Number(pkgInput?.discountValue) || 0);

  let manualDiscountAmount = 0;
  if (discountType === 'percent') {
    manualDiscountAmount = Math.round((subtotalAmount * Math.min(100, discountValue)) / 100);
  } else if (discountType === 'amount') {
    manualDiscountAmount = Math.min(subtotalAmount, Math.round(discountValue));
  }

  let voucherDiscountAmount = 0;
  let voucherBonusSessions = 0;
  if (appliedVoucher) {
    const vType = appliedVoucher.type || 'custom_benefit';
    const vVal = Math.max(0, Number(appliedVoucher.value) || 0);
    if (vType === 'discount_percent') {
      voucherDiscountAmount = Math.round((subtotalAmount * Math.min(100, vVal)) / 100);
    } else if (vType === 'discount_amount') {
      voucherDiscountAmount = Math.round(vVal);
    } else if (vType === 'bonus_sessions') {
      voucherBonusSessions = Math.round(vVal);
    }
  }

  const remainingSubtotalAfterManual = Math.max(0, subtotalAmount - manualDiscountAmount);
  voucherDiscountAmount = Math.min(remainingSubtotalAfterManual, voucherDiscountAmount);

  const totalDiscountAmount = Math.min(subtotalAmount, manualDiscountAmount + voucherDiscountAmount);
  const afterDiscountAmount = Math.max(0, subtotalAmount - totalDiscountAmount);

  const taxPercent = Math.max(0, Math.min(100, Number(pkgInput?.taxPercent) || 0));
  const taxAmount = Math.round((afterDiscountAmount * taxPercent) / 100);
  const grandTotalAmount = afterDiscountAmount + taxAmount;

  const totalSessions = Math.max(
    1,
    Number(pkgInput?.totalSessionsOverride) || baseSessions + bonusSessions + voucherBonusSessions
  );
  const completedSessions = Math.max(0, Number(pkgInput?.completedSessions) || 0);

  const cyclePayments = getCyclePayments(payments, billingCycleId, invoiceNo);
  const paidAmountTotal = cyclePayments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0);
  const remainingBalance = Math.max(0, grandTotalAmount - paidAmountTotal);

  let billingStatus = 'belum_bayar';
  if (grandTotalAmount === 0 || remainingBalance === 0) {
    billingStatus = 'lunas';
  } else if (paidAmountTotal > 0) {
    billingStatus = 'dp_terbayar';
  }

  const dueDateKey =
    pkgInput?.dueDateKey ||
    parseShortIdDateToKey(pkgInput?.dueDateLabel) ||
    '';
  const dueDateLabel =
    pkgInput?.dueDateLabel ||
    (dueDateKey ? parseDateKeyToShortLabel(dueDateKey) : '-');

  const endDateKey =
    pkgInput?.endDateKey ||
    parseShortIdDateToKey(pkgInput?.endDate) ||
    '';

  return {
    billingCycleId,
    invoiceNo,
    tierCode,
    tierName: tier.name,
    durationCode,
    durationName: dur.name,
    durationMonths,
    sessionsPerMonth,
    minutesPerSession,
    pricePerMonth,
    baseSessions,
    bonusSessions,
    voucherBonusSessions,
    totalSessions,
    completedSessions,
    specialBenefits: normalizeSpecialBenefits(pkgInput?.specialBenefits),
    subtotalAmount,
    discountType,
    discountValue,
    manualDiscountAmount,
    appliedVoucherId: appliedVoucher?.id || null,
    appliedVoucherCode: appliedVoucher?.code || null,
    appliedVoucherTitle: appliedVoucher?.title || null,
    voucherDiscountAmount,
    totalDiscountAmount,
    afterDiscountAmount,
    taxPercent,
    taxAmount,
    grandTotalAmount,
    paidAmountTotal,
    remainingBalance,
    cyclePayments,
    dueDateKey,
    dueDateLabel,
    startDate: pkgInput?.startDate || formatShortDateId(),
    endDate: pkgInput?.endDate || '-',
    endDateKey,
    status: pkgInput?.status || 'aktif',
    billingStatus,
    pendingRequest: null,
  };
}
