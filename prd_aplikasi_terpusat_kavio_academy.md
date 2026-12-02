# Product Requirements Document (PRD)
## Aplikasi Terpusat KAVIO Academy (Student & Parent Portal)

**Versi Dokumen:** 1.0  
**Status:** Siap Pengembangan (MVP Frontend + Interactive State)  
**Target Platform:** Mobile-First Web App (PWA-ready, dioptimalkan untuk layar smartphone dengan *desktop mobile-frame preview* atau *responsive adaptive layout*)  
**Bahasa UI:** Bahasa Indonesia  

---

## 1. Ringkasan Eksekutif & Konteks Bisnis

### 1.1 Tentang KAVIO Academy
**KAVIO Academy** adalah lembaga bimbingan belajar bahasa Inggris privat tatap muka (*private offline*) yang berlokasi di **Pandeglang, Banten**. KAVIO Academy mengusung filosofi **"Belajar bahasa Inggris jadi masuk akal."** dengan pendekatan orisinal bernama **Metode Logika Balok**—memahami struktur bahasa Inggris seperti balok susun yang saling mengunci, tanpa menghafal 60+ rumus *tenses* secara acak.

### 1.2 Tujuan Aplikasi
Aplikasi Terpusat KAVIO Academy dirancang untuk menghubungkan **Siswa**, **Wali Murid (Orang Tua)**, dan **Pengajar/Admin** dalam satu ekosistem digital yang transparan, rapi, dan modern:
1. **Untuk Siswa:** Memudahkan akses modul belajar interaktif, dokumen PDF, video pembelajaran, pengiriman tugas harian, serta pengecekan jadwal sesi privat.
2. **Untuk Wali Murid:** Memberikan transparansi penuh untuk memantau kehadiran, progres belajar, nilai tugas anak secara *real-time*, serta kemudahan mengajukan penjadwalan ulang (*reschedule*) sesi tatap muka.
3. **Identitas Visual:** Mengusung estetika **Modern Akademik** yang bersih, terpercaya, dan terstruktur dengan dominasi warna **Putih (`#FFFFFF` / `#F8FAFC`)** dan **Biru Tua / Deep Navy (`#0F172A` / `#0F294A`)**.

---

## 2. Tech Stack & Arsitektur Teknis

AI Agent **WAJIB** menggunakan *tech stack* berikut dalam pengembangan aplikasi:

| Kategori | Teknologi / Library | Kegunaan Utama |
| :--- | :--- | :--- |
| **Framework UI** | **React.js** (Vite + JSX/TSX) | Arsitektur komponen modular dan manajemen *state*. |
| **Styling** | **Tailwind CSS** (v3/v4) | Utility-first styling, konsistensi spacing, warna, dan responsivitas. |
| **Smooth Scrolling** | **Lenis** (`lenis`) | Memberikan pengalaman *scrolling* yang halus (*butter-smooth inertia scroll*) pada halaman daftar modul, tugas, dan profil. |
| **Animasi & Transisi** | **Framer Motion** (`framer-motion`) | Transisi antar-halaman, *shared-element layout animation* (`layoutId` pada tab/filter), *spring physics* untuk kartu/modal, dan *micro-interactions*. |
| **Routing** | **React Router DOM** (`react-router-dom`) | Navigasi antar layar (`/login`, `/`, `/modul`, `/tugas`, `/jadwal`, `/profil`). |
| **Ikon** | **Lucide React** (`lucide-react`) | Ikon garis modern yang konsisten untuk navigasi, status, dan fitur. |

### Catatan Integrasi Lenis & Framer Motion
- Inisialisasi `Lenis` pada *scroll container* utama aplikasi dengan *cleanup* (`lenis.destroy()`) di dalam `useEffect`.
- Saat modal atau *bottom sheet* (seperti Form Reschedule atau Form Kirim Tugas) terbuka, panggil `lenis.stop()` agar *background* tidak ikut ter-scroll, dan panggil `lenis.start()` saat ditutup.
- Gunakan `AnimatePresence` dari Framer Motion untuk animasi keluar-masuk modal, *bottom sheet*, dan pergantian halaman.

