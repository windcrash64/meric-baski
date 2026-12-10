/**
 * Responsive image ladder.
 *
 * Every source in assets/renders and assets/photos becomes an AVIF + WebP +
 * JPEG ladder in public/img. The reference site ships 3.3 MB of unoptimised
 * JPEG on its homepage with no srcset and no lazy loading; beating that by an
 * order of magnitude is a stated goal, and this script is how.
 *
 *   node tools/build-images.mjs [--force]
 */

import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public', 'img');
const FORCE = process.argv.includes('--force');

/** Widths per role. Six for a full-bleed hero, fewer for anything smaller. */
const LADDERS = {
  hero: [640, 960, 1280, 1600, 1920, 2560],
  machine: [480, 768, 1200, 1800],
  stage: [480, 768, 1200, 1800],
  card: [400, 640, 960],
  thumb: [200, 400],
  // Vendor product photos from catalogue/images: 359 px to 1600 px wide.
  catalogue: [400, 640, 960, 1400],
};

const QUALITY = { avif: 55, webp: 74, jpeg: 78 };

/**
 * What a transparent source is flattened onto for the JPEG rung.
 *
 * JPEG has no alpha and sharp's default matte is black, so the cutouts — which
 * ARE transparent — came out as black rectangles: mean luminance 194 → 39, with
 * 71% of the pixels below L 32. Only a browser with neither AVIF nor WebP ever
 * sees that file, but "renders as a black box" is not an acceptable fallback.
 *
 * White: every photo frame on the site is white now (cards, menu, product
 * page), and the JPEG is also the og:image. A bone matte showed as a grey box
 * on white cards in browsers that fell back to the JPEG (10 Dec).
 */
const JPEG_MATTE = '#ffffff';

async function walk(dir) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (/\.(png|jpe?g|webp)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

/**
 * A render on a light sweep is mostly background; trim it so the machine fills
 * the frame.
 *
 * NOT per-image for the cutouts. Blender composes every machine on one
 * 2000×1250 canvas with a common camera and floor, and trimming each to its own
 * content box throws that away: the four hero slides came back at aspect ratios
 * from 1.61 to 2.02, so the row sized itself to the tallest, the shorter ones
 * hung from its top edge, and the machine changed size on every rotation.
 *
 * Cropping all four sides was tried and reverted: it made the machine bigger but
 * cost the composition the air around it. The TOP is different. Every render
 * carries 18–27% of empty sky above its machine, and in the hero that lands as a
 * band of nothing between the header and the product — 51 px of the 223 px gap
 * measured on a phone. The sides keep their air; the sky goes.
 */
async function normalise(file, role, crop) {
  let img = sharp(file);
  if (role === 'machine') {
    img = sharp(await img.trim({ threshold: 12 }).toBuffer());
  } else if (role === 'stage') {
    if (crop) img = sharp(await img.extract(crop).toBuffer());
    img = sharp(await fadeFloor(await img.toBuffer()));
  } else if (role === 'catalogue') {
    img = sharp(await cleanVendorPicture(file));
  }
  return img;
}

/**
 * Vendor pictures were cut out of brochure pages, and two kinds of brochure
 * survive the cut: margins of page background around the machine, and stray
 * islands of brochure text beside it ("…ments." next to the A-6090 UV).
 *
 * Transparent cutouts: every opaque island smaller than 0.4% of the largest one
 * is erased (a letter is ~0.05%, a detached machine part like a second cabinet
 * is tens of percent), then the picture is trimmed to what is left plus a 2%
 * margin. Pictures with their printed background keep it and only lose a
 * uniform border. catalogue/images itself is never modified.
 */
async function cleanVendorPicture(file) {
  const meta = await sharp(file).metadata();
  if (!meta.hasAlpha) {
    try {
      return await sharp(file).trim({ threshold: 10 }).png().toBuffer();
    } catch {
      return sharp(file).png().toBuffer();
    }
  }

  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H, channels: C } = info;
  const N = W * H;
  // Islands are found on solid pixels only; a faint halo can bridge a caption
  // to the machine body and keep it alive.
  const SOLID = 96;
  const label = new Int32Array(N).fill(-1);
  const sizes = [];
  const stack = new Int32Array(N);
  for (let i = 0; i < N; i++) {
    if (label[i] !== -1 || data[i * C + 3] <= SOLID) continue;
    const id = sizes.length;
    let n = 0, sp = 0;
    stack[sp++] = i;
    label[i] = id;
    while (sp) {
      const p = stack[--sp];
      n++;
      const x = p % W, y = (p - x) / W;
      for (const q of [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1]) {
        if (q >= 0 && label[q] === -1 && data[q * C + 3] > SOLID) { label[q] = id; stack[sp++] = q; }
      }
    }
    sizes.push(n);
  }
  if (!sizes.length) return sharp(file).png().toBuffer();

  const keep = Math.max(...sizes) * 0.004;
  const kept = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (label[i] !== -1 && sizes[label[i]] >= keep) kept[i] = 1;
  // Grow the kept shape by a few pixels so the machine keeps its anti-aliased
  // edge, then clear everything outside it: erased islands, their halos, dust.
  const R = 3;
  const near = new Uint8Array(N);
  const rows = new Uint8Array(N);
  for (let y = 0; y < H; y++) {
    let last = -1e9;
    for (let x = 0; x < W; x++) { if (kept[y * W + x]) last = x; if (x - last <= R) rows[y * W + x] = 1; }
    last = 1e9;
    for (let x = W - 1; x >= 0; x--) { if (kept[y * W + x]) last = x; if (last - x <= R) rows[y * W + x] = 1; }
  }
  for (let x = 0; x < W; x++) {
    let last = -1e9;
    for (let y = 0; y < H; y++) { if (rows[y * W + x]) last = y; if (y - last <= R) near[y * W + x] = 1; }
    last = 1e9;
    for (let y = H - 1; y >= 0; y--) { if (rows[y * W + x]) last = y; if (last - y <= R) near[y * W + x] = 1; }
  }
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < N; i++) {
    if (!near[i]) { data[i * C + 3] = 0; continue; }
    if (!kept[i]) continue;
    const x = i % W, y = (i - x) / W;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }

  const pad = Math.round(Math.max(W, H) * 0.02);
  const left = Math.max(0, x0 - pad), top = Math.max(0, y0 - pad);
  const right = Math.min(W - 1, x1 + pad), bottom = Math.min(H - 1, y1 + pad);
  return sharp(data, { raw: { width: W, height: H, channels: C } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .png()
    .toBuffer();
}

/** First opaque row of an RGBA image. */
async function firstOpaqueRow(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * channels + 3] > 200) return { row: y, width, height };
    }
  }
  return { row: 0, width, height };
}

