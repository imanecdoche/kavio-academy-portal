import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, HelpCircle, LogOut, History, Layers } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import BottomSheet from '../components/ui/BottomSheet';
import ThemeSelector from '../components/ui/ThemeSelector';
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
            className="tactile-btn-ghost w-9 h-9 -mr-1.5 rounded-full text-[var(--text-primary)]"
          >
            <SettingsIcon size={20} />
          </button>
        }
      />

      <div className="px-4 pt-6 pb-8 space-y-6">
        {/* Identity Header */}
        <section className="tactile-card p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[var(--bg-thumb)] border border-[var(--border-elevated)] shadow-[var(--shadow-elevated)] text-[var(--text-primary)] font-semibold text-[20px] flex items-center justify-center shrink-0">
            {(isWali ? user.guardianName : user.name)
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold text-[var(--text-primary)] leading-6 truncate">
              {isWali ? user.guardianName : user.name}
            </h2>
            <p className="text-[12.5px] font-medium text-[var(--text-secondary)] mt-0.5 truncate">
              {isWali
                ? `Wali Murid • ${user.name}`
                : `${user.level} • ${user.levelTitle}`}
            </p>
            <p className="text-[11.5px] font-mono font-medium text-[var(--text-muted)] mt-1 tabular-nums">
              ID: {user.id}
            </p>
          </div>
        </section>

        {/* Academic Stats Strip */}
        <section className="tactile-card p-4 grid grid-cols-3 divide-x divide-[var(--border-hairline)] text-center">
          <div className="px-2">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Kehadiran</p>
            <p className="text-[16px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="px-2">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Modul Selesai</p>
            <p className="text-[16px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.completedModules} Modul
            </p>
          </div>
          <div className="px-2">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Total Sesi</p>
            <p className="text-[16px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.totalHours} Jam
            </p>
          </div>
        </section>

        {/* Grouped Menu */}
        <div className="space-y-4">
          <div className="space-y-2">
            <h3 className="px-1 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Informasi Akun
            </h3>
            <div className="tactile-card divide-y divide-[var(--border-hairline)] overflow-hidden">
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
            <h3 className="px-1 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Akademik & Aktivitas
            </h3>
            <div className="tactile-card divide-y divide-[var(--border-hairline)] overflow-hidden">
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
            <h3 className="px-1 text-[11px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              Tampilan & Lainnya
            </h3>
            <div className="tactile-card divide-y divide-[var(--border-hairline)] overflow-hidden">
              <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                  Tema Tampilan
                </span>
                <ThemeSelector />
              </div>

              {pushSupported && (
                <>
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() =>
                      pushEnabled ? disablePushNotifications() : enablePushNotifications()
                    }
                    className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[var(--ghost-hover)] transition-colors text-left cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <BellIcon
                        size={18}
                        active={pushEnabled}
                        className={pushEnabled ? 'text-[var(--status-success)] shrink-0' : 'text-[var(--accent)] shrink-0'}
                      />
                      <span className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                        Notifikasi Push
                      </span>
                    </div>
                    <span
                      className={`text-[11.5px] font-semibold whitespace-nowrap shrink-0 ${
                        pushEnabled
                          ? 'text-[var(--status-success)]'
                          : pushPermission === 'denied'
                          ? 'text-[var(--status-danger)]'
                          : 'text-[var(--text-muted)]'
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
                      className="w-full h-11 px-4 flex items-center justify-between gap-3 hover:bg-[var(--ghost-hover)] transition-colors text-left cursor-pointer"
                    >
                      <span className="text-[12.5px] font-medium text-[var(--accent)] pl-7">
                        Kirim Tes Notifikasi ke Perangkat Ini
                      </span>
                      <ChevronRightIcon size={16} className="text-[var(--text-muted)] shrink-0" />
                    </button>
                  )}
                </>
              )}

              <a
                href={`https://wa.me/${user.adminWhatsApp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[var(--ghost-hover)] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <WhatsAppIcon size={18} className="shrink-0" />
                  <span className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">
                    Hubungi Admin KAVIO (WhatsApp)
                  </span>
                </div>
                <ChevronRightIcon size={16} className="text-[var(--text-muted)] shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => setConfirmLogoutOpen(true)}
                className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[var(--status-danger-bg)] transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <LogOut size={18} className="text-[var(--status-danger)] shrink-0" />
                  <span className="text-[13.5px] font-medium text-[var(--status-danger)] truncate">
                    Keluar Akun
                  </span>
                </div>
                <ChevronRightIcon size={16} className="text-[var(--status-danger)] opacity-60 shrink-0" />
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
              <p className="text-[var(--text-secondary)] text-center py-4">
                Belum ada sesi yang ditandai selesai.
              </p>
            ) : (
              completedSchedules.map((sch) => (
                <div key={sch.id} className="tactile-well p-3">
                  <p className="font-semibold text-[var(--text-primary)]">{sch.title}</p>
                  <p className="text-[var(--text-secondary)] text-[12px] mt-0.5">
                    {sch.dateLabel} • {sch.shortTime} • {sch.teacher}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {infoSheet === 'help' && (
          <div className="space-y-3 text-[13px] text-[var(--text-secondary)] leading-5">
            <p>
              Gunakan menu <strong className="text-[var(--text-primary)]">Modul Belajar</strong> untuk mengulang materi Metode Logika Balok kapan saja sebelum sesi dimulai.
            </p>
            <p>
              Jika membutuhkan penjadwalan ulang, gunakan tombol{' '}
              <strong className="text-[var(--text-primary)]">Ajukan Reschedule</strong> maksimal H-1 sebelum sesi.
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
            className="tactile-btn-secondary flex-1 h-11 text-[13.5px]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmLogout}
            className="tactile-btn-danger flex-1 h-11 text-[13.5px]"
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
      className="w-full h-12 px-4 flex items-center justify-between gap-3 hover:bg-[var(--ghost-hover)] transition-colors text-left cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon size={18} className="text-[var(--accent)] shrink-0" />
        <span className="text-[13.5px] font-medium text-[var(--text-primary)] truncate">{label}</span>
      </div>
      <ChevronRightIcon size={16} className="text-[var(--text-muted)] shrink-0" />
    </button>
  );
}

function InfoItem({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-[var(--border-hairline)] last:border-0">
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span className="font-semibold text-[var(--text-primary)] text-right">{value}</span>
    </div>
  );
}