---

## 3. Design System & Visual Guidelines

### 3.1 Palet Warna (Modern Academic Palette)
```css
/* Primary Brand */
--navy-primary: #0F294A;    /* Hero Cards, Primary CTA Buttons, Active Filter Pills */
--navy-dark: #0F172A;       /* Heading Text, Logo Accent, Deep Emphasis */

/* Neutrals */
--bg-canvas: #F8FAFC;       /* Latar belakang utama halaman */
--bg-surface: #FFFFFF;      /* Latar belakang kartu, input, dan bottom nav */
--border-subtle: #E2E8F0;   /* Garis tepi kartu dan divider */
--text-primary: #0F172A;    /* Teks utama */
--text-secondary: #475569;  /* Teks deskripsi / sub-judul */
--text-muted: #94A3B8;      /* Placeholder & metadata */

/* Semantic & Status Accents */
--accent-emerald: #10B981;  /* Status Selesai/Dinilai, Ikon Active Bottom Nav, Badge Terhubung */
--accent-blue: #2563EB;     /* Status Terjadwal, Sedang Dipelajari, Tombol Aksi Sekunder */
--accent-amber: #F59E0B;    /* Highlight Streak Belajar, Status Menunggu/Belum Dikirim */
--accent-amber-bg: #FEF3C7; /* Background pil status menunggu */
--accent-red: #EF4444;      /* Tombol Keluar Akun / Peringatan Tenggat */
```

### 3.2 Tipografi
- **Font Family:** `Plus Jakarta Sans` atau `Inter` (Google Fonts).
- **Hierarki Ukuran:**
  - Page Title (Header): `18px - 20px`, `font-bold`, `#0F172A`.
  - Hero Card Title: `18px - 20px`, `font-bold`, `#FFFFFF`.
  - Section Title: `15px - 16px`, `font-semibold`, `#0F172A`.
  - Body / Card Title: `14px - 15px`, `font-semibold` / `font-medium`.
  - Metadata / Badge: `11px - 12px`, `font-medium`.
- **Aturan Anti-Wrapping:** Label pada tombol, pil filter, dan tab *bottom navigation* wajib menggunakan `whitespace-nowrap` agar tidak patah ke dua baris secara berantakan.

### 3.3 Layout & Responsive Shell
- **Mobile View (`< 640px`):** Full viewport width (`w-full min-h-screen`), padding horizontal konsisten `px-4` atau `px-5`.
- **Desktop View (`>= 640px`):** Tampilkan dalam *mobile app shell* di tengah layar (`max-w-[430px] mx-auto min-h-screen shadow-2xl border-x border-slate-200`) di atas latar belakang netral gelap berpola *subtle grid* (`#111827`), sehingga terasa seperti aplikasi mobile asli saat dipresentasikan di laptop.
- **Persistent Bottom Navigation Bar:** Tinggi `68px`, latar `#FFFFFF`, `border-t border-slate-200`, fixed di bawah container aplikasi (hanya tampil setelah login). Berisi 5 item: `Beranda`, `Modul`, `Tugas`, `Jadwal`, `Profil`. Item aktif berwarna `#10B981` (Emerald) dengan indikator animasi *spring*.

---

## 4. User Personas & Role Access

1. **Siswa (Contoh Data Mock: Ahmad Rafif — Level 3: Tenses Dasar)**
   - Akses penuh ke modul pembelajaran, pengiriman tugas harian, melihat jadwal sesi privat, dan melihat profil/statistik belajar.
2. **Wali Murid (Contoh Data Mock: Ibu Rina — Orang Tua dari Ahmad Rafif)**
   - Login menggunakan toggle peran **Wali Murid**.
   - Fokus pada pemantauan transparan: melihat kehadiran anak (`100%`), progres level & modul, nilai rata-rata tugas, catatan pengajar, serta akses cepat ke fitur **Atur Jadwal / Reschedule** dan kontak Admin KAVIO.

---

