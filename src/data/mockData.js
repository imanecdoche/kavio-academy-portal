export const mockUser = {
  id: 'KAV-2026-0042',
  name: 'Ahmad Rafif',
  role: 'siswa', // 'siswa' | 'wali'
  level: 'Level 3',
  levelTitle: 'Tenses Dasar',
  guardianName: 'Ibu Rina',
  teacherName: 'Kak Argon',
  location: 'Pandeglang, Banten',
  streakDays: 7,
  stats: {
    attendance: 100,
    completedModules: 14,
    totalHours: 48,
    tasksCompleted: 12,
    tasksTotal: 14,
    averageScore: 92,
  },
  adminWhatsApp: '6289506100075',
  email: 'ahmad.rafif@kavio.id',
  phone: '0812-8890-4412',
  guardianPhone: '0813-9901-2234',
  joinDate: '12 Agustus 2026',
  activePackage: {
    tierCode: 'GROW',
    durationCode: 'LITERACY',
    durationMonths: 6,
    sessionsPerMonth: 4,
    minutesPerSession: 60,
    pricePerMonth: 200000,
    totalSessions: 24,
    completedSessions: 14,
    startDate: '12 Agu 2026',
    endDate: '12 Feb 2027',
    status: 'aktif',
    billingStatus: 'lunas',
    pendingRequest: null,
  },
};