/**
 * How much empty sky every cutout shares, so the same amount comes off each.
 *
 * Measured rather than hard-coded: re-render a machine or add one and the crop
 * follows. Taking the MINIMUM across the set — with a pad — is what keeps the
 * shared stage: every machine loses the same number of pixels, so their relative
 * sizes and positions are untouched, and the tallest keeps its clearance.
 */
async function skyCrop(files, pad = 0.03) {
  if (!files.length) return null;
  const boxes = await Promise.all(files.map(firstOpaqueRow));
  const { width, height } = boxes[0];
  if (boxes.some((b) => b.width !== width || b.height !== height)) {
    console.log('[stage] cutouts differ in size; skipping the shared sky crop');
    return null;
  }
  const top = Math.max(0, Math.min(...boxes.map((b) => b.row)) - Math.round(height * pad));
  if (top < 8) return null;
  console.log(
    `[stage] ${top}px of shared empty sky removed from the top ` +
    `(${((100 * top) / height).toFixed(1)}% of the canvas)`,
  );
  return { left: 0, top, width, height: height - top };
}

/**
 * Fade the studio floor out at the bottom edge — and only the floor.
 *
 * Cropping to the machine leaves the shadow-catcher's floor cut off square,
 * which paints a faint but perfectly straight line across the hero where the
 * image ends. A plain gradient mask would fix it and take the machine with it:
 * DTF's chassis reaches the last row of pixels.
 *
 * The two are separable by opacity. The machine is opaque; the floor and its
 * shadow are not. So the ramp is applied to alpha only where alpha is already
 * partial, and the machine passes through untouched.
 */
async function fadeFloor(buffer, band = 0.14, solid = 200) {
  const img = sharp(buffer).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const from = Math.round(height * (1 - band));
  for (let y = from; y < height; y++) {
    const k = 1 - (y - from) / (height - from);
    for (let x = 0; x < width; x++) {
      const a = (y * width + x) * channels + 3;
      if (data[a] < solid) data[a] = Math.round(data[a] * k);
    }
  }
  return sharp(data, { raw: { width, height, channels } }).png().toBuffer();
}

