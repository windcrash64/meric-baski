/**
 * Image resolution against the generated ladder.
 *
 * Product pictures are the vendors' own photos from catalogue/images, put
 * through the same ladder as everything else by tools/build-images.mjs (they
 * land in public/img/catalogue/<id>-<width>.{avif,webp,jpg}). Templates ask
 * here what actually exists instead of rendering a broken frame.
 */

import manifest from '../../public/img/manifest.json';

const KNOWN = new Set(Object.keys(manifest as Record<string, unknown>));

export function exists(src: string): boolean {
  return KNOWN.has(toKey(src));
}

/** Normalise a content-file path ("/img/x/y.jpg") to a manifest key ("x/y"). */
export function toKey(src: string): string {
  return src.replace(/^\/img\//, '').replace(/\.[a-z]+$/i, '');
}

/** A served URL for one rung of the ladder, with its content version (see Picture.astro). */
export function imgUrl(key: string, width: number, ext: 'avif' | 'webp' | 'jpg'): string {
  const v = (manifest as Record<string, { v?: string }>)[key]?.v;
  return `/img/${key}-${width}.${ext}${v ? `?v=${v}` : ''}`;
}

/** The manifest key of a catalogue product's picture, or null if the ladder has no entry for it. */
export function productImage(id: string): string | null {
  const key = `catalogue/${id}`;
  return KNOWN.has(key) ? key : null;
}

/* One front-view catalogue photo per family, so family grids (home, menu) read
   as a set. Families not listed fall back to their first cut-out photo. */
export const FAMILY_PHOTO: Record<string, string> = {
  'uv-flatbed': 'if2513max', 'uv-hybrid': 'rm3200max', 'uv-roll': 'a-3202uv', 'uv-dtf': 'a3-uv-dtf',
  dtf: 'a301dtf', 'textile-tx': 'aj-2008tx-plus', 'eco-solvent': 'aj-1902s', specialty: 'aj-s580',
};
