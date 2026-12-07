/**
 * Machine size, read from the brochure's own "dimensions" line.
 *
 * Brochures write it a dozen ways ("2100*1450*1350mm", "L5590*W2781*H1500mm",
 * "4580(W)x970(D)x1580(H) mm", "Bare metal body 5596x1614x1600 mm; with
 * extension platform …"). We take the FIRST three-number group, in the order
 * the sheet gives it: across × depth × height. Nothing is estimated; a sheet
 * without a parsable triple simply gets no drawing.
 */
import type { Product } from './catalogue';

export interface Size {
  /** Across the front, mm. */
  w: number;
  /** Front to back, mm. */
  d: number;
  /** Floor to top, mm. */
  h: number;
}

const NUM = String.raw`(\d{1,2}[.,]\d{3}|\d{3,5})`;
const SEP = String.raw`\s*(?:\([A-Za-z]\))?\s*[x×*]\s*[LWHD]?\s*`;
const TRIPLE = new RegExp(`[LWHD]?\\s*${NUM}${SEP}${NUM}${SEP}${NUM}`, 'i');

const n = (s: string) => Number(s.replace(/[.,]/g, ''));

export function parseSize(raw: string | null | undefined): Size | null {
  if (!raw) return null;
  const m = raw.replace(/（|）/g, '').match(TRIPLE);
  if (!m) return null;
  const [w, d, h] = [n(m[1]), n(m[2]), n(m[3])];
  // Sanity: a machine between 20 cm and 12 m in every direction.
  if ([w, d, h].some((v) => !(v >= 200 && v <= 12000))) return null;
  return { w, d, h };
}

export function machineSize(p: Product): Size | null {
  const dim = (p.specs as Record<string, any>)?.dimensions;
  if (!dim) return null;
  return parseSize(typeof dim.value === 'string' ? dim.value : null) ?? parseSize(dim.raw);
}

export function packingSize(p: Product): Size | null {
  const pk = (p.specs as Record<string, any>)?.packing;
  if (!pk) return null;
  return parseSize(typeof pk.value === 'string' ? pk.value : null) ?? parseSize(pk.raw);
}

/** "4.888" in Turkish, "4,888" in English. */
export const mm = (v: number, locale: 'tr' | 'en') =>
  v.toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB');

/** Metres to one decimal, locale decimal mark. */
export const m1 = (v: number, locale: 'tr' | 'en') =>
  (v / 1000).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
