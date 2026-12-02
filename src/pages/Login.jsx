import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Phone, Lock, Eye, EyeOff, ArrowRight, Sparkles } from 'lucide-react';
import logoNavy from '../assets/kavio_academy_logo_navy.png';
import { useApp } from '../context/AppContext';
import BottomSheet from '../components/ui/BottomSheet';
import WhatsAppIcon from '../components/ui/WhatsAppIcon';

export default function Login() {
  const { login, user } = useApp();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState('siswa');
  const [identifier, setIdentifier] = useState('085220441224');
  const [password, setPassword] = useState('kavio2027');
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRoleSwitch = (nextRole) => {
    setSelectedRole(nextRole);
    if (identifier === '085220441224' && nextRole === 'wali') {
      setIdentifier('081292705685');
    } else if (identifier === '081292705685' && nextRole === 'siswa') {
      setIdentifier('085220441224');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const ok = await login(selectedRole, {
      identifier,
      password,
      isDemo: false,
    });
    setIsSubmitting(false);
    if (ok) navigate('/');
  };

  const handleQuickLogin = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    const ok = await login(selectedRole, { isDemo: true });
    setIsSubmitting(false);
    if (ok) navigate('/');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-[100dvh] sm:min-h-full flex flex-col justify-between px-5 py-8 bg-[#F8FAFC]"
    >
      <div className="space-y-6">
        {/* Header Branding */}
        <div className="flex flex-col items-center text-center pt-4">
          <img
            src={logoNavy}
            alt="KAVIO Academy"
            className="h-11 w-auto object-contain mb-3"
          />
          <p className="text-[13px] font-medium text-[#475569]">
            Belajar bahasa Inggris jadi masuk akal.
          </p>
        </div>

        {/* Role Switcher */}
        <div className="bg-slate-200/70 p-1 rounded-2xl grid grid-cols-2 gap-1">
          {[
            { id: 'siswa', label: 'Siswa' },
            { id: 'wali', label: 'Wali Murid' },
          ].map((item) => {
            const active = selectedRole === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleRoleSwitch(item.id)}
                className={`relative py-2.5 px-3 rounded-xl text-[13px] font-semibold transition whitespace-nowrap ${
                  active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="loginRolePill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 bg-[#0F294A] rounded-xl shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 bg-white p-5 rounded-3xl border border-slate-200/80 shadow-sm">
          <div>
            <label
              htmlFor="login-id"
              className="block text-[12px] font-semibold text-[#0F172A] mb-1.5"
            >
              Nomor Telepon / Email
            </label>
            <div className="relative">
              <Phone
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                id="login-id"
                type="tel"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Contoh: 085220441224"
                className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F294A]/15 focus:border-[#0F294A] transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-semibold text-[#0F172A]"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-[12px] font-semibold text-[#2563EB] hover:underline"
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="relative">
              <Lock
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-slate-50 text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#0F294A]/15 focus:border-[#0F294A] transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#475569] p-1"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-[#0F294A] hover:bg-[#0F172A] active:scale-[0.99] text-white rounded-xl py-3.5 font-semibold text-[14px] flex items-center justify-center gap-2 transition whitespace-nowrap shadow-sm"
          >
            Masuk
            <ArrowRight size={17} />
          </button>

          <button
            type="button"
            onClick={handleQuickLogin}
            className="w-full bg-slate-100 hover:bg-slate-200/80 text-[#0F294A] rounded-xl py-2.5 font-semibold text-[12.5px] flex items-center justify-center gap-1.5 transition whitespace-nowrap"
          >
            <Sparkles size={14} className="text-[#F59E0B]" />
            Demo Quick Login ({selectedRole === 'wali' ? 'Ibu Rina' : 'Ahmad Rafif'})
          </button>
        </form>
      </div>

      {/* Footer */}
      <div className="pt-6 text-center">
        <p className="text-[12.5px] text-[#475569]">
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

      {/* Forgot Password Info Sheet */}
      <BottomSheet
        isOpen={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset Kata Sandi"
        subtitle="Bantuan Akun KAVIO Academy"
      >
        <div className="space-y-4">
          <p className="text-[13px] text-[#475569] leading-relaxed">
            Untuk menjaga keamanan data siswa dan wali murid, pengaturan ulang kata sandi dilakukan
            secara terverifikasi melalui Admin KAVIO Academy Pandeglang.
          </p>
          <a
            href={`https://wa.me/${user.adminWhatsApp}?text=Halo%20Admin%20KAVIO%2C%20saya%20ingin%20reset%20kata%20sandi%20akun%20${user.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-[#10B981] hover:bg-emerald-600 text-white font-semibold text-[13.5px] py-3 rounded-xl flex items-center justify-center gap-2 transition whitespace-nowrap"
          >
            <WhatsAppIcon size={18} />
            Chat Admin via WhatsApp
          </a>
        </div>
      </BottomSheet>
    </motion.div>
  );
}
