// Removes stray brochure leftovers (captions, dots, colour bars) from a cutout:
// keeps alpha components whose area is at least MIN_SHARE of the largest one.
// node tools/photos/islands.mjs <id> [minShare=0.02] [--dry out.png]
import fs from 'node:fs';
import sharp from 'sharp';
sharp.cache(false);
const [id, shareArg, flag, dryOut] = process.argv.slice(2);
const MIN_SHARE = +(shareArg || 0.02);
const file = `catalogue/images/${id}.webp`;
const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const lab = new Int32Array(W * H).fill(-1);
const sizes = [];
const stack = [];
for (let i = 0; i < W * H; i++) {
  if (lab[i] !== -1 || data[i * 4 + 3] < 24) continue;
  const c = sizes.length; let n = 0; stack.push(i); lab[i] = c;
  while (stack.length) {
    const p = stack.pop(); n++;
    const x = p % W, y = (p / W) | 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx; if (lab[q] !== -1 || data[q * 4 + 3] < 24) continue;
      lab[q] = c; stack.push(q);
    }
  }
  sizes.push(n);
}
const max = Math.max(...sizes);
const drop = new Set(sizes.map((s, c) => (s < max * MIN_SHARE ? c : -1)).filter((c) => c >= 0));
let cleared = 0;
for (let i = 0; i < W * H; i++) if (drop.has(lab[i])) { if (data[i*4+3]) cleared++; data[i * 4 + 3] = 0; }
// Faint pixels (alpha < 24) far from what is kept are left-over haze; they also stop trim().
const near = (x, y) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const l = lab[ny * W + nx]; if (l >= 0 && !drop.has(l)) return true; } return false; };
for (let i = 0; i < W * H; i++) if (lab[i] === -1 && data[i * 4 + 3] > 0 && !near(i % W, (i / W) | 0)) { cleared++; data[i * 4 + 3] = 0; }
const kept = sizes.length - drop.size;
const out = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 }).webp({ quality: 92, alphaQuality: 100 }).toBuffer({ resolveWithObject: true });
console.log(`${id}: ${sizes.length} parts, kept ${kept}, cleared ${cleared}px, ${W}x${H} -> ${out.info.width}x${out.info.height}`);
if (flag === '--dry') fs.writeFileSync(dryOut, out.data); else fs.writeFileSync(file, out.data);
