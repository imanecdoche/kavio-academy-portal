import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, Eye, EyeOff, ArrowRight } from 'lucide-react';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import { useApp } from '../context/AppContext';
import BottomSheet from '../components/ui/BottomSheet';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';
import { LockIcon } from '../components/icons';

export default function Login() {
  const { login, user, showToast } = useApp();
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
      showToast('Masukkan nomor telepon dan kata sandi terlebih dahulu.', 'info');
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
    <div className="min-h-[100dvh] flex flex-col justify-between px-6 py-8 bg-[#F7F6F2]">
      <div className="space-y-6">
        <div className="pt-4 space-y-2">
          <img
            src={logoNavy}
            alt="KAVIO Academy"
            className="h-10 w-auto object-contain"
          />
          <p className="text-[14px] font-medium text-[#4B5563] leading-5">
            Belajar bahasa Inggris jadi masuk akal.
          </p>
        </div>

        {/* Role Switcher */}
        <div className="bg-[#EFECE6] p-1 rounded-xl grid grid-cols-2 gap-1">
          {[
            { id: 'siswa', label: 'Siswa' },
            { id: 'wali', label: 'Wali Murid' },
          ].map((item) => {
            const active = selectedRole === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedRole(item.id)}
                className={`h-10 px-3 rounded-lg text-[13px] font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Login Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 bg-white p-6 rounded-2xl border border-[#E5E1D8]"
        >
          <div className="space-y-2">
            <label
              htmlFor="login-id"
              className="block text-[12px] font-semibold text-[#111827] leading-4"
            >
              Nomor Telepon / Email
            </label>
            <div className="relative">
              <Phone
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />
              <input
                id="login-id"
                type="tel"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#EFECE6] text-[14px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F294A]/20 transition-colors"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-semibold text-[#111827] leading-4"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[12px] font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="relative">
              <LockIcon
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full h-11 pl-10 pr-11 rounded-xl bg-[#EFECE6] text-[14px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F294A]/20 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-12 bg-[#0F294A] hover:bg-[#111827] active:scale-[0.98] disabled:opacity-50 text-white rounded-xl font-semibold text-[14px] flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
          >
            <span>{isSubmitting ? 'Memproses...' : 'Masuk'}</span>
            <ArrowRight size={16} />
          </button>
        </form>
      </div>

      <div className="pt-6 text-center">
        <p className="text-[12px] text-[#4B5563]">
          Belum punya akun?{' '}
          <a
            href={`https://wa.me/${user.adminWhatsApp}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#0F294A] hover:underline"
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
          <p className="text-[13px] text-[#4B5563] leading-5">
            Untuk menjaga keamanan data siswa dan wali murid, pengaturan ulang kata sandi dilakukan secara terverifikasi melalui Admin KAVIO Academy.
          </p>
          <a
            href={`https://wa.me/${user.adminWhatsApp}?text=Halo%20Admin%20KAVIO%2C%20saya%20ingin%20reset%20kata%20sandi%20akun%20${user.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-[13.5px] rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <WhatsAppIcon size={18} />
            <span>Chat Admin via WhatsApp</span>
          </a>
        </div>
      </BottomSheet>
    </div>
  );
}
