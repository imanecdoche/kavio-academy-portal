import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { XIcon } from '../icons';
import { useApp } from '../../context/AppContext';

export default function BottomSheet({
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
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center md:p-6">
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
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="tactile-panel relative w-full max-h-[85dvh] md:max-h-[620px] md:w-[440px] !rounded-t-2xl !rounded-b-none md:!rounded-2xl flex flex-col overflow-hidden z-10"
          >
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold text-[var(--text-primary)] leading-6 truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-[var(--text-secondary)] leading-4 mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="tactile-btn-secondary w-9 h-9 -mr-1.5 shrink-0"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto no-scrollbar flex-1">{children}</div>

            {footer && (
              <div className="sticky bottom-0 inset-x-0 z-10 bg-[var(--bg-surface-elevated)] border-t border-[var(--border-hairline)] p-4 shrink-0">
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
