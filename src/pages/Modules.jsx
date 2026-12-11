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
            className="tactile-btn-ghost w-9 h-9 -mr-1.5 rounded-full text-[var(--text-primary)]"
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
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul modul atau topik..."
              className="tactile-input h-11 pl-10 pr-4 text-[13.5px]"
            />
          </div>
        )}

        {/* Segmented Filter Category Tabs */}
        <div className="overflow-x-auto no-scrollbar py-0.5">
          <div role="tablist" aria-label="Filter modul" className="segmented-track w-max min-w-full">
            {filterCategories.map((cat) => {
              const active = activeFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(cat)}
                  className="segmented-item whitespace-nowrap shrink-0"
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Level Progress Summary */}
        <section className="tactile-card p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                Metode Logika Balok
              </p>
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)] mt-0.5 leading-5">
                {user.level}: {user.levelTitle}
              </h2>
            </div>
            <span className="text-[18px] font-semibold font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
              {levelProgress}%
            </span>
          </div>
          <ProgressBar value={levelProgress} />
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
                className={`tactile-card w-full text-left p-4 flex items-center gap-3 transition-colors ${
                  isLocked
                    ? 'opacity-60 cursor-not-allowed'
                    : 'hover:bg-[var(--bg-surface-elevated)] active:translate-y-[0.5px] cursor-pointer'
                }`}
              >
                <span className="shrink-0">
                  {isLocked ? (
                    <LockIcon size={20} className="text-[var(--text-muted)]" />
                  ) : (
                    <BookOpenIcon
                      size={20}
                      active={isDone}
                      className={isDone ? 'text-[var(--status-success)]' : 'text-[var(--accent)]'}
                    />
                  )}
                </span>

                <div className="flex-1 min-w-0">
                  <h3 className="text-[14px] font-semibold text-[var(--text-primary)] leading-5 truncate">
                    {mod.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 text-[12px]">
                    <span
                      className={`font-medium whitespace-nowrap ${
                        isDone
                          ? 'text-[var(--status-success)]'
                          : mod.status === 'berlangsung'
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {isDone ? 'Selesai' : mod.status === 'berlangsung' ? 'Berlangsung' : 'Terkunci'}
                    </span>
                    <span className="text-[var(--text-muted)]">•</span>
                    <span className="text-[var(--text-secondary)] truncate">{mod.formats.join(' • ')}</span>
                  </div>
                </div>

                {!isLocked && (
                  <ChevronRightIcon size={16} className="text-[var(--text-muted)] shrink-0" />
                )}
              </button>
            );
          })}

          {filteredModules.length === 0 && (
            <div className="tactile-card text-center py-10 px-4 text-[13px] text-[var(--text-secondary)]">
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
