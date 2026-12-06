import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import TopHeader from '../components/layout/TopHeader';
import ProgressBar from '../components/ui/ProgressBar';
import ModuleDetailModal from '../components/modals/ModuleDetailModal';
import { useApp } from '../context/AppContext';
import {
  BookOpenIcon,
  LockIcon,
  SearchIcon,
  XIcon,
  ChevronRightIcon,
} from '../components/icons';

const filterCategories = ['Semua', 'Logika Dasar', 'Tenses', 'PDF & Video'];

export default function Modules() {
  const { modules, user, showToast } = useApp();
  const [searchParams] = useSearchParams();

  const [activeFilter, setActiveFilter] = useState('Semua');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedModule, setSelectedModule] = useState(null);

  useEffect(() => {
    const param = searchParams.get('filter');
    if (param === 'video' || param === 'pdf') {
      setActiveFilter('PDF & Video');
    } else if (param === 'latihan' || param === 'interaktif') {
      setActiveFilter('Tenses');
    }
  }, [searchParams]);

  const mod3 = modules.find((m) => m.id === 'mod-3');
  const levelProgress = mod3
    ? mod3.progress
    : Math.round(
        (modules.filter((m) => m.status === 'selesai').length / Math.max(1, modules.length)) * 100
      );

  const filteredModules = useMemo(() => {
    return modules.filter((m) => {
      const matchesQuery = m.title.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesQuery) return false;

      if (activeFilter === 'Semua') return true;
      if (activeFilter === 'PDF & Video') {
        return m.formats.includes('PDF') || m.formats.includes('Video');
      }
      return m.category === activeFilter;
    });
  }, [modules, activeFilter, searchQuery]);

  const handleCardClick = (mod) => {
    if (mod.status === 'terkunci') {
      showToast('Selesaikan modul sebelumnya untuk membuka materi ini.', 'info');
      return;
    }
    setSelectedModule(mod);
  };

  return (
    <div>
      <TopHeader
        title="Modul Belajar"
        rightAction={
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            aria-label="Cari modul"
            className="w-10 h-10 -mr-2 rounded-xl flex items-center justify-center text-[#111827] hover:bg-[#EFECE6] transition-colors cursor-pointer"
          >
            {showSearch ? <XIcon size={18} /> : <SearchIcon size={18} />}
          </button>
        }
      />

      <div className="px-4 pt-4 pb-6 space-y-4">
        {showSearch && (
          <div className="relative">
            <SearchIcon
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul modul atau topik..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-[#E5E1D8] text-[13.5px] text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        )}

        {/* Filter Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {filterCategories.map((cat) => {
            const active = activeFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-[#EFECE6] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Clean Editorial Level Progress Summary */}
        <section className="rounded-2xl bg-white border border-[#E5E1D8] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">
                Metode Logika Balok
              </p>
              <h2 className="text-[16px] font-bold text-[#111827] mt-0.5 leading-5">
                {user.level}: {user.levelTitle}
              </h2>
            </div>
            <span className="text-[18px] font-bold text-[#0F294A] tabular-nums whitespace-nowrap">
              {levelProgress}%
            </span>
          </div>
          <ProgressBar value={levelProgress} barClassName="bg-[#0F294A]" />
        </section>

        {/* Modules List */}
        <div className="space-y-2">
          {filteredModules.map((mod) => {
            const isLocked = mod.status === 'terkunci';
            const isDone = mod.status === 'selesai';

            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleCardClick(mod)}
                className={`w-full text-left rounded-2xl bg-white border border-[#E5E1D8] p-4 flex items-center gap-3 transition-colors ${
                  isLocked
                    ? 'opacity-65 cursor-not-allowed'
                    : 'hover:bg-[#FCFBF8] active:scale-[0.99] cursor-pointer'
                }`}
              >
                <span className="shrink-0 text-[#0F294A]">
                  {isLocked ? (
                    <LockIcon size={20} className="text-[#6B7280]" />
                  ) : (
                    <BookOpenIcon
                      size={20}
                      active={isDone}
                      className={isDone ? 'text-[#0F766E]' : 'text-[#0F294A]'}
                    />
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  <h3 className="text-[14px] font-bold text-[#111827] leading-5 truncate">
                    {mod.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 text-[12px]">
                    <span
                      className={`font-semibold whitespace-nowrap ${
                        isDone
                          ? 'text-[#0F766E]'
                          : mod.status === 'berlangsung'
                          ? 'text-[#1D4ED8]'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      {isDone ? 'Selesai' : mod.status === 'berlangsung' ? 'Berlangsung' : 'Terkunci'}
                    </span>
                    <span className="text-[#9CA3AF]">•</span>
                    <span className="text-[#4B5563] truncate">{mod.formats.join(' • ')}</span>
                  </div>
                </div>

                {!isLocked && (
                  <ChevronRightIcon size={16} className="text-[#6B7280] shrink-0" />
                )}
              </button>
            );
          })}

          {filteredModules.length === 0 && (
            <div className="rounded-2xl bg-white border border-[#E5E1D8] text-center py-10 px-4 text-[13px] text-[#4B5563]">
              Tidak ada modul yang sesuai dengan pencarian Anda.
            </div>
          )}
        </div>
      </div>

      <ModuleDetailModal
        isOpen={Boolean(selectedModule)}
        onClose={() => setSelectedModule(null)}
        module={selectedModule}
      />
    </div>
  );
}
