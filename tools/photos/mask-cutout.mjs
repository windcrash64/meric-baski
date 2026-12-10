// Cuts a brochure image object out of its PDF mask background (pure black),
// for machines whose light panels the white-page cutout would eat.
//   node tools/photos/mask-cutout.mjs <original.jpg> <out.webp> [threshold=8]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const sharp = require('sharp'); sharp.cache(false);
const [src, out, T = '20'] = process.argv.slice(2);
const { data, info } = await sharp(src).resize({ width: 1600 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info; const N = W * H;
const dark = (p) => Math.max(data[p*4], data[p*4+1], data[p*4+2]) <= +T;
const seen = new Uint8Array(N); const st = [];
for (let x = 0; x < W; x++) { st.push(x, (H - 1) * W + x); }
for (let y = 0; y < H; y++) { st.push(y * W, y * W + W - 1); }
while (st.length) { const p = st.pop(); if (seen[p] || !dark(p)) continue; seen[p] = 1; const x = p % W, y = (p / W) | 0;
  if (x > 0) st.push(p - 1); if (x < W - 1) st.push(p + 1); if (y > 0) st.push(p - W); if (y < H - 1) st.push(p + W); }
for (let p = 0; p < N; p++) if (seen[p]) data[p*4+3] = 0;
// soft edge: opaque pixels touching background get partial alpha
for (let p = 0; p < N; p++) { if (seen[p]) continue; const x = p % W, y = (p / W) | 0; let n = 0;
  for (const q of [p-1, p+1, p-W, p+W]) if (q >= 0 && q < N && seen[q]) n++; if (n) data[p*4+3] = 170; }
await sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 }).webp({ quality: 92, alphaQuality: 100 }).toFile(out);
