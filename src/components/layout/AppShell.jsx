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
      <div className="min-h-screen w-full bg-[var(--bg-app)] text-[var(--text-primary)]">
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
    <div className="min-h-[100dvh] w-full bg-[var(--bg-app)] flex justify-center">
      <div className="relative w-full h-[100dvh] sm:max-w-[430px] bg-[var(--bg-app)] sm:border-x sm:border-[var(--border-hairline)] flex flex-col overflow-hidden pt-[env(safe-area-inset-top)] sm:pt-0">
        <Toast />

        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain no-scrollbar"
        >
          <div className={isAuthenticated ? 'min-h-full pb-24' : 'min-h-full'}>
            {/* Custom Pull-to-Refresh Tray */}
            {isAuthenticated && (
              <div
                aria-live="polite"
                style={{
                  height: `${pullDistance}px`,
                  transition: isDragging
                    ? 'none'
                    : 'height 180ms cubic-bezier(0.2, 0, 0, 1)',
                }}
                className={`w-full overflow-hidden bg-[var(--bg-track)] flex items-center justify-center ${
                  ptrActive ? 'border-b border-[var(--border-hairline)] shadow-[var(--shadow-recessed)]' : ''
                }`}
              >
                <div
                  style={{ opacity: Math.min(1, Math.max(0.25, progress)) }}
                  className="flex items-center gap-2 px-4 py-1"
                >
                  {status === 'done' ? (
                    <CheckIcon size={16} className="text-[var(--status-success)] shrink-0" />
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
                        stroke="var(--border-elevated)"
                        strokeWidth="2"
                      />
                      <circle
                        cx="10"
                        cy="10"
                        r="8"
                        fill="none"
                        stroke={status === 'ready' || status === 'refreshing' ? 'var(--accent)' : 'var(--text-secondary)'}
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
                    className={`text-[12px] font-medium whitespace-nowrap ${
                      status === 'done'
                        ? 'text-[var(--status-success)]'
                        : status === 'ready'
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--text-secondary)]'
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
