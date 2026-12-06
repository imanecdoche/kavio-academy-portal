import { useState } from 'react';
import { Upload, FileCheck2, Send, Trash2, Image as ImageIcon } from 'lucide-react';
import BottomSheet from '../ui/BottomSheet';
import { useApp } from '../../context/AppContext';
import { processTaskAttachment } from '../../lib/mediaUtils';

export default function SubmitTaskModal({ isOpen, onClose, task }) {
  const { submitTask, showToast } = useApp();
  const [answerText, setAnswerText] = useState('');
  const [attachment, setAttachment] = useState(null); // { fileName, attachmentType, attachmentData }
  const [processingFile, setProcessingFile] = useState(false);

  if (!task) return null;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingFile(true);
    try {
      const processed = await processTaskAttachment(file);
      setAttachment(processed);
    } catch (err) {
      showToast(err?.message || 'Gagal memproses file lampiran.', 'info');
    } finally {
      setProcessingFile(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (processingFile) return;
    if (!answerText.trim() && !attachment) {
      showToast('Tulis jawaban atau unggah foto lembar kerja terlebih dahulu.', 'info');
      return;
    }
    submitTask(task.id, {
      answerText: answerText.trim(),
      fileName: attachment?.fileName || null,
      attachmentData: attachment?.attachmentData || null,
      attachmentType: attachment?.attachmentType || null,
    });
    setAnswerText('');
    setAttachment(null);
    onClose();
  };

  const isPreviewImage =
    attachment?.attachmentType?.startsWith('image/') && attachment?.attachmentData;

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

        <div className="space-y-2">
          <span className="block text-[13px] font-semibold text-[#0F172A]">
            Atau Unggah Foto Lembar Kerja
          </span>

          {attachment && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
              {isPreviewImage && (
                <img
                  src={attachment.attachmentData}
                  alt={attachment.fileName}
                  className="w-full max-h-48 object-contain rounded-xl bg-white"
                />
              )}
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  {isPreviewImage ? (
                    <ImageIcon size={16} className="text-[#2563EB] shrink-0" />
                  ) : (
                    <FileCheck2 size={16} className="text-[#10B981] shrink-0" />
                  )}
                  <span className="text-[12.5px] font-medium text-[#0F172A] truncate">
                    {attachment.fileName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="p-1.5 rounded-lg text-[#EF4444] hover:bg-red-50 transition shrink-0"
                  aria-label="Hapus lampiran"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          )}

          <label className="flex items-center justify-center gap-2.5 w-full py-3 px-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 cursor-pointer transition">
            <Upload size={18} className="text-[#475569] shrink-0" />
            <span className="text-[13px] font-medium text-[#475569]">
              {processingFile
                ? 'Memproses foto / dokumen...'
                : attachment
                ? 'Ganti Foto / Dokumen'
                : 'Pilih Foto / Dokumen (JPG, PNG, PDF)'}
            </span>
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
          disabled={processingFile}
          className="w-full bg-[#2563EB] hover:bg-blue-700 disabled:opacity-60 active:scale-[0.99] text-white font-semibold text-[14px] py-3.5 rounded-xl flex items-center justify-center gap-2 transition whitespace-nowrap"
        >
          <Send size={16} />
          {processingFile ? 'Memproses...' : 'Kirim Sekarang'}
        </button>
      </form>
    </BottomSheet>
  );
}
