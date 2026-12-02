import { useState } from 'react';
import { Upload, FileCheck2, Send } from 'lucide-react';
import BottomSheet from '../ui/BottomSheet';
import { useApp } from '../../context/AppContext';

export default function SubmitTaskModal({ isOpen, onClose, task }) {
  const { submitTask, showToast } = useApp();
  const [answerText, setAnswerText] = useState('');
  const [fileName, setFileName] = useState('');

  if (!task) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!answerText.trim() && !fileName) {
      showToast('Tulis jawaban atau unggah foto lembar kerja terlebih dahulu.', 'info');
      return;
    }
    submitTask(task.id, { answerText: answerText.trim(), fileName });
    setAnswerText('');
    setFileName('');
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Kirim Tugas Harian"
      subtitle={task.title}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <p className="text-[12px] font-semibold text-[#0F294A] mb-1">Instruksi Tugas</p>
          <p className="text-[13px] text-[#475569] leading-relaxed">{task.instructions}</p>
        </div>

        <div>
          <label
            htmlFor="task-answer"
            className="block text-[13px] font-semibold text-[#0F172A] mb-1.5"
          >
            Jawaban Tertulis
          </label>
          <textarea
            id="task-answer"
            rows={4}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Ketik susunan kalimat Anda di sini..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] resize-none"
          />
        </div>

        <div>
          <span className="block text-[13px] font-semibold text-[#0F172A] mb-1.5">
            Atau Unggah Foto Lembar Kerja
          </span>
          <label className="flex items-center justify-center gap-2.5 w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer transition">
            {fileName ? (
              <>
                <FileCheck2 size={18} className="text-[#10B981] shrink-0" />
                <span className="text-[13px] font-medium text-[#0F172A] truncate">{fileName}</span>
              </>
            ) : (
              <>
                <Upload size={18} className="text-[#475569] shrink-0" />
                <span className="text-[13px] font-medium text-[#475569]">
                  Pilih Foto / Dokumen (JPG, PNG, PDF)
                </span>
              </>
            )}
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="submit"
          className="w-full bg-[#2563EB] hover:bg-blue-700 active:scale-[0.99] text-white font-semibold text-[14px] py-3.5 rounded-xl flex items-center justify-center gap-2 transition whitespace-nowrap"
        >
          <Send size={16} />
          Kirim Sekarang
        </button>
      </form>
    </BottomSheet>
  );
}
