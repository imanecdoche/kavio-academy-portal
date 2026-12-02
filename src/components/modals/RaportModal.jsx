import { Award, CheckCircle2, MessageSquareQuote } from 'lucide-react';
import SlideOverPanel from '../ui/SlideOverPanel';
import { useApp } from '../../context/AppContext';
import { teacherNotes } from '../../data/mockData';
import { aleshaTeacherNotes } from '../../data/aleshaData';

export default function RaportModal({ isOpen, onClose }) {
  const { user } = useApp();
  const isAlesha = user.id === 'KAV-2026-0107';
  const notes = isAlesha ? aleshaTeacherNotes : teacherNotes;

  return (
    <SlideOverPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Raport & Catatan Pengajar"
      subtitle={`${user.name} • ${user.level}`}
    >
      <div className="space-y-4">
        {/* Ringkasan Akademik (Monochrome boxes, no outline stroke) */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3.5 rounded-2xl bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Kehadiran</p>
            <p className="text-[18px] font-bold text-[#0F172A] mt-0.5">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Rata-rata</p>
            <p className="text-[18px] font-bold text-[#0F172A] mt-0.5">
              {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] text-center">
            <p className="text-[11px] font-medium text-[#64748B]">Total Sesi</p>
            <p className="text-[18px] font-bold text-[#0F172A] mt-0.5">
              {user.stats.totalHours} Jam
            </p>
          </div>
        </div>

        {/* Status Kesiapan Level (Monochrome Deep Navy) */}
        <div className="p-4 rounded-2xl bg-[#0F294A] text-white flex items-center gap-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <Award size={20} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold">Progres {user.level} sangat baik</p>
            <p className="text-[12px] text-white/75">
              {user.stats.completedModules} modul selesai • Perkembangan terpantau aktif
            </p>
          </div>
        </div>

        {/* Catatan Pengajar (Monochrome white boxes, no outline stroke) */}
        <div className="space-y-2.5 pt-1">
          <h3 className="text-[13px] font-bold text-[#0F172A] flex items-center gap-1.5">
            <MessageSquareQuote size={15} className="text-[#0F172A]" />
            Catatan Pengajar Terbaru ({user.teacherName})
          </h3>
          {notes.map((note) => (
            <div
              key={note.id}
              className="p-4 rounded-2xl bg-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.08)] space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#0F172A]">{note.title}</span>
                <span className="text-[11px] text-[#64748B] shrink-0">{note.date}</span>
              </div>
              <p className="text-[12.5px] text-[#475569] leading-relaxed">{note.content}</p>
              <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F294A] pt-0.5">
                <CheckCircle2 size={13} className="text-[#0F294A]" />
                Terverifikasi oleh {note.author}
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideOverPanel>
  );
}
