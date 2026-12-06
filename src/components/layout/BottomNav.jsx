import { NavLink, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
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
  const { tasks } = useApp();

  const pendingTaskCount = (tasks || []).filter((t) => t.status === 'belum_dikirim').length;

  return (
    <nav
      aria-label="Navigasi utama"
      className="min-h-16 pb-[env(safe-area-inset-bottom)] shrink-0 w-full bg-white border-t border-[#E5E1D8] px-2 flex items-center justify-around z-30"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
        const showTaskBadge = item.to === '/tugas' && pendingTaskCount > 0;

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
            <span className="relative inline-flex items-center justify-center">
              <Icon
                size={20}
                active={isActive}
                className={isActive ? 'text-[#0F294A]' : 'text-[#6B7280]'}
              />
              {showTaskBadge && (
                <span
                  aria-label={`${pendingTaskCount} tugas belum dikirim`}
                  className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#B91C1C] text-white text-[9.5px] font-bold leading-none flex items-center justify-center ring-2 ring-white tabular-nums"
                >
                  {pendingTaskCount > 9 ? '9+' : pendingTaskCount}
                </span>
              )}
            </span>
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
