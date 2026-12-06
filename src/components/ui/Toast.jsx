import { AnimatePresence, motion } from 'framer-motion';
import { CheckIcon, XIcon } from '../icons';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toast, dismissToast } = useApp();

  return (
    <div className="pointer-events-none fixed top-4 inset-x-4 mx-auto max-w-md z-[60] flex justify-center">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto w-full bg-[#0F294A] text-white px-4 py-3 rounded-xl flex items-center gap-3 border border-[#1E3A5F]"
          >
            <span className="shrink-0 text-white">
              <CheckIcon size={16} />
            </span>
            <p className="text-[13px] font-medium leading-5 flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Tutup notifikasi"
              className="w-8 h-8 -mr-1 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <XIcon size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
