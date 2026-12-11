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
    e?.preventDefault();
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

  const stickyFooter = (
    <button
      type="button"
      onClick={handleSubmit}
      disabled={processingFile}
      className="tactile-btn-primary w-full h-11 text-[14px] whitespace-nowrap"
    >
      <Send size={15} strokeWidth={1.6} />
      <span>{processingFile ? 'Memproses...' : 'Kirim Sekarang'}</span>
    </button>
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Kirim Tugas Harian"
      subtitle={task.title}
      footer={stickyFooter}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="tactile-well p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
            Instruksi Tugas
          </p>
          <p className="text-[13px] text-[var(--text-primary)] leading-relaxed">{task.instructions}</p>
        </div>

        <div>
          <label
            htmlFor="task-answer"
            className="block text-[12px] font-semibold text-[var(--text-secondary)] mb-1.5"
          >
            Jawaban Tertulis
          </label>
          <textarea
            id="task-answer"
            rows={4}
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Ketik susunan kalimat Anda di sini..."
            className="tactile-input px-3.5 py-2.5 text-[13.5px] resize-none"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-[12px] font-semibold text-[var(--text-secondary)]">
            Atau Unggah Foto Lembar Kerja
          </span>

          {attachment && (
            <div className="tactile-card p-3 space-y-2">
              {isPreviewImage && (
                <img
                  src={attachment.attachmentData}
                  alt={attachment.fileName}
                  className="w-full max-h-48 object-contain rounded-xl bg-[var(--bg-track)]"
                />
              )}
              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2 min-w-0">
                  {isPreviewImage ? (
                    <ImageIcon size={16} strokeWidth={1.6} className="text-[var(--accent)] shrink-0" />
                  ) : (
                    <FileCheck2 size={16} strokeWidth={1.6} className="text-[var(--status-success)] shrink-0" />
                  )}
                  <span className="text-[12.5px] font-medium text-[var(--text-primary)] truncate">
                    {attachment.fileName}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="p-1.5 rounded-lg text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] transition shrink-0 cursor-pointer"
                  aria-label="Hapus lampiran"
                >
                  <Trash2 size={15} strokeWidth={1.6} />
                </button>
              </div>
            </div>
          )}

          <label className="tactile-well !border-dashed !border-[var(--border-elevated)] hover:bg-[var(--bg-surface-elevated)] flex items-center justify-center gap-2 w-full py-3 px-4 cursor-pointer transition">
            <Upload size={16} strokeWidth={1.6} className="text-[var(--text-secondary)] shrink-0" />
            <span className="text-[13px] font-medium text-[var(--text-secondary)]">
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
      </form>
    </BottomSheet>
  );
}
