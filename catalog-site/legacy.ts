import { LOCALES } from '../src/config/site';
import { FAMILY_ROUTE, INK_FAMILY_ROUTE, path } from '../src/i18n/routes';
import brochure from '../maven-update/catalog/catalog.json';
import { route } from './catalog';

// The legacy URLs are kept as aliases even though their old product data is retired.
const legacyMachineIds = {
  'uv-flatbed': ['mf-6090-u3', 'mf-1216-r4', 'mf-2513-r8', 'mf-3220-k12'],
  'uv-hybrid': ['mh-1800-u4', 'mh-3200-r12'],
  'eco-solvent': ['ms-1802-e4', 'ms-1600-pc'],
  dtf: ['md-600-a4'],
  sublimation: ['mt-1900-a4'],
  'uv-dtf': ['mc-300-u1'],
  cutting: ['mk-1612'],
} satisfies Record<keyof typeof FAMILY_ROUTE, string[]>;

const legacyInkIds = {
  uv: ['mi-110-uv'],
  'uv-led': ['mi-210-uv-led-r', 'mi-220-uv-led-e'],
  'uv-dtf': ['mi-310-uv-dtf'],
  'eco-solvent': ['mi-410-eco', 'mi-420-eco-tr'],
  solvent: ['mi-510-sol'],
  sublimation: ['mi-610-sub'],
  dtf: ['mi-710-dtf'],
  'textile-pigment': ['mi-810-tex'],
  auxiliary: ['md-film-600', 'md-pwd-170', 'mi-910-flush', 'mi-920-primer'],
} satisfies Record<keyof typeof INK_FAMILY_ROUTE, string[]>;

const legacyApplications = ['signage', 'packaging', 'interior', 'industrial', 'textile', 'vehicle'] as const;
const activeFamilies = new Set(brochure.families.map(({ id }) => id));

export function legacyPaths(): Array<{ slug: string; href: string }> {
  return LOCALES.flatMap((locale) => {
    const add = (source: string, href: string) => ({ slug: source.slice(1, -1), href });
    const list = route(locale, 'list');
    const company = route(locale, 'company');

    const machinePaths = (Object.keys(FAMILY_ROUTE) as Array<keyof typeof FAMILY_ROUTE>).flatMap((family) => {
      const oldRoute = FAMILY_ROUTE[family];
      const target = activeFamilies.has(family) ? `${list}?family=${encodeURIComponent(family)}` : list;
      return [
        add(path(oldRoute, locale), target),
        ...legacyMachineIds[family].map((model) => add(path(oldRoute, locale, [model]), target)),
      ];
    });

    const inkPaths = (Object.keys(INK_FAMILY_ROUTE) as Array<keyof typeof INK_FAMILY_ROUTE>).flatMap((family) => {
      const oldRoute = INK_FAMILY_ROUTE[family];
      return [
        add(path(oldRoute, locale), list),
        ...legacyInkIds[family].map((model) => add(path(oldRoute, locale, [model]), list)),
      ];
    });

    return [
      ...machinePaths,
      add(path('inks', locale), list),
      ...inkPaths,
      ...legacyApplications.map((sector) => add(path(`applications.${sector}`, locale), route(locale, 'applications'))),
      add(path('service', locale), route(locale, 'contact')),
      add(path('thanks', locale), route(locale, 'quote')),
      add(path('privacy', locale), company),
      add(path('cookies', locale), company),
      add(path('terms', locale), company),
    ];
  });
}
