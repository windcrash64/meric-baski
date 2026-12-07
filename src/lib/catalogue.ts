/**
 * The product catalogue, read straight from `catalogue/`.
 *
 * One source for the whole site: the JSON files in `catalogue/` (one per
 * family, plus config.json, families.json and specs.json). Nothing here copies
 * a spec value into another format; everything is read at build time and the
 * helpers below only choose, format and hide.
 *
 * Three rules this module enforces for every template:
 *
 *  1. The manufacturer is data, not markup. Names reach a page only through
 *     `brandName()` / `text()`, and both honour `showManufacturerBrand` in
 *     catalogue/config.json. Flip it to false and no page renders a maker.
 *  2. Null means "not printed on the sheet". Helpers return null for it and
 *     templates leave the row out; nothing is ever shown as "undefined".
 *  3. No prices. The data has none (the validator checks), and this module
 *     never invents a cost field.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import type { Locale } from '../config/site';

/* --- types ---------------------------------------------------------------- */

export type L = { tr: string; en: string };
type Source = { file: string; page: number };

export interface SpecValue {
  value: number | string;
  unit: string | null;
  text: L;
  raw: string;
  source: Source;
  translated?: boolean;
  count?: number | null;
  model?: string | null;
  options?: string | null;
}

export interface SpeedValue {
  mode: L;
  colors: string | null;
  passes: number | null;
  resolution: string | null;
  value: number | string | null;
  unit: string | null;
  raw: string;
  source: Source;
}

export interface ExtraValue {
  key: string;
  label: L;
  text: L;
  source: Source;
}

export type Scope = 'primary' | 'series-catalogue' | 'accessory';

export interface Product {
  id: string;
  slug: string;
  brand: string;
  model: string;
  variant: L | null;
  family: string;
  scope: Scope;
  summary: L;
  printsOn: (L & { source: Source }) | null;
  applications: { tr: string[]; en: string[]; source: Source } | null;
  specs: Record<string, SpecValue | null>;
  speeds: SpeedValue[];
  extras: ExtraValue[];
  image: {
    web: string;
    width: number;
    height: number;
    transparent: boolean;
    alt: L;
    source: Source;
  };
  sources: Array<{ file: string; pages: number[] }>;
}

export interface Family {
  id: string;
  label: L;
  file: string;
  products: Product[];
}

/* --- load ------------------------------------------------------------------ */

// From the working directory, not import.meta.url: this module is bundled
// before it runs (same reason as lib/media.ts). `astro build` runs at the root.
export const CATALOGUE_DIR = path.resolve(process.cwd(), 'catalogue');

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(path.join(CATALOGUE_DIR, file), 'utf8')) as T;
}

interface Config {
  showManufacturerBrand: boolean;
  manufacturerDisplayNames: Record<string, string>;
}

export const config = readJson<Config>('config.json');
const specDefs = readJson<{ order: string[]; labels: Record<string, L> }>('specs.json');
const familyIndex = readJson<{ families: Array<{ id: string; label: L; file: string }> }>('families.json');

const SCOPE_ORDER: Record<Scope, number> = { primary: 0, 'series-catalogue': 1, accessory: 2 };

/** Families in the order families.json gives; products primary-first, file order kept inside a scope. */
export const families: Family[] = familyIndex.families.map((f) => {
  const { products } = readJson<{ products: Product[] }>(f.file);
  const sorted = products
    .map((p, i) => ({ p, i }))
    .sort((a, b) => SCOPE_ORDER[a.p.scope] - SCOPE_ORDER[b.p.scope] || a.i - b.i)
    .map((x) => x.p);
  return { id: f.id, label: f.label, file: f.file, products: sorted };
});

export const products: Product[] = families.flatMap((f) => f.products);

const byId = new Map(products.map((p) => [p.id, p]));
const familyById = new Map(families.map((f) => [f.id, f]));

export function getProduct(id: string): Product | undefined {
  return byId.get(id);
}

export function getFamily(id: string): Family | undefined {
  return familyById.get(id);
}

export const SPEC_ORDER = specDefs.order;
export const specLabel = (key: string, locale: Locale): string => specDefs.labels[key]?.[locale] ?? key;

/* --- manufacturer switch ---------------------------------------------------- */

