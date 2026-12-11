import { Monitor, Sun, Moon } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const THEME_OPTIONS = [
  { id: 'system', label: 'Ikuti Sistem', shortLabel: 'System', Icon: Monitor },
  { id: 'light', label: 'Mode Terang', shortLabel: 'Light', Icon: Sun },
  { id: 'dark', label: 'Mode Gelap', shortLabel: 'Dark', Icon: Moon },
];

export default function ThemeSelector({ showLabels = false, className = '' }) {
  const { theme, setTheme } = useApp();

  return (
    <div
      role="radiogroup"
      aria-label="Pilih tema tampilan"
      className={`segmented-track ${className}`.trim()}
    >
      {THEME_OPTIONS.map(({ id, label, shortLabel, Icon }) => {
        const selected = theme === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-selected={selected}
            aria-label={label}
            title={label}
            onClick={() => setTheme(id)}
            className={`segmented-item ${showLabels ? 'px-2.5 text-[12px]' : 'segmented-item--icon'}`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            {showLabels ? <span>{shortLabel}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
