import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  SlidersHorizontal,
  CheckCircle2,
  Clock,
  Send,
  MessageSquareQuote,
} from 'lucide-react';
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
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
    >
      <TopHeader
        title="Tugas Harian"
        rightAction={
          <button
            type="button"
            onClick={() =>
              setActiveFilter((prev) => (prev === 'semua' ? 'belum_dikirim' : 'semua'))
            }
            aria-label="Filter cepat tugas"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#0F172A] hover:bg-slate-200/60 transition"
          >
            <SlidersHorizontal size={18} />
          </button>
        }
      />

      <div className="px-4 pt-3 pb-6 space-y-4">
        {/* Filter Status Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {filterOptions.map((opt) => {
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`relative px-4 py-2 rounded-full text-[12px] font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-white'
                    : 'bg-white border border-slate-200 text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="taskFilterPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-[#0F294A] rounded-full"
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Ringkasan Tugas Hero Card */}
        <section className="rounded-3xl bg-[#0F294A] text-white p-5 shadow-md space-y-3">
          <span className="block text-[12px] font-semibold text-white/80">
            Ringkasan Tugas • {user.level}
          </span>

          <p className="text-[20px] font-bold text-white leading-tight">
            {user.stats.tasksCompleted} dari {user.stats.tasksTotal} Tugas Selesai
          </p>

          <ProgressBar
            value={completionPct}
            trackClassName="bg-white/15"
            barClassName="bg-[#10B981]"
          />

          <div className="flex items-center justify-between text-[12px] text-slate-200 pt-0.5">
            <span>Progres: {completionPct}%</span>
            <span className="font-semibold text-white">
              Rata-rata Nilai: {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </span>
          </div>
        </section>

        {/* Daftar Tugas */}
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="space-y-3"
        >
          {filteredTasks.map((task) => {
            const isPending = task.status === 'belum_dikirim';
            const isSubmitted = task.status === 'dikirim';
            const isGraded = task.status === 'dinilai';

            return (
              <motion.div
                key={task.id}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0 },
                }}
                onClick={() => {
                  if (isGraded || isSubmitted) setDetailTarget(task);
                }}
                className={`rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs space-y-3 ${
                  isGraded || isSubmitted ? 'cursor-pointer hover:border-slate-300 transition' : ''
                }`}
              >
                <div>
                  <p className="text-[11px] font-semibold text-[#64748B]">{task.module}</p>
                  <h3 className="text-[14.5px] font-bold text-[#0F172A] mt-0.5 leading-snug">
                    {task.title}
                  </h3>
                  <p className="text-[12px] text-[#475569] mt-1">{task.due}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  {isPending && (
                    <>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FEF3C7] text-amber-900 text-[11px] font-semibold whitespace-nowrap">
                        <Clock size={12} />
                        Belum Dikirim
                      </span>
                      {!isWali && (
                        <button
                          type="button"
                          onClick={() => setSubmitTarget(task)}
                          className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-700 active:scale-95 text-white text-[12px] font-semibold inline-flex items-center gap-1.5 transition whitespace-nowrap"
                        >
                          <Send size={13} />
                          Kirim Tugas
                        </button>
                      )}
                    </>
                  )}

                  {isSubmitted && (
                    <>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-[#2563EB] text-[11px] font-semibold whitespace-nowrap">
                        <CheckCircle2 size={12} />
                        Dikirim • Menunggu Nilai
                      </span>
                      <span className="text-[11.5px] font-medium text-[#64748B]">
                        Terkirim ke {user.teacherName}
                      </span>
                    </>
                  )}

                  {isGraded && (
                    <>
                      <span className="text-[12.5px] font-semibold text-[#0F172A]">
                        Dikirim • Nilai: <strong className="text-[#0F294A]">{task.score}/100</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
                        <CheckCircle2 size={12} />
                        Dinilai
                      </span>
                    </>
                  )}
                </div>
              </motion.div>
            );
          })}

          {filteredTasks.length === 0 && (
            <div className="rounded-2xl bg-white border border-slate-200/80 text-center py-10 px-4 space-y-1">
              <p className="text-[14px] font-bold text-[#0F172A]">Belum ada tugas saat ini</p>
              <p className="text-[12.5px] text-[#64748B]">
                Tugas baru akan muncul setelah diberikan oleh pengajar.
              </p>
            </div>
          )}
        </motion.div>
      </div>

      {/* Modal Kirim Tugas */}
      <SubmitTaskModal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        task={submitTarget}
      />

      {/* Modal Detail Tugas / Nilai & Feedback Guru */}
      <BottomSheet
        isOpen={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.status === 'dinilai' ? 'Detail Nilai & Feedback Guru' : 'Detail Tugas Terkirim'}
        subtitle={detailTarget?.title}
      >
        {detailTarget && (
          <div className="space-y-4">
            {detailTarget.status === 'dinilai' && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <div>
                  <p className="text-[12px] font-medium text-emerald-800">Nilai Akhir</p>
                  <p className="text-[24px] font-extrabold text-emerald-900">
                    {detailTarget.score} <span className="text-[14px] font-semibold">/ 100</span>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-[12px] font-semibold">
                  <CheckCircle2 size={14} />
                  Dinilai
                </span>
              </div>
            )}

            {detailTarget.submittedAnswer && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                <p className="text-[11.5px] font-bold text-[#0F172A]">Jawaban Terkirim</p>
                <p className="text-[13px] text-[#475569] leading-relaxed">
                  {detailTarget.submittedAnswer}
                </p>
              </div>
            )}

            {detailTarget.attachmentData && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="text-[11.5px] font-bold text-[#0F172A]">Lampiran Media</p>
                {isImageAttachment(detailTarget) ? (
                  <img
                    src={detailTarget.attachmentData}
                    alt={detailTarget.fileName || 'Lampiran jawaban'}
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="w-full max-h-64 object-contain rounded-xl bg-white cursor-pointer"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => openAttachmentInNewTab(detailTarget.attachmentData)}
                    className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-[12.5px] font-bold text-[#2563EB]"
                  >
                    Buka Dokumen ({detailTarget.fileName || 'Lampiran PDF'})
                  </button>
                )}
              </div>
            )}

            {detailTarget.feedback && (
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-1.5">
                <p className="text-[12px] font-bold text-[#0F294A] flex items-center gap-1.5">
                  <MessageSquareQuote size={14} className="text-[#2563EB]" />
                  Feedback {user.teacherName}
                </p>
                <p className="text-[13px] text-[#0F172A] leading-relaxed">
                  {detailTarget.feedback}
                </p>
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </motion.div>
  );
}
