import { useState } from 'react';
import { Play, Pause, FileDown } from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import { BookOpenIcon, CheckIcon } from '../icons';
import { useApp } from '../../context/AppContext';

const tabs = [
  { id: 'interaktif', label: 'Ringkasan' },
  { id: 'video', label: 'Video' },
  { id: 'pdf', label: 'Dokumen PDF' },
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

  const stickyFooter =
    activeTab === 'interaktif' && module.progress < 100 ? (
      <button
        type="button"
        onClick={handleFinishPractice}
        className="w-full h-11 bg-[#0F766E] hover:bg-[#0D655E] text-white font-semibold text-[14px] rounded-xl transition cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
      >
        <CheckIcon size={16} />
        <span>Tandai Selesai (100%)</span>
      </button>
    ) : null;

  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      title={module.title}
      subtitle={`${module.category} • ${module.duration}`}
      footer={stickyFooter}
    >
      <div className="space-y-4">
        {/* Segmented Control */}
        <div className="grid grid-cols-3 bg-[#EFECE6] p-1 rounded-xl gap-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 px-2 rounded-lg text-[12px] font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'interaktif' && (
          <div className="space-y-4">
            <div className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
                Ringkasan Materi
              </p>
              <p className="text-[13px] text-[#4B5563] leading-relaxed">{module.summary}</p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E1D8]">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-[#111827]">
                  <BookOpenIcon size={16} className="text-[#0F294A]" />
                  <span>Susun Balok Logika</span>
                </span>
                <span className="text-[11px] font-medium text-[#6B7280] whitespace-nowrap">
                  Tap berurutan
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
                      className={`p-3 rounded-xl border text-left transition flex items-center justify-between cursor-pointer ${
                        picked
                          ? 'bg-[#0F294A] border-[#0F294A] text-white'
                          : 'bg-[#F7F6F2] border-[#E5E1D8] text-[#111827] hover:bg-[#EFECE6]'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                            picked ? 'text-white/75' : 'text-[#6B7280]'
                          }`}
                        >
                          {block.label}
                        </p>
                        <p className="text-[14px] font-semibold mt-0.5">{block.example}</p>
                      </div>
                      {picked && <CheckIcon size={16} className="text-white shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedBlocks.length > 0 && (
                <div className="p-3 rounded-xl bg-[#EFECE6] border border-[#E5E1D8] text-[13px] text-[#111827]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] block mb-0.5">
                    Kalimat Terbentuk
                  </span>
                  <strong className="font-semibold text-[#0F294A]">
                    {selectedBlocks.map((i) => module.blocks[i].example).join(' ')}
                  </strong>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'video' && (
          <div className="bg-[#0F294A] text-white rounded-2xl p-6 flex flex-col items-center justify-center min-h-[200px] text-center">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="w-12 h-12 rounded-full bg-white text-[#0F294A] hover:bg-[#EFECE6] flex items-center justify-center mb-3 transition cursor-pointer"
              aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
            >
              {isPlaying ? <Pause size={20} strokeWidth={1.75} /> : <Play size={20} strokeWidth={1.75} className="ml-0.5" />}
            </button>
            <p className="text-[14px] font-semibold">{module.videoTitle}</p>
            <p className="text-[12px] text-white/75 mt-1">
              {isPlaying ? 'Sedang diputar • Kualitas HD' : 'Ketuk tombol putar untuk menonton'}
            </p>
          </div>
        )}

        {activeTab === 'pdf' && (
          <div className="p-4 rounded-2xl border border-[#E5E1D8] bg-[#FFFFFF] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#111827] truncate">{module.pdfName}</p>
              <p className="text-[12px] text-[#6B7280] mt-0.5 tabular-nums">
                Ringkasan Materi & Lembar Latihan • 2.4 MB
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast(`Mengunduh ${module.pdfName}...`, 'success')}
              className="shrink-0 px-3.5 py-2 rounded-xl bg-[#0F294A] text-white text-[12px] font-semibold flex items-center gap-1.5 hover:bg-[#111827] transition whitespace-nowrap cursor-pointer"
            >
              <FileDown size={15} strokeWidth={1.6} />
              <span>Unduh</span>
            </button>
          </div>
        )}
      </div>
    </SlideOverPanel>
  );
}