## 5. Arsitektur Halaman & Spesifikasi Fitur Detail

### 5.1 Halaman Login (`/login`)
*Tanpa Bottom Navigation Bar.*
- **Header Branding:** Logo resmi KAVIO Academy di tengah atas, diikuti tagline *"Belajar bahasa Inggris jadi masuk akal."*
- **Role Switcher (Segmented Control):** Pill toggle animasi (`layoutId` Framer Motion) untuk memilih peran: **`Siswa`** (aktif default, latar `#0F294A`, teks putih) atau **`Wali Murid`**.
- **Form Input:**
  - Input 1: `Email atau ID Pengguna` (dengan ikon amplop/user).
  - Input 2: `Kata Sandi` (dengan ikon gembok dan tombol *toggle show/hide password*).
  - Tautan kanan: `Lupa kata sandi?` (membuka modal informasi reset via Admin).
- **Primary CTA:** Tombol penuh `Masuk` (`bg-[#0F294A] text-white rounded-xl py-3.5 font-semibold`).
- **Footer:** Teks *"Belum punya akun? **Hubungi Admin**"* yang mengarah ke WhatsApp resmi KAVIO Academy (`https://wa.me/6289506100075`).

### 5.2 Halaman Beranda / Dasbor Utama (`/`)
- **Top App Bar:** Logo KAVIO Academy di kiri; Nama pengguna (`Ahmad Rafif`), badge role/level (`Siswa • Level 3`), dan Avatar foto profil di kanan.
- **Status & Streak Strip:**
  - Kiri: Badge hijau status koneksi (`✓ Terhubung dengan Wali: Ibu Rina (Orang Tua)`).
  - Kanan: Pill amber *learning streak* (`7 Hari Belajar 🔥`).
- **Hero Card — Sesi Hari Ini (Deep Navy `#0F294A`):**
  - Judul: `Sesi Hari Ini (Privat Offline)`
  - Detail: `15:30 WIB • Pandeglang, Banten • bersama Kak Argon`
  - Tombol aksi putih di kanan bawah: `Atur Jadwal / Reschedule` (membuka *Bottom Sheet Reschedule*).
- **Progress Card — Metode Logika Balok (White Card):**
  - Ilustrasi visual balok susun warna-warni (SVG/komponen visual balok) di kiri.
  - Kanan: Judul `Metode Logika Balok`, sub-judul `Level 3: Tenses Dasar`, *animated progress bar* (`85% Selesai`). Klik kartu mengarah ke `/modul`.
- **Menu Fitur Cepat (Grid 3 kolom x 2 baris):**
  - Kartu putih *rounded-xl* dengan ikon berwarna lembut dan efek `whileTap={{ scale: 0.96 }}`:
    1. `Modul Interaktif` -> `/modul?filter=interaktif`
    2. `Latihan Soal` -> `/modul?filter=latihan`
    3. `Kirim Tugas` -> `/tugas`
    4. `Video Belajar` -> `/modul?filter=video`
    5. `Dokumen PDF` -> `/modul?filter=pdf`
    6. `Raport & Progres` -> membuka modal/halaman ringkasan raport.
- **Banner Pantauan Wali Murid (Bottom Card):**
  - Judul: `Pantauan Wali Murid (Aktif)`
  - Metrik ringkas 2 kolom: `Kehadiran: 100%` | `Tugas Terkirim: 12/12`.
- *(Catatan Mode Wali Murid)*: Jika user login sebagai **Wali Murid**, tambahkan banner penanda *"Mode Pantauan Wali Murid — Ananda Ahmad Rafif"* di bagian atas dan tampilkan tombol cepat lihat *Catatan Pengajar Terbaru*.

### 5.3 Halaman Modul Belajar (`/modul`)
- **Header:** Tombol kembali (`<`), Judul `Modul Belajar`, dan tombol ikon Pencarian (`Search`) yang dapat memunculkan *search bar* interaktif.
- **Filter Kategori (Horizontal Scroll Pills):** `Semua`, `Logika Dasar`, `Tenses`, `PDF & Video`. Menggunakan *active state* `#0F294A` dengan animasi halus.
- **Level Banner Card (Deep Navy `#0F294A`):**
  - Judul: `Level 3: Tenses Dasar`, sub-judul `Metode Logika Balok`, `85% Selesai`, *gradient progress bar* (biru ke emerald), dan ilustrasi balok susun di sisi kanan.
