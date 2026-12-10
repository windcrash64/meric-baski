// @ts-nocheck — standalone Node script.
/**
 * Cover thumbnails for the product catalogues: page 1 of each published PDF
 * in public/docs/, rendered with pdf.js to public/docs/covers/<slug>.webp
 * (240 px wide). Size goes into public/docs/docs.json as `cover`.
 *
 *   node tools/docs/covers.mjs
 *
 * Reads the published files, not the makers' originals, so a cover can never
 * show what redaction painted out.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '../..');
const DOCS = path.join(ROOT, 'public', 'docs');
const OUT = path.join(DOCS, 'covers');
const PDFJS = process.env.PDFJS_DIR ?? 'C:/work/system/tools/node_modules/pdfjs-dist/build';
const W = 240; // shown at 112 px; 2x for sharp screens
fs.mkdirSync(OUT, { recursive: true });
const indexFile = path.join(DOCS, 'docs.json');
const index = JSON.parse(fs.readFileSync(indexFile, 'utf8'));

const browser = await chromium.launch();
const page = await browser.newPage();
let current = '';
await page.route('http://local/**', (r) => {
  const n = decodeURIComponent(r.request().url().replace('http://local/', '')).split('?')[0];
  if (n === '') return r.fulfill({ body: '<!doctype html><body></body>', contentType: 'text/html' });
  const f = n === 'doc.pdf' ? current : path.join(PDFJS, n);
  r.fulfill({ body: fs.readFileSync(f), contentType: n.endsWith('.mjs') ? 'text/javascript' : 'application/pdf' });
});
await page.goto('http://local/');

for (const slug of Object.keys(index)) {
  current = path.join(DOCS, `${slug}.pdf`);
  if (!fs.existsSync(current)) continue;
  const dataUrl = await page.evaluate(async (w) => {
    const pdfjs = await import('http://local/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'http://local/pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({ url: 'http://local/doc.pdf?' + Math.random() }).promise;
    const pg = await pdf.getPage(1);
    const vp0 = pg.getViewport({ scale: 1 });
    const vp = pg.getViewport({ scale: (w * 3) / vp0.width });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
    return c.toDataURL('image/png');
  }, W);
  const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
  const out = await sharp(buf).resize({ width: W }).webp({ quality: 78 }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(path.join(OUT, `${slug}.webp`), out.data);
  index[slug].cover = { w: out.info.width, h: out.info.height };
  console.log(`${slug}  ${out.info.width}x${out.info.height}  ${(out.data.length / 1024).toFixed(0)} KB`);
}
await browser.close();
fs.writeFileSync(indexFile, JSON.stringify(index, null, 2) + '\n');
