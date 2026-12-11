import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeftIcon } from '../icons';
import { useApp } from '../../context/AppContext';

export default function SlideOverPanel({
  isOpen,
  onClose,
  title,
  subtitle,
  footer = null,
  children,
}) {
  const { lockScroll, unlockScroll } = useApp();

  useEffect(() => {
    if (!isOpen) return;
    lockScroll();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlockScroll();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, lockScroll, unlockScroll, onClose]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
            onClick={onClose}
            className="absolute inset-0 bg-black/55"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="relative w-full h-[100dvh] sm:max-w-[430px] bg-[var(--bg-app)] sm:border-x sm:border-[var(--border-hairline)] flex flex-col overflow-hidden z-10"
          >
            <header className="shrink-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 h-14 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Kembali"
                className="tactile-btn-ghost w-9 h-9 -ml-1.5 rounded-full text-[var(--text-primary)] shrink-0"
              >
                <ChevronLeftIcon size={20} />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)] truncate leading-5">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-[var(--text-secondary)] truncate leading-4">{subtitle}</p>
                )}
              </div>
            </header>

            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
              {children}
            </div>

            {footer && (
              <div className="shrink-0 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] p-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
