# KAVIO Academy Portal (`APP/`) — Engineering Invariants

Aturan arsitektur khusus aplikasi Portal Siswa, Wali Murid & Desktop Admin (`/admin`) pada proyek Firebase `kavioapp` (database `'default'`).

## 1. Single Source of Truth Jadwal & Sesi
- **Status Selesai:** Status `Selesai` HANYA ditentukan oleh `session.status === 'selesai'` di Firestore melalui helper `src/lib/scheduleUtils.js` (`isSessionCompleted`, `countCompletedSessions`). DILARANG menganggap sesi sudah selesai secara otomatis hanya karena `dateKey < todayKey`.
- **Sesi Selanjutnya (`Ajukan Reschedule`):** `getNextUpcomingSession(schedules)` WAJIB mengambil sesi paling awal secara kronologis dengan `status !== 'selesai'`. Jangan memfilter dengan `dateKey >= todayKey` agar sesi yang belum ditandai selesai tetap menjadi target jadwal aktif/reschedule.
- **Persetujuan Reschedule Admin:** `adminResolveReschedule` wajib memperbarui `dateKey` (`parseIndonesianDateToKey`) bersamaan dengan `dateLabel`, `shortTime`, dan `time`.

## 2. Sinkronisasi Akun Siswa, Wali & Admin (`kavioapp`)
- Akun Siswa dan Wali dapat memiliki `uid` Firebase Auth berbeda dengan `user.id` siswa yang sama (mis. `KAV-2026-0107`).
- Mutasi Admin (`src/lib/adminService.js`) wajib menulis ke seluruh `student.uids`. Penggabungan data (`fetchAllStudentRecords`) wajib membandingkan timestamp `updatedAt` terbaru terlebih dahulu sebelum rank status.
- Listener Firestore `onSnapshot` (`src/lib/portalService.js`) untuk koleksi dinamis seperti `notifications` dan `tasks` WAJIB memanggil callback meski `snap.empty === true` agar state awal/mock tidak tertahan di UI.

## 3. Notifikasi & Lampiran Media Tugas
- **Notifikasi Jadwal:** Judul dan pesan notifikasi (`reschedule_sent`, `reschedule_approved`, `reschedule_rejected`) wajib merujuk urutan sesi (`formatSessionSequenceTitle` → `Sesi XX: ...`), BUKAN judul modul (`Modul X`).
- **Media Tugas:** Upload lampiran tugas siswa (`SubmitTaskModal.jsx`) harus diproses melalui `src/lib/mediaUtils.js` (`processTaskAttachment`: kompresi gambar JPEG maks. `1280px` atau PDF `<= 600 KB`) ke field `attachmentData` + `attachmentType`, dan dibuka di Admin melalui lightbox atau Blob URL (`openAttachmentInNewTab`).

## 4. Paket Aktif, Kalkulasi Investasi, E-Invoice, E-Kuitansi PDF & Voucher
- **Single Source of Truth Billing:** Seluruh perhitungan paket aktif (`Subtotal`, `Diskon Manual %/Rp`, `Diskon Voucher`, `Pajak % setelah diskon`, `Grand Total Kewajiban`, `Total Terbayar Siklus Aktif`, `Sisa Kewajiban`, `Bonus Sesi`) WAJIB melalui `src/lib/billingEngine.js` (`computePackageFinancials`).
- **Tanpa Pembayaran Mandiri Siswa/Wali:** Fitur *self-checkout* di portal Siswa/Wali telah dihapus. Seluruh perubahan paket, pencatatan pembayaran (yang otomatis menerbitkan `receiptNo` E-Kuitansi & memotong sisa kewajiban), serta penyematan/penerapan voucher dikontrol penuh oleh Admin pada `StudentControlWorkspace.jsx` dan `VoucherCatalogPanel.jsx`, dan tampil transparan read-only di `/paket` (`PackageBilling.jsx`).
- **Mesin Render PDF Modern:** Pratinjau in-app (`OfficialDocumentModal.jsx`) dan unduhan `.pdf` (`src/lib/pdfClient.js` → `/api/pdf/render` Headless Chromium + fallback `modern-screenshot` + `jspdf`) menggunakan satu generator HTML A4 resmi (`src/lib/officialDocumentHtml.js`) beraset korporat di `src/assets/official/`.
- **Pengingat Jatuh Tempo:** Cron harian `api/cron/session-reminders.js` memindai pengingat sesi 5 jam, jatuh tempo tagihan (`dueDateKey` H-3, H-1, Hari-H saat `remainingBalance > 0`), dan berakhirnya paket (`endDateKey` H-3).

## 5. Keamanan Firestore & Pipeline Deploy
- Setiap perubahan schema dokumen `users`, `voucher_catalog`, atau subkoleksi (`modules`, `tasks`, `schedules`, `payments`, `notifications`) WAJIB mendelegasikan pembaruan `firestore.rules` ke subagent `firestore-rules-author`, lalu deploy dengan:
  `npx -y firebase-tools@latest deploy --only firestore:rules --project kavioapp --non-interactive`
- Sebelum push ke `origin main` (auto-deploy ke `https://mykavio.vercel.app`), pastikan `npm run build` lulus tanpa error.
