import { useState } from 'react';
import { motion } from 'framer-motion';
import { Blocks, Play, Pause, FileDown, CheckCircle2, Sparkles } from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import { useApp } from '../../context/AppContext';

const tabs = [
  { id: 'interaktif', label: 'Ringkasan Interaktif' },
  { id: 'video', label: 'Video' },
  { id: 'pdf', label: 'Unduh PDF' },
];

export default function ModuleDetailModal({ isOpen, onClose, module }) {
  const { completeModuleProgress, showToast } = useApp();
  const [activeTab, setActiveTab] = useState('interaktif');
  const [selectedBlocks, setSelectedBlocks] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);

  if (!module) return null;

  const toggleBlock = (idx) => {
    setSelectedBlocks((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleFinishPractice = () => {
    completeModuleProgress(module.id);
    setSelectedBlocks([]);
    onClose();
  };

  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      title={module.title}
      subtitle={`${module.category} • ${module.duration}`}
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex-1 py-2 px-2 rounded-lg text-[12px] font-semibold transition whitespace-nowrap ${
                  active ? 'text-white' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="moduleTabPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-[#0F294A] rounded-lg"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'interaktif' && (
          <div className="space-y-4">
            <p className="text-[13px] text-[#475569] leading-relaxed">{module.summary}</p>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[12px] font-bold text-[#0F294A]">
                  <Blocks size={15} className="text-[#2563EB]" />
                  Simulasi Susun Balok Logika
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">
                  Tap balok berurutan
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {module.blocks.map((block, idx) => {
                  const picked = selectedBlocks.includes(idx);
                  return (
                    <button
                      key={block.label}
                      type="button"
                      onClick={() => toggleBlock(idx)}
                      className={`p-3 rounded-xl border text-left transition flex items-center justify-between ${
                        picked
                          ? `${block.color} ring-2 ring-[#0F294A]/20`
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wide opacity-80">
                          {block.label}
                        </p>
                        <p className="text-[14px] font-semibold mt-0.5">{block.example}</p>
                      </div>
                      {picked && <CheckCircle2 size={18} className="text-[#10B981] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedBlocks.length > 0 && (
                <div className="p-3 rounded-xl bg-[#0F294A] text-white text-[13px] font-medium flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-300 shrink-0" />
                  <span>
                    Kalimat:{' '}
                    <strong className="font-bold">
                      {selectedBlocks.map((i) => module.blocks[i].example).join(' ')}
                    </strong>
                  </span>
                </div>
              )}
            </div>

            {module.progress < 100 && (
              <button
                type="button"
                onClick={handleFinishPractice}
                className="w-full bg-[#10B981] hover:bg-emerald-600 text-white font-semibold text-[14px] py-3 rounded-xl transition whitespace-nowrap"
              >
                Tandai Selesai (100%)
              </button>
            )}
          </div>
        )}

        {activeTab === 'video' && (
          <div className="space-y-3">
            <div className="relative rounded-2xl bg-[#0F294A] text-white p-5 overflow-hidden flex flex-col items-center justify-center min-h-[170px] text-center">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-14 h-14 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm flex items-center justify-center mb-3 transition active:scale-95"
                aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
              >
                {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-0.5" />}
              </button>
              <p className="text-[14px] font-semibold">{module.videoTitle}</p>
              <p className="text-[12px] text-slate-300 mt-1">
                {isPlaying ? 'Sedang diputar • Kualitas HD' : 'Ketuk tombol putar untuk menonton'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'pdf' && (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-bold text-[#0F172A] truncate">{module.pdfName}</p>
                <p className="text-[12px] text-[#475569] mt-0.5">
                  Ringkasan Materi & Lembar Latihan • 2.4 MB
                </p>
              </div>
              <button
                type="button"
                onClick={() => showToast(`Mengunduh ${module.pdfName}...`, 'success')}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-[#0F294A] text-white text-[12px] font-semibold flex items-center gap-1.5 hover:bg-[#0F172A] transition whitespace-nowrap"
              >
                <FileDown size={15} />
                Unduh
              </button>
            </div>
          </div>
        )}
      </div>
    </SlideOverPanel>
  );
}
