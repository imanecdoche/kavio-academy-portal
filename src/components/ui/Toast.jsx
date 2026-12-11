import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle } from 'lucide-react';
import { CheckIcon, XIcon } from '../icons';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toast, dismissToast } = useApp();

  const isError = toast?.type === 'error';
  const isWarning = toast?.type === 'warning';

  return (
    <div className="pointer-events-none fixed top-4 inset-x-4 mx-auto max-w-md z-[60] flex justify-center">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
            className="tactile-panel pointer-events-auto w-full px-4 py-3 flex items-center gap-3"
          >
            <span
              className={`shrink-0 ${
                isError
                  ? 'text-[var(--status-danger)]'
                  : isWarning
                  ? 'text-[var(--status-warning)]'
                  : 'text-[var(--accent)]'
              }`}
            >
              {isError || isWarning ? <AlertTriangle size={16} /> : <CheckIcon size={16} />}
            </span>
            <p className="text-[13px] font-medium leading-5 flex-1 text-[var(--text-primary)]">
              {toast.message}
            </p>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Tutup notifikasi"
              className="tactile-btn-ghost w-8 h-8 -mr-1 rounded-full shrink-0"
            >
              <XIcon size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
