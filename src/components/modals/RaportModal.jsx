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
        {/* Ringkasan Akademik */}
        <div className="tactile-card grid grid-cols-3 divide-x divide-[var(--border-hairline)]">
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Kehadiran</p>
            <p className="text-[18px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.attendance}%
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Rata-rata</p>
            <p className="text-[18px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.averageScore > 0 ? user.stats.averageScore : '-'}
            </p>
          </div>
          <div className="p-3.5 text-center">
            <p className="text-[11px] font-medium text-[var(--text-secondary)]">Total Jam</p>
            <p className="text-[18px] font-semibold font-mono text-[var(--text-primary)] mt-0.5 tabular-nums whitespace-nowrap">
              {user.stats.totalHours} Jam
            </p>
          </div>
        </div>

        {/* Status Kesiapan Level */}
        <div className="tactile-panel p-4 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            Status Akademik
          </p>
          <p className="text-[14.5px] font-semibold text-[var(--text-primary)]">
            Progres {user.level} berjalan baik
          </p>
          <p className="text-[12px] text-[var(--text-secondary)] tabular-nums">
            {user.stats.completedModules} modul selesai • Perkembangan terpantau aktif
          </p>
        </div>

        {/* Catatan Pengajar */}
        <div className="space-y-2.5 pt-1">
          <h3 className="text-[13px] font-semibold text-[var(--text-primary)] px-0.5">
            Catatan Pengajar Terbaru ({user.teacherName})
          </h3>
          {notes.map((note) => (
            <div key={note.id} className="tactile-card p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13.5px] font-semibold text-[var(--text-primary)] leading-snug">
                  {note.title}
                </span>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0 tabular-nums whitespace-nowrap">
                  {note.date}
                </span>
              </div>
              <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">{note.content}</p>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--status-success)] pt-1 border-t border-[var(--border-hairline)]">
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
