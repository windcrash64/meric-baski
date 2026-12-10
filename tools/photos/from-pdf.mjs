// @ts-nocheck — standalone Node script, run outside the Astro build.
/**
 * Real catalogue photos, straight from the maker's PDF.
 *
 * Renders a brochure page with pdf.js in headless Chromium, but draws only the
 * raster images: vector strokes and fills (the callout lines and dots laid over
 * the machine photo) and text are skipped. The largest image on the page is
 * cropped out at its drawn size. Nothing is generated or retouched; it is the
 * photo the maker printed, minus the annotations printed on top of it.
 *
 *   node tools/photos/from-pdf.mjs <pdf> <page> <out.png> [scale] [imageIndex]
 *   node tools/photos/from-pdf.mjs <pdf> <page> <outDir> [scale] all   → every image, as <outDir>/p<page>-<i>.png
 *
 * pdf.js comes from C:\work\system\tools (pdfjs-dist), so the repo does not
 * carry it as a dependency.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const [pdf, pageNo = '1', out, scale = '3', pick = ''] = process.argv.slice(2);
if (!pdf || !out) { console.error('usage: from-pdf.mjs <pdf> <page> <out.png> [scale] [imageIndex]'); process.exit(1); }
const PDFJS = process.env.PDFJS_DIR ?? 'C:/work/system/tools/node_modules/pdfjs-dist/build';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://local/**', (route) => {
  const name = route.request().url().replace('http://local/', '');
  const file = name === 'doc.pdf' ? pdf : path.join(PDFJS, name);
  route.fulfill({ body: fs.readFileSync(file), contentType: name.endsWith('.mjs') ? 'text/javascript' : 'application/pdf' });
});
await page.route('http://local/', (route) => route.fulfill({ body: '<!doctype html><body></body>', contentType: 'text/html' }));
await page.goto('http://local/');

const result = await page.evaluate(async ({ pageNo, scale, pick }) => {
  const pdfjs = await import('http://local/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = 'http://local/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ url: 'http://local/doc.pdf' }).promise;
  const pg = await doc.getPage(Number(pageNo));
  const vp = pg.getViewport({ scale: Number(scale) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(vp.width);
  canvas.height = Math.ceil(vp.height);
  // Where each image lands: walk the operator list, tracking the transform.
  const ops = await pg.getOperatorList();
  const O = pdfjs.OPS;
  const mul = (m, n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3], m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
  let ctm = vp.transform.slice();
  const stack = [];
  const images = [];
  const IMG = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageMaskXObject, O.paintImageXObjectRepeat].filter((x) => x != null));
  ops.fnArray.forEach((fn, i) => {
    if (fn === O.save) stack.push(ctm.slice());
    else if (fn === O.restore) ctm = stack.pop() ?? ctm;
    else if (fn === O.transform) ctm = mul(ctm, ops.argsArray[i]);
    else if (fn === O.paintFormXObjectBegin && ops.argsArray[i]?.[0]) { stack.push(ctm.slice()); ctm = mul(ctm, ops.argsArray[i][0]); }
    else if (fn === O.paintFormXObjectEnd) ctm = stack.pop() ?? ctm;
    else if (IMG.has(fn)) {
      const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => [ctm[0]*x + ctm[2]*y + ctm[4], ctm[1]*x + ctm[3]*y + ctm[5]]);
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
      if (box.w > 2 && box.h > 2) images.push(box);
    }
  });
  // Draw only raster images: vector strokes and fills (callouts) and text are skipped.
  const P = CanvasRenderingContext2D.prototype;
  for (const name of ['stroke', 'fill', 'fillText', 'strokeText', 'fillRect', 'strokeRect']) {
    P[name] = function () {};
  }
  await pg.render({ canvas, canvasContext: canvas.getContext('2d'), viewport: vp, background: 'rgba(0,0,0,0)' }).promise;
  if (!images.length) return { error: 'no images on page' };
  if (pick === 'all') {
    const out = [];
    images.forEach((box, i) => {
      const x = Math.max(0, Math.floor(box.x)), y = Math.max(0, Math.floor(box.y));
      const w = Math.min(canvas.width - x, Math.ceil(box.w)), h = Math.min(canvas.height - y, Math.ceil(box.h));
      if (w < 150 || h < 100) return;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
      out.push({ i, url: c.toDataURL('image/png') });
    });
    return { all: out, images: images.map((b) => `${Math.round(b.w)}x${Math.round(b.h)}`) };
  }
  const sorted = [...images].sort((a, b) => b.w * b.h - a.w * a.h);
  const box = pick !== '' ? images[Number(pick)] : sorted[0];
  const x = Math.max(0, Math.floor(box.x)), y = Math.max(0, Math.floor(box.y));
  const w = Math.min(canvas.width - x, Math.ceil(box.w)), h = Math.min(canvas.height - y, Math.ceil(box.h));
  const crop = document.createElement('canvas');
  crop.width = w; crop.height = h;
  crop.getContext('2d').drawImage(canvas, x, y, w, h, 0, 0, w, h);
  return { url: crop.toDataURL('image/png'), images: images.map((b) => `${Math.round(b.w)}x${Math.round(b.h)}@${Math.round(b.x)},${Math.round(b.y)}`) };
}, { pageNo, scale, pick });

await browser.close();
if (result.error) { console.error(result.error); process.exit(2); }
if (result.all) {
  fs.mkdirSync(out, { recursive: true });
  for (const a of result.all) fs.writeFileSync(path.join(out, `p${pageNo}-${a.i}.png`), Buffer.from(a.url.split(',')[1], 'base64'));
  console.log(`${result.all.length} images → ${out}`);
  process.exit(0);
}
fs.writeFileSync(out, Buffer.from(result.url.split(',')[1], 'base64'));
console.log('images on page:', result.images.join(' '), '→', out);
