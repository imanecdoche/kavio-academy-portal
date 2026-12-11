import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon } from '../icons';

export default function TopHeader({ title, rightAction = null, backTo = '/' }) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 bg-[var(--bg-app)] border-b border-[var(--border-hairline)] px-4 h-14 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Kembali"
          className="tactile-btn-ghost w-9 h-9 -ml-1.5 rounded-full text-[var(--text-primary)] shrink-0"
        >
          <ChevronLeftIcon size={20} />
        </button>
        <h1 className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--text-primary)] truncate">
          {title}
        </h1>
      </div>
      {rightAction && <div className="shrink-0 flex items-center gap-1">{rightAction}</div>}
    </header>
  );
}