async function build(file, { role = 'machine', dest, crop }) {
  const widths = LADDERS[role] ?? LADDERS.machine;
  const base = dest ?? path.basename(file).replace(/\.[^.]+$/, '');
  const dir = path.join(OUT, path.dirname(dest ?? ''));
  await mkdir(dir, { recursive: true });

  const src = await normalise(file, role, crop);
  const meta = await src.metadata();
  const results = [];
  const emitted = [];

  // Never upscale; but a 359 px catalogue picture is smaller than the first
  // rung, so it gets one rung at its own width rather than none.
  const rungs = widths.filter((w) => !(meta.width && w > meta.width * 1.05));
  if (!rungs.length && meta.width) rungs.push(meta.width);

  for (const w of rungs) {
    emitted.push(w);
    const resized = src.clone().resize({ width: w, withoutEnlargement: true });
    for (const [fmt, opts] of [
      // Effort 4, not 6: 2.5x faster for ~4% larger files. At 6 a Vercel
      // build spent ~20 s per studio photo, about 14 minutes per deploy.
      ['avif', { quality: QUALITY.avif, effort: 4 }],
      ['webp', { quality: QUALITY.webp, effort: 5 }],
      ['jpeg', { quality: QUALITY.jpeg, mozjpeg: true }],
    ]) {
      const out = path.join(OUT, `${base}-${w}.${fmt === 'jpeg' ? 'jpg' : fmt}`);
      if (!FORCE && existsSync(out)) continue;
      // Flatten on the format clone, never on `resized` — the same pipeline
      // feeds AVIF and WebP, and flattening upstream would strip their alpha too.
      const encoder = fmt === 'jpeg' && meta.hasAlpha
        ? resized.clone().flatten({ background: JPEG_MATTE })
        : resized.clone();
      const info = await encoder[fmt](opts).toFile(out);
      results.push({ file: path.relative(OUT, out), bytes: info.size, width: w, fmt });
    }
  }

  // A version from the bytes actually served. /img/ is cached as immutable
  // for a year, so a photo that changes under the same name would never reach
  // a browser that saw the old one; the page adds ?v=<this> to every URL.
  const h = createHash('sha1');
  for (const w of emitted) for (const ext of ['avif', 'webp', 'jpg']) {
    const f = path.join(OUT, `${base}-${w}.${ext}`);
    if (existsSync(f)) h.update(readFileSync(f));
  }
  const v = h.digest('hex').slice(0, 10);

  const dims = await sharp(await src.clone().toBuffer()).metadata();
  // Record the widths actually written, never the requested ladder: a 1100 px
  // render skips the 1200 and 1800 rungs, and a srcset advertising files that
  // do not exist is a 404 the browser only reveals at the largest breakpoint.
  return { base, intrinsic: { w: dims.width, h: dims.height }, emitted, v, results };
}

async function main() {
  const jobs = [];

  // Mirror the whole path under assets/renders so machines/<family>/cutout/…
  // stays distinct from machines/<family>/… — collapsing to the parent folder
  // name puts every machine's cutout in one bucket called "cutout".
  for (const file of await walk(path.join(ROOT, 'assets', 'renders'))) {
    const rel = path.relative(path.join(ROOT, 'assets', 'renders'), file).replace(/\\/g, '/');
    jobs.push({
      file,
      role: rel.includes('/cutout/') ? 'stage' : 'machine',
      dest: path.posix.join('machines', rel.replace(/\.[^.]+$/, '')),
    });
  }

  for (const file of await walk(path.join(ROOT, 'assets', 'photos'))) {
    const rel = path.relative(path.join(ROOT, 'assets', 'photos'), file).replace(/\\/g, '/');
    const stem = rel.replace(/\.[^.]+$/, '');
    jobs.push({ file, role: rel.includes('hero') ? 'hero' : 'card', dest: path.posix.join('photo', stem) });
  }

  // Vendor product pictures. One file per catalogue product; the id is the
  // file name, and the page asks the manifest for "catalogue/<id>".
  const catDir = path.join(ROOT, 'catalogue', 'images');
  if (existsSync(catDir)) {
    for (const entry of await readdir(catDir, { withFileTypes: true })) {
      if (!entry.isFile() || !/.(webp|png|jpe?g)$/i.test(entry.name)) continue;
      jobs.push({
        file: path.join(catDir, entry.name),
        role: 'catalogue',
        dest: path.posix.join('catalogue', entry.name.replace(/.[^.]+$/, '')),
      });
    }
  }

  if (!jobs.length) {
    console.log('no source images found under assets/renders, assets/photos or catalogue/images');
    return;
  }

  // One sky crop for every cutout, from the shallowest of them.
  const stage = jobs.filter((j) => j.role === 'stage');
  if (stage.length) {
    const crop = await skyCrop(stage.map((j) => j.file));
    for (const job of stage) job.crop = crop;
  }

  const manifest = {};
  let total = 0;
  // Three sources at a time; the manifest keeps the job order.
  const done = new Array(jobs.length);
  let next = 0;
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (next < jobs.length) {
      const i = next++;
      done[i] = await build(jobs[i].file, jobs[i]);
    }
  }));
  for (const [i, job] of jobs.entries()) {
    const res = done[i];
    manifest[job.dest] = { intrinsic: res.intrinsic, widths: res.emitted, v: res.v };
    const bytes = res.results.reduce((a, r) => a + r.bytes, 0);
    total += bytes;
    const src = (await stat(job.file)).size;
    console.log(
      `${job.dest.padEnd(42)} ${(src / 1024).toFixed(0).padStart(5)} KB source → ` +
      `${res.results.length} files, ${(bytes / 1024).toFixed(0)} KB total`,
    );
  }

  await writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8',
  );
  console.log(`\n${jobs.length} sources → ${(total / 1024 / 1024).toFixed(2)} MB of derivatives`);
}

await main();
