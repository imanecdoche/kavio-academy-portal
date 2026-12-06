import { NavLink, useLocation } from 'react-router-dom';
import {
  HomeIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  CalendarIcon,
  UserIcon,
} from '../icons';

const navItems = [
  { to: '/', label: 'Beranda', icon: HomeIcon },
  { to: '/modul', label: 'Modul', icon: BookOpenIcon },
  { to: '/tugas', label: 'Tugas', icon: ClipboardCheckIcon },
  { to: '/jadwal', label: 'Jadwal', icon: CalendarIcon },
  { to: '/profil', label: 'Profil', icon: UserIcon },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Navigasi utama"
      className="min-h-16 pb-[env(safe-area-inset-bottom)] shrink-0 w-full bg-white border-t border-[#E5E1D8] px-2 flex items-center justify-around z-30"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);

        return (
          <NavLink
            key={item.to}
            to={item.to}
            aria-current={isActive ? 'page' : undefined}
            className="relative flex flex-col items-center justify-center flex-1 h-full py-2 select-none transition-colors duration-150"
          >
            {isActive && (
              <span className="absolute top-0 w-8 h-0.5 bg-[#0F294A]" />
            )}
            <Icon
              size={20}
              active={isActive}
              className={isActive ? 'text-[#0F294A]' : 'text-[#6B7280]'}
            />
            <span
              className={`mt-1 text-[11px] font-semibold whitespace-nowrap ${
                isActive ? 'text-[#0F294A]' : 'text-[#6B7280]'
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
