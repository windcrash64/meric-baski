// @ts-nocheck — standalone Node script, run outside the Astro build.
/**
 * Redo brochure photos with gpt-image-2 through the Codex CLI ($imagegen),
 * on the ChatGPT plan — no API key.
 *
 *   node tools/photos/redo.mjs machine a-6090-uv aj-2513-uv …   # product photos
 *   node tools/photos/redo.mjs scene textile signage …           # illustrative output scenes
 *
 * Results land in tools/photos/out/. NOTHING here is published: a redone
 * product photo only reaches the site after a side-by-side check against the
 * brochure original (tools/photos/sheet.mjs) and a manual accept, because a
 * photo that changes the machine is a false picture of the product.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import os from 'node:os';

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'tools/photos/out');
const WORK = path.join(ROOT, 'tools/photos/work');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

const [kind, ...ids] = process.argv.slice(2);

/** Forward slashes, so the path reads the same to Codex on Windows. */
const fwd = (p) => p.split(path.sep).join('/');

/* Per-machine extras. Third-party artwork printed on media in a brochure photo
   (cartoon characters, other brands' logos) is not the maker's to license, so
   it is swapped for neutral print; the machine itself still may not change. */
const EXTRA = {
  'dtf-super-6202-6203-6204': 'Exception for the printed film only: replace the cartoon characters and slogans printed on the film with neutral colourful abstract stickers (circles, stripes, leaves), same layout and size. The machine stays exactly as in the photo.',
  'mf-9060e': 'The three small yellow stickers under the two round buttons and the emergency stop carry mixed Chinese and English text. Copy them pixel-faithfully as in the photo: do not translate, rewrite or sharpen their lettering; leave them as soft and unreadable as they are.',
};

const MACHINE = (id) => `$imagegen Use the attached photo as the only reference. Make a clean studio product photograph of THIS EXACT machine.
Rules, in order of importance:
1. Do not change the machine. Keep its shape, proportions, panel layout, colours, stickers, labels, logos, buttons, screens, rails and every visible part exactly as in the photo. Do not add, remove, restyle, straighten or "improve" any part. If a part is unclear, keep it unclear rather than inventing detail.
2. Keep the exact height-to-width proportions of every part: do not compress, stretch, shorten or widen anything. If the frame is too narrow, add more background instead.
3. Keep the same camera angle and perspective as the photo.
4. Remove the background and any brochure text, callout lines, dots or graphics around the machine.${EXTRA[id] ? `\n${EXTRA[id]}` : ''}
5. Put the machine on a seamless light warm-grey studio background (#ECEAE6 wall rolling into a slightly darker floor) with a soft, natural contact shadow under it. Even, soft studio light.
6. Landscape 3:2, the machine filling about 80% of the width, centred.
Do not try to save or move the file; just generate it.`;

const SCENES = {
  textile: 'A neat stack of folded cotton t-shirts with a colourful printed graphic on the top one, on a clean workshop table, a heat press partly visible behind, daylight.',
  small: 'Printed promotional items on a workbench: white mugs with a colourful pattern, phone cases, pens, a few acrylic keyrings, all freshly printed, daylight.',
  rigid: 'Freshly printed rigid panels leaning against a workshop wall: a wooden board, a glass panel and an acrylic sheet with colourful printed patterns, daylight.',
  roll: 'A large printed vinyl banner partly unrolled on a workshop floor beside a roll of white media, colourful abstract print, daylight.',
  label: 'Rolls of printed product labels and a few printed cardboard boxes on a packing table, colourful but generic designs, daylight.',
  vehicle: 'A white delivery van in a workshop with a colourful printed wrap being applied to its side panel, no people, daylight.',
};
const SCENE = (id) => `$imagegen Documentary-style photograph for a printing-machine dealer's website. ${SCENES[id]}
No readable text, no brand names or logos, no faces. Natural colours, realistic textures, slight depth of field, 3:2 landscape.
Do not try to save or move the file; just generate it.`;

for (const id of ids) {
  let prompt, images = [];
  if (kind === 'machine') {
    const src = path.join(ROOT, 'catalogue/images', `${id}.webp`);
    if (!fs.existsSync(src)) { console.error('no source', src); continue; }
    const png = path.join(WORK, `${id}.png`);
    await sharp(src).flatten({ background: '#ffffff' }).png().toFile(png);
    prompt = MACHINE(id); images = ['-i', png];
  } else if (kind === 'scene') {
    if (!SCENES[id]) { console.error('unknown scene', id); continue; }
    prompt = SCENE(id);
  } else { console.error('usage: redo.mjs machine|scene <ids…>'); process.exit(1); }

  console.log(`→ ${kind} ${id}`);
  const started = Date.now();
  // The prompt goes in on stdin ("-"): on Windows codex is a .cmd shim that
  // needs a shell, and a shell splits a long prompt into separate arguments.
  // Per-run only (nothing saved to ~/.codex): writes are confined to OUT, and a
  // non-interactive run cannot answer approval prompts, so it asks none.
  const r = spawnSync('codex', ['exec', '--skip-git-repo-check',
    '-c', 'approval_policy=never', '-c', 'sandbox_mode=workspace-write',
    '-C', fwd(OUT), ...images.map(fwd), '-'],
    { input: prompt, stdio: ['pipe', 'inherit', 'inherit'], shell: process.platform === 'win32' });
  // Codex's sandbox is read-only on this machine, so the image stays in its
  // own folder. Take the newest PNG written there since this run started.
  const GEN = path.join(os.homedir(), '.codex', 'generated_images');
  const fresh = [];
  const walk = (d) => { for (const e of fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.png') && fs.statSync(p).mtimeMs >= started) fresh.push(p);
  } };
  walk(GEN);
  fresh.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  const dest = path.join(OUT, kind === 'scene' ? `scene-${id}.png` : `${id}.png`);
  if (fresh[0]) { fs.copyFileSync(fresh[0], dest); console.log(`  saved ${dest}`); }
  else console.log(`  FAILED ${id}: no image (exit ${r.status})`);
}
