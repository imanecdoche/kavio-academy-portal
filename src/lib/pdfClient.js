import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import { domToPng } from 'modern-screenshot';
import { auth } from './firebase';
import logoNavyUrl from '../assets/kavio_academy_logo_navy.png';
import sealUrl from '../assets/official/kavio_corporate_seal.png';
import lunasStampUrl from '../assets/official/stempel_lunas.png';
import signatureUrl from '../assets/official/ttd_fatih_founderkavio.png';
import watermarkUrl from '../assets/official/kavio_logomark_watermark.png';
import { buildOfficialInvoiceHtml, buildOfficialReceiptHtml } from './officialDocumentHtml';

let cachedAssetsPromise = null;

async function urlToDataUri(url) {
  if (!url) return '';
  if (String(url).startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return '';
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch {
    return '';
  }
}

export function loadOfficialAssets() {
  if (!cachedAssetsPromise) {
    cachedAssetsPromise = Promise.all([
      urlToDataUri(logoNavyUrl),
      urlToDataUri(sealUrl),
      urlToDataUri(lunasStampUrl),
      urlToDataUri(signatureUrl),
      urlToDataUri(watermarkUrl),
      urlToDataUri('/qris-kavio.png'),
    ]).then(([logoDataUri, sealDataUri, lunasStampDataUri, signatureDataUri, watermarkDataUri, qrisDataUri]) => ({
      logoDataUri,
      sealDataUri,
      lunasStampDataUri,
      signatureDataUri,
      watermarkDataUri,
      qrisDataUri,
    }));
  }
  return cachedAssetsPromise;
}

export async function generateVerificationQr(verifyText) {
  try {
    return await QRCode.toDataURL(String(verifyText || 'KAVIO-ACADEMY-VERIFIED'), {
      width: 180,
      margin: 1,
      color: { dark: '#0f294a', light: '#ffffff' },
    });
  } catch {
    return '';
  }
}

export async function prepareOfficialInvoiceHtml({ student, payments = [], vouchers = [] }) {
  const assets = await loadOfficialAssets();
  const invNo = student?.activePackage?.invoiceNo || 'INV-KAVIO';
  const verifyPayload = `KAVIO ACADEMY E-INVOICE | ${invNo} | ${student?.id || '-'} | ${student?.name || '-'}`;
  const qrDataUri = await generateVerificationQr(verifyPayload);
  return buildOfficialInvoiceHtml({
    student,
    payments,
    vouchers,
    assets,
    qrDataUri,
  });
}

export async function prepareOfficialReceiptHtml({ student, payment, payments = [], vouchers = [] }) {
  const assets = await loadOfficialAssets();
  const kwtNo = payment?.receiptNo || payment?.invoiceNo || 'KWT-KAVIO';
  const verifyPayload = `KAVIO ACADEMY E-KUITANSI | ${kwtNo} | ${student?.id || '-'} | Rp ${payment?.amount || 0}`;
  const qrDataUri = await generateVerificationQr(verifyPayload);
  return buildOfficialReceiptHtml({
    student,
    payment,
    payments,
    vouchers,
    assets,
    qrDataUri,
  });
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

async function renderFallbackPdfFromHtml(html, fileName) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '794px';
  iframe.style.height = '1123px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    await new Promise((resolve) => {
      iframe.onload = resolve;
      iframe.srcdoc = html;
    });
    const doc = iframe.contentDocument;
    if (doc?.fonts?.ready) {
      await doc.fonts.ready;
    }
    const target = doc?.querySelector('.page') || doc?.body;
    const pngDataUrl = await domToPng(target, {
      scale: 2.5,
      width: 794,
      height: 1123,
      backgroundColor: '#ffffff',
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });
    pdf.addImage(pngDataUrl, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
    const blob = pdf.output('blob');
    triggerBlobDownload(blob, fileName);
    return { engine: 'client-svg-fallback' };
  } finally {
    document.body.removeChild(iframe);
  }
}

export async function downloadOfficialPdfFromHtml(html, fileName = 'dokumen-kavio.pdf') {
  const safeName = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;

  try {
    const headers = { 'Content-Type': 'application/json' };
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }

    const res = await fetch('/api/pdf/render', {
      method: 'POST',
      headers,
      body: JSON.stringify({ html, fileName: safeName }),
    });

    if (res.ok && res.headers.get('content-type')?.includes('application/pdf')) {
      const blob = await res.blob();
      if (blob.size > 500) {
        triggerBlobDownload(blob, safeName);
        return { engine: 'chromium-vector' };
      }
    }
  } catch (err) {
    console.warn('Server PDF engine unavailable, switching to client renderer:', err?.message || err);
  }

  return renderFallbackPdfFromHtml(html, safeName);
}
