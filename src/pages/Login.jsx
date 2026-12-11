import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Eye, EyeOff, ArrowRight } from 'lucide-react';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import logoWhite from '../assets/kavio_academy_logo_white.png';
import { useApp } from '../context/AppContext';
import BottomSheet from '../components/ui/BottomSheet';
import ThemeSelector from '../components/ui/ThemeSelector';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';
import { LockIcon } from '../components/icons';

export default function Login() {
  const { login, user, showToast, resolvedTheme } = useApp();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('siswa');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!identifier.trim() || !password) {
      showToast('Masukkan nomor telepon dan kata sandi terlebih dahulu.', 'warning');
      return;
    }
    setIsSubmitting(true);
    const ok = await login(selectedRole, {
      identifier,
      password,
      isDemo: false,
    });
    setIsSubmitting(false);
    if (ok) {
      navigate(identifier.trim().toLowerCase() === 'admin@kavio.id' ? '/admin' : '/');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-between px-6 py-8 bg-[var(--bg-app)]">
      <div className="space-y-6">
        <div className="pt-2 flex items-start justify-between gap-3">
          <div className="space-y-2 min-w-0">
            <img
              src={resolvedTheme === 'dark' ? logoWhite : logoNavy}
              alt="KAVIO Academy"
              className="h-9 w-auto object-contain"
            />
            <p className="text-[13.5px] font-medium text-[var(--text-secondary)] leading-5">
              Belajar bahasa Inggris jadi masuk akal.
            </p>
          </div>
          <ThemeSelector className="shrink-0" />
        </div>

        {/* Role Switcher */}
        <div role="tablist" aria-label="Pilih peran" className="segmented-track w-full grid grid-cols-2">
          {[
            { id: 'siswa', label: 'Siswa' },
            { id: 'wali', label: 'Wali Murid' },
          ].map((item) => {
            const active = selectedRole === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedRole(item.id)}
                className="segmented-item w-full !h-9 whitespace-nowrap"
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="tactile-card p-6 space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="login-id"
              className="block text-[12px] font-semibold text-[var(--text-primary)] leading-4"
            >
              Nomor Telepon / Email
            </label>
            <div className="relative">
              <Phone
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                id="login-id"
                type="tel"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="tactile-input h-11 pl-10 pr-4 text-[14px]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-semibold text-[var(--text-primary)] leading-4"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[12px] font-medium text-[var(--accent)] hover:underline whitespace-nowrap cursor-pointer"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="relative">
              <LockIcon
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="tactile-input h-11 pl-10 pr-11 text-[14px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="tactile-btn-ghost absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="tactile-btn-primary w-full h-11 text-[14px] whitespace-nowrap"
          >
            <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>

      <div className="pt-6 text-center">
        <p className="text-[12px] text-[var(--text-secondary)]">
          Belum punya akun?{' '}
          <a
            href={`https://wa.me/${user.adminWhatsApp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            Hubungi Admin
          </a>
        </p>
      </div>

      <BottomSheet
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Kata Sandi"
        subtitle="Bantuan Akun KAVIO Academy"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[var(--text-secondary)] leading-5">
            Untuk menjaga keamanan data siswa dan wali murid, pengaturan ulang kata sandi dilakukan secara terverifikasi melalui Admin KAVIO Academy.
          </p>
          <a
            href={`https://wa.me/${user.adminWhatsApp}?text=Halo%20Admin%20KAVIO%2C%20saya%20ingin%20reset%20kata%20sandi%20akun%20${user.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="tactile-btn-primary w-full h-11 text-[13.5px] whitespace-nowrap"
          >
            <WhatsAppIcon size={18} />
            <span>Chat Admin via WhatsApp</span>
          </a>
        </div>
      </BottomSheet>
    </div>
  );
}
