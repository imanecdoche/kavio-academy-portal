import { PAYMENT_CHANNELS, formatIDR, PACKAGE_TIERS, DURATION_PACKAGES } from '../data/packageCatalog.js';
import {
  computePackageFinancials,
  terbilangRupiah,
  formatFullDateId,
  formatShortDateId,
} from './billingEngine.js';

const CORPORATE_INFO = {
  brand: 'KAVIO ACADEMY',
  holding: 'PT KAVIO INVESTAMA GLOBAL',
  nib: '2311260068864',
  npwp: '3601262008050001',
  address: 'Jl. Raya Labuan, Kp. Bojong Canar, Ds. Dahu, Kec. Cikedal, Kab. Pandeglang, Banten 42266',
  email: 'corporate@kavioglobal.com',
  whatsapp: '+62 821-1150-0190',
  signerName: 'Fatih Farhat Asshidiq',
  signerTitle: 'Founder & Direktur PT Kavio Investama Global',
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSharedStyles() {
  return `
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: 794px;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;
      font-size: 12px;
      line-height: 1.45;
    }
    .page {
      position: relative;
      width: 794px;
      min-height: 1123px;
      padding: 34px 40px 30px 40px;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }
    .watermark {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
      z-index: 0;
    }
    .watermark img {
      width: 390px;
      opacity: 0.045;
    }
    .content {
      position: relative;
      z-index: 1;
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .kop {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding-bottom: 14px;
      border-bottom: 2.5px solid #0f294a;
    }
    .kop-left {
      display: flex;
      align-items: center;
      gap: 14px;
      min-width: 0;
    }
    .kop-logo {
      height: 44px;
      width: auto;
      object-fit: contain;
      flex-shrink: 0;
    }
    .kop-entity {
      border-left: 1.5px solid #cbd5e1;
      padding-left: 14px;
    }
    .kop-holding {
      font-size: 12.5px;
      font-weight: 800;
      color: #0f294a;
      letter-spacing: 0.03em;
      margin: 0;
    }
    .kop-meta {
      font-size: 9.5px;
      color: #475569;
      margin: 2px 0 0 0;
      line-height: 1.4;
    }
    .doc-title-box {
      text-align: right;
      flex-shrink: 0;
    }
    .doc-label {
      font-size: 9.5px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #64748b;
      margin: 0;
    }
    .doc-title {
      font-size: 20px;
      font-weight: 800;
      color: #0f294a;
      letter-spacing: 0.02em;
      margin: 2px 0 0 0;
      line-height: 1.1;
    }
    .doc-no {
      font-family: 'JetBrains Mono', 'Consolas', monospace;
      font-size: 10.5px;
      font-weight: 600;
      color: #334155;
      margin: 4px 0 0 0;
    }
    .status-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-top: 14px;
      padding: 9px 14px;
      border-radius: 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
    }
    .status-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .status-k {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #64748b;
    }
    .status-v {
      font-size: 11.5px;
      font-weight: 700;
      color: #0f172a;
      font-variant-numeric: tabular-nums;
    }
    .status-v.lunas { color: #059669; }
    .status-v.parsial { color: #d97706; }
    .status-v.belum { color: #dc2626; }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-top: 14px;
    }
    .info-box {
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 11px 14px;
      background: #ffffff;
    }
    .box-heading {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0f294a;
      margin: 0 0 7px 0;
      padding-bottom: 5px;
      border-bottom: 1px solid #f1f5f9;
    }
    .kv-row {
      display: flex;
      justify-content: space-between;
      gap: 10px;
      font-size: 11px;
      padding: 2px 0;
    }
    .kv-k {
      color: #64748b;
      flex-shrink: 0;
    }
    .kv-v {
      color: #0f172a;
      font-weight: 600;
      text-align: right;
    }
    .section-title {
      font-size: 10.5px;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #0f294a;
      margin: 16px 0 7px 0;
    }
    table.doc-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
    }
    table.doc-table thead th {
      background: #0f294a;
      color: #ffffff;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      text-align: left;
      padding: 8px 11px;
    }
    table.doc-table thead th.num,
    table.doc-table tbody td.num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    table.doc-table tbody td {
      padding: 8px 11px;
      font-size: 11px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
      color: #1e293b;
    }
    table.doc-table tbody tr:last-child td {
      border-bottom: none;
    }
    .sub-desc {
      display: block;
      font-size: 9.8px;
      color: #64748b;
      margin-top: 2px;
    }
    .summary-wrap {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      margin-top: 12px;
    }
    .benefits-box {
      flex: 1;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      background: #f8fafc;
    }
    .benefits-list {
      margin: 4px 0 0 0;
      padding-left: 16px;
      font-size: 10.5px;
      color: #334155;
    }
    .benefits-list li {
      margin-bottom: 2px;
    }
    .totals-box {
      width: 318px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 14px;
      background: #ffffff;
      flex-shrink: 0;
    }
    .tot-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 3.5px 0;
      font-size: 11px;
      color: #334155;
    }
    .tot-row .val {
      font-family: 'JetBrains Mono', 'Consolas', monospace;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .tot-row.discount .val {
      color: #059669;
    }
    .tot-divider {
      border-top: 1px dashed #cbd5e1;
      margin: 5px 0;
    }
    .tot-row.grand {
      font-size: 12.5px;
      font-weight: 800;
      color: #0f294a;
      padding-top: 5px;
    }
    .tot-row.grand .val {
      font-weight: 800;
      color: #0f294a;
    }
    .tot-row.paid .val {
      color: #059669;
    }
    .tot-row.due {
      margin-top: 4px;
      padding: 7px 9px;
      border-radius: 6px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
      font-weight: 800;
      font-size: 12px;
    }
    .tot-row.due.settled {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #065f46;
    }
    .terbilang-bar {
      margin-top: 10px;
      padding: 9px 13px;
      background: #f8fafc;
      border-left: 3.5px solid #0f294a;
      border-top: 1px solid #e2e8f0;
      border-right: 1px solid #e2e8f0;
      border-bottom: 1px solid #e2e8f0;
      border-radius: 0 6px 6px 0;
      font-size: 11px;
      color: #1e293b;
    }
    .terbilang-bar strong {
      color: #0f294a;
    }
    .channels-box {
      margin-top: 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 13px;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
    }
    .channels-list {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 12px;
    }
    .ch-item {
      font-size: 10px;
      line-height: 1.35;
    }
    .ch-name {
      font-weight: 700;
      color: #0f294a;
    }
    .ch-num {
      font-family: 'JetBrains Mono', 'Consolas', monospace;
      font-weight: 700;
      color: #0f172a;
    }
    .ch-holder {
      color: #64748b;
      font-size: 9.2px;
    }
    .qris-wrap {
      text-align: center;
      flex-shrink: 0;
      padding-left: 10px;
      border-left: 1px solid #e2e8f0;
    }
    .qris-wrap img {
      width: 78px;
      height: 78px;
      object-fit: contain;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      background: #ffffff;
      padding: 3px;
    }
    .qris-caption {
      font-size: 8.5px;
      font-weight: 700;
      color: #334155;
      margin-top: 2px;
    }
    .receipt-hero {
      margin-top: 16px;
      border: 1.5px solid #0f294a;
      border-radius: 10px;
      padding: 14px 18px;
      background: #f8fafc;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    .receipt-amount-label {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #475569;
    }
    .receipt-amount-val {
      font-family: 'JetBrains Mono', 'Consolas', monospace;
      font-size: 26px;
      font-weight: 800;
      color: #0f294a;
      letter-spacing: -0.02em;
      margin-top: 2px;
    }
    .signature-section {
      margin-top: auto;
      padding-top: 18px;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
    }
    .verify-box {
      display: flex;
      align-items: center;
      gap: 10px;
      max-width: 390px;
    }
    .verify-qr {
      width: 68px;
      height: 68px;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 3px;
      background: #ffffff;
      flex-shrink: 0;
    }
    .verify-text {
      font-size: 9.2px;
      color: #475569;
      line-height: 1.4;
    }
    .verify-text strong {
      color: #0f294a;
      display: block;
      font-size: 9.8px;
      margin-bottom: 2px;
    }
    .sign-block {
      position: relative;
      width: 245px;
      text-align: center;
      flex-shrink: 0;
    }
    .sign-place {
      font-size: 10px;
      color: #475569;
      margin: 0 0 4px 0;
    }
    .sign-visual {
      position: relative;
      height: 74px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sign-img {
      height: 64px;
      width: auto;
      object-fit: contain;
      position: relative;
      z-index: 2;
    }
    .seal-img {
      position: absolute;
      left: 14px;
      top: 0;
      width: 68px;
      height: 68px;
      object-fit: contain;
      opacity: 0.78;
      z-index: 1;
    }
    .lunas-stamp {
      position: absolute;
      right: 6px;
      top: -12px;
      width: 96px;
      height: auto;
      object-fit: contain;
      opacity: 0.88;
      transform: rotate(-8deg);
      z-index: 3;
      pointer-events: none;
    }
    .sign-name {
      font-size: 11.5px;
      font-weight: 800;
      color: #0f294a;
      border-top: 1px solid #94a3b8;
      padding-top: 4px;
      margin: 0;
    }
    .sign-title {
      font-size: 9.2px;
      color: #64748b;
      margin: 2px 0 0 0;
    }
    .doc-footer {
      margin-top: 14px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 8.8px;
      color: #64748b;
    }
  `;
}

function renderKopHtml({ docLabel, docTitle, docNo, logoDataUri }) {
  return `
    <header class="kop">
      <div class="kop-left">
        ${logoDataUri ? `<img src="${logoDataUri}" alt="KAVIO Academy" class="kop-logo" />` : ''}
        <div class="kop-entity">
          <p class="kop-holding">${escapeHtml(CORPORATE_INFO.holding)}</p>
          <p class="kop-meta">
            Unit Pendidikan Resmi: <strong>${escapeHtml(CORPORATE_INFO.brand)}</strong> &bull; NIB: ${CORPORATE_INFO.nib} &bull; NPWP: ${CORPORATE_INFO.npwp}<br/>
            ${escapeHtml(CORPORATE_INFO.address)}<br/>
            Email: ${escapeHtml(CORPORATE_INFO.email)} &bull; WhatsApp: ${escapeHtml(CORPORATE_INFO.whatsapp)}
          </p>
        </div>
      </div>
      <div class="doc-title-box">
        <p class="doc-label">${escapeHtml(docLabel)}</p>
        <h1 class="doc-title">${escapeHtml(docTitle)}</h1>
        <p class="doc-no">${escapeHtml(docNo)}</p>
      </div>
    </header>
  `;
}

export function buildOfficialInvoiceHtml({
  student,
  payments = [],
  vouchers = [],
  assets = {},
  qrDataUri = '',
  generatedAt = new Date(),
}) {
  const pkg = computePackageFinancials(student?.activePackage || {}, payments, vouchers);
  const tier = PACKAGE_TIERS[pkg.tierCode] || PACKAGE_TIERS.GROW;
  const dur = DURATION_PACKAGES[pkg.durationCode] || DURATION_PACKAGES.FOUNDATION;
  const isLunas = pkg.remainingBalance === 0;
  const statusText = isLunas
    ? 'LUNAS'
    : pkg.paidAmountTotal > 0
    ? 'CICILAN / PARSIAL'
    : 'BELUM BAYAR';
  const statusClass = isLunas ? 'lunas' : pkg.paidAmountTotal > 0 ? 'parsial' : 'belum';

  const bonusTotal = pkg.bonusSessions + pkg.voucherBonusSessions;
  const sessionSummary =
    bonusTotal > 0
      ? `${pkg.baseSessions} Sesi Utama + ${bonusTotal} Bonus Sesi = ${pkg.totalSessions} Sesi`
      : `${pkg.totalSessions} Sesi (${pkg.sessionsPerMonth} Sesi/Bln • ${pkg.minutesPerSession} Mnt)`;

  const benefitsItems = [
    ...(pkg.bonusSessions > 0 ? [`Bonus ${pkg.bonusSessions} Sesi Tambahan dari KAVIO Academy`] : []),
    ...(pkg.voucherBonusSessions > 0
      ? [`Voucher ${pkg.appliedVoucherCode || ''}: Gratis +${pkg.voucherBonusSessions} Sesi Tambahan`]
      : []),
    ...(pkg.specialBenefits || []),
  ];

  const paymentsRowsHtml =
    pkg.cyclePayments.length === 0
      ? `<tr><td colspan="5" style="text-align:center;color:#64748b;padding:12px;">Belum ada pembayaran yang tercatat pada siklus paket aktif ini.</td></tr>`
      : pkg.cyclePayments
          .map(
            (p, idx) => `
          <tr>
            <td style="font-family:'JetBrains Mono',Consolas,monospace;font-size:10px;font-weight:600;">${escapeHtml(
              p.receiptNo || p.invoiceNo || `KWT-${idx + 1}`
            )}</td>
            <td>${escapeHtml(p.paidAtLabel || '-')}</td>
            <td>${escapeHtml(p.method || '-')}</td>
            <td>${escapeHtml(p.note || `Pembayaran ke-${idx + 1}`)}</td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:700;color:#059669;">${escapeHtml(
              formatIDR(p.amount)
            )}</td>
          </tr>
        `
          )
          .join('');

  const channelsHtml = !isLunas
    ? `
      <div class="channels-box">
        <div style="flex:1;">
          <p class="box-heading" style="margin-bottom:6px;">Rekening Pembayaran Resmi KAVIO Academy</p>
          <div class="channels-list">
            ${PAYMENT_CHANNELS.filter((c) => !c.qrisImage)
              .map(
                (ch) => `
              <div class="ch-item">
                <div class="ch-name">${escapeHtml(ch.name)}</div>
                <div class="ch-num">${escapeHtml(ch.accountNumber)}</div>
                <div class="ch-holder">a.n. ${escapeHtml(ch.accountHolder)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
        ${
          assets.qrisDataUri
            ? `<div class="qris-wrap">
                 <img src="${assets.qrisDataUri}" alt="QRIS KAVIO" />
                 <div class="qris-caption">QRIS Resmi KAVIO</div>
               </div>`
            : ''
        }
      </div>
    `
    : '';

  const issueDateLabel = formatFullDateId(generatedAt);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>E-Invoice ${escapeHtml(pkg.invoiceNo)}</title>
  <style>${getSharedStyles()}</style>
</head>
<body>
  <div class="page">
    ${assets.watermarkDataUri ? `<div class="watermark"><img src="${assets.watermarkDataUri}" alt="" /></div>` : ''}
    <div class="content">
      ${renderKopHtml({
        docLabel: 'Dokumen Tagihan Terpusat',
        docTitle: 'E-INVOICE',
        docNo: pkg.invoiceNo,
        logoDataUri: assets.logoDataUri,
      })}

      <div class="status-strip">
        <div class="status-item">
          <span class="status-k">Status Tagihan</span>
          <span class="status-v ${statusClass}">${statusText}</span>
        </div>
        <div class="status-item">
          <span class="status-k">Periode Paket</span>
          <span class="status-v">${escapeHtml(pkg.startDate)} – ${escapeHtml(pkg.endDate)}</span>
        </div>
        <div class="status-item">
          <span class="status-k">Jatuh Tempo Pembayaran</span>
          <span class="status-v">${escapeHtml(pkg.dueDateLabel && pkg.dueDateLabel !== '-' ? pkg.dueDateLabel : 'Sesuai Kesepakatan')}</span>
        </div>
        <div class="status-item" style="text-align:right;">
          <span class="status-k">Tanggal Cetak</span>
          <span class="status-v">${escapeHtml(formatShortDateId(generatedAt))}</span>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-box">
          <p class="box-heading">Ditagihkan Kepada</p>
          <div class="kv-row"><span class="kv-k">Nama Siswa</span><span class="kv-v">${escapeHtml(student?.name || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">ID Siswa KAVIO</span><span class="kv-v" style="font-family:'JetBrains Mono',Consolas,monospace;">${escapeHtml(student?.id || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">Wali Murid</span><span class="kv-v">${escapeHtml(student?.guardianName || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">Kontak</span><span class="kv-v">${escapeHtml(student?.guardianPhone || student?.phone || '-')}</span></div>
        </div>
        <div class="info-box">
          <p class="box-heading">Detail Program Aktif</p>
          <div class="kv-row"><span class="kv-k">Plan Paket</span><span class="kv-v">Paket ${escapeHtml(tier.name)}</span></div>
          <div class="kv-row"><span class="kv-k">Durasi Program</span><span class="kv-v">${pkg.durationMonths} Bulan (${escapeHtml(dur.focus || dur.name)})</span></div>
          <div class="kv-row"><span class="kv-k">Total Kuota Sesi</span><span class="kv-v">${escapeHtml(sessionSummary)}</span></div>
          <div class="kv-row"><span class="kv-k">Level &amp; Mentor</span><span class="kv-v">${escapeHtml(student?.level || '-')} • ${escapeHtml(student?.teacherName || 'Kak Fatih')}</span></div>
        </div>
      </div>

      <p class="section-title">Rincian Biaya Investasi Pendidikan</p>
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width:46%;">Deskripsi Program</th>
            <th class="num">Investasi / Bln</th>
            <th class="num">Durasi</th>
            <th class="num">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Paket ${escapeHtml(tier.name)} — ${escapeHtml(tier.subtitle)}</strong>
              <span class="sub-desc">${escapeHtml(pkg.sessionsPerMonth)} Sesi/Bulan (${escapeHtml(pkg.minutesPerSession)} menit/sesi) • Total ${escapeHtml(pkg.totalSessions)} Sesi${bonusTotal > 0 ? ` (termasuk +${bonusTotal} Bonus Sesi)` : ''}</span>
            </td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;">${escapeHtml(formatIDR(pkg.pricePerMonth))}</td>
            <td class="num">${pkg.durationMonths} Bulan</td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:700;">${escapeHtml(formatIDR(pkg.subtotalAmount))}</td>
          </tr>
        </tbody>
      </table>

      <div class="summary-wrap">
        <div class="benefits-box">
          <p class="box-heading" style="margin-bottom:4px;">Bonus Sesi, Voucher &amp; Benefit Khusus</p>
          ${
            benefitsItems.length > 0
              ? `<ul class="benefits-list">${benefitsItems.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>`
              : `<p style="font-size:10.5px;color:#64748b;margin:4px 0 0 0;">Mengikuti fasilitas standar resmi Paket ${escapeHtml(tier.name)} KAVIO Academy.</p>`
          }
          ${
            pkg.appliedVoucherCode && pkg.voucherDiscountAmount > 0
              ? `<p style="font-size:10px;color:#059669;font-weight:700;margin:6px 0 0 0;">Voucher Diterapkan: ${escapeHtml(pkg.appliedVoucherCode)} (${escapeHtml(pkg.appliedVoucherTitle || 'Potongan Khusus')})</p>`
              : ''
          }
        </div>

        <div class="totals-box">
          <div class="tot-row">
            <span>Subtotal Investasi</span>
            <span class="val">${escapeHtml(formatIDR(pkg.subtotalAmount))}</span>
          </div>
          ${
            pkg.manualDiscountAmount > 0
              ? `<div class="tot-row discount">
                   <span>Potongan / Diskon${pkg.discountType === 'percent' ? ` (${pkg.discountValue}%)` : ''}</span>
                   <span class="val">- ${escapeHtml(formatIDR(pkg.manualDiscountAmount))}</span>
                 </div>`
              : ''
          }
          ${
            pkg.voucherDiscountAmount > 0
              ? `<div class="tot-row discount">
                   <span>Voucher (${escapeHtml(pkg.appliedVoucherCode || 'PROMO')})</span>
                   <span class="val">- ${escapeHtml(formatIDR(pkg.voucherDiscountAmount))}</span>
                 </div>`
              : ''
          }
          ${
            pkg.taxPercent > 0
              ? `<div class="tot-row">
                   <span>Pajak (${pkg.taxPercent}%)</span>
                   <span class="val">+ ${escapeHtml(formatIDR(pkg.taxAmount))}</span>
                 </div>`
              : ''
          }
          <div class="tot-divider"></div>
          <div class="tot-row grand">
            <span>Grand Total Kewajiban</span>
            <span class="val">${escapeHtml(formatIDR(pkg.grandTotalAmount))}</span>
          </div>
          <div class="tot-row paid">
            <span>Total Sudah Dibayar</span>
            <span class="val">${escapeHtml(formatIDR(pkg.paidAmountTotal))}</span>
          </div>
          <div class="tot-row due ${isLunas ? 'settled' : ''}">
            <span>${isLunas ? 'Sisa Kewajiban (LUNAS)' : 'Sisa Kewajiban Bayar'}</span>
            <span class="val">${escapeHtml(formatIDR(pkg.remainingBalance))}</span>
          </div>
        </div>
      </div>

      <div class="terbilang-bar">
        <strong>Terbilang Grand Total Kewajiban:</strong> <em>${escapeHtml(terbilangRupiah(pkg.grandTotalAmount))}</em>
      </div>

      <p class="section-title">Riwayat Pembayaran Masuk (Siklus Paket Aktif)</p>
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width:22%;">No. E-Kuitansi</th>
            <th style="width:16%;">Tanggal</th>
            <th style="width:20%;">Metode</th>
            <th>Keterangan</th>
            <th class="num" style="width:18%;">Nominal</th>
          </tr>
        </thead>
        <tbody>${paymentsRowsHtml}</tbody>
      </table>

      ${channelsHtml}

      <div class="signature-section">
        <div class="verify-box">
          ${qrDataUri ? `<img src="${qrDataUri}" alt="QR Verifikasi" class="verify-qr" />` : ''}
          <div class="verify-text">
            <strong>Dokumen Resmi Terverifikasi Digital</strong>
            E-Invoice ini diterbitkan secara terpusat oleh sistem Portal KAVIO Academy dan sah tanpa tanda tangan basah.<br/>
            Kode Referensi: <span style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:700;">${escapeHtml(pkg.invoiceNo)}</span>
          </div>
        </div>

        <div class="sign-block">
          <p class="sign-place">Pandeglang, ${escapeHtml(issueDateLabel)}</p>
          <div class="sign-visual">
            ${assets.sealDataUri ? `<img src="${assets.sealDataUri}" alt="Stempel PT" class="seal-img" />` : ''}
            ${assets.signatureDataUri ? `<img src="${assets.signatureDataUri}" alt="Tanda Tangan" class="sign-img" />` : ''}
            ${isLunas && assets.lunasStampDataUri ? `<img src="${assets.lunasStampDataUri}" alt="LUNAS" class="lunas-stamp" />` : ''}
          </div>
          <p class="sign-name">${escapeHtml(CORPORATE_INFO.signerName)}</p>
          <p class="sign-title">${escapeHtml(CORPORATE_INFO.signerTitle)}</p>
        </div>
      </div>

      <footer class="doc-footer">
        <span>${escapeHtml(CORPORATE_INFO.brand)} — Unit Resmi ${escapeHtml(CORPORATE_INFO.holding)} (NIB: ${CORPORATE_INFO.nib})</span>
        <span>E-Invoice Terpusat • Halaman 1 dari 1</span>
      </footer>
    </div>
  </div>
</body>
</html>`;
}

export function buildOfficialReceiptHtml({
  student,
  payment,
  payments = [],
  vouchers = [],
  assets = {},
  qrDataUri = '',
}) {
  const pkg = computePackageFinancials(student?.activePackage || {}, payments, vouchers);
  const receiptNo = payment?.receiptNo || payment?.invoiceNo || 'KWT/KEEN/OFFICIAL';
  const refInvoiceNo = payment?.invoiceNo || pkg.invoiceNo;
  const amountPaid = Math.max(0, Number(payment?.amount) || 0);

  // Use snapshot values stored on payment when present; fallback to active cycle calc
  const cycleGrandTotal =
    payment?.cycleGrandTotal !== undefined && payment?.cycleGrandTotal !== null
      ? Number(payment.cycleGrandTotal)
      : Number(payment?.totalPackageAmount) || pkg.grandTotalAmount;

  const remainingAfter =
    payment?.remainingBalanceAfter !== undefined && payment?.remainingBalanceAfter !== null
      ? Number(payment.remainingBalanceAfter)
      : payment?.remainingBalance !== undefined && payment?.remainingBalance !== null
      ? Number(payment.remainingBalance)
      : pkg.remainingBalance;

  const cumulativePaidAfter =
    payment?.cumulativePaidAfter !== undefined && payment?.cumulativePaidAfter !== null
      ? Number(payment.cumulativePaidAfter)
      : Math.max(amountPaid, cycleGrandTotal - remainingAfter);

  const isSettled = remainingAfter === 0;
  const tierName = PACKAGE_TIERS[payment?.packageTier]?.name || payment?.packageTier || pkg.tierName;
  const durMonths = payment?.durationMonths || pkg.durationMonths;
  const paidDateLabel = payment?.paidAtLabel || formatShortDateId();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>E-Kuitansi ${escapeHtml(receiptNo)}</title>
  <style>${getSharedStyles()}</style>
</head>
<body>
  <div class="page">
    ${assets.watermarkDataUri ? `<div class="watermark"><img src="${assets.watermarkDataUri}" alt="" /></div>` : ''}
    <div class="content">
      ${renderKopHtml({
        docLabel: 'Bukti Pembayaran Resmi',
        docTitle: 'E-KUITANSI',
        docNo: receiptNo,
        logoDataUri: assets.logoDataUri,
      })}

      <div class="status-strip">
        <div class="status-item">
          <span class="status-k">Status Bukti Bayar</span>
          <span class="status-v lunas">DITERIMA &amp; TERVERIFIKASI</span>
        </div>
        <div class="status-item">
          <span class="status-k">Referensi E-Invoice</span>
          <span class="status-v" style="font-family:'JetBrains Mono',Consolas,monospace;">${escapeHtml(refInvoiceNo)}</span>
        </div>
        <div class="status-item">
          <span class="status-k">Tanggal Pembayaran</span>
          <span class="status-v">${escapeHtml(paidDateLabel)}</span>
        </div>
        <div class="status-item" style="text-align:right;">
          <span class="status-k">Metode Bayar</span>
          <span class="status-v">${escapeHtml(payment?.method || 'Transfer Bank')}</span>
        </div>
      </div>

      <div class="receipt-hero">
        <div>
          <div class="receipt-amount-label">Telah Diterima Nominal Sebesar</div>
          <div class="receipt-amount-val">${escapeHtml(formatIDR(amountPaid))}</div>
        </div>
        <div style="text-align:right;">
          <div class="receipt-amount-label">Status Kewajiban Setelah Transaksi</div>
          <div style="font-size:15px;font-weight:800;margin-top:4px;color:${isSettled ? '#059669' : '#d97706'};">
            ${isSettled ? 'LUNAS (Sisa Rp 0)' : `Sisa ${escapeHtml(formatIDR(remainingAfter))}`}
          </div>
        </div>
      </div>

      <div class="terbilang-bar">
        <strong>Terbilang:</strong> <em>${escapeHtml(terbilangRupiah(amountPaid))}</em>
      </div>

      <div class="info-grid">
        <div class="info-box">
          <p class="box-heading">Telah Diterima Dari</p>
          <div class="kv-row"><span class="kv-k">Nama Wali Murid</span><span class="kv-v">${escapeHtml(student?.guardianName || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">Nama Siswa</span><span class="kv-v">${escapeHtml(student?.name || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">ID Siswa KAVIO</span><span class="kv-v" style="font-family:'JetBrains Mono',Consolas,monospace;">${escapeHtml(student?.id || '-')}</span></div>
          <div class="kv-row"><span class="kv-k">Kontak</span><span class="kv-v">${escapeHtml(student?.guardianPhone || student?.phone || '-')}</span></div>
        </div>
        <div class="info-box">
          <p class="box-heading">Untuk Pembayaran</p>
          <div class="kv-row"><span class="kv-k">Program Aktif</span><span class="kv-v">Paket ${escapeHtml(tierName)} (${durMonths} Bulan)</span></div>
          <div class="kv-row"><span class="kv-k">Level &amp; Mentor</span><span class="kv-v">${escapeHtml(student?.level || '-')} • ${escapeHtml(student?.teacherName || 'Kak Fatih')}</span></div>
          <div class="kv-row"><span class="kv-k">Nomor Kuitansi</span><span class="kv-v" style="font-family:'JetBrains Mono',Consolas,monospace;">${escapeHtml(receiptNo)}</span></div>
          <div class="kv-row"><span class="kv-k">Catatan</span><span class="kv-v">${escapeHtml(payment?.note || 'Pembayaran Investasi Pendidikan')}</span></div>
        </div>
      </div>

      <p class="section-title">Ringkasan Mutasi Kewajiban Pembayaran</p>
      <table class="doc-table">
        <thead>
          <tr>
            <th>Komponen Kewajiban</th>
            <th class="num" style="width:28%;">Nominal (IDR)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Grand Total Kewajiban Paket ${escapeHtml(tierName)} (${durMonths} Bulan)</strong>
              <span class="sub-desc">Mengacu pada E-Invoice Terpusat ${escapeHtml(refInvoiceNo)}</span>
            </td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:700;">${escapeHtml(formatIDR(cycleGrandTotal))}</td>
          </tr>
          <tr>
            <td>
              <strong>Pembayaran Diterima Pada Kuitansi Ini</strong>
              <span class="sub-desc">${escapeHtml(paidDateLabel)} • ${escapeHtml(payment?.method || '-')}</span>
            </td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:800;color:#059669;">${escapeHtml(formatIDR(amountPaid))}</td>
          </tr>
          <tr>
            <td>Total Kumulatif Terbayar Sampai Transaksi Ini</td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:600;">${escapeHtml(formatIDR(cumulativePaidAfter))}</td>
          </tr>
          <tr style="background:${isSettled ? '#ecfdf5' : '#fff7ed'};">
            <td style="font-weight:800;color:${isSettled ? '#065f46' : '#9a3412'};">
              ${isSettled ? 'Sisa Kewajiban Pembayaran (LUNAS)' : 'Sisa Kewajiban Pembayaran Setelah Transaksi Ini'}
            </td>
            <td class="num" style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:800;color:${isSettled ? '#065f46' : '#9a3412'};">
              ${escapeHtml(formatIDR(remainingAfter))}
            </td>
          </tr>
        </tbody>
      </table>

      <div style="margin-top:16px;padding:11px 14px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;font-size:10.3px;color:#475569;line-height:1.5;">
        <strong style="color:#0f294a;">Ketentuan Kuitansi Digital Resmi:</strong><br/>
        1. E-Kuitansi ini merupakan bukti pembayaran sah yang dicatat langsung oleh Admin KAVIO Academy ke dalam basis data terpusat.<br/>
        2. Simpan berkas PDF ini sebagai arsip administrasi pendidikan Anda. Untuk pertanyaan administrasi, hubungi WhatsApp resmi ${escapeHtml(CORPORATE_INFO.whatsapp)}.
      </div>

      <div class="signature-section">
        <div class="verify-box">
          ${qrDataUri ? `<img src="${qrDataUri}" alt="QR Verifikasi" class="verify-qr" />` : ''}
          <div class="verify-text">
            <strong>Bukti Pembayaran Sah &amp; Terverifikasi</strong>
            Diterbitkan otomatis oleh sistem KAVIO Academy.<br/>
            No. Kuitansi: <span style="font-family:'JetBrains Mono',Consolas,monospace;font-weight:700;">${escapeHtml(receiptNo)}</span>
          </div>
        </div>

        <div class="sign-block">
          <p class="sign-place">Pandeglang, ${escapeHtml(paidDateLabel)}</p>
          <div class="sign-visual">
            ${assets.sealDataUri ? `<img src="${assets.sealDataUri}" alt="Stempel PT" class="seal-img" />` : ''}
            ${assets.signatureDataUri ? `<img src="${assets.signatureDataUri}" alt="Tanda Tangan" class="sign-img" />` : ''}
            ${assets.lunasStampDataUri ? `<img src="${assets.lunasStampDataUri}" alt="TERVERIFIKASI" class="lunas-stamp" />` : ''}
          </div>
          <p class="sign-name">${escapeHtml(CORPORATE_INFO.signerName)}</p>
          <p class="sign-title">${escapeHtml(CORPORATE_INFO.signerTitle)}</p>
        </div>
      </div>

      <footer class="doc-footer">
        <span>${escapeHtml(CORPORATE_INFO.brand)} — Unit Resmi ${escapeHtml(CORPORATE_INFO.holding)} (NIB: ${CORPORATE_INFO.nib})</span>
        <span>E-Kuitansi Resmi • Halaman 1 dari 1</span>
      </footer>
    </div>
  </div>
</body>
</html>`;
}
