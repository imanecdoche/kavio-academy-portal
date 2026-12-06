import { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLenis } from '../../hooks/useLenis';
import BottomNav from './BottomNav';
import Toast from '../ui/Toast';

export default function AppShell({ children }) {
  const { isAuthenticated, isScrollLocked } = useApp();
  const scrollContainerRef = useRef(null);
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  const lenisRef = useLenis(scrollContainerRef, isScrollLocked || isAdminRoute);

  useEffect(() => {
    if (isAdminRoute) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [pathname, lenisRef, isAdminRoute]);

  if (isAdminRoute) {
    return (
      <div className="min-h-screen w-full bg-[#F7F6F2] text-[#111827]">
        <Toast />
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-[#F7F6F2] flex justify-center">
      <div className="relative w-full h-[100dvh] sm:max-w-[430px] bg-[#F7F6F2] sm:border-x sm:border-[#E5E1D8] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] sm:pt-0">
        <Toast />

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar"
        >
          <div className={isAuthenticated ? 'min-h-full pb-24' : 'min-h-full'}>
            {children}
          </div>
        </div>

        {isAuthenticated && <BottomNav />}
      </div>
    </div>
  );
}
