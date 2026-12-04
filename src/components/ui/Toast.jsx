import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toast, dismissToast } = useApp();

  return (
    <div className="pointer-events-none fixed top-3 inset-x-3 mx-auto max-w-md z-[60] flex justify-center">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            className="pointer-events-auto w-full bg-[#0F172A] text-white px-3.5 py-3 rounded-2xl shadow-lg border border-white/10 flex items-center gap-2.5"
          >
            {toast.type === 'info' ? (
              <Info size={18} className="text-blue-400 shrink-0" />
            ) : (
              <CheckCircle2 size={18} className="text-[#10B981] shrink-0" />
            )}
            <p className="text-[13px] font-medium leading-snug flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-white p-0.5 shrink-0"
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
