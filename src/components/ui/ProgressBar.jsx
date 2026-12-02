import { motion } from 'framer-motion';

export default function ProgressBar({ value = 0, barClassName = 'bg-[#10B981]', trackClassName = 'bg-slate-200', heightClass = 'h-2' }) {
  const clamped = Math.max(0, Math.min(100, value));

  return (
    <div className={`w-full rounded-full overflow-hidden ${trackClassName} ${heightClass}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.7, ease: 'easeOut' }}
        className={`h-full rounded-full ${barClassName}`}
      />
    </div>
  );
}