- **Daftar Kartu Modul (Vertical List):**
  - Setiap kartu menampilkan ikon dokumen/status di kiri, Judul Modul, status badge, dan tag format materi (`Interaktif`, `PDF`, `Video`):
    - **Modul 1:** `Modul 1: Struktur Kalimat Dasar` — Badge `✓ Selesai` (hijau), tag `PDF • Video`.
    - **Modul 2:** `Modul 2: To Be (Present & Past)` — Badge `✓ Selesai` (hijau), tag `Interaktif • PDF`.
    - **Modul 3:** `Modul 3: Logika Balok Tenses` — Badge `Sedang Dipelajari (85%)` (biru), tag `Interaktif • Video • PDF`.
    - **Modul 4:** `Modul 4: Regular & Irregular Verbs` — State terkunci (`opacity-75`, ikon gembok + label `Terkunci`, tidak bisa dibuka sampai Modul 3 selesai 100%).
- **Detail Modul (Sub-View / Bottom Sheet):**
  - Saat modul yang terbuka diklik, tampilkan 3 tab materi: **Ringkasan Interaktif** (simulasi susun kalimat sederhana berbasis balok logika), **Video Pembelajaran**, dan **Unduh/Baca PDF**.

### 5.4 Halaman Tugas Harian (`/tugas`)
- **Header:** Tombol kembali (`<`), Judul `Tugas Harian`, ikon Filter di kanan.
- **Filter Status Pills:** `Semua`, `Belum Dikirim`, `Dinilai`.
- **Ringkasan Tugas Hero Card (Deep Navy `#0F294A`):**
  - Judul: `Ringkasan Tugas • Level 3`
  - Highlight angka (warna kuning lembut/hijau muda): `12 dari 14 Tugas Selesai`
  - Progress bar horizontal + teks rata kanan: `Rata-rata Nilai: 92`.
- **Daftar Tugas (Vertical List):**
  - **Status Belum Dikirim:**
    - Judul: `Tugas 14: Susun Kalimat Logika Balok`
    - Tenggat: `Tenggat: Hari ini, 21:00 WIB`
    - Baris aksi bawah: Pill kuning `Belum Dikirim` + Tombol biru `Kirim Tugas`.
    - Klik `Kirim Tugas` membuka **Modal/Bottom Sheet Pengiriman Tugas** (input teks jawaban / unggah foto lembar kerja + tombol `Kirim Sekarang` yang langsung mengubah status tugas di *state* menjadi `Dikirim`).
  - **Status Dinilai:**
    - Contoh: `Tugas 13: Latihan To Be (Was & Were)` (`Dikirim • Nilai: 95/100`, badge hijau `✓ Dinilai`).
    - Contoh: `Tugas 12: Pola Kalimat Tanya` (`Dikirim • Nilai: 90/100`, badge hijau `✓ Dinilai`).
    - Klik kartu tugas yang sudah dinilai membuka **Modal Detail Nilai & Feedback Guru**.

### 5.5 Halaman Jadwal Kelas (`/jadwal`)
- **Header:** Tombol kembali (`<`), Judul `Jadwal Kelas`, ikon Kalender di kanan.
- **Weekly Date Strip (Horizontal Selector):**
  - Deretan kartu tanggal mingguan (`Sen 30`, `Sel 1`, `Rab 2`, `Kam 3`, `Jum 4`, `Sab 5`). Tanggal yang dipilih aktif dengan latar `#0F294A` dan teks putih, memfilter atau menyorot sesi pada hari tersebut.