export const SHOW_BRAND = config.showManufacturerBrand === true;

/** The maker's name for display, or null when the switch is off. */
export function brandName(p: Pick<Product, 'brand'>): string | null {
  if (!SHOW_BRAND) return null;
  return config.manufacturerDisplayNames[p.brand] ?? p.brand;
}

const BRAND_KEYS = Object.keys(config.manufacturerDisplayNames);
const BRAND_RE = new RegExp(`\\b(${BRAND_KEYS.join('|')}|AINKJET)\\b`, 'gi');

/**
 * Free text from the catalogue (summaries, spec text) with maker names applied.
 * Switch on: the display name from config. Switch off: the name is cut out, so
 * "LANQI FG3220PRO is a flatbed…" reads "FG3220PRO is a flatbed…".
 */
export function text(s: string): string {
  return s
    .replace(BRAND_RE, (m) => {
      if (!SHOW_BRAND) return '';
      const key = BRAND_KEYS.find((k) => k.toLowerCase() === m.toLowerCase());
      return key ? config.manufacturerDisplayNames[key] : m;
    })
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.;:])/g, '$1')
    .trim();
}

export const loc = (v: L, locale: Locale): string => text(v[locale]);

/* --- labels ------------------------------------------------------------------ */

export function familyLabel(id: string, locale: Locale): string {
  return getFamily(id)?.label[locale] ?? id;
}

export function summary(p: Product, locale: Locale): string {
  return text(p.summary[locale]);
}

export function variant(p: Product, locale: Locale): string | null {
  return p.variant ? text(p.variant[locale]) : null;
}

/** The model plus its variant, for titles and alt text. */
export function fullName(p: Product, locale: Locale): string {
  const v = variant(p, locale);
  return v ? `${p.model} (${v})` : p.model;
}

/* --- numbers ------------------------------------------------------------------ */

const fmt = (n: number, locale: Locale, opts: Intl.NumberFormatOptions = {}) =>
  new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', opts).format(n);

/** Speed in m2/h as a number, or null when the sheet gives time per sheet instead. */
export function speedNumber(s: SpeedValue): number | null {
  return typeof s.value === 'number' ? s.value : null;
}

/** The fastest stated mode, for headline figures. Null when no mode carries a rate. */
export function bestSpeed(p: Product): SpeedValue | null {
  let best: SpeedValue | null = null;
  for (const s of p.speeds) {
    const n = speedNumber(s);
    if (n !== null && (best === null || n > (best.value as number))) best = s;
  }
  return best;
}

export function speedUnit(locale: Locale): string {
  return locale === 'tr' ? 'm²/sa' : 'm²/h';
}

export function speedLabel(s: SpeedValue, locale: Locale): string {
  const n = speedNumber(s);
  return n === null ? '—' : `${fmt(n, locale)} ${speedUnit(locale)}`;
}

/* --- compact spec values for cards and hero metrics ----------------------------- */

const NUMERIC_VALUE = /^[\d.,\s x×*\-–/]+$/;
const COMPACT_MAX = 44;

/**
 * A short, locale-correct rendering of a spec, or null when none exists.
 *
 * Numbers and plain dimension strings are rebuilt from value + unit so a TR
 * page gets a decimal comma. Anything else falls back to the sheet's own `text`
 * for the locale, but only if it is short enough to sit in a card: a 120
 * character sentence is a table row, not a headline.
 *
 * Series-catalogue widths ("1.9 m class") are NOT maximum widths. They are
 * rendered as a class label, never as "1900 mm".
 */
export function compact(p: Product, key: string, locale: Locale): string | null {
  const s = p.specs[key];
  if (!s) return null;
  const tx = cleanSpecText(key, text(s.text[locale]), locale);

  if (key === 'printWidth' && /class|sınıf/i.test(s.text.en) && typeof s.value === 'number') {
    return `${fmt(s.value / 1000, locale)} m ${locale === 'tr' ? 'sınıfı' : 'class'}`;
  }
  if (key === 'printHeads') {
    if (s.count && s.model) return `${s.count} × ${s.model}`;
    return tx.length <= COMPACT_MAX ? tx : (s.model ?? null);
  }
  if (typeof s.value === 'number') {
    const grouped = s.unit && /^(mm|cm|dpi)$/i.test(s.unit) ? { useGrouping: false } : {};
    return `${fmt(s.value, locale, grouped)}${s.unit ? ` ${s.unit}` : ''}`;
  }
  if (typeof s.value === 'string' && NUMERIC_VALUE.test(s.value) && s.unit) {
    return `${s.value.replace(/\s*x\s*/gi, ' × ')} ${s.unit}`;
  }
  return tx.length <= COMPACT_MAX ? tx : null;
}

