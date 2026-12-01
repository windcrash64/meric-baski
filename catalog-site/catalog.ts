import data from '../maven-update/catalog/catalog.json';
import type { Locale } from '../src/config/site';

export const catalog = data;
export type CatalogProduct = (typeof catalog.products)[number];
export type CatalogRoute = 'home' | 'list' | 'applications' | 'company' | 'contact' | 'quote' | 'product';

const paths = {
  home: { tr: '', en: '' },
  list: { tr: 'makineler', en: 'machines' },
  applications: { tr: 'uygulamalar', en: 'applications' },
  company: { tr: 'kurumsal', en: 'company' },
  contact: { tr: 'iletisim', en: 'contact' },
  quote: { tr: 'teklif-al', en: 'request-a-quote' },
} satisfies Record<Exclude<CatalogRoute, 'product'>, Record<Locale, string>>;

export function route(locale: Locale, key: CatalogRoute, id?: string): string {
  const section = paths[key === 'product' ? 'list' : key][locale];
  const segments = [locale === 'en' ? 'en' : '', section, id && encodeURIComponent(id)];
  const pathname = segments.filter(Boolean).join('/');
  return pathname ? `/${pathname}/` : '/';
}

export function imageUrl(product: CatalogProduct): string {
  const filename = product.image?.split('/').at(-1);
  return filename ? `/catalog-images/${encodeURIComponent(filename)}` : '';
}

const NUMBER = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`;
const MEASUREMENT = new RegExp(
  String.raw`(^|[\s(])(${NUMBER}(?:\s*[×–-]\s*${NUMBER})*)(?=\s+(?:mm|cm|m|dpi|npi|nm|pL|[µμ]m|px|rpm|Hz)\b)`,
  'g',
);

export function specValue(value: string, locale: Locale): string {
  if (locale !== 'tr') return value;
  // Turkish catalogue measurements use decimal commas and ungrouped technical units.
  return value.replace(MEASUREMENT, (_match, prefix: string, numbers: string) =>
    prefix + numbers.replaceAll(',', '').replaceAll('.', ','),
  );
}