- **Active Session Hero Card (Deep Navy `#0F294A`):**
  - Judul: `Sesi Privat Offline Hari Ini`
  - Waktu & Lokasi (aksen kuning lembut): `15:30 - 17:00 WIB • Pandeglang, Banten`
  - Materi & Pengajar: `Materi: Logika Balok Tenses • Bersama Kak Argon`
  - Tombol CTA putih: `Atur Jadwal / Reschedule`.
- **Fitur Modal / Bottom Sheet Reschedule:**
  - Memungkinkan Siswa atau Wali Murid memilih **Tanggal Pengganti**, **Slot Jam** (`09:00`, `13:30`, `15:30`, `19:00 WIB`), dan **Alasan Reschedule**.
  - Setelah klik `Ajukan Perubahan Jadwal`, muncul *toast notification* sukses dan status jadwal berubah menjadi `Menunggu Konfirmasi`.
- **Daftar Jadwal Mendatang (`Jadwal Mendatang`):**
  - Kartu 1: `Kamis, 3 Des 2026 • 15:30 WIB` — `Modul 3: Latihan Kalimat Aktif` — Pill biru `Terjadwal`.
  - Kartu 2: `Senin, 7 Des 2026 • 15:30 WIB` — `Modul 4: Regular & Irregular Verbs` — Pill kuning `Menunggu Konfirmasi`.

### 5.6 Halaman Profil Saya (`/profil`)
- **Header:** Tombol kembali (`<`), Judul `Profil Saya`, ikon Pengaturan (`Settings`) di kanan.
- **Identity Header (Centered):**
  - Foto profil bulat dengan bingkai tipis, Nama `Ahmad Rafif`, sub-judul `Siswa KAVIO Academy • Level 3 (Tenses Dasar)`, `ID: KAV-2026-0042`, dan badge hijau muda `Terhubung dengan Wali: Ibu Rina`.
- **Statistik Akademik Bar (Deep Navy `#0F294A`, 3 kolom sejajar):**
  - Kolom 1: `Kehadiran` -> `✓ 100%`
  - Kolom 2: `Modul Selesai` -> `14 Modul`
  - Kolom 3: `Total Sesi` -> `48 Jam`
- **Daftar Menu Tergrup:**
  - **INFORMASI AKUN:** `Informasi Pribadi & Akun`, `Orang Tua / Wali (Ibu Rina)`.
  - **AKADEMIK & AKTIVITAS:** `Riwayat Kelas & Sesi Privat`, `Hasil Belajar & Raport`, `Bantuan & Bimbingan Mandiri`.
  - **LAINNYA:**
    - `Hubungi Admin KAVIO (WhatsApp)` -> membuka `https://wa.me/6289506100075` di tab baru.
    - `Keluar Akun` (teks & ikon merah `#EF4444`) -> menampilkan dialog konfirmasi keluar lalu kembali ke `/login`.

---

## 6. User Flows Utama

1. **Alur Masuk (Authentication Flow):**
   `Buka Aplikasi` -> `/login` -> Pilih Peran (`Siswa` atau `Wali Murid`) -> Masukkan Kredensial (atau gunakan tombol *Demo Quick Login*) -> Klik `Masuk` -> Animasi transisi ke `/` (Beranda).
2. **Alur Pengumpulan Tugas:**
   `/` atau `/tugas` -> Pilih tugas berstatus `Belum Dikirim` -> Klik `Kirim Tugas` -> *Bottom Sheet* naik (`lenis.stop()`) -> Isi jawaban / pilih file -> Klik `Kirim` -> State terupdate, progress bar `Ringkasan Tugas` naik secara animasi, *toast* sukses muncul.
3. **Alur Penjadwalan Ulang (Reschedule Flow):**
   `/` atau `/jadwal` -> Klik `Atur Jadwal / Reschedule` -> *Bottom Sheet* naik -> Pilih tanggal & jam baru + catatan -> Klik `Ajukan Reschedule` -> Status sesi berubah menjadi `Menunggu Konfirmasi` (badge kuning) -> *Toast* konfirmasi terkirim ke Admin/Guru.
