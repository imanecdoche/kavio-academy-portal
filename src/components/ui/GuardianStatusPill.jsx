import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, User } from 'lucide-react';

export default function GuardianStatusPill({ text }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [textWidth, setTextWidth] = useState(0);
  const textRef = useRef(null);
  const timerRef = useRef(null);

  const scheduleCollapse = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setIsExpanded(false);
    }, 3200);
  };

  useEffect(() => {
    if (textRef.current) {
      setTextWidth(textRef.current.scrollWidth);
    }
  }, [text]);

  useEffect(() => {
    const enterTimer = setTimeout(() => {
      if (textRef.current) {
        setTextWidth(textRef.current.scrollWidth);
      }
      setIsExpanded(true);
      scheduleCollapse();
    }, 180);

    return () => {
      clearTimeout(enterTimer);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleTap = () => {
    if (isExpanded) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setIsExpanded(false);
    } else {
      if (textRef.current) {
        setTextWidth(textRef.current.scrollWidth);
      }
      setIsExpanded(true);
      scheduleCollapse();
    }
  };

  return (
    <button
      type="button"
      onClick={handleTap}
      aria-label={text}
      title={text}
      className="h-7 rounded-full bg-[#10B981] text-white inline-flex items-center overflow-hidden cursor-pointer select-none shadow-xs active:scale-95 transition-transform"
    >
      <span className="w-7 h-7 flex items-center justify-center shrink-0 relative">
        <AnimatePresence mode="wait" initial={false}>
          {isExpanded ? (
            <motion.span
              key="check-icon"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-center"
            >
              <Check size={14} strokeWidth={2.8} className="text-white" />
            </motion.span>
          ) : (
            <motion.span
              key="user-icon"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="flex items-center justify-center"
            >
              <User size={14} strokeWidth={2.5} className="text-white" />
            </motion.span>
          )}
        </AnimatePresence>
      </span>

      <motion.div
        initial={false}
        animate={{
          width: isExpanded ? textWidth : 0,
          opacity: isExpanded ? 1 : 0,
        }}
        transition={{
          width: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
          opacity: { duration: 0.24, ease: 'easeOut' },
        }}
        className="overflow-hidden flex items-center"
      >
        <span
          ref={textRef}
          className="pr-3 text-[11px] font-semibold text-white whitespace-nowrap leading-none"
        >
          {text}
        </span>
      </motion.div>
    </button>
  );
}
