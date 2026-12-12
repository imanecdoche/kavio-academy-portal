import fs from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function findWindowsBrowser() {
  const paths = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);
  for (const p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function localPdfRenderPlugin() {
  return {
    name: 'kavio-local-pdf-render',
    configureServer(server) {
      server.middlewares.use('/api/pdf/render', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        const exe = findWindowsBrowser();
        if (!exe) return next();

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', async () => {
          let browser = null;
          try {
            const parsed = JSON.parse(body || '{}');
            const { html, fileName = 'dokumen-kavio.pdf' } = parsed;
            if (!html || typeof html !== 'string') {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Invalid HTML payload' }));
              return;
            }
            const puppeteerMod = await import('puppeteer-core');
            const puppeteer = puppeteerMod.default || puppeteerMod;
            browser = await puppeteer.launch({
              executablePath: exe,
              headless: 'new',
              args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
              defaultViewport: { width: 794, height: 1123, deviceScaleFactor: 2 },
            });
            const page = await browser.newPage();
            await page.setContent(html, { waitUntil: 'networkidle0', timeout: 25000 });
            const pdfBuffer = await page.pdf({
              format: 'A4',
              printBackground: true,
              preferCSSPageSize: true,
              margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
            });
            const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]+/g, '_');
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
            res.end(Buffer.from(pdfBuffer));
          } catch (err) {
            console.error('Local PDF middleware error:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err?.message || 'Local PDF render failed' }));
          } finally {
            if (browser) await browser.close().catch(() => {});
          }
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localPdfRenderPlugin()],
  server: {
    proxy: {
      '/api': {
        target: 'https://mykavio.vercel.app',
        changeOrigin: true,
      },
    },
  },
});
