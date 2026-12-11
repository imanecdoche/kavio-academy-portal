import { useState, useRef, useEffect } from 'react';
import { ChevronDownIcon, CheckIcon } from '../icons';

export default function CustomSelect({
  value,
  onChange,
  options = [],
  placeholder = 'Pilih...',
  className = '',
  compact = false,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`picker-pill w-full ${
          compact ? '!h-9 !px-3 text-[12px]' : '!h-10 !px-3.5 text-[13px]'
        }`}
      >
        <span className="truncate font-medium">{selected ? selected.label : placeholder}</span>
        <ChevronDownIcon
          size={16}
          className={`text-[var(--text-secondary)] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="tactile-panel absolute left-0 right-0 mt-1.5 z-40 min-w-[180px] py-1.5 max-h-60 overflow-y-auto no-scrollbar"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition-colors duration-100 cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-[var(--bg-thumb)] font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--ghost-hover)] hover:text-[var(--text-primary)] font-normal'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <CheckIcon size={16} className="text-[var(--accent)] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
