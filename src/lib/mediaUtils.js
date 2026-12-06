const MAX_IMAGE_DIM = 1280;
const MAX_DATA_URL_CHARS = 750000;
const MAX_PDF_BYTES = 600 * 1024;

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file lampiran.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Format gambar tidak dapat dibaca.'));
    img.src = src;
  });
}

/**
 * Process student task attachment (image -> resized compressed JPEG data URL;
 * small PDF <= 600 KB -> PDF data URL) so it fits cleanly inside Firestore docs.
 */
export async function processTaskAttachment(file) {
  if (!file) return null;

  const isImage = file.type.startsWith('image/');
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (!isImage && !isPdf) {
    throw new Error('Format file harus berupa foto (JPG/PNG) atau dokumen PDF.');
  }

  if (isPdf) {
    if (file.size > MAX_PDF_BYTES) {
      throw new Error('Ukuran PDF maksimal 600 KB. Silakan kompres PDF atau unggah foto.');
    }
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length > MAX_DATA_URL_CHARS) {
      throw new Error('Ukuran PDF terlalu besar untuk disimpan. Silakan unggah versi lebih ringkas.');
    }
    return {
      fileName: file.name,
      attachmentType: 'application/pdf',
      attachmentData: dataUrl,
    };
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width > MAX_IMAGE_DIM || height > MAX_IMAGE_DIM) {
    const ratio = Math.min(MAX_IMAGE_DIM / width, MAX_IMAGE_DIM / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL('image/jpeg', 0.8);
  if (compressed.length > MAX_DATA_URL_CHARS) {
    compressed = canvas.toDataURL('image/jpeg', 0.62);
  }
  if (compressed.length > MAX_DATA_URL_CHARS) {
    compressed = canvas.toDataURL('image/jpeg', 0.45);
  }
  if (compressed.length > MAX_DATA_URL_CHARS) {
    throw new Error('Ukuran foto masih terlalu besar. Pilih foto dengan resolusi lebih kecil.');
  }

  return {
    fileName: file.name,
    attachmentType: 'image/jpeg',
    attachmentData: compressed,
  };
}

export function isImageAttachment(task) {
  if (!task?.attachmentData) return false;
  return (
    String(task.attachmentType || '').startsWith('image/') ||
    String(task.attachmentData).startsWith('data:image/')
  );
}

export function openAttachmentInNewTab(dataUrl) {
  if (!dataUrl) return;
  try {
    const [header, base64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+);/);
    const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mime });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  } catch {
    window.open(dataUrl, '_blank', 'noopener,noreferrer');
  }
}
