/**
 * Product catalogues (PDF) built by tools/docs/build-docs.mjs from the makers'
 * brochures. catalogue/docs.json says which brochure covers which products;
 * public/docs/docs.json records what was actually built (pages, bytes). A
 * catalogue is offered only if its file was built.
 */
import type { Locale } from '../config/site';
import cfg from '../../catalogue/docs.json';
import built from '../../public/docs/docs.json';

export interface Doc {
  slug: string;
  title: string;
  href: string;
  pages: number;
  bytes: number;
  products: string[];
  /** Page 1 as a thumbnail (tools/docs/covers.mjs), if it was rendered. */
  cover: { src: string; w: number; h: number } | null;
}

const BUILT = built as Record<string, { pages: number; bytes: number; cover?: { w: number; h: number } }>;

export function allDocs(locale: Locale): Doc[] {
  return cfg.docs
    .filter((d) => BUILT[d.slug])
    .map((d) => ({
      slug: d.slug,
      title: d.title[locale],
      href: `/docs/${d.slug}.pdf`,
      pages: BUILT[d.slug].pages,
      bytes: BUILT[d.slug].bytes,
      products: d.products,
      cover: BUILT[d.slug].cover ? { src: `/docs/covers/${d.slug}.webp`, ...BUILT[d.slug].cover! } : null,
    }));
}

/** Catalogues that cover a product: its own sheet first, series catalogues after. */
export function docsFor(productId: string, locale: Locale): Doc[] {
  return allDocs(locale)
    .filter((d) => d.products.includes(productId))
    .sort((a, b) => a.products.length - b.products.length);
}

export function docMeta(d: Doc, locale: Locale): string {
  const mb = new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-GB', { maximumFractionDigits: 1 }).format(d.bytes / 1048576);
  return locale === 'tr' ? `PDF · ${d.pages} sayfa · ${mb} MB` : `PDF · ${d.pages} ${d.pages === 1 ? 'page' : 'pages'} · ${mb} MB`;
}
