import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  CheckCircle2,
  Lock,
  Clock,
  X,
} from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import ProgressBar from '../components/ui/ProgressBar';
import LogicBlocksIllustration from '../components/ui/LogicBlocksIllustration';
import { Book3DIcon, Lock3DIcon } from '../components/ui/Module3DIcons';
import ModuleDetailModal from '../components/modals/ModuleDetailModal';
import { useApp } from '../context/AppContext';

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
      showToast('Selesaikan Modul 3 hingga 100% untuk membuka Modul 4.', 'info');
      return;
    }
    setSelectedModule(mod);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <TopHeader
        title="Modul Belajar"
        rightAction={
          <button
            type="button"
            onClick={() => setShowSearch((s) => !s)}
            aria-label="Cari modul"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 transition"
          >
            {showSearch ? <X size={19} /> : <Search size={19} />}
          </button>
        }
      />

      <div className="px-4 pt-3 pb-6">
        {/* Interactive Search Bar (Zero-jump fixed-height collapse) */}
        <motion.div
          initial={false}
          animate={{
            height: showSearch ? 54 : 0,
            opacity: showSearch ? 1 : 0,
          }}
          transition={{
            height: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.2, ease: 'easeOut' },
          }}
          className="overflow-hidden"
        >
          <div className="relative pb-3">
            <Search
              size={16}
              className="absolute left-3.5 top-[21px] -translate-y-1/2 text-[#94A3B8]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul modul atau topik..."
              className="w-full h-[42px] pl-9 pr-3.5 rounded-xl border border-slate-200 bg-white text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F294A]"
            />
          </div>
        </motion.div>

        <div className="space-y-4">
        {/* Filter Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {filterCategories.map((cat) => {
            const active = activeFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveFilter(cat)}
                className={`relative px-3.5 py-2 rounded-full text-[12px] font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white'
                    : 'bg-white border border-slate-200 text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="moduleFilterPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-[#0F294A] rounded-full"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Level Banner Card */}
        <section className="rounded-3xl bg-[#0F294A] text-white p-5 flex items-center justify-between gap-3 shadow-md">
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-semibold text-emerald-300 uppercase tracking-wider">
              Metode Logika Balok
            </span>
            <h2 className="text-[18px] font-bold mt-0.5 leading-snug">
              {user.level}: {user.levelTitle}
            </h2>
            <p className="text-[12px] text-slate-300 mt-1">{levelProgress}% Selesai</p>
            <div className="mt-2.5">
              <ProgressBar
                value={levelProgress}
                trackClassName="bg-white/15"
                barClassName="bg-[#10B981]"
              />
            </div>
          </div>
          <LogicBlocksIllustration className="w-15 h-15 shrink-0" />
        </section>

        {/* Module Cards List */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="space-y-3"
        >
          {filteredModules.map((mod) => {
            const isLocked = mod.status === 'terkunci';
            const isDone = mod.status === 'selesai';

            return (
              <motion.button
                key={mod.id}
                type="button"
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                whileTap={isLocked ? undefined : { scale: 0.985 }}
                onClick={() => handleCardClick(mod)}
                className={`w-full text-left rounded-2xl bg-white border border-slate-200/90 p-4 flex items-start gap-3.5 shadow-xs transition ${
                  isLocked ? 'opacity-75 cursor-not-allowed' : 'hover:border-slate-300'
                }`}
              >
                {isLocked ? (
                  <Lock3DIcon className="w-11 h-11 shrink-0" />
                ) : (
                  <Book3DIcon
                    variant={isDone ? 'emerald' : 'blue'}
                    className="w-11 h-11 shrink-0"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[14px] font-bold text-[#0F172A] leading-snug">
                      {mod.title}
                    </h3>
                  </div>

                  <div className="mt-2 flex items-center flex-wrap gap-1.5">
                    {isDone && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
                        <CheckCircle2 size={12} />
                        Selesai
                      </span>
                    )}
                    {mod.status === 'berlangsung' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-semibold whitespace-nowrap">
                        <Clock size={12} />
                        Selanjutnya
                      </span>
                    )}
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[#64748B] text-[11px] font-semibold whitespace-nowrap">
                        <Lock size={11} />
                        Terkunci
                      </span>
                    )}

                    <span className="text-[11px] font-medium text-[#64748B]">
                      {mod.formats.join(' • ')}
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}

          {filteredModules.length === 0 && (
            <div className="text-center py-10 text-[13px] text-[#64748B]">
              Tidak ada modul yang sesuai dengan pencarian Anda.
            </div>
          )}
        </motion.div>
        </div>
      </div>

      <ModuleDetailModal
        isOpen={Boolean(selectedModule)}
        onClose={() => setSelectedModule(null)}
        module={selectedModule}
      />
    </motion.div>
  );
}
