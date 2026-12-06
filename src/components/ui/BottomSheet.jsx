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
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.9 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-h-[85dvh] md:max-h-[620px] md:w-[440px] bg-white rounded-t-2xl md:rounded-2xl border-t md:border border-[#E5E1D8] flex flex-col overflow-hidden z-10"
          >
            <div className="px-6 py-4 border-b border-[#E5E1D8] flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h2 className="text-[16px] font-bold text-[#111827] leading-6 truncate">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[12px] text-[#4B5563] leading-4 mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="w-10 h-10 -mr-2 rounded-xl bg-[#EFECE6] hover:bg-[#E5E1D8] flex items-center justify-center text-[#111827] shrink-0 transition-colors duration-150 cursor-pointer"
              >
                <XIcon size={16} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto no-scrollbar flex-1">{children}</div>

            {footer && (
              <div className="sticky bottom-0 inset-x-0 z-10 bg-white border-t border-[#E5E1D8] p-4 shrink-0">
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
