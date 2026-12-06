import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, HelpCircle, LogOut, History, Layers } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import BottomSheet from '../components/ui/BottomSheet';
import RaportModal from '../components/modals/RaportModal';
import PackagePaymentModal from '../components/modals/PackagePaymentModal';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';
import { useApp } from '../context/AppContext';
import { isSessionCompleted } from '../lib/scheduleUtils';
import {
  UserIcon,
  UsersIcon,
  SettingsIcon,
  ChevronRightIcon,
  BellIcon,
} from '../components/icons';

export default function Profile() {
  const {
    user,
    role,
    schedules,
    logout,
    showToast,
    pushSupported,
    pushEnabled,
    pushPermission,
    pushBusy,
    enablePushNotifications,
    disablePushNotifications,
    sendTestPushNotification,
  } = useApp();
  const navigate = useNavigate();

  const [raportOpen, setRaportOpen] = useState(false);
  const [packageOpen, setPackageOpen] = useState(false);
  const [infoSheet, setInfoSheet] = useState(null);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const isWali = role === 'wali';
  const completedSchedules = schedules.filter(isSessionCompleted);

  const handleConfirmLogout = () => {
    setConfirmLogoutOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <div>
      <TopHeader
        title="Profil Saya"
        rightAction={
          <button
            type="button"
            onClick={() => showToast('Pengaturan akun dikelola oleh Admin KAVIO.', 'info')}
            aria-label="Pengaturan"
            className="w-10 h-10 -mr-2 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            <SettingsIcon size={20} />
          </button>
        }
      />

      <div className="px-4 pt-6 pb-8 space-y-6">
        {/* Identity Header */}
        <section className="bg-white border border-[#E5E1D8] rounded-2xl p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#0F294A] text-white font-bold text-[20px] flex items-center justify-center shrink-0">
            {(isWali ? user.guardianName : user.name)
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-[18px] font-bold text-[#111827] leading-6 truncate">
              {isWali ? user.guardianName : user.name}
            </h2>
            <p className="text-[12.5px] font-medium text-[#4B5563] mt-0.5 truncate">
              {isWali
                ? `Wali Murid • ${user.name}`
                : `${user.level} • ${user.levelTitle}`}
            </p>
            <p className="text-[11.5px] font-semibold text-[#6B7280] mt-1 tabular-nums">
              ID: {user.id}
            </p>
          </div>
        </section>

        {/* Academic Stats Strip */}
        <section className="rounded-2xl bg-white border border-[#E5E1D8] p-4 grid grid-cols-3 divide-x divide-[#E5E1D8] text-center">
          <div className="px-2">
            <p className="text-[11px] font-medium text-[#4B5563]">Kehadiran</p>
            <p className="text-[16px] font-bold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="px-2">
            <p className="text-[11px] font-medium text-[#4B5563]">Modul Selesai</p>
            <p className="text-[16px] font-bold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.completedModules} Modul
            </p>
          </div>
          <div className="px-2">
            <p className="text-[11px] font-medium text-[#4B5563]">Total Sesi</p>
            <p className="text-[16px] font-bold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.totalHours} Jam
            </p>
          </div>
        </section>

        {/* Grouped Menu */}
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#4B5563] uppercase">
              Informasi Akun
            </h3>
            <div className="rounded-2xl bg-white border border-[#E5E1D8] divide-y divide-[#E5E1D8] overflow-hidden">
              <MenuRow
                icon={UserIcon}
                label="Informasi Pribadi & Akun"
                onClick={() => setInfoSheet('account')}
              />
              <MenuRow
                icon={UsersIcon}
                label={`Orang Tua / Wali (${user.guardianName})`}
                onClick={() => setInfoSheet('guardian')}
              />
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#4B5563] uppercase">
              Akademik & Aktivitas
            </h3>
            <div className="rounded-2xl bg-white border border-[#E5E1D8] divide-y divide-[#E5E1D8] overflow-hidden">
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

          <div className="space-y-2">
            <h3 className="px-1 text-[11px] font-bold tracking-wider text-[#4B5563] uppercase">
              Lainnya
            </h3>
            <div className="rounded-2xl bg-white border border-[#E5E1D8] divide-y divide-[#E5E1D8] overflow-hidden">
              {pushSupported && (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() =>
                      pushEnabled ? disablePushNotifications() : enablePushNotifications()
                    }
                    className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[#F7F6F2] transition-colors text-left cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BellIcon
                        size={18}
                        active={pushEnabled}
                        className={pushEnabled ? 'text-[#0F766E] shrink-0' : 'text-[#0F294A] shrink-0'}
                      />
                      <span className="text-[13.5px] font-semibold text-[#111827] truncate">
                        Notifikasi Push
                      </span>
                    </div>
                    <span
                      className={`text-[11.5px] font-semibold whitespace-nowrap shrink-0 ${
                        pushEnabled
                          ? 'text-[#0F766E]'
                          : pushPermission === 'denied'
                          ? 'text-[#B91C1C]'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {pushBusy
                        ? 'Memproses...'
                        : pushEnabled
                        ? 'Aktif'
                        : pushPermission === 'denied'
                        ? 'Diblokir Browser'
                        : 'Nonaktif'}
                    </span>
                  </button>
                  {pushEnabled && (
                    <button
                      type="button"
                      onClick={sendTestPushNotification}
                      className="w-full h-11 px-4 flex items-center justify-between gap-3 hover:bg-[#F7F6F2] transition-colors text-left cursor-pointer"
                    >
                      <span className="text-[12.5px] font-semibold text-[#1D4ED8] pl-7">
                        Kirim Tes Notifikasi ke Perangkat Ini
                      </span>
                      <ChevronRightIcon size={16} className="text-[#6B7280] shrink-0" />
                    </button>
                  )}
                </>
              )}

              <a
                href={`https://wa.me/${user.adminWhatsApp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[#F7F6F2] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <WhatsAppIcon size={18} className="shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#111827] truncate">
                    Hubungi Admin KAVIO (WhatsApp)
                  </span>
                </div>
                <ChevronRightIcon size={16} className="text-[#6B7280] shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-red-50/40 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <LogOut size={18} className="text-[#B91C1C] shrink-0" />
                  <span className="text-[13.5px] font-semibold text-[#B91C1C] truncate">
                    Keluar Akun
                  </span>
                </div>
                <ChevronRightIcon size={16} className="text-[#B91C1C]/60 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <RaportModal isOpen={raportOpen} onClose={() => setRaportOpen(false)} />
      <PackagePaymentModal isOpen={packageOpen} onClose={() => setPackageOpen(false)} />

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
          <div className="space-y-2 text-[13px]">
            <InfoItem label="Nama Siswa" value={user.name} />
            <InfoItem label="ID KAVIO" value={user.id} />
            <InfoItem label="Level Aktif" value={`${user.level} — ${user.levelTitle}`} />
            <InfoItem label="Email" value={user.email} />
            <InfoItem label="Lokasi Belajar" value={user.location} />
            <InfoItem label="Bergabung Sejak" value={user.joinDate} />
          </div>
        )}

        {infoSheet === 'guardian' && (
          <div className="space-y-2 text-[13px]">
            <InfoItem label="Nama Wali Murid" value={user.guardianName} />
            <InfoItem label="Hubungan" value="Orang Tua Kandung" />
            <InfoItem label="No. Telepon" value={user.guardianPhone} />
            <InfoItem label="Status Koneksi" value="Aktif & Terverifikasi" />
          </div>
        )}

        {infoSheet === 'history' && (
          <div className="space-y-2 text-[13px]">
            {completedSchedules.length === 0 ? (
              <p className="text-[#4B5563] text-center py-4">
                Belum ada sesi yang ditandai selesai.
              </p>
            ) : (
              completedSchedules.map((sch) => (
                <div key={sch.id} className="p-3 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8]">
                  <p className="font-bold text-[#111827]">{sch.title}</p>
                  <p className="text-[#4B5563] text-[12px] mt-0.5">
                    {sch.dateLabel} • {sch.shortTime} • {sch.teacher}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {infoSheet === 'help' && (
          <div className="space-y-3 text-[13px] text-[#4B5563] leading-5">
            <p>
              Gunakan menu <strong className="text-[#111827]">Modul Belajar</strong> untuk mengulang materi Metode Logika Balok kapan saja sebelum sesi dimulai.
            </p>
            <p>
              Jika membutuhkan penjadwalan ulang, gunakan tombol{' '}
              <strong className="text-[#111827]">Ajukan Reschedule</strong> maksimal H-1 sebelum sesi.
            </p>
          </div>
        )}
      </BottomSheet>

      <BottomSheet
        isOpen={confirmLogoutOpen}
        onClose={() => setConfirmLogoutOpen(false)}
        title="Keluar dari Akun?"
        subtitle="Anda dapat masuk kembali kapan saja."
      >
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmLogoutOpen(false)}
            className="flex-1 h-11 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] text-[#111827] font-semibold text-[13.5px] transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmLogout}
            className="flex-1 h-11 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold text-[13.5px] transition-colors cursor-pointer"
          >
            Ya, Keluar
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}

function MenuRow({ icon: Icon, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[#F7F6F2] transition-colors text-left cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={18} className="text-[#0F294A] shrink-0" />
        <span className="text-[13.5px] font-semibold text-[#111827] truncate">{label}</span>
      </div>
      <ChevronRightIcon size={16} className="text-[#6B7280] shrink-0" />
    </button>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-[#E5E1D8] last:border-0">
      <span className="text-[#4B5563]">{label}</span>
      <span className="font-semibold text-[#111827] text-right">{value}</span>
    </div>
  );
}
