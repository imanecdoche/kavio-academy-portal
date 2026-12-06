import SlideOverPanel from '../ui/SlideOverPanel';
import { CheckIcon } from '../icons';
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
        {/* Ringkasan Akademik (Editorial Hairline Strip) */}
        <div className="bg-[#FFFFFF] border border-[#E5E1D8] rounded-2xl grid grid-cols-3 divide-x divide-[#E5E1D8]">
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#6B7280]">Kehadiran</p>
            <p className="text-[18px] font-semibold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#6B7280]">Rata-rata</p>
            <p className="text-[18px] font-semibold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[#6B7280]">Total Jam</p>
            <p className="text-[18px] font-semibold text-[#111827] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.totalHours} Jam
            </p>
          </div>
        </div>

        {/* Status Kesiapan Level */}
        <div className="p-4 rounded-2xl bg-[#0F294A] text-white space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">
            Status Akademik
          </p>
          <p className="text-[14.5px] font-semibold">Progres {user.level} berjalan baik</p>
          <p className="text-[12px] text-white/75 tabular-nums">
            {user.stats.completedModules} modul selesai • Perkembangan terpantau aktif
          </p>
        </div>

        {/* Catatan Pengajar */}
        <div className="space-y-2.5 pt-1">
          <h3 className="text-[13px] font-semibold text-[#111827] px-0.5">
            Catatan Pengajar Terbaru ({user.teacherName})
          </h3>
          {notes.map((note) => (
            <div
              key={note.id}
              className="p-4 rounded-2xl bg-[#FFFFFF] border border-[#E5E1D8] space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13.5px] font-semibold text-[#111827] leading-snug">
                  {note.title}
                </span>
                <span className="text-[11px] text-[#6B7280] shrink-0 tabular-nums whitespace-nowrap">
                  {note.date}
                </span>
              </div>
              <p className="text-[12.5px] text-[#4B5563] leading-relaxed">{note.content}</p>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F766E] pt-1 border-t border-[#E5E1D8]">
                <CheckIcon size={13} />
                <span>Terverifikasi oleh {note.author}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </SlideOverPanel>
  );
}
