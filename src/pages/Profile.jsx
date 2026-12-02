import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Settings,
  Check,
  User,
  Users,
  History,
  Award,
  Layers,
  HelpCircle,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import BottomSheet from '../components/ui/BottomSheet';
import RaportModal from '../components/modals/RaportModal';
import PackagePaymentModal from '../components/modals/PackagePaymentModal';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';
import { useApp } from '../context/AppContext';

export default function Profile() {
  const { user, role, logout, showToast } = useApp();
  const navigate = useNavigate();

  const [raportOpen, setRaportOpen] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState(null); // 'account' | 'guardian' | 'history' | 'help' | null
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const isWali = role === 'wali';

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <TopHeader
        title="Profil Saya"
        rightAction={
          <button
            type="button"
            onClick={() => showToast('Pengaturan akun dikelola oleh Admin KAVIO.', 'info')}
            aria-label="Pengaturan"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 transition"
          >
            <Settings size={19} />
          </button>
        }
      />

      <div className="px-4 pt-5 pb-8 space-y-5">
        {/* Identity Header (Centered) */}
        <section className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-full bg-[#0F294A] text-white font-extrabold text-[24px] flex items-center justify-center ring-4 ring-white shadow-md">
            {(isWali ? user.guardianName : user.name)
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()}
          </div>
          <h2 className="text-[19px] font-bold text-[#0F172A] mt-3">
            {isWali ? user.guardianName : user.name}
          </h2>
          <p className="text-[12.5px] font-medium text-[#475569] mt-0.5">
            {isWali
              ? `Wali Murid • Ananda ${user.name}`
              : `Siswa KAVIO Academy • ${user.level} (${user.levelTitle})`}
          </p>
          <p className="text-[11.5px] font-semibold text-[#64748B] mt-0.5">
            ID: {user.id}
          </p>

          <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10B981] text-white text-[11.5px] font-semibold">
            <Check size={13} strokeWidth={2.8} className="text-white" />
            {isWali ? `Siswa: ${user.name}` : `Terhubung dengan Wali: ${user.guardianName}`}
          </div>
        </section>

        {/* Statistik Akademik Bar */}
        <section className="rounded-3xl bg-[#0F294A] text-white p-4 grid grid-cols-3 divide-x divide-white/15 text-center shadow-md">
          <div className="px-2">
            <p className="text-[11px] text-slate-300">Kehadiran</p>
            <p className="text-[16px] font-bold text-white mt-0.5">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="px-2">
            <p className="text-[11px] text-slate-300">Modul Selesai</p>
            <p className="text-[16px] font-bold mt-0.5">{user.stats.completedModules} Modul</p>
          </div>
          <div className="px-2">
            <p className="text-[11px] text-slate-300">Total Sesi</p>
            <p className="text-[16px] font-bold mt-0.5">{user.stats.totalHours} Jam</p>
          </div>
        </section>

        {/* Grouped Menu */}
        <div className="space-y-4">
          {/* INFORMASI AKUN */}
          <div className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Informasi Akun
            </h3>
            <div className="rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
              <MenuRow
                icon={User}
                label="Informasi Pribadi & Akun"
                onClick={() => setInfoSheet('account')}
              />
              <MenuRow
                icon={Users}
                label={`Orang Tua / Wali (${user.guardianName})`}
                onClick={() => setInfoSheet('guardian')}
              />
            </div>
          </div>

          {/* AKADEMIK & AKTIVITAS */}
          <div className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Akademik & Aktivitas
            </h3>
            <div className="rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
              <MenuRow
                icon={Layers}
                label={isWali ? 'Paket Belajar, Perpanjang & Bayar' : 'Paket Belajar & Riwayat Pembayaran'}
                onClick={() => setPackageOpen(true)}
              />
              <MenuRow
                icon={History}
                label="Riwayat Kelas & Sesi Privat"
                onClick={() => setInfoSheet('history')}
              />
              <MenuRow
                icon={Award}
                label="Hasil Belajar & Raport"
                onClick={() => setRaportOpen(true)}
              />
              <MenuRow
                icon={HelpCircle}
                label="Bantuan & Bimbingan Mandiri"
                onClick={() => setInfoSheet('help')}
              />
            </div>
          </div>

          {/* LAINNYA */}
          <div className="space-y-1.5">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#64748B] uppercase">
              Lainnya
            </h3>
            <div className="rounded-2xl bg-white border border-slate-200/90 divide-y divide-slate-100 overflow-hidden shadow-xs">
              <a
                href={`https://wa.me/${user.adminWhatsApp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <WhatsAppIcon size={19} className="shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#0F172A] truncate">
                    Hubungi Admin KAVIO (WhatsApp)
                  </span>
                </div>
                <ChevronRight size={17} className="text-[#94A3B8] shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-red-50/50 transition text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <LogOut size={18} className="text-[#EF4444] shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#EF4444] truncate">
                    Keluar Akun
                  </span>
                </div>
                <ChevronRight size={17} className="text-[#EF4444]/60 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Raport Modal */}
      <RaportModal isOpen={raportOpen} onClose={() => setRaportOpen(false)} />

      {/* Package & Payment Modal */}
      <PackagePaymentModal isOpen={packageOpen} onClose={() => setPackageOpen(false)} />

      {/* Info Sheets */}
      <BottomSheet
        isOpen={Boolean(infoSheet)}
        onClose={() => setInfoSheet(null)}
        title={
          infoSheet === 'account'
            ? 'Informasi Pribadi & Akun'
            : infoSheet === 'guardian'
            ? 'Data Orang Tua / Wali'
            : infoSheet === 'history'
            ? 'Riwayat Kelas & Sesi Privat'
            : 'Bantuan & Bimbingan Mandiri'
        }
      >
        {infoSheet === 'account' && (
          <div className="space-y-2.5 text-[13px]">
            <InfoItem label="Nama Siswa" value={user.name} />
            <InfoItem label="ID KAVIO" value={user.id} />
            <InfoItem label="Level Aktif" value={`${user.level} — ${user.levelTitle}`} />
            <InfoItem label="Email" value={user.email} />
            <InfoItem label="Lokasi Belajar" value={user.location} />
            <InfoItem label="Bergabung Sejak" value={user.joinDate} />
          </div>
        )}

        {infoSheet === 'guardian' && (
          <div className="space-y-2.5 text-[13px]">
            <InfoItem label="Nama Wali Murid" value={user.guardianName} />
            <InfoItem label="Hubungan" value="Orang Tua Kandung" />
            <InfoItem label="No. Telepon" value={user.guardianPhone} />
            <InfoItem label="Status Koneksi" value="Aktif & Terverifikasi" />
          </div>
        )}

        {infoSheet === 'history' && (
          <div className="space-y-2.5 text-[13px]">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-bold text-[#0F172A]">Sesi #16 • To Be (Was & Were)</p>
              <p className="text-[#475569] text-[12px] mt-0.5">
                28 Nov 2026 • 15:30 WIB • Hadir (Kak Argon)
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <p className="font-bold text-[#0F172A]">Sesi #15 • Pola Kalimat Tanya</p>
              <p className="text-[#475569] text-[12px] mt-0.5">
                24 Nov 2026 • 15:30 WIB • Hadir (Kak Argon)
              </p>
            </div>
          </div>
        )}

        {infoSheet === 'help' && (
          <div className="space-y-3 text-[13px] text-[#475569] leading-relaxed">
            <p>
              Gunakan fitur <strong>Modul Belajar</strong> untuk mengulang materi Metode Logika
              Balok kapan saja sebelum sesi tatap muka dimulai.
            </p>
            <p>
              Jika membutuhkan penjadwalan ulang mendadak, gunakan tombol{' '}
              <strong>Ajukan Reschedule</strong> maksimal H-1 sebelum sesi.
            </p>
          </div>
        )}
      </BottomSheet>

      {/* Confirm Logout Sheet */}
      <BottomSheet
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        title="Keluar dari Akun?"
        subtitle="Anda dapat masuk kembali kapan saja."
      >
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(false)}
            className="flex-1 py-3 rounded-xl border border-slate-200 bg-white text-[#0F172A] font-semibold text-[13.5px] hover:bg-slate-50 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmLogout}
            className="flex-1 py-3 rounded-xl bg-[#EF4444] hover:bg-red-600 text-white font-semibold text-[13.5px] transition"
          >
            Ya, Keluar
          </button>
        </div>
      </BottomSheet>
    </motion.div>
  );
}

function MenuRow({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition text-left"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={18} className="text-[#0F294A] shrink-0" />
        <span className="text-[13.5px] font-semibold text-[#0F172A] truncate">{label}</span>
      </div>
      <ChevronRight size={17} className="text-[#94A3B8] shrink-0" />
    </button>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 last:border-0">
      <span className="text-[#64748B]">{label}</span>
      <span className="font-semibold text-[#0F172A] text-right">{value}</span>
    </div>
  );
}
