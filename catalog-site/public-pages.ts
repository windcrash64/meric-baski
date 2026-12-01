import { catalog, route, type CatalogRoute } from './catalog';
import { LOCALES, type Locale } from '../src/config/site';

type Page = { locale: Locale; kind: CatalogRoute; id?: string; path: string };
export function publicPages(): Page[] {
  const kinds = ['home', 'list', 'applications', 'company', 'contact', 'quote'] as const;
  return LOCALES.flatMap(locale => [
    ...kinds.map(kind => ({ locale, kind, path: route(locale, kind) })),
    ...catalog.products.map(p => ({ locale, kind: 'product' as const, id: p.id, path: route(locale, 'product', p.id) })),
  ]);
}
