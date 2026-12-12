import { useRef, useLayoutEffect } from 'react';

function formatThousandsId(digits = '') {
  const clean = String(digits ?? '').replace(/\D/g, '');
  if (!clean) return '';
  const trimmed = clean.replace(/^0+(?=\d)/, '');
  return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function CurrencyInput({
  value,
  onChange,
  placeholder = '0',
  disabled = false,
  required = false,
  className = '',
  id,
  name,
  ariaLabel,
}) {
  const inputRef = useRef(null);
  const nextCursorRef = useRef(null);

  const formattedValue = formatThousandsId(value);

  useLayoutEffect(() => {
    if (nextCursorRef.current !== null && inputRef.current) {
      const pos = Math.min(nextCursorRef.current, inputRef.current.value.length);
      inputRef.current.setSelectionRange(pos, pos);
      nextCursorRef.current = null;
    }
  }, [formattedValue]);

  const handleChange = (e) => {
    const rawText = e.target.value;
    const caret = e.target.selectionStart ?? rawText.length;

    const digitsBeforeCaret = rawText.slice(0, caret).replace(/\D/g, '').length;
    const rawDigits = rawText.replace(/\D/g, '');
    const normalized = rawDigits ? rawDigits.replace(/^0+(?=\d)/, '') : '';
    const nextFormatted = formatThousandsId(normalized);

    // Map digit count before caret back to formatted string index
    if (digitsBeforeCaret === 0) {
      nextCursorRef.current = 0;
    } else {
      let seenDigits = 0;
      let targetIdx = nextFormatted.length;
      for (let i = 0; i < nextFormatted.length; i++) {
        if (/\d/.test(nextFormatted[i])) {
          seenDigits++;
          if (seenDigits === digitsBeforeCaret) {
            targetIdx = i + 1;
            break;
          }
        }
      }
      nextCursorRef.current = targetIdx;
    }

    onChange?.(normalized);
  };

  return (
    <input
      ref={inputRef}
      id={id}
      name={name}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label={ariaLabel}
      disabled={disabled}
      required={required}
      value={formattedValue}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
    />
  );
}