4. **Alur Belajar Modul:**
   `/modul` -> Filter kategori (`Tenses`) -> Klik `Modul 3: Logika Balok Tenses` -> Buka tampilan materi (Tab Interaktif / Video / PDF) -> Selesaikan latihan -> Persentase progres bertambah.

---

## 7. Struktur Folder & Skema Data (Frontend MVP)

### 7.1 Rekomendasi Struktur Folder
```text
src/
├── assets/               # Logo resmi KAVIO Academy (SVG/PNG), ilustrasi balok
├── components/
│   ├── layout/           # AppShell.jsx, BottomNav.jsx, TopHeader.jsx
│   ├── ui/               # Button.jsx, Badge.jsx, Card.jsx, BottomSheet.jsx, Toast.jsx
│   └── modals/           # RescheduleModal.jsx, SubmitTaskModal.jsx, ModuleDetailModal.jsx
├── context/
│   └── AppContext.jsx    # State global (user role, tasks, schedules, modules, toast)
├── data/
│   └── mockData.js       # Data awal Ahmad Rafif, Ibu Rina, Kak Argon, Modul, Tugas, Jadwal
├── hooks/
│   └── useLenis.js       # Custom hook inisialisasi Lenis smooth scroll
├── pages/
│   ├── Login.jsx
│   ├── Dashboard.jsx
│   ├── Modules.jsx
│   ├── Tasks.jsx
│   ├── Schedule.jsx
│   └── Profile.jsx
├── App.jsx
└── main.jsx
```

### 7.2 Skema Mock Data Inti (`mockData.js`)
```javascript
export const mockUser = {
  id: "KAV-2026-0042",
  name: "Ahmad Rafif",
  role: "siswa", // "siswa" | "wali"
  level: "Level 3",
  levelTitle: "Tenses Dasar",
  guardianName: "Ibu Rina",
  streakDays: 7,
  stats: {
    attendance: 100,
    completedModules: 14,
    totalHours: 48,
    tasksCompleted: 12,
    tasksTotal: 14,
    averageScore: 92,
  },
  adminWhatsApp: "6289506100075",
};
```

---

## 8. Standar Animasi & Micro-Interactions (Framer Motion)

- **Page Transitions:** Fade + subtle vertical slide (`initial={{ opacity: 0, y: 12 }}`, `animate={{ opacity: 1, y: 0 }}`, `duration: 0.25`, ease `[0.22, 1, 0.36, 1]`).
- **Staggered List:** Daftar kartu di `/modul`, `/tugas`, dan `/jadwal` masuk dengan `staggerChildren: 0.05`.
- **Filter Tabs & Role Toggle:** Gunakan `layoutId="activePill"` agar latar belakang pil berpindah secara elastis mengikuti tab aktif.
- **Progress Bars:** Animasikan `width` dari `0%` ke target persentase saat komponen masuk layar (`duration: 0.7`, `ease: "easeOut"`).
- **Bottom Sheet / Modal:** Spring transition (`type: "spring", damping: 26, stiffness: 300`) dengan *backdrop blur* tipis (`bg-slate-900/40 backdrop-blur-[2px]`).

---

## 9. Kriteria Penerimaan (Acceptance Criteria)

1. Seluruh 6 layar utama (`Login`, `Beranda`, `Modul`, `Tugas`, `Jadwal`, `Profil`) terbangun utuh, responsif, dan sesuai dengan desain Modern Akademik (Putih & Deep Navy).
2. Tidak ada teks yang terpotong (*overflow*), tumpang tindih (*overlapping*), atau *wrapping* berantakan pada ukuran layar mobile `360px` hingga `430px`.
3. `Lenis` berjalan halus pada *scrolling* vertikal dan otomatis berhenti (*lock*) saat modal/bottom sheet aktif.
4. Semua interaksi utama berjalan fungsional secara *client-side* (login/switch role Siswa & Wali Murid, filter modul, filter & kirim tugas, ajukan reschedule jadwal, serta link langsung ke WhatsApp Admin `0895-0610-0075`).
5. Tidak ada error di konsol browser dan *build* produksi (`npm run build`) lulus tanpa peringatan kritis.