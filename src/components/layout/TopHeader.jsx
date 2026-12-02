import { useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';

export default function TopHeader({ title, rightAction = null, backTo = '/' }) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-20 bg-[#F8FAFC]/95 backdrop-blur-sm border-b border-slate-200/70 px-4 h-14 flex items-center justify-between">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Kembali"
          className="w-9 h-9 -ml-1.5 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 active:scale-95 transition"
        >
          <ChevronLeft size={22} />
        </button>
        <h1 className="text-[18px] font-bold text-[#0F172A] truncate">{title}</h1>
      </div>
      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
}
