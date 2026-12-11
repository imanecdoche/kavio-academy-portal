import { useState, useMemo } from 'react';
import { Send, MessageSquareQuote } from 'lucide-react';
import TopHeader from '../components/layout/TopHeader';
import ProgressBar from '../components/ui/ProgressBar';
import BottomSheet from '../components/ui/BottomSheet';
import SubmitTaskModal from '../components/modals/SubmitTaskModal';
import { useApp } from '../context/AppContext';
import { isImageAttachment, openAttachmentInNewTab } from '../lib/mediaUtils';

const filterOptions = [
  { id: 'semua', label: 'Semua' },
  { id: 'belum_dikirim', label: 'Belum Dikirim' },
  { id: 'dinilai', label: 'Dinilai' },
];

export default function Tasks() {
  const { tasks, user, role } = useApp();
  const isWali = role === 'wali';
  const [activeFilter, setActiveFilter] = useState('semua');
  const [submitTarget, setSubmitTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);

  const filteredTasks = useMemo(() => {
    if (activeFilter === 'semua') return tasks;
    return tasks.filter((t) => t.status === activeFilter);
  }, [tasks, activeFilter]);

  const completionPct =
    user.stats.tasksTotal > 0
      ? Math.round((user.stats.tasksCompleted / user.stats.tasksTotal) * 100)
      : 0;

  return (
    <div>
      <TopHeader title="Tugas Harian" />

      <div className="px-4 pt-4 pb-6 space-y-4">
        {/* Segmented Filter */}
        <div role="tablist" aria-label="Filter tugas" className="segmented-track w-full grid grid-cols-3">
          {filterOptions.map((opt) => {
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(opt.id)}
                className="segmented-item whitespace-nowrap"
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Task Summary */}
        <section className="tactile-card p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Ringkasan Tugas • {user.level}
              </p>
              <p className="text-[16px] font-semibold text-[var(--text-primary)] mt-0.5 tabular-nums">
                {user.stats.tasksCompleted} dari {user.stats.tasksTotal} Tugas Selesai
              </p>
            </div>
            <span className="text-[13.5px] font-semibold font-mono text-[var(--accent)] tabular-nums whitespace-nowrap">
              Rata-rata: {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </span>
          </div>

          <ProgressBar value={completionPct} />
        </section>

        {/* Tasks List */}
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const isPending = task.status === 'belum_dikirim';
            const isSubmitted = task.status === 'dikirim';
            const isGraded = task.status === 'dinilai';

            return (
              <div
                key={task.id}
                onClick={() => {
                  if (isGraded || isSubmitted) setDetailTarget(task);
                }}
                className={`tactile-card p-4 space-y-3 ${
                  isGraded || isSubmitted
                    ? 'cursor-pointer hover:bg-[var(--bg-surface-elevated)] transition-colors'
                    : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[var(--text-secondary)]">{task.module}</p>
                    <h3 className="text-[14px] font-semibold text-[var(--text-primary)] mt-0.5 leading-5">
                      {task.title}
                    </h3>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-1">{task.due}</p>
                  </div>

                  <span
                    className={`text-[11.5px] font-semibold whitespace-nowrap shrink-0 font-mono ${
                      isGraded
                        ? 'text-[var(--status-success)]'
                        : isSubmitted
                        ? 'text-[var(--accent)]'
                        : 'text-[var(--status-warning)]'
                    }`}
                  >
                    {isGraded ? `Nilai ${task.score}/100` : isSubmitted ? 'Dikirim' : 'Belum Dikirim'}
                  </span>
                </div>

                {isPending && !isWali && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSubmitTarget(task);
                    }}
                    className="tactile-btn-primary w-full h-10 px-4 text-[13px] whitespace-nowrap"
                  >
                    <Send size={14} />
                    <span>Kirim Tugas</span>
                  </button>
                )}
              </div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="tactile-card text-center py-10 px-4 space-y-1">
              <p className="text-[14px] font-semibold text-[var(--text-primary)]">Belum ada tugas saat ini</p>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                Tugas baru akan muncul setelah diberikan oleh pengajar.
              </p>
            </div>
          )}
        </div>
      </div>

      <SubmitTaskModal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        task={submitTarget}
      />

      <BottomSheet
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.status === 'dinilai' ? 'Detail Nilai & Feedback' : 'Detail Tugas Terkirim'}
        subtitle={detailTarget?.title}
      >
        {detailTarget && (
          <div className="space-y-4">
            {detailTarget.status === 'dinilai' && (
              <div className="tactile-well p-4 flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-[var(--text-secondary)]">Nilai Akhir</p>
                  <p className="text-[24px] font-semibold font-mono text-[var(--text-primary)] tabular-nums">
                    {detailTarget.score}{' '}
                    <span className="text-[14px] font-medium text-[var(--text-secondary)]">/ 100</span>
                  </p>
                </div>
                <span className="text-[12px] font-semibold text-[var(--status-success)] whitespace-nowrap">
                  Sudah Dinilai
                </span>
              </div>
            )}

            {detailTarget.submittedAnswer && (
              <div className="tactile-well p-4 space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Jawaban Terkirim
                </p>
                <p className="text-[13px] text-[var(--text-primary)] leading-5">
                  {detailTarget.submittedAnswer}
                </p>
              </div>
            )}

            {detailTarget.attachmentData && (
              <div className="tactile-well p-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Lampiran Media
                </p>
                {isImageAttachment(detailTarget) ? (
                  <img
                    src={detailTarget.attachmentData}
                    alt={detailTarget.fileName || 'Lampiran jawaban'}
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="w-full max-h-64 object-contain rounded-lg bg-[var(--bg-surface)] cursor-pointer"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="tactile-btn-secondary px-3.5 py-2 text-[12.5px] text-[var(--accent)]"
                  >
                    Buka Dokumen ({detailTarget.fileName || 'Lampiran PDF'})
                  </button>
                )}
              </div>
            )}

            {detailTarget.feedback && (
              <div className="tactile-well p-4 space-y-1">
                <p className="text-[12px] font-semibold text-[var(--accent)] flex items-center gap-1.5">
                  <MessageSquareQuote size={14} />
                  <span>Feedback {user.teacherName}</span>
                </p>
                <p className="text-[13px] text-[var(--text-primary)] leading-5">
                  {detailTarget.feedback}
                </p>
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
