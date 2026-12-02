import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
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
    return () => unlockScroll();
  }, [isOpen, lockScroll, unlockScroll]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center sm:p-3">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
          />

          {/* Fullscreen Slide-Over Panel inside mobile app shell */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative w-full h-[100dvh] sm:h-[calc(100dvh-24px)] sm:max-h-[880px] sm:max-w-[430px] bg-[#F8FAFC] sm:rounded-[28px] shadow-2xl sm:border sm:border-slate-200/80 flex flex-col overflow-hidden z-10"
          >
            {/* Header */}
            <header className="shrink-0 bg-white border-b border-slate-200/80 px-4 h-14 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                aria-label="Kembali"
                className="w-9 h-9 -ml-1.5 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-100 active:scale-95 transition shrink-0"
              >
                <ChevronLeft size={22} />
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[16px] font-bold text-[#0F172A] truncate leading-tight">
                  {title}
                </h2>
                {subtitle && (
                  <p className="text-[11.5px] text-[#475569] truncate">{subtitle}</p>
                )}
              </div>
            </header>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y no-scrollbar p-5">
              {children}
            </div>

            {/* Optional Sticky Footer */}
            {footer && (
              <div className="shrink-0 bg-white border-t border-slate-200/80 px-5 py-3.5">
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
