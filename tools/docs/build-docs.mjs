// @ts-nocheck — standalone Node script, run outside the Astro build.
/**
 * Product catalogues (PDF) for the site, from the makers' brochures.
 *
 *   node tools/docs/build-docs.mjs [--only <slug>]
 *
 * Reads catalogue/docs.json. Each entry names a source PDF (in the shared
 * files folder, not in this repo), a slug, and a mode:
 *
 *   copy    the maker's PDF as it is (small, and carries no sales contacts)
 *   raster  every page rendered with pdf.js and rebuilt as an image PDF.
 *           Used to bring a 37 MB brochure down to a few MB, and whenever
 *           `redact` is set: the factory's own sales block (phone, e-mail,
 *           address, WhatsApp/WeChat QR codes) is painted out of the page
 *           image, so it cannot be recovered from the file either.
 *
 * Output goes to public/docs/<slug>.pdf and public/docs/docs.json (pages,
 * bytes), which the templates read. The outputs ARE committed: the sources
 * are not on the build server.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'public', 'docs');
const PDFJS = process.env.PDFJS_DIR ?? 'C:/work/system/tools/node_modules/pdfjs-dist/build';
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'catalogue', 'docs.json'), 'utf8'));
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
fs.mkdirSync(OUT, { recursive: true });

const indexFile = path.join(OUT, 'docs.json');
const index = fs.existsSync(indexFile) ? JSON.parse(fs.readFileSync(indexFile, 'utf8')) : {};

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

for (const doc of cfg.docs) {
  if (only && doc.slug !== only) continue;
  const src = path.join(cfg.sourceRoot, doc.source);
  const dest = path.join(OUT, `${doc.slug}.pdf`);
  current = src;

  if (doc.mode === 'copy') {
    fs.copyFileSync(src, dest);
    const pages = await page.evaluate(async () => {
      const pdfjs = await import('http://local/pdf.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = 'http://local/pdf.worker.min.mjs';
      return (await pdfjs.getDocument({ url: 'http://local/doc.pdf?' + Math.random() }).promise).numPages;
    });
    index[doc.slug] = { pages, bytes: fs.statSync(dest).size };
    console.log(`copy   ${doc.slug}  ${pages} pp  ${(fs.statSync(dest).size / 1048576).toFixed(1)} MB`);
    continue;
  }

  // raster: render each page, paint out the sales block, keep JPEGs.
  const rendered = await page.evaluate(async ({ maxPx, redact }) => {
    const pdfjs = await import('http://local/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = 'http://local/pdf.worker.min.mjs';
    const pdf = await pdfjs.getDocument({ url: 'http://local/doc.pdf?' + Math.random() }).promise;
    const out = [];
    const CONTACT = /(tel\b|tel:|e-?mail|website|add[:.]|address|wechat|whatsapp|youtube|qq\.com|lanqicn|electromechanical|technology co|\+86|guangzhou lanqi|zhengzhou)/i;
    for (let i = 1; i <= pdf.numPages; i++) {
      const pg = await pdf.getPage(i);
      const vp0 = pg.getViewport({ scale: 1 });
      const scale = maxPx / Math.max(vp0.width, vp0.height);
      const vp = pg.getViewport({ scale });
      const c = document.createElement('canvas');
      c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
      const boxes = [];
      if (redact) {
        // Text items that belong to the sales block...
        const tc = await pg.getTextContent();
        const hits = tc.items.filter((t) => CONTACT.test(t.str)).map((t) => {
          const [a, b, , d, e, f] = pdfjs.Util.transform(vp.transform, t.transform);
          const h = Math.hypot(b, d) || 10;
          return { x: e, y: f - h, w: t.width * scale, h: h * 1.3 };
        });
        if (hits.length) {
          // ...grown to one block, plus the QR codes beside it (images whose
          // box sits in the same band).
          let x0 = Math.min(...hits.map((h) => h.x)), y0 = Math.min(...hits.map((h) => h.y));
          let x1 = Math.max(...hits.map((h) => h.x + h.w)), y1 = Math.max(...hits.map((h) => h.y + h.h));
          const ops = await pg.getOperatorList();
          const O = pdfjs.OPS;
          const mul = (m, n) => [m[0]*n[0]+m[2]*n[1], m[1]*n[0]+m[3]*n[1], m[0]*n[2]+m[2]*n[3], m[1]*n[2]+m[3]*n[3], m[0]*n[4]+m[2]*n[5]+m[4], m[1]*n[4]+m[3]*n[5]+m[5]];
          let ctm = vp.transform.slice(); const st = [];
          ops.fnArray.forEach((fn, k) => {
            if (fn === O.save) st.push(ctm.slice());
            else if (fn === O.restore) ctm = st.pop() ?? ctm;
            else if (fn === O.transform) ctm = mul(ctm, ops.argsArray[k]);
            else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject) {
              const xs = [ctm[4], ctm[0] + ctm[4], ctm[2] + ctm[4], ctm[0] + ctm[2] + ctm[4]];
              const ys = [ctm[5], ctm[1] + ctm[5], ctm[3] + ctm[5], ctm[1] + ctm[3] + ctm[5]];
              const b = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
              const square = b.w > 10 && Math.abs(b.w - b.h) / b.w < 0.15 && b.w < c.width * 0.15;
              if (square && b.y < y1 + b.h * 2 && b.y + b.h > y0 - b.h) {
                x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x + b.w); y1 = Math.max(y1, b.y + b.h * 1.45);
              }
            }
          });
          const pad = c.width * 0.008;
          boxes.push({ x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 });
          ctx.fillStyle = '#fff';
          for (const b of boxes) ctx.fillRect(b.x, b.y, b.w, b.h);
        }
      }
      out.push({ url: c.toDataURL('image/jpeg', 0.82), w: vp0.width, h: vp0.height, boxes: boxes.length });
    }
    return out;
  }, { maxPx: doc.maxPx ?? 2200, redact: !!doc.redact });

  // Rebuild as a PDF at the original page size (points), one image per page.
  const pp = await browser.newPage();
  const { w, h } = rendered[0];
  await pp.setContent(`<!doctype html><html><head><style>
    @page { size: ${w}pt ${h}pt; margin: 0 }
    html, body { margin: 0; padding: 0 }
    img { display: block; width: ${w}pt; height: ${h}pt; page-break-after: always; break-after: page }
    img:last-child { page-break-after: auto; break-after: auto }
  </style></head><body>${rendered.map((r) => `<img src="${r.url}">`).join('')}</body></html>`);
  await pp.pdf({ path: dest, width: `${(w / 72).toFixed(4)}in`, height: `${(h / 72).toFixed(4)}in`, printBackground: true, preferCSSPageSize: true });
  await pp.close();
  index[doc.slug] = { pages: rendered.length, bytes: fs.statSync(dest).size, redacted: rendered.reduce((a, r) => a + r.boxes, 0) };
  console.log(`raster ${doc.slug}  ${rendered.length} pp  ${(fs.statSync(dest).size / 1048576).toFixed(1)} MB  redacted blocks: ${index[doc.slug].redacted}`);
}

await browser.close();
fs.writeFileSync(indexFile, JSON.stringify(index, null, 2) + '\n');