export const initialModules = [
  {
    id: 'mod-1',
    title: 'Modul 1: Struktur Kalimat Dasar',
    category: 'Logika Dasar',
    status: 'selesai', // 'selesai' | 'berlangsung' | 'terkunci'
    progress: 100,
    formats: ['PDF', 'Video'],
    duration: '35 menit',
    summary:
      'Memahami fondasi Subject + Predicate (Balok Aktor & Balok Aksi) tanpa menghafal istilah tata bahasa yang rumit.',
    blocks: [
      { label: 'Balok 1 (Siapa)', example: 'I / She / Rafif', color: 'bg-blue-100 text-[#0F294A] border-blue-200' },
      { label: 'Balok 2 (Aksi)', example: 'study / studies', color: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
      { label: 'Balok 3 (Objek)', example: 'English', color: 'bg-amber-100 text-amber-900 border-amber-200' },
    ],
    videoTitle: 'Video: Logika Balok Aktor & Aksi (12:40)',
    pdfName: 'KAVIO_L3_Modul_1_Struktur_Dasar.pdf',
  },
  {
    id: 'mod-2',
    title: 'Modul 2: To Be (Present & Past)',
    category: 'Logika Dasar',
    status: 'selesai',
    progress: 100,
    formats: ['Interaktif', 'PDF'],
    duration: '40 menit',
    summary:
      'Membedakan kapan menggunakan balok kata kerja vs balok To Be (is, am, are, was, were) saat kalimat tidak memiliki aksi fisik.',
    blocks: [
      { label: 'Balok 1 (Subjek)', example: 'They', color: 'bg-blue-100 text-[#0F294A] border-blue-200' },
      { label: 'Balok Penghubung', example: 'were (Lampau)', color: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
      { label: 'Balok Kondisi', example: 'ready yesterday', color: 'bg-amber-100 text-amber-900 border-amber-200' },
    ],
    videoTitle: 'Video: Rahasia To Be Tanpa Hafalan (10:15)',
    pdfName: 'KAVIO_L3_Modul_2_To_Be_Present_Past.pdf',
  },
  {
    id: 'mod-3',
    title: 'Modul 3: Logika Balok Tenses',
    category: 'Tenses',
    status: 'berlangsung',
    progress: 85,
    formats: ['Interaktif', 'Video', 'PDF'],
    duration: '45 menit',
    summary:
      'Mengunci pola waktu (Sekarang, Lampau, Akan Datang) dan bentuk aksi (Rutin, Sedang Berlangsung, Sudah Selesai) dengan 3 balok warna.',
    blocks: [
      { label: 'Balok Waktu', example: 'Every day (Rutin)', color: 'bg-blue-100 text-[#0F294A] border-blue-200' },
      { label: 'Balok Subjek', example: 'Ahmad', color: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
      { label: 'Balok Aksi + s', example: 'practices speaking', color: 'bg-amber-100 text-amber-900 border-amber-200' },
    ],
    videoTitle: 'Video: Menguasai 12 Tenses dengan 3 Balok (16:20)',
    pdfName: 'KAVIO_L3_Modul_3_Logika_Balok_Tenses.pdf',
  },
  {
    id: 'mod-4',
    title: 'Modul 4: Regular & Irregular Verbs',
    category: 'Tenses',
    status: 'terkunci',
    progress: 0,
    formats: ['Interaktif', 'PDF'],
    duration: '50 menit',
    summary:
      'Pola perubahan bentuk kata kerja V1-V2-V3 berbasis pengelompokan bunyi agar mudah diingat dalam percakapan sehari-hari.',
    blocks: [
      { label: 'V1 (Dasar)', example: 'go / write', color: 'bg-slate-100 text-slate-700 border-slate-200' },
      { label: 'V2 (Lampau)', example: 'went / wrote', color: 'bg-slate-100 text-slate-700 border-slate-200' },
      { label: 'V3 (Selesai)', example: 'gone / written', color: 'bg-slate-100 text-slate-700 border-slate-200' },
    ],
    videoTitle: 'Video: Peta Kata Kerja Tak Beraturan (14:05)',
    pdfName: 'KAVIO_L3_Modul_4_Regular_Irregular_Verbs.pdf',
  },
];

export const initialTasks = [
  {
    id: 'task-14',
    title: 'Tugas 14: Susun Kalimat Logika Balok',
    module: 'Modul 3: Logika Balok Tenses',
    due: 'Tenggat: Hari ini, 21:00 WIB',
    status: 'belum_dikirim', // 'belum_dikirim' | 'dikirim' | 'dinilai'
    score: null,
    feedback: null,
    instructions:
      'Susun 5 kalimat bahasa Inggris menggunakan pola Balok Waktu + Subjek + Aksi (Simple Present & Past). Tulis jawaban atau unggah foto lembar kerja.',
  },
  {
    id: 'task-13',
    title: 'Tugas 13: Latihan To Be (Was & Were)',
    module: 'Modul 2: To Be (Present & Past)',
    due: 'Dikirim: 29 Nov 2026',
    status: 'dinilai',
    score: 95,
    feedback:
      'Sangat baik, Rafif! Penggunaan was/were pada kalimat negatif dan tanya sudah tepat. Perhatikan penulisan keterangan waktu lampau di nomor 4.',
    submittedAnswer: '1. She was at the library yesterday. 2. They were not ready for the quiz...',
  },
  {
    id: 'task-12',
    title: 'Tugas 12: Pola Kalimat Tanya',
    module: 'Modul 1: Struktur Kalimat Dasar',
    due: 'Dikirim: 25 Nov 2026',
    status: 'dinilai',
    score: 90,
    feedback:
      'Pemahaman balok Do/Does sudah masuk akal dan konsisten. Terus pertahankan ketelitian pada kata kerja dasar setelah Does!',
    submittedAnswer: '1. Does Ahmad study every evening? 2. Do they play football on Sunday?',
  },
];

export const weekDays = [
  { key: '2026-11-30', day: 'Sen', date: '30', fullDate: 'Senin, 30 Nov 2026' },
  { key: '2026-12-01', day: 'Sel', date: '1', fullDate: 'Selasa, 1 Des 2026', isToday: true },
  { key: '2026-12-02', day: 'Rab', date: '2', fullDate: 'Rabu, 2 Des 2026' },
  { key: '2026-12-03', day: 'Kam', date: '3', fullDate: 'Kamis, 3 Des 2026' },
  { key: '2026-12-04', day: 'Jum', date: '4', fullDate: 'Jumat, 4 Des 2026' },
  { key: '2026-12-05', day: 'Sab', date: '5', fullDate: 'Sabtu, 5 Des 2026' },
];

export const initialSchedules = [
  {
    id: 'sch-today',
    dateKey: '2026-12-01',
    dateLabel: 'Selasa, 1 Des 2026',
    time: '15:30 - 17:00 WIB',
    shortTime: '15:30 WIB',
    location: 'Pandeglang, Banten',
    title: 'Sesi Privat Offline Hari Ini',
    topic: 'Logika Balok Tenses',
    teacher: 'Kak Argon',
    status: 'terjadwal', // 'terjadwal' | 'menunggu_konfirmasi' | 'selesai'
    isToday: true,
    rescheduleInfo: null,
  },
  {
    id: 'sch-2',
    dateKey: '2026-12-03',
    dateLabel: 'Kamis, 3 Des 2026',
    time: '15:30 - 17:00 WIB',
    shortTime: '15:30 WIB',
    location: 'Pandeglang, Banten',
    title: 'Modul 3: Latihan Kalimat Aktif',
    topic: 'Modul 3: Latihan Kalimat Aktif',
    teacher: 'Kak Argon',
    status: 'terjadwal',
    isToday: false,
    rescheduleInfo: null,
  },
  {
    id: 'sch-3',
    dateKey: '2026-12-07',
    dateLabel: 'Senin, 7 Des 2026',
    time: '15:30 - 17:00 WIB',
    shortTime: '15:30 WIB',
    location: 'Pandeglang, Banten',
    title: 'Modul 4: Regular & Irregular Verbs',
    topic: 'Modul 4: Regular & Irregular Verbs',
    teacher: 'Kak Argon',
    status: 'menunggu_konfirmasi',
    isToday: false,
    rescheduleInfo: {
      newDate: 'Selasa, 8 Des 2026',
      newSlot: '15:30 WIB',
      reason: 'Ada kegiatan ekstrakurikuler di sekolah',
    },
  },
];

export const teacherNotes = [
  {
    id: 'note-1',
    date: '29 Nov 2026',
    author: 'Kak Argon',
    title: 'Progres Sangat Baik di Balok Tenses',
    content:
      'Ananda Ahmad Rafif sudah mampu membedakan kalimat aksi dan kalimat kondisi (To Be) dengan cepat tanpa melihat catatan rumus. Fokus minggu depan adalah melancarkan percakapan spontan dengan pola Past Tense.',
  },
  {
    id: 'note-2',
    date: '25 Nov 2026',
    author: 'Kak Argon',
    title: 'Ketelitian Pola Kalimat Tanya',
    content:
      'Keaktifan bertanya di sesi tatap muka sangat bagus. Nilai tugas 12 mencapai 90/100.',
  },
];

export const initialPayments = [
  {
    id: 'pay-1',
    invoiceNo: 'INV/KEEN/120826/042',
    actionType: 'pendaftaran',
    packageTier: 'GROW',
    durationCode: 'LITERACY',
    durationMonths: 6,
    paymentScheme: 'lunas',
    totalPackageAmount: 1200000,
    amount: 1200000,
    remainingBalance: 0,
    method: 'Transfer Bank BCA',
    status: 'lunas',
    paidAtLabel: '12 Agu 2026',
    dueDateLabel: '19 Agu 2026',
    note: 'Pembayaran Paket GROW • Literacy 6 Bulan (24 Sesi)',
    createdAtMs: 1786492800000,
  },
];

export const initialNotifications = [
  {
    id: 'notif-sch-3-sent',
    category: 'jadwal',
    type: 'reschedule_sent',
    scheduleId: 'sch-3',
    sessionTitle: 'Modul 4: Regular & Irregular Verbs',
    originalSchedule: 'Senin, 7 Des 2026 • 15:30 WIB',
    requestedSchedule: 'Selasa, 8 Des 2026 (15:30 WIB)',
    reason: 'Ada kegiatan ekstrakurikuler di sekolah',
    title: 'Request Perubahan Jadwal Terkirim',
    message: 'Pengajuan reschedule untuk Modul 4 sedang menunggu konfirmasi Admin.',
    dateLabel: 'Baru saja',
    isRead: false,
    createdAtMs: 1796200000000,
  },
];
