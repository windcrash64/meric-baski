import { FAMILY_ROUTE, INK_FAMILY_ROUTE, path, type RouteKey } from '../src/i18n/routes';
import data from '../maven-update/catalog/catalog.json';
import type { Locale } from '../src/config/site';

export const catalog = data;
export type CatalogProduct = (typeof catalog.products)[number];
export type CatalogRoute = 'home' | 'list' | 'applications' | 'company' | 'contact' | 'quote' | 'product' | 'family' | 'sector' | 'inkFamily' | 'inks' | 'compatibility' | 'service' | 'documents' | 'privacy' | 'cookies' | 'terms';

const paths = {
  home: { tr: '', en: '' },
  list: { tr: 'makineler', en: 'machines' },
  applications: { tr: 'uygulamalar', en: 'applications' },
  inks: { tr: 'murekkep-sarf', en: 'inks-supplies' },
  privacy: { tr:'kvkk-aydinlatma-metni', en:'privacy-notice' },
  cookies: { tr:'cerez-politikasi', en:'cookie-policy' },
  terms: { tr:'kullanim-kosullari', en:'terms-of-use' },
  service: { tr: 'teknik-servis', en: 'service' },
  compatibility: { tr: 'uyumluluk', en: 'compatibility' },
  documents: { tr: 'belgeler', en: 'documents' },
  company: { tr: 'kurumsal', en: 'company' },
  contact: { tr: 'iletisim', en: 'contact' },
  quote: { tr: 'teklif-al', en: 'request-a-quote' },
} satisfies Record<Exclude<CatalogRoute, 'product' | 'family' | 'sector' | 'inkFamily'>, Record<Locale, string>>;

export function route(locale: Locale, key: CatalogRoute, id?: string): string {
  if (key === 'inkFamily') return path(INK_FAMILY_ROUTE[id as keyof typeof INK_FAMILY_ROUTE], locale);
  if (key === 'sector') return path(('applications.' + id) as RouteKey, locale);
  if (key === 'family') {
    const historical = FAMILY_ROUTE[id as keyof typeof FAMILY_ROUTE];
    return historical ? path(historical, locale) : path('machines', locale, id ? [id] : []);
  }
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
  const translated = value.replaceAll('Varnish','Vernik').replaceAll('(opt.)','(isteğe bağlı)')
    .replaceAll('Heat transfer paper','Isı transfer kâğıdı').replaceAll('individual brochure','model broşürü')
    .replaceAll('or water-based','veya su bazlı').replaceAll('3-pass;', '3 geçiş,').replaceAll('m²/h','m²/sa');
  return translated.replace(MEASUREMENT, (_match, prefix: string, numbers: string) =>
    prefix + numbers.replaceAll(',', '').replaceAll('.', ','),
  );
}
