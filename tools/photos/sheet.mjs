// @ts-nocheck — standalone Node script, run outside the Astro build.
/**
 * Side-by-side review sheet: brochure original (left) vs redone photo (right),
 * one row per machine, written to tools/photos/out/_sheet-<id>.png for a person
 * (or Claude) to compare part by part before accepting.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'tools/photos/out');
for (const f of fs.readdirSync(OUT).filter((f) => f.endsWith('.png') && !f.startsWith('_') && !f.startsWith('scene-'))) {
  const id = f.replace(/\.png$/, '');
  const src = path.join(ROOT, 'catalogue/images', `${id}.webp`);
  if (!fs.existsSync(src)) continue;
  const H = 700;
  const a = await sharp(src).flatten({ background: '#fff' }).resize({ height: H }).png().toBuffer({ resolveWithObject: true });
  const b = await sharp(path.join(OUT, f)).resize({ height: H }).png().toBuffer({ resolveWithObject: true });
  const W = a.info.width + b.info.width + 40;
  await sharp({ create: { width: W, height: H + 40, channels: 3, background: '#ffffff' } })
    .composite([{ input: a.data, left: 0, top: 20 }, { input: b.data, left: a.info.width + 40, top: 20 }])
    .png().toFile(path.join(OUT, `_sheet-${id}.png`));
  console.log('sheet', id);
}
