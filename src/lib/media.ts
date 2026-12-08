/**
 * Image resolution against the generated ladder.
 *
 * Product pictures are the vendors' own photos from catalogue/images, put
 * through the same ladder as everything else by tools/build-images.mjs (they
 * land in public/img/catalogue/<id>-<width>.{avif,webp,jpg}). Templates ask
 * here what actually exists instead of rendering a broken frame.
 */

import fs from 'node:fs';
import path from 'node:path';
import manifest from '../../public/img/manifest.json';

const KNOWN = new Set(Object.keys(manifest as Record<string, unknown>));

export function exists(src: string): boolean {
  return KNOWN.has(toKey(src));
}

/** Normalise a content-file path ("/img/x/y.jpg") to a manifest key ("x/y"). */
export function toKey(src: string): string {
  return src.replace(/^\/img\//, '').replace(/\.[a-z]+$/i, '');
}

/** The manifest key of a catalogue product's picture, or null if the ladder has no entry for it. */
export function productImage(id: string): string | null {
  const key = `catalogue/${id}`;
  return KNOWN.has(key) ? key : null;
}

/**
 * True when the product's picture is a studio redo (catalogue/studio/<id>.jpg,
 * checked against the brochure original and accepted by hand). Those are a
 * full frame with their own backdrop, so templates drop the cut-out panel.
 */
export function isStudio(id: string): boolean {
  return fs.existsSync(path.resolve(process.cwd(), 'catalogue', 'studio', `${id}.jpg`));
}
