// @ts-nocheck — standalone Node script.
/**
 * Remove the printed background around a brochure photo, so every machine on
 * the site is a clean cut-out on the same white frame.
 *
 * No AI and no generated pixels: a flood fill from the image border spreads
 * only through background-like pixels (light, nearly colourless) and only
 * across smooth steps, so a brochure's grey gradient goes but the fill stops
 * at the machine's outline. The removed area becomes transparent, with a
 * one-pixel soft edge. The machine itself is untouched.
 *
 *   node tools/photos/cutout.mjs <id> [<id>…] [--step 7] [--min 170] [--sat 22] [--dry <dir>]
 *
 * Reads and rewrites catalogue/images/<id>.webp (git keeps the previous file;
 * the untouched brochure image is in catalogue/images/originals/).
 */
import sharp from 'sharp';
import fs from 'node:fs';
sharp.cache(false);
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const STEP = opt('--step', 7);   // max colour step between neighbours inside the background
const MIN = opt('--min', 170);   // background is at least this light (0-255)
const SAT = opt('--sat', 22);    // and at most this colourful (max-min channel)
const dry = args.includes('--dry') ? args[args.indexOf('--dry') + 1] : null;
const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));

for (const id of ids) {
  const file = path.join(ROOT, 'catalogue', 'images', `${id}.webp`);
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const N = W * H;
  const bgLike = (p) => {
    const r = data[p * 4], g = data[p * 4 + 1], b = data[p * 4 + 2], a = data[p * 4 + 3];
    if (a < 16) return true;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    return mn >= MIN && mx - mn <= SAT;
  };
  const step = (p, q) => Math.max(Math.abs(data[p*4] - data[q*4]), Math.abs(data[p*4+1] - data[q*4+1]), Math.abs(data[p*4+2] - data[q*4+2]));

  const bg = new Uint8Array(N);
  const queue = new Int32Array(N);
  let head = 0, tail = 0;
  const seed = (p) => { if (!bg[p] && bgLike(p)) { bg[p] = 1; queue[tail++] = p; } };
  for (let x = 0; x < W; x++) { seed(x); seed((H - 1) * W + x); }
  for (let y = 0; y < H; y++) { seed(y * W); seed(y * W + W - 1); }
  while (head < tail) {
    const p = queue[head++];
    const x = p % W, y = (p / W) | 0;
    for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
      if (q < 0 || bg[q] || !bgLike(q) || step(p, q) > STEP) continue;
      bg[q] = 1; queue[tail++] = q;
    }
  }

  // Alpha: background 0, machine as it was; pixels touching the background
  // get half alpha, a one-pixel soft edge instead of a jagged cut.
  let removed = 0;
  for (let p = 0; p < N; p++) {
    if (bg[p]) { data[p * 4 + 3] = 0; removed++; continue; }
    const x = p % W, y = (p / W) | 0;
    const edge = (x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W]);
    if (edge) data[p * 4 + 3] = Math.min(data[p * 4 + 3], 170);
  }

  const img = sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 });
  const out = dry ? path.join(dry, `${id}.webp`) : file;
  const buf = await img.webp({ quality: 90, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
  fs.writeFileSync(out, buf.data);
  console.log(`${id.padEnd(28)} ${(removed / N * 100).toFixed(0).padStart(3)}% background removed → ${buf.info.width}×${buf.info.height}${dry ? ' (dry)' : ''}`);
}
