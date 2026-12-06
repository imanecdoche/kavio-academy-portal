import { useNavigate } from 'react-router-dom';
import { ChevronLeftIcon } from '../icons';

export default function TopHeader({ title, rightAction = null, backTo = '/' }) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 bg-[#F7F6F2] border-b border-[#E5E1D8] px-4 h-14 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Kembali"
          className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] active:scale-95 transition-transform duration-150 cursor-pointer shrink-0"
        >
          <ChevronLeftIcon size={20} />
        </button>
        <h1 className="text-[18px] font-bold tracking-[-0.015em] text-[#111827] truncate">
          {title}
        </h1>
      </div>
      {rightAction && <div className="shrink-0 flex items-center gap-1">{rightAction}</div>}
    </header>
  );
}