export interface Metric {
  key: string;
  label: string;
  value: string;
  unit?: string;
}

/** Up to `n` headline figures, taken from whatever the sheet actually printed. */
export function headlineMetrics(p: Product, locale: Locale, n = 4): Metric[] {
  const tr = locale === 'tr';
  const out: Metric[] = [];

  const size = compact(p, 'printArea', locale) ?? compact(p, 'printWidth', locale);
  if (size) {
    out.push({
      key: 'size',
      label: p.specs.printArea
        ? (p.family === 'cutting-table' ? (tr ? 'Kesim alanı' : 'Cutting area') : specLabel('printArea', locale))
        : specLabel('printWidth', locale),
      value: size,
    });
  }
  const heads = compact(p, 'printHeads', locale);
  if (heads) out.push({ key: 'heads', label: specLabel('printHeads', locale), value: heads });
  const colors = compact(p, 'colors', locale);
  if (colors) out.push({ key: 'colors', label: specLabel('colors', locale), value: colors });
  const sp = bestSpeed(p);
  if (sp) {
    out.push({
      key: 'speed',
      label: tr ? 'En yüksek hız' : 'Top speed',
      value: fmt(sp.value as number, locale),
      unit: `${speedUnit(locale)}${sp.passes ? ` · ${sp.passes} ${tr ? 'geçiş' : 'pass'}` : ''}`,
    });
  }
  for (const key of ['mediaThickness', 'inkType', 'resolution', 'mediaWidth']) {
    if (out.length >= n) break;
    const v = compact(p, key, locale);
    if (v) out.push({ key, label: specLabel(key, locale), value: v });
  }
  return out.slice(0, n);
}

/* --- spec display text ------------------------------------------------------------ */

/**
 * The sheet's text for a spec, written for a table row that already has a label.
 *
 * The catalogue records what each brochure line said, so a value often repeats
 * its own label ("Baskı alanı" | "Baskı boyutu (G x D) 2500 x 1300 mm") or
 * carries a note about the PDF rather than the machine ("(tabloda … satırı)").
 * Both are right in the data and wrong on a page. This only removes words; it
 * never changes a figure, and catalogue/*.json is not touched.
 */
const LEAD: Record<string, { tr: string[]; en: string[] }> = {
  printArea: { tr: ['Azami baskı boyutu', 'Baskı alanı', 'Baskı boyutu'], en: ['Max print size', 'Print area', 'Printing size'] },
  printWidth: { tr: ['Baskı genişliği'], en: ['Printing width', 'Print width'] },
  mediaWidth: { tr: ['Malzeme genişliği'], en: ['Media width'] },
  mediaThickness: { tr: ['Malzeme kalınlığı'], en: ['Media thickness'] },
  colors: { tr: ['Renkler'], en: ['Colors', 'Colours'] },
  resolution: { tr: ['Baskı çözünürlüğü'], en: ['Printing resolution'] },
  power: { tr: ['Güç kaynağı'], en: ['Power supply'] },
  environment: { tr: ['Çalışma ortamı'], en: [] },
  dimensions: { tr: ['Makine ölçüleri', 'Ölçüler'], en: ['Machine dimensions', 'Printer dimensions', 'Machine size', 'Dimensions'] },
  weight: { tr: ['Ağırlık'], en: ['Weight'] },
  packing: { tr: ['Ambalaj ölçüleri', 'Ambalaj'], en: ['Packing dimensions', 'Packing size', 'Package', 'Packing'] },
  fileFormats: { tr: ['Dosya biçimleri'], en: ['File formats'] },
  mediaWeight: { tr: ['Malzeme ağırlığı'], en: ['Media weight'] },
};

