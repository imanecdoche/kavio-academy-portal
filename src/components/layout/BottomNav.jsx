import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, BookOpen, ClipboardCheck, Calendar, User } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Beranda', icon: Home },
  { to: '/modul', label: 'Modul', icon: BookOpen },
  { to: '/tugas', label: 'Tugas', icon: ClipboardCheck },
  { to: '/jadwal', label: 'Jadwal', icon: Calendar },
  { to: '/profil', label: 'Profil', icon: User },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navigasi utama"
      className="min-h-[68px] pb-[env(safe-area-inset-bottom)] shrink-0 w-full bg-white border-t border-slate-200 px-2 flex items-center justify-around z-30"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);

        return (
          <NavLink
            key={item.to}
            to={item.to}
            className="relative flex flex-col items-center justify-center flex-1 h-full py-1.5 select-none"
          >
            {isActive && (
              <motion.span
                layoutId="bottomNavIndicator"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute top-0 w-8 h-[3px] rounded-full bg-[#10B981]"
              />
            )}
            <Icon
              size={21}
              strokeWidth={isActive ? 2.3 : 1.9}
              className={`transition-colors duration-150 ${
                isActive ? 'text-[#10B981]' : 'text-[#94A3B8]'
              }`}
            />
            <span
              className={`mt-1 text-[11px] font-semibold whitespace-nowrap transition-colors duration-150 ${
                isActive ? 'text-[#10B981]' : 'text-[#64748B]'
              }`}
            >
              {item.label}
            </span>
          </NavLink>
        );
      })}
    </nav>
  );
}
