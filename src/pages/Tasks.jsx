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
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {filterOptions.map((opt) => {
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`h-9 px-3.5 rounded-xl text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-[#EFECE6] text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Clean Editorial Task Summary */}
        <section className="rounded-2xl bg-white border border-[#E5E1D8] p-4 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                Ringkasan Tugas • {user.level}
              </p>
              <p className="text-[16px] font-bold text-[#111827] mt-0.5 tabular-nums">
                {user.stats.tasksCompleted} dari {user.stats.tasksTotal} Tugas Selesai
              </p>
            </div>
            <span className="text-[14px] font-bold text-[#0F294A] tabular-nums whitespace-nowrap">
              Rata-rata: {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </span>
          </div>

          <ProgressBar value={completionPct} barClassName="bg-[#0F766E]" />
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
                className={`rounded-2xl bg-white border border-[#E5E1D8] p-4 space-y-3 ${
                  isGraded || isSubmitted ? 'cursor-pointer hover:bg-[#FCFBF8] transition-colors' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#4B5563]">{task.module}</p>
                    <h3 className="text-[14px] font-bold text-[#111827] mt-0.5 leading-5">
                      {task.title}
                    </h3>
                    <p className="text-[12px] text-[#4B5563] mt-1">{task.due}</p>
                  </div>

                  <span
                    className={`text-[11px] font-bold whitespace-nowrap shrink-0 ${
                      isGraded
                        ? 'text-[#0F766E]'
                        : isSubmitted
                        ? 'text-[#1D4ED8]'
                        : 'text-[#B45309]'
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
                    className="w-full h-10 px-4 rounded-xl bg-[#0F294A] hover:bg-[#111827] active:scale-[0.98] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-all duration-150 whitespace-nowrap cursor-pointer"
                  >
                    <Send size={14} />
                    <span>Kirim Tugas</span>
                  </button>
                )}
              </div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="rounded-2xl bg-white border border-[#E5E1D8] text-center py-10 px-4 space-y-1">
              <p className="text-[14px] font-bold text-[#111827]">Belum ada tugas saat ini</p>
              <p className="text-[12.5px] text-[#4B5563]">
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
              <div className="p-4 rounded-xl bg-[#EFECE6] flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-[#4B5563]">Nilai Akhir</p>
                  <p className="text-[24px] font-bold text-[#111827] tabular-nums">
                    {detailTarget.score} <span className="text-[14px] font-semibold text-[#4B5563]">/ 100</span>
                  </p>
                </div>
                <span className="text-[12px] font-bold text-[#0F766E] whitespace-nowrap">
                  Sudah Dinilai
                </span>
              </div>
            )}

            {detailTarget.submittedAnswer && (
              <div className="p-4 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                  Jawaban Terkirim
                </p>
                <p className="text-[13px] text-[#111827] leading-5">
                  {detailTarget.submittedAnswer}
                </p>
              </div>
            )}

            {detailTarget.attachmentData && (
              <div className="p-3 rounded-xl bg-[#F7F6F2] border border-[#E5E1D8] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                  Lampiran Media
                </p>
                {isImageAttachment(detailTarget) ? (
                  <img
                    src={detailTarget.attachmentData}
                    alt={detailTarget.fileName || 'Lampiran jawaban'}
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="w-full max-h-64 object-contain rounded-lg bg-white cursor-pointer"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="px-3.5 py-2 rounded-xl bg-white border border-[#E5E1D8] text-[12.5px] font-bold text-[#1D4ED8] cursor-pointer"
                  >
                    Buka Dokumen ({detailTarget.fileName || 'Lampiran PDF'})
                  </button>
                )}
              </div>
            )}

            {detailTarget.feedback && (
              <div className="p-4 rounded-xl bg-[#EFECE6] space-y-1">
                <p className="text-[12px] font-bold text-[#0F294A] flex items-center gap-1.5">
                  <MessageSquareQuote size={14} />
                  <span>Feedback {user.teacherName}</span>
                </p>
                <p className="text-[13px] text-[#111827] leading-5">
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
