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

const ROOT = path.resolve(import.meta.dirname, '../..');
const OUT = path.join(ROOT, 'tools/photos/out');
const WORK = path.join(ROOT, 'tools/photos/work');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

const [kind, ...ids] = process.argv.slice(2);

/** Forward slashes, so the path reads the same to Codex on Windows. */
const fwd = (p) => p.split(path.sep).join('/');

const MACHINE = (id) => `$imagegen Use the attached photo as the only reference. Make a clean studio product photograph of THIS EXACT machine.
Rules, in order of importance:
1. Do not change the machine. Keep its shape, proportions, panel layout, colours, stickers, labels, logos, buttons, screens, rails and every visible part exactly as in the photo. Do not add, remove, restyle, straighten or "improve" any part. If a part is unclear, keep it unclear rather than inventing detail.
2. Keep the same camera angle and perspective as the photo.
3. Remove the background and any brochure text or graphics around the machine.
4. Put the machine on a seamless light warm-grey studio background (#ECEAE6 wall rolling into a slightly darker floor) with a soft, natural contact shadow under it. Even, soft studio light.
5. Landscape 3:2, the machine filling about 80% of the width, centred.
Save the final image as PNG to: ${fwd(path.join(OUT, `${id}.png`))}`;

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
Save the final image as PNG to: ${fwd(path.join(OUT, `scene-${id}.png`))}`;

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
  const r = spawnSync('codex', ['exec', '--skip-git-repo-check', '-s', 'workspace-write', '-C', OUT, ...images, '--', prompt],
    { stdio: 'inherit', shell: process.platform === 'win32' });
  console.log(r.status === 0 ? `  done ${id}` : `  FAILED ${id} (exit ${r.status})`);
}
