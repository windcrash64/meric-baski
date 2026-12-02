import { catalog, route, type CatalogRoute } from './catalog';
import { LOCALES, type Locale } from '../src/config/site';

import { sectors, inkGuides } from './guide';

type Page = { locale: Locale; kind: CatalogRoute; id?: string; path: string };
export function publicPages(): Page[] {
  const kinds = ['home', 'list', 'applications', 'company', 'contact', 'quote', 'inks', 'compatibility', 'service', 'documents', 'privacy', 'cookies', 'terms'] as const;
  return LOCALES.flatMap(locale => [
    ...kinds.map(kind => ({ locale, kind, path: route(locale, kind) })),
    ...catalog.families.map(f => ({ locale, kind: 'family' as const, id: f.id, path: route(locale, 'family', f.id) })),
    ...inkGuides.map(g => ({ locale, kind: 'inkFamily' as const, id: g.id, path: route(locale, 'inkFamily', g.id) })),
    ...sectors.map(s => ({ locale, kind: 'sector' as const, id: s.key, path: route(locale, 'sector', s.key) })),
    ...catalog.products.map(p => ({ locale, kind: 'product' as const, id: p.id, path: route(locale, 'product', p.id) })),
  ]);
}
