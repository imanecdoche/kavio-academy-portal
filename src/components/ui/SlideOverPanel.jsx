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
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full h-[100dvh] sm:max-w-[430px] bg-[#F7F6F2] sm:border-x sm:border-[#E5E1D8] flex flex-col overflow-hidden z-10"
          >
            <header className="shrink-0 bg-white border-b border-[#E5E1D8] px-4 h-14 flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                aria-label="Kembali"
                className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] active:scale-95 transition-transform duration-150 shrink-0 cursor-pointer"
              >
                <ChevronLeftIcon size={20} />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-bold text-[#111827] truncate leading-5">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-[#4B5563] truncate leading-4">{subtitle}</p>
                )}
              </div>
            </header>

            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
              {children}
            </div>

            {footer && (
              <div className="shrink-0 bg-white border-t border-[#E5E1D8] p-4">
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
