import { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useLenis } from '../../hooks/useLenis';
import { usePullToRefresh } from '../../hooks/usePullToRefresh';
import { CheckIcon } from '../icons';
import BottomNav from './BottomNav';
import Toast from '../ui/Toast';

const PTR_RING_CIRCUMFERENCE = 2 * Math.PI * 8;

export default function AppShell({ children }) {
  const { isAuthenticated, isScrollLocked, refreshPortalData } = useApp();
  const scrollContainerRef = useRef(null);
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/admin');

  const lenisRef = useLenis(scrollContainerRef, isScrollLocked || isAdminRoute);
  const { pullDistance, status, isDragging, progress } = usePullToRefresh(scrollContainerRef, {
    enabled: Boolean(isAuthenticated && !isAdminRoute && !isScrollLocked),
    onRefresh: refreshPortalData,
  });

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

  const ptrActive = pullDistance > 0 || status === 'refreshing' || status === 'done';
  const ptrLabel =
    status === 'done'
      ? 'Data diperbarui'
      : status === 'refreshing'
      ? 'Menyegarkan data...'
      : status === 'ready'
      ? 'Lepaskan untuk menyegarkan'
      : 'Tarik untuk menyegarkan';

  return (
    <div className="min-h-[100dvh] w-full bg-[#F7F6F2] flex justify-center">
      <div className="relative w-full h-[100dvh] sm:max-w-[430px] bg-[#F7F6F2] sm:border-x sm:border-[#E5E1D8] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] sm:pt-0">
        <Toast />

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar"
        >
          <div className={isAuthenticated ? 'min-h-full pb-24' : 'min-h-full'}>
            {/* Custom Editorial Pull-to-Refresh Tray */}
            {isAuthenticated && (
              <div
                aria-live="polite"
                style={{
                  height: `${pullDistance}px`,
                  transition: isDragging
                    ? 'none'
                    : 'height 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`w-full overflow-hidden bg-[#EFECE6] flex items-center justify-center ${
                  ptrActive ? 'border-b border-[#E5E1D8]' : ''
                }`}
              >
                <div
                  style={{ opacity: Math.min(1, Math.max(0.25, progress)) }}
                  className="flex items-center gap-2 px-4 py-1"
                >
                  {status === 'done' ? (
                    <CheckIcon size={16} className="text-[#0F766E] shrink-0" />
                  ) : (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      className={`shrink-0 ${
                        status === 'refreshing' ? 'animate-spin' : '-rotate-90'
                      }`}
                      aria-hidden="true"
                    >
                      <circle
                        cx="10"
                        cy="10"
                        r="8"
                        fill="none"
                        stroke="rgba(15, 41, 74, 0.16)"
                        strokeWidth="2"
                      />
                      <circle
                        cx="10"
                        cy="10"
                        r="8"
                        fill="none"
                        stroke={status === 'ready' || status === 'refreshing' ? '#0F766E' : '#0F294A'}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeDasharray={PTR_RING_CIRCUMFERENCE}
                        strokeDashoffset={
                          status === 'refreshing'
                            ? PTR_RING_CIRCUMFERENCE * 0.28
                            : PTR_RING_CIRCUMFERENCE * (1 - progress)
                        }
                      />
                    </svg>
                  )}
                  <span
                    className={`text-[12px] font-semibold whitespace-nowrap ${
                      status === 'done'
                        ? 'text-[#0F766E]'
                        : status === 'ready'
                        ? 'text-[#0F294A]'
                        : 'text-[#4B5563]'
                    }`}
                  >
                    {ptrLabel}
                  </span>
                </div>
              </div>
            )}

            {children}
          </div>
        </div>

        {isAuthenticated && <BottomNav />}
      </div>
    </div>
  );
}
