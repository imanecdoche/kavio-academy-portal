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
        className="tactile-btn-primary w-full h-11 text-[14px] whitespace-nowrap"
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
        <div role="tablist" aria-label="Tampilan materi" className="segmented-track w-full grid grid-cols-3">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className="segmented-item text-[12px] whitespace-nowrap"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'interaktif' && (
          <div className="space-y-4">
            <div className="tactile-card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                Ringkasan Materi
              </p>
              <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed">{module.summary}</p>
            </div>

            <div className="tactile-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-hairline)]">
                <span className="flex items-center gap-2 text-[13px] font-semibold text-[var(--text-primary)]">
                  <BookOpenIcon size={16} className="text-[var(--accent)]" />
                  <span>Susun Balok Logika</span>
                </span>
                <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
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
                          ? 'bg-[var(--accent)] border-transparent text-[var(--accent-fg)] shadow-[var(--shadow-elevated)]'
                          : 'bg-[var(--bg-track)] border-[var(--border-hairline)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] shadow-[var(--shadow-recessed)]'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                            picked ? 'opacity-80' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {block.label}
                        </p>
                        <p className="text-[14px] font-semibold mt-0.5">{block.example}</p>
                      </div>
                      {picked && <CheckIcon size={16} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedBlocks.length > 0 && (
                <div className="tactile-well p-3 text-[13px] text-[var(--text-primary)]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block mb-0.5">
                    Kalimat Terbentuk
                  </span>
                  <strong className="font-semibold text-[var(--accent)]">
                    {selectedBlocks.map((i) => module.blocks[i].example).join(' ')}
                  </strong>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'video' && (
          <div className="tactile-panel p-6 flex flex-col items-center justify-center min-h-[200px] text-center">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="tactile-btn-primary w-12 h-12 mb-3"
              aria-label={isPlaying ? 'Jeda video' : 'Putar video'}
            >
              {isPlaying ? <Pause size={20} strokeWidth={1.75} /> : <Play size={20} strokeWidth={1.75} className="ml-0.5" />}
            </button>
            <p className="text-[14px] font-semibold text-[var(--text-primary)]">{module.videoTitle}</p>
            <p className="text-[12px] text-[var(--text-secondary)] mt-1">
              {isPlaying ? 'Sedang diputar • Kualitas HD' : 'Ketuk tombol putar untuk menonton'}
            </p>
          </div>
        )}

        {activeTab === 'pdf' && (
          <div className="tactile-card p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[var(--text-primary)] truncate">{module.pdfName}</p>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 tabular-nums">
                Ringkasan Materi & Lembar Latihan • 2.4 MB
              </p>
            </div>
            <button
              type="button"
              onClick={() => showToast(`Mengunduh ${module.pdfName}...`, 'success')}
              className="tactile-btn-primary shrink-0 px-3.5 py-2 text-[12px] whitespace-nowrap"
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