/** The label repeated after the number: "3.220 mm medya genişliği". */
const TRAIL: Record<string, { tr: string[]; en: string[] }> = {
  printArea: { tr: ['baskı alanı'], en: ['print size'] },
  printWidth: { tr: ['baskı genişliği'], en: ['print width'] },
  mediaWidth: { tr: ['medya genişliği'], en: ['media width'] },
  mediaThickness: { tr: ['baskı kalınlığı'], en: ['printing thickness'] },
  mediaWeight: { tr: ['medya ağırlığı'], en: ['media weight'] },
};

/** A bracketed remark about the brochure, not the machine. */
const PROVENANCE = /\s*\((?=[^()]*(?:tablo|kağıtta|katalog|kapakta|sayfada|basıl|table|printed|catalogue|cover|labelled|labels))[^()]*(?:\([^()]*\)[^()]*)*\)/gi;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function cleanSpecText(key: string, raw: string, locale: Locale): string {
  let s = raw;

  // "The "Printing Width" row reads 3200*2000mm, i.e. a print area of 3200 x 2000 mm"
  s = s.replace(/^.*?(?:yani baskı alanı|i\.e\. a print area of)\s+/i, '');
  // 'Tabloda "Color, W, color, V" olarak yazılı'
  s = s.replace(/^Tabloda\s+"([^"]+)"\s+olarak yazılı$/i, '$1');
  // Series widths keep their "class, not a maximum" note; every other
  // bracketed remark about the brochure goes.
  if (!(key === 'printWidth' && /sınıfı \(katalogdaki|class \(size label/i.test(s))) s = s.replace(PROVENANCE, '');
  // Ink type: "(UV rulodan ruloya yazıcı)" names the machine, not the ink.
  if (key === 'inkType') s = s.replace(/\s*\([^()]*(?:yazıcı|printer)\)/gi, '');

  const lead = LEAD[key]?.[locale] ?? [];
  for (let pass = 0; pass < 2; pass++) {
    for (const l of lead) {
      const m = s.match(new RegExp(`^${esc(l)}(?=[\\s:(]|$)\\s*:?\\s*`, 'i'));
      if (!m || m[0].length === s.length) continue;
      s = s.slice(m[0].length);
      // A qualifier that followed the label moves behind the figure:
      // "(G x D) 2500 x 1300 mm" → "2500 x 1300 mm (G x D)".
      const q = s.match(/^(\([^()]+\))\s+(.+)$/);
      if (q) s = q[2].endsWith(')') ? `${q[2]}, ${q[1].slice(1, -1)}` : `${q[2]} ${q[1]}`;
      break;
    }
  }
  // English leftovers inside a Turkish value ("Makine ölçüleri Machine dimensions L5700…").
  if (key === 'dimensions') {
    s = s.replace(/^(Machine dimensions|Machine size)\s+/i, '');
    if (locale === 'tr') s = s.replace(/with lifting beam installed/i, 'kaldırma kirişi takılıyken');
  }

  for (const t of TRAIL[key]?.[locale] ?? []) {
    s = s.replace(new RegExp(`((?:mm|cm|kg|m|in\\.?)\\)?)\\s+${esc(t)}(?=\\s|$|\\))`, 'i'), '$1');
  }

  s = s.replace(/\s{2,}/g, ' ').trim();
  return s ? s.charAt(0).toLocaleUpperCase(locale === 'tr' ? 'tr-TR' : 'en-GB') + s.slice(1) : raw;
}

/** A spec's display text for the locale, or null when the sheet left it empty. */
export function specText(p: Product, key: string, locale: Locale): string | null {
  const s = p.specs[key];
  return s ? cleanSpecText(key, text(s.text[locale]), locale) : null;
}

/* --- spec rows for the table ------------------------------------------------------ */

export interface SpecRow {
  key: string;
  label: string;
  value: string;
}

/** Every non-null spec, in specs.json order. Empty slots are left out, never shown. */
export function specRows(p: Product, locale: Locale): SpecRow[] {
  return SPEC_ORDER.flatMap((key) => {
    const s = p.specs[key];
    if (!s) return [];
    return [{ key, label: specLabel(key, locale), value: cleanSpecText(key, text(s.text[locale]), locale) }];
  });
}

/** How many of the 19 slots the sheet filled. Drives the "short sheet" note. */
export function specCount(p: Product): number {
  return SPEC_ORDER.filter((k) => p.specs[k]).length;
}

/* --- extras ------------------------------------------------------------------------ */

/**
 * Provenance notes that ended up in `extras` ("the table gives two values",
 * "the brochure shows a logo") and supplier terms from the internal quotation.
 * They describe the PDF, not the machine, so they stay off public pages.
 */
const HIDDEN_EXTRA_KEYS = new Set([
  'brand-oric', 'printhead-note', 'packing-weight', 'diagram-dims', '3216-variant',
  'catalogue-advantages', 'multi-layer', 'free-blades', 'free-parts',
]);
const META_TEXT = /^(Tabloda|Ürün görselinde|Kapakta|Sayfa \d|Katalogdaki|Broşürde)/;

export function visibleExtras(p: Product, locale: Locale): Array<{ key: string; label: string; text: string }> {
  return p.extras
    .filter((e) => !HIDDEN_EXTRA_KEYS.has(e.key) && !META_TEXT.test(e.text.tr))
    .map((e) => ({ key: e.key, label: text(e.label[locale]), text: text(e.text[locale]) }));
}

/* --- ink type ----------------------------------------------------------------------- */

/**
 * The catalogue holds no ink products, only what each sheet says its machine
 * uses. The ink section of the site is built from that: one entry per ink
 * process, listing the machines and the exact ink line the sheet prints.
 */
export const INK_PROCESS_ORDER = ['uv', 'uv-dtf', 'dtf', 'sublimation', 'eco-solvent', 'other'] as const;
export type InkProcess = (typeof INK_PROCESS_ORDER)[number];

export const INK_PROCESS_LABEL: Record<InkProcess, L> = {
  uv: { tr: 'UV mürekkep', en: 'UV ink' },
  'uv-dtf': { tr: 'UV DTF mürekkep', en: 'UV DTF ink' },
  dtf: { tr: 'DTF pigment mürekkep', en: 'DTF pigment ink' },
  sublimation: { tr: 'Süblimasyon mürekkebi', en: 'Sublimation ink' },
  'eco-solvent': { tr: 'Eko solvent mürekkep', en: 'Eco-solvent ink' },
  other: { tr: 'Etiket ve özel baskı mürekkebi', en: 'Label and specialty ink' },
};

export function inkProcess(p: Product): InkProcess | null {
  switch (p.family) {
    case 'uv-flatbed':
    case 'uv-hybrid':
    case 'uv-roll':
      return 'uv';
    case 'uv-dtf':
      return 'uv-dtf';
    case 'dtf':
      return 'dtf';
    case 'textile-tx':
      return 'sublimation';
    case 'eco-solvent':
      return 'eco-solvent';
    case 'label':
    case 'specialty':
      return p.specs.inkType ? 'other' : null;
    default:
      return null; // cutting table, DTF accessories: no ink
  }
}

/* --- sectors -------------------------------------------------------------------------- */

/**
 * Which families serve which sector. This is an editorial mapping (the catalogue
 * has no sector field), kept in one place and checked against real family ids.
 */
export const SECTOR_FAMILIES: Record<string, string[]> = {
  signage: ['uv-flatbed', 'uv-hybrid', 'uv-roll', 'eco-solvent'],
  packaging: ['label', 'uv-dtf', 'cutting-table'],
  interior: ['uv-flatbed', 'uv-hybrid', 'specialty'],
  industrial: ['uv-flatbed', 'uv-dtf', 'specialty'],
  textile: ['textile-tx', 'dtf', 'dtf-accessory'],
  vehicle: ['eco-solvent', 'cutting-table'],
};

for (const [sector, ids] of Object.entries(SECTOR_FAMILIES)) {
  for (const id of ids) {
    if (!familyById.has(id)) throw new Error(`SECTOR_FAMILIES.${sector}: unknown family "${id}"`);
  }
}

/** Products a sector page lists: the ones with their own spec sheet, then the rest of those families. */
export function sectorProducts(sector: string): Product[] {
  const ids = SECTOR_FAMILIES[sector] ?? [];
  return ids.flatMap((id) => getFamily(id)?.products ?? []);
}

/* --- images ----------------------------------------------------------------------------- */

/** Manifest key of a product picture, as tools/build-images.mjs writes it. */
export const imageKey = (p: Pick<Product, 'id'>): string => `catalogue/${p.id}`;
