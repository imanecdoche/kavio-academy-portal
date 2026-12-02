export const PACKAGE_TIERS = {
  SEED: {
    code: 'SEED',
    name: 'SEED',
    pricePerMonth: 150000,
    sessionsPerMonth: 3,
    minutesPerSession: 60,
    subtitle: 'Pendampingan bertahap & terarah',
    sessionLabel: '3 Sesi / Bulan (60+ Menit)',
  },
  GROW: {
    code: 'GROW',
    name: 'GROW',
    pricePerMonth: 200000,
    sessionsPerMonth: 4,
    minutesPerSession: 60,
    subtitle: 'Ritme mingguan standar (1 sesi/pekan)',
    sessionLabel: '4 Sesi / Bulan (60+ Menit)',
  },
  BOOST: {
    code: 'BOOST',
    name: 'BOOST',
    pricePerMonth: 400000,
    sessionsPerMonth: 8,
    minutesPerSession: 60,
    subtitle: 'Akselerasi intensif (2 sesi/pekan)',
    sessionLabel: '8 Sesi / Bulan (60+ Menit)',
  },
  MASTER: {
    code: 'MASTER',
    name: 'MASTER',
    pricePerMonth: 500000,
    sessionsPerMonth: 8,
    minutesPerSession: 90,
    subtitle: 'Pendalaman ekstensif & komprehensif',
    sessionLabel: '8 Sesi / Bulan (90+ Menit)',
  },
};

export const DURATION_PACKAGES = {
  RENEWAL_1M: {
    code: 'RENEWAL_1M',
    name: 'Perpanjang 1 Bulan',
    shortName: '1 Bulan',
    months: 1,
    focus: 'Perpanjangan Fleksibel',
    note: 'Tersedia setelah menyelesaikan minimal 3 bulan Foundation',
  },
  FOUNDATION: {
    code: 'FOUNDATION',
    name: 'Paket Foundation',
    shortName: '3 Bulan • Foundation',
    months: 3,
    focus: 'Basic Grammar',
    note: 'Program minimal siswa baru (3 bulan / 12 sesi pada GROW)',
  },
  LITERACY: {
    code: 'LITERACY',
    name: 'Paket Literacy',
    shortName: '6 Bulan • Literacy',
    months: 6,
    focus: 'Grammar + Writing',
    note: 'Pendalaman literasi membaca & menulis terstruktur',
  },
  FULL_FLUENCY: {
    code: 'FULL_FLUENCY',
    name: 'Paket Full Fluency',
    shortName: '12 Bulan • Full Fluency',
    months: 12,
    focus: '4 Skills Immersion',
    note: 'Penguasaan menyimak, berbicara, membaca & menulis menyeluruh',
  },
};

export const PAYMENT_CHANNELS = [
  {
    id: 'bca',
    name: 'Transfer Bank BCA',
    accountNumber: '6872486204',
    accountHolder: 'FATIH FARHAT ASSHIDIQ',
  },
  {
    id: 'blu',
    name: 'Blu by BCA Digital',
    accountNumber: '007187161271',
    accountHolder: 'FATIH FARHAT ASSHIDIQ',
  },
  {
    id: 'ewallet',
    name: 'E-Wallet (GoPay / DANA)',
    accountNumber: '082111500190',
    accountHolder: 'FATIH FARHAT ASSHIDIQ',
  },
  {
    id: 'qris',
    name: 'QRIS Resmi KAVIO',
    accountNumber: 'PT Kavio Investama Global',
    accountHolder: 'Pindai QRIS pada tabulasi pembayaran',
    qrisImage: '/qris-kavio.png',
  },
];

export const PAYMENT_ADMIN_WHATSAPP = '6282111500190';

export function formatIDR(amount) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function computePackageQuote(tierCode = 'GROW', durationCode = 'FOUNDATION', scheme = 'lunas') {
  const tier = PACKAGE_TIERS[tierCode] || PACKAGE_TIERS.GROW;
  const duration = DURATION_PACKAGES[durationCode] || DURATION_PACKAGES.FOUNDATION;
  const totalPackageAmount = tier.pricePerMonth * duration.months;
  const totalSessions = tier.sessionsPerMonth * duration.months;
  const amountDue = scheme === 'dp_30' ? Math.round(totalPackageAmount * 0.3) : totalPackageAmount;
  const remainingBalance = Math.max(0, totalPackageAmount - amountDue);

  return {
    tier,
    duration,
    totalPackageAmount,
    totalSessions,
    amountDue,
    remainingBalance,
  };
}

export function buildPackageChangeWhatsAppUrl({
  studentName,
  guardianName,
  actionLabel,
  tierCode,
  durationCode,
  scheme,
  amountDue,
  totalPackageAmount,
  methodName,
  invoiceNo,
}) {
  const tier = PACKAGE_TIERS[tierCode] || PACKAGE_TIERS.GROW;
  const duration = DURATION_PACKAGES[durationCode] || DURATION_PACKAGES.FOUNDATION;
  const schemeLabel = scheme === 'dp_30' ? 'DP 30%' : scheme === 'pelunasan' ? 'Pelunasan Sisa' : 'Lunas 100%';
  const lines = [
    `Halo Admin KAVIO Academy,`,
    `Saya *${guardianName || 'Wali Murid'}* (Wali dari *${studentName || 'Siswa'}*) ingin konfirmasi *${actionLabel}*:`,
    `- Paket Intensitas: *${tier.name}* (${tier.sessionLabel})`,
    `- Paket Durasi: *${duration.name}* (${duration.months} Bulan — ${duration.focus})`,
    `- Skema Pembayaran: *${schemeLabel}*`,
    `- Nominal Dibayar: *${formatIDR(amountDue)}* (Total paket: ${formatIDR(totalPackageAmount)})`,
    `- Metode: *${methodName}*`,
    invoiceNo ? `- No. Referensi: *${invoiceNo}*` : null,
    `Mohon verifikasi dan pembaruan status paket belajar. Terima kasih.`,
  ].filter(Boolean);

  return `https://wa.me/${PAYMENT_ADMIN_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}
